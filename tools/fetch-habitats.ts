// 小栖地数据：loomix.fun (种星手帐) 公开 JSON -> data/habitats.json + web/img/habitats/*.webp
const SITE = 'https://loomix.fun';
const ASSETS = 'https://assets.loomix.fun';
const H = {
  'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
  'Accept': 'application/json, text/javascript, */*; q=0.01',
  'Accept-Language': 'zh-CN,zh;q=0.9',
};

type Json = unknown;

type Req = {
  label: string;
  quantity: number;
  sizeLabel: string | null;
  instructions: string[];
  examples: string[];
  target: { kind: string; labels: string[] };
  matches: { id: number | null; name: string }[];
};

type Item = {
  编号: number;
  名称: string;
  类型: string;
  星级: number | null;
  布景范围: string | null;
  布景位置: string | null;
  布景要求: string;
  吸引生物: string;
  相关友邻: string;
  icon: string;
  requirements: Req[];
  creature: string | null;
  neighbor: string | null;
  sourceUrl: string;
};

const isObj = (v: Json): v is Record<string, Json> => typeof v === 'object' && v !== null;
const str = (v: Json): string | null => (typeof v === 'string' && v ? v : null);
const numOrNull = (v: Json): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

function arr(v: Json): Json[] {
  return Array.isArray(v) ? v : [];
}

async function getJSON(url: string): Promise<Json> {
  const r = await fetch(url, { headers: H });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return (await r.json()) as Json;
}

async function discoverRelease(): Promise<string | null> {
  try {
    const html = await (await fetch(`${SITE}/zh-hans/vignettes`, { headers: H })).text();
    const js = html.match(/\/assets\/reader-[A-Za-z0-9_-]+\.js/)?.[0];
    if (!js) return null;
    const src = await (await fetch(`${SITE}${js}`, { headers: H })).text();
    return src.match(/releases\/([^/"']+)\//)?.[1] ?? null;
  } catch (e) {
    process.stderr.write(`release discovery failed: ${e}\n`);
    return null;
  }
}

function normRequirements(reqs: Json): Req[] {
  return arr(reqs).map((r) => {
    const o = isObj(r) ? r : {};
    const t = isObj(o.target) ? o.target : {};
    const rawMatches = arr(t.matches).length ? arr(t.matches) : isObj(t.item) ? [t.item] : [];
    return {
      label: str(o.label) ?? '',
      quantity: numOrNull(o.quantity) ?? 1,
      sizeLabel: str(o.sizeLabel),
      instructions: arr(o.instructions).map((x) => str(x) ?? '').filter(Boolean),
      examples: arr(o.examples).map((x) => {
        const ex = isObj(x) ? x : {};
        const item = isObj(ex.item) ? ex.item : ex;
        return str(item.name) ?? '';
      }).filter(Boolean),
      target: {
        kind: str(t.kind) ?? '',
        labels: arr(t.labels).map((x) => str(x) ?? '').filter(Boolean),
      },
      matches: rawMatches.map((m) => {
        const mo = isObj(m) ? m : {};
        return { id: numOrNull(mo.id), name: str(mo.name) ?? '' };
      }).filter((m) => m.name),
    };
  });
}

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

async function main() {
  let release = await discoverRelease();
  if (!release) release = process.env.XBGD_LOOMIX_RELEASE || null;
  if (!release) {
    process.stderr.write('error: 无法发现 release（可设置 XBGD_LOOMIX_RELEASE）\n');
    process.exit(1);
  }
  process.stderr.write(`release: ${release}\n`);

  const base = `${ASSETS}/releases/${release}/zh-CN/vignettes`;
  const idx = await getJSON(`${base}/index.json`);
  const idxObj = isObj(idx) ? idx : {};
  const list = arr(idxObj.data).map((e) => (isObj(e) ? e : {}));
  const images = arr(idxObj.images).map((e) => (isObj(e) ? e : {}));

  const outDir = 'web/img/habitats';

  const items: Item[] = [];
  for (const entry of list) {
    const id = numOrNull(entry.id);
    if (id == null) continue;
    let detail: Record<string, Json> = {};
    try {
      const j = await getJSON(`${base}/details/${id}.json`);
      detail = isObj(j) && isObj(j.data) ? j.data : {};
    } catch (e) {
      process.stderr.write(`detail ${id} failed: ${e}\n`);
    }

    const reqs = normRequirements(detail.requirements);
    const neighborObj = isObj(detail.neighbor) ? detail.neighbor : null;
    const creatureObj = isObj(detail.creature) ? detail.creature : null;
    const neighbor = neighborObj ? str(neighborObj.name) : null;
    const creature = creatureObj ? str(creatureObj.name) : null;

    // 封面图：索引里的 image.$image 指向 images 数组
    const imgRef = isObj(entry.image) ? entry.image : {};
    const imgIdx = numOrNull(imgRef['$image']);
    const sha = imgIdx == null ? null : str(images[imgIdx]?.sha256);
    let icon = '';
    if (sha) {
      const path = `${outDir}/${id}.webp`;
      const file = Bun.file(path);
      if (!(await file.exists())) {
        try {
          const r = await fetch(`${ASSETS}/images/${sha}.webp`, { headers: H });
          if (!r.ok) throw new Error(`http ${r.status}`);
          await Bun.write(path, await r.arrayBuffer());
        } catch (e) {
          process.stderr.write(`image ${id} failed: ${e}\n`);
        }
      }
      if (await file.exists()) icon = `/img/habitats/${id}.webp`;
    }

    items.push({
      编号: id,
      名称: str(entry.name) ?? '',
      类型: neighbor ? '友邻小栖地' : '生态小栖地',
      星级: numOrNull(entry.stars),
      布景范围: str(entry.size),
      布景位置: str(entry.terrain),
      布景要求: reqs.map((r) => `${r.label}×${r.quantity}`).join('、'),
      吸引生物: creature ?? '',
      相关友邻: neighbor ?? '',
      icon,
      requirements: reqs,
      creature,
      neighbor,
      sourceUrl: `${SITE}/zh-hans/vignettes/${id}`,
    });
    process.stderr.write(`habitat ${id} ${str(entry.name) ?? ''}\n`);
  }

  const meta = {
    updated: new Date().toISOString(),
    source: SITE,
    license: 'CC BY-NC-SA 4.0',
    release,
    counts: { habitats: items.length },
  };
  await Bun.write('data/habitats.json', JSON.stringify({ meta, items }));

  const counts = await indexCounts();
  const old = await Bun.file('data/index.json').json().catch(() => null);
  const oldMeta = isObj(old) && isObj(old.meta) ? old.meta : {};
  const oldCounts = isObj(oldMeta.counts) ? oldMeta.counts : {};
  const merged = { source: 'https://wiki.biligame.com/xbgd', updated: meta.updated, counts: { ...oldCounts, ...counts } };
  await Bun.write('data/index.json', JSON.stringify({ meta: merged, counts }));
  console.log(JSON.stringify({
    habitats: items.length,
    neighbors: items.filter((x) => x.neighbor).length,
    images: items.filter((x) => x.icon).length,
  }, null, 2));
}

main();
