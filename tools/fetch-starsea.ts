// 星屿地图数据：loomix.fun (种星手帐) 公开 JSON -> data/starsea.json + web/img/starsea/*.webp
import { mkdir, rename, rm } from 'node:fs/promises';

const SITE = 'https://loomix.fun';
const ASSETS = 'https://assets.loomix.fun';
const H = {
  'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
  'Accept': 'application/json, text/javascript, */*; q=0.01',
  'Accept-Language': 'zh-CN,zh;q=0.9',
};

const CONCURRENCY = 4;
const RETRIES = 2;
const LOCAL_ICON_FILES = ['plants', 'materials', 'creatures', 'foods', 'furniture', 'clothes'];

type Json = unknown;

const isObj = (v: Json): v is Record<string, Json> => typeof v === 'object' && v !== null;
const str = (v: Json): string | null => (typeof v === 'string' && v ? v : null);
const numOrNull = (v: Json): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const arr = (v: Json): Json[] => (Array.isArray(v) ? v : []);

async function getJSON(url: string): Promise<Json> {
  const r = await fetch(url, { headers: H });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return (await r.json()) as Json;
}

/** 带重试的 fetch */
async function fetchWithRetry(url: string, init?: RequestInit): Promise<Response> {
  let last: unknown;
  for (let attempt = 0; attempt <= RETRIES; attempt++) {
    try {
      const r = await fetch(url, { headers: H, ...init });
      if (r.ok) return r;
      last = new Error(`http ${r.status}`);
    } catch (e) {
      last = e;
    }
    if (attempt < RETRIES) await Bun.sleep(500 * (attempt + 1));
  }
  throw last instanceof Error ? last : new Error(String(last));
}

async function discoverRelease(): Promise<string | null> {
  try {
    const html = await (await fetch(`${SITE}/zh-hans/starsea`, { headers: H })).text();
    const js = html.match(/\/assets\/reader-[A-Za-z0-9_-]+\.js/)?.[0];
    if (!js) return null;
    const src = await (await fetch(`${SITE}${js}`, { headers: H })).text();
    return src.match(/releases\/([^/"'`]+)\//)?.[1] ?? null;
  } catch (e) {
    process.stderr.write(`release discovery failed: ${e}\n`);
    return null;
  }
}

/** 本地图鉴数据里按名称查 icon */
async function loadLocalIcons(): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  for (const f of LOCAL_ICON_FILES) {
    try {
      const j = await Bun.file(`data/${f}.json`).json();
      const items = isObj(j) ? arr(j.items) : [];
      for (const it of items) {
        if (!isObj(it)) continue;
        const name = str(it['名称']) ?? str(it['id']);
        const icon = str(it['icon']);
        if (name && icon && !map.has(name)) map.set(name, icon);
      }
    } catch (e) {
      process.stderr.write(`local icon ${f} failed: ${e}\n`);
    }
  }
  return map;
}

/** 原子写：先写临时文件再 rename */
async function writeAtomic(path: string, content: string): Promise<void> {
  const tmp = `${path}.tmp`;
  await Bun.write(tmp, content);
  await rename(tmp, path);
}

/** data/index.json 的图鉴分类计数（starsea 无 items 字段，自动不计入） */
async function indexCounts(): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  for await (const path of new Bun.Glob('data/*.json').scan('.')) {
    const file = path.split('/').pop()!.replace(/\.json$/, '');
    if (file === 'index') continue;
    try {
      const j = await Bun.file(path).json();
      if (isObj(j) && Array.isArray(j.items)) counts[file] = j.items.length;
    } catch (e) {
      process.stderr.write(`count ${file} failed ${e}\n`);
    }
  }
  return counts;
}

/** 并发受限的 map */
async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T, index: number) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const i = cursor++;
      if (i >= items.length) return;
      out[i] = await fn(items[i], i);
    }
  });
  await Promise.all(workers);
  return out;
}

