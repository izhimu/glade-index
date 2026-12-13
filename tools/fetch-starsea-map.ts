// 星屿地图坐标数据：MaaPetit (AGPL-3.0) 公开 JSON -> data/starsea-maps.json
// 仅取坐标数值，不下载 / 不使用对方地图图片。
const SRC_URL =
  'https://raw.githubusercontent.com/architect9331/MaaPetit/HEAD/client/src/data/handbook/starsea.json';
const SRC_REPO = 'https://github.com/architect9331/MaaPetit';
const LOCAL = 'data/starsea.json';
const OUT = 'data/starsea-maps.json';

type Json = unknown;
const isObj = (v: Json): v is Record<string, Json> => typeof v === 'object' && v !== null;
const arr = (v: Json): Json[] => (Array.isArray(v) ? v : []);
const str = (v: Json): string | null => (typeof v === 'string' && v ? v : null);
const int = (v: Json): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : null;

type Pt = [number, number];

function pt(v: Json): Pt | null {
  if (!Array.isArray(v) || v.length < 2) return null;
  const x = int(v[0]);
  const y = int(v[1]);
  return x === null || y === null ? null : [x, y];
}

type SrcIslet = { id: string; gameId: number; name: string; type: string; region: string };

async function main(): Promise<void> {
  let res: Response;
  try {
    res = await fetch(SRC_URL, { headers: { 'User-Agent': 'xbgd-map-fetcher/1.0' } });
  } catch (e) {
    console.error(`下载失败: ${e}`);
    process.exit(1);
  }
  if (!res.ok) {
    console.error(`下载失败: HTTP ${res.status} ${SRC_URL}`);
    process.exit(1);
  }
  let src: Json;
  try {
    src = await res.json();
  } catch (e) {
    console.error(`解析失败: ${e}`);
    process.exit(1);
  }
  if (!isObj(src)) {
    console.error('源数据格式错误');
    process.exit(1);
  }

  // 本地 starsea.json：编号 -> 中文名 / 区域
  const local = JSON.parse(await Bun.file(LOCAL).text()) as Json;
  const localIslets = arr(isObj(local) ? local.islets : null);
  const byNumber = new Map<number, { name: string; region: string }>();
  const localRegionNames = new Set<string>();
  for (const r of arr(isObj(local) ? local.regions : null)) {
    if (!isObj(r)) continue;
    const n = str(r['名称']) ?? str(r.name);
    if (n) localRegionNames.add(n);
  }
  for (const i of localIslets) {
    if (!isObj(i)) continue;
    const num = int(i['编号']);
    const name = str(i['名称']);
    if (num === null || !name) continue;
    byNumber.set(num, { name, region: str(i['区域']) ?? '' });
  }
  if (byNumber.size === 0) {
    console.error(`${LOCAL} 中没有可用的编号`);
    process.exit(1);
  }

  // 源 islets: slug -> {gameId, name, type}
  const bySlug = new Map<string, SrcIslet>();
  for (const i of arr(src.islets)) {
    if (!isObj(i)) continue;
    const id = str(i.id);
    const gameId = int(i.gameId);
    const names = isObj(i.names) ? i.names : {};
    const name = str(names['zh-CN']);
    const type = str(i.type);
    if (!id || gameId === null || !name || !type) continue;
    bySlug.set(id, { id, gameId, name, type, region: str(i.region) ?? '' });
  }

  // 源 regions: id -> 中文名
  const regionNames = new Map<string, string>();
  for (const r of arr(src.regions)) {
    if (!isObj(r)) continue;
    const id = str(r.id);
    const names = isObj(r.names) ? r.names : {};
    const name = str(names['zh-CN']);
    if (id && name) regionNames.set(id, name);
  }

  const maps = isObj(src.maps) ? src.maps : {};
  const srcRegions = isObj(maps.regions) ? maps.regions : {};

  const outRegions: Json[] = [];
  const usedNumbers = new Set<number>();
  let total = 0;

  for (const [key, raw] of Object.entries(srcRegions)) {
    if (!isObj(raw)) continue;
    const srcName = regionNames.get(key) ?? key;
    // 区域名对齐：优先本地 starsea.json 的名称，否则用 MaaPetit 的 zh-CN
    const regionName = srcName;
    if (!localRegionNames.has(regionName)) {
      console.warn(`区域名对不上「${regionName}」，使用 MaaPetit 的 names.zh-CN`);
    }

    const points: Record<string, Pt> = {};
    const types: Record<string, string> = {};
    const names: Record<string, string> = {};
    const order: number[] = [];

    const rawPoints = isObj(raw.points) ? raw.points : {};
    for (const [slug, coord] of Object.entries(rawPoints)) {
      const islet = bySlug.get(slug);
      if (!islet) continue;
      if (!byNumber.has(islet.gameId)) continue; // 编号对不上本地数据则丢弃
      const p = pt(coord);
      if (!p) continue;
      const n = String(islet.gameId);
      points[n] = p;
      types[n] = islet.type;
      names[n] = byNumber.get(islet.gameId)!.name; // 本地名称优先
      order.push(islet.gameId);
      usedNumbers.add(islet.gameId);
    }
    order.sort((a, b) => a - b);

    const gates: Json[] = [];
    for (const g of arr(raw.gates)) {
      if (!isObj(g)) continue;
      const to = str(g.to);
      const at = pt(g.at);
      if (!to || !at) continue;
      const toName = regionNames.get(to);
      if (!toName) continue;
      gates.push({ 名称: toName, at });
    }

    const cropRaw = arr(raw.crop);
    const crop =
      cropRaw.length >= 4 &&
      cropRaw.every((c) => int(c) !== null)
        ? (cropRaw.slice(0, 4).map((c) => int(c)!) as number[])
        : null;
    const station = pt(raw.station ?? null);

    outRegions.push({
      key,
      名称: regionName,
      crop: crop ?? null,
      station: station ?? null,
      gates,
      points,
      types,
      names,
    });
    total += order.length;
    console.log(`区域 ${regionName}: ${order.length} 点`);
  }

  // 无坐标的条目
  const missing: { num: number; name: string; region: string }[] = [];
  for (const [num, info] of [...byNumber.entries()].sort((a, b) => a[0] - b[0])) {
    if (!usedNumbers.has(num)) missing.push({ num, name: info.name, region: info.region });
  }

  const out = {
    meta: {
      updated: new Date().toISOString(),
      source: SRC_REPO,
      note: '仅使用坐标数值，AGPL-3.0 项目数据',
    },
    regions: outRegions,
  };

  await Bun.write(OUT, JSON.stringify(out, null, 2) + '\n');

  console.log(`总点数: ${total}`);
  console.log(`无坐标 ${missing.length} 条:`);
  for (const m of missing) console.log(`  ${m.num} ${m.name}（${m.region}）`);
}

await main();