/** ImageMagick: webp -> 目标尺寸 webp */
async function convert(src: string, dst: string, resize: string, quality: number): Promise<void> {
  const proc = Bun.spawn(['convert', src, '-resize', resize, '-quality', String(quality), dst], {
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const code = await proc.exited;
  if (code !== 0) {
    const err = await new Response(proc.stderr).text();
    throw new Error(`convert failed (${code}): ${err.trim().slice(0, 300)}`);
  }
}

const missingIcons: string[] = [];
const failedIllustrations: number[] = [];

/** 下载 loomix 图片并转成 128x128 webp，返回站点内路径 */
async function fetchIcon(sha: string): Promise<string> {
  const dir = 'web/img/starsea/icons';
  await mkdir(dir, { recursive: true });
  const dst = `${dir}/${sha}.webp`;
  if (await Bun.file(dst).exists()) return `/img/starsea/icons/${sha}.webp`;
  const tmp = `/tmp/starsea-icon-${sha}.webp`;
  const r = await fetchWithRetry(`${ASSETS}/images/${sha}.webp`);
  await Bun.write(tmp, await r.arrayBuffer());
  await convert(tmp, dst, '128x128', 80);
  await rm(tmp, { force: true });
  return `/img/starsea/icons/${sha}.webp`;
}

type Region = { id: number; name: string; galaxyName: string };
type Islet = {
  编号: number;
  名称: string;
  区域: string;
  星系: string;
  插画: string;
  特产: { 名称: string; icon: string }[];
  生物: { 名称: string; icon: string }[];
};

function pickRegion(raw: Json): Region | null {
  const o = isObj(raw) ? raw : {};
  const id = numOrNull(o.id);
  const name = str(o.name);
  if (id == null || !name) return null;
  return { id, name, galaxyName: str(o.galaxyName) ?? '' };
}

async function main() {
  let release = await discoverRelease();
  if (!release) release = process.env.XBGD_LOOMIX_RELEASE || null;
  if (!release) {
    process.stderr.write('error: 无法发现 release（可设置 XBGD_LOOMIX_RELEASE）\n');
    process.exit(1);
  }
  process.stderr.write(`release: ${release}\n`);

  const base = `${ASSETS}/releases/${release}/zh-CN`;
  const idx = await getJSON(`${base}/starsea/index.json`);
  const idxObj = isObj(idx) ? idx : {};
  const idxData = isObj(idxObj.data) ? idxObj.data : {};
  const images = arr(idxObj.images).map((e) => (isObj(e) ? e : {}));

  const regions: Region[] = arr(idxData.regions)
    .map(pickRegion)
    .filter((r): r is Region => r !== null);

  const rawIslets = arr(idxData.islets)
    .map((e) => (isObj(e) ? e : null))
    .filter((e): e is Record<string, Json> => e !== null);

  const localIcons = await loadLocalIcons();
  process.stderr.write(`本地 icon 索引 ${localIcons.size} 条\n`);

  const outDir = 'web/img/starsea';
  await mkdir(outDir, { recursive: true });

  const iconCache = new Map<string, string>();

  async function resolveIcon(name: string, imageRef: Json, srcImages: Json[]): Promise<string> {
    const local = localIcons.get(name);
    if (local) return local;
    const imgObj = isObj(imageRef) ? imageRef : {};
    const idxNum = numOrNull(imgObj['$image']);
    const sha = idxNum == null ? undefined : str(srcImages[idxNum]?.sha256);
    if (!sha) {
      missingIcons.push(`${name} (无图片引用)`);
      return '';
    }
    const cached = iconCache.get(sha);
    if (cached) return cached;
    try {
      const p = await fetchIcon(sha);
      iconCache.set(sha, p);
      return p;
    } catch (e) {
      process.stderr.write(`icon ${name} failed: ${e}\n`);
      missingIcons.push(name);
      return '';
    }
  }

  const islets: Islet[] = [];
  const failedDetails: number[] = [];

  await mapLimit(rawIslets, CONCURRENCY, async (entry) => {
    const id = numOrNull(entry.id);
    const name = str(entry.name) ?? '';
    if (id == null) return;

    // 插画：index.json 的 images 表按 $image 索引
    const imgObj = isObj(entry.image) ? entry.image : {};
    const imgIdx = numOrNull(imgObj['$image']);
    const sha = imgIdx == null ? undefined : str(images[imgIdx]?.sha256);
    let illustration = '';
    if (sha) {
      const path = `${outDir}/${id}.webp`;
      if (!(await Bun.file(path).exists())) {
        try {
          const tmp = `/tmp/starsea-${id}.webp`;
          const r = await fetchWithRetry(`${ASSETS}/images/${sha}.webp`);
          await Bun.write(tmp, await r.arrayBuffer());
          const conv = `${path}.tmp`;
          await convert(tmp, conv, '800x450', 80);
          await rename(conv, path);
          await rm(tmp, { force: true });
        } catch (e) {
          process.stderr.write(`illustration ${id} failed: ${e}\n`);
          failedIllustrations.push(id);
        }
      }
      if (await Bun.file(path).exists()) illustration = `/img/starsea/${id}.webp`;
    }

    // 详情：物种、特产
    let detail: Record<string, Json> = {};
    let detailImages: Json[] = [];
    try {
      const j = await getJSON(`${base}/islets/details/${id}.json`);
      detail = isObj(j) && isObj(j.data) ? j.data : {};
      detailImages = arr(isObj(j) ? j.images : null);
    } catch (e) {
      process.stderr.write(`detail ${id} failed: ${e}\n`);
      failedDetails.push(id);
    }

    const region = pickRegion(arr(detail.regions)[0]) ?? pickRegion(arr(entry.regions)[0]);
    const specialties: { 名称: string; icon: string }[] = [];
    for (const s of arr(detail.specialties)) {
      const so = isObj(s) ? s : {};
      const sname = str(so.name);
      if (!sname) continue;
      specialties.push({ 名称: sname, icon: await resolveIcon(sname, so.image, detailImages) });
    }
    const creatures: { 名称: string; icon: string }[] = [];
    for (const c of arr(detail.creatures)) {
      const co = isObj(c) ? c : {};
      const cname = str(co.name);
      if (!cname) continue;
      creatures.push({ 名称: cname, icon: await resolveIcon(cname, co.image, detailImages) });
    }

    islets.push({
      编号: id,
      名称: name,
      区域: region?.name ?? '',
      星系: region?.galaxyName ?? '',
      插画: illustration,
      特产: specialties,
      生物: creatures,
    });
    process.stderr.write(`islet ${id} ${name}\n`);
  });

  islets.sort((a, b) => a.编号 - b.编号);

  const meta = {
    updated: new Date().toISOString(),
    source: SITE,
    release,
    counts: { islets: islets.length, regions: regions.length },
  };
  await writeAtomic('data/starsea.json', JSON.stringify({ meta, regions, islets }));

  // data/index.json：刷新分类计数与 meta.updated；starsea 无 items 字段，不计入图鉴分类计数
  const old = (await Bun.file('data/index.json').json().catch(() => null)) as Json;
  const oldObj = isObj(old) ? old : {};
  const oldMeta = isObj(oldObj.meta) ? oldObj.meta : {};
  const oldCounts = isObj(oldMeta.counts) ? oldMeta.counts : {};
  const counts = { ...oldCounts, ...(await indexCounts()) };
  const merged = { ...oldMeta, updated: meta.updated, counts };
  await writeAtomic('data/index.json', JSON.stringify({ meta: merged, counts }));

  const totalIcons = islets.reduce((n, i) => n + i.特产.length + i.生物.length, 0);
  const emptyIcons = islets.reduce(
    (n, i) => n + i.特产.filter((x) => !x.icon).length + i.生物.filter((x) => !x.icon).length,
    0,
  );
  console.log(
    JSON.stringify(
      {
        release,
        islets: islets.length,
        regions: regions.length,
        illustrations: islets.filter((i) => i.插画).length,
        icons: totalIcons - emptyIcons,
        iconsTotal: totalIcons,
        missingIcons: emptyIcons,
        missingIconNames: missingIcons.slice(0, 20),
        failedDetails,
        failedIllustrations,
      },
      null,
      2,
    ),
  );
}

main();
