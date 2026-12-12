// 星布谷地 BWIKI -> 结构化 JSON（含图标 URL）
const H = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
  'Accept': 'application/json, text/javascript, */*; q=0.01',
  'Accept-Language': 'zh-CN,zh;q=0.9',
  Referer: 'https://wiki.biligame.com/xbgd/',
};
const API = 'https://wiki.biligame.com/xbgd/api.php';
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const flat = (v: any): any => {
  if (v == null) return null;
  if (Array.isArray(v)) {
    const out = v
      .map((x) => (typeof x === 'object' && x !== null ? (x.fulltext ?? x['*'] ?? '') : String(x)))
      .filter((x) => x !== '' && x != null);
    if (!out.length) return null;
    return out.length === 1 ? out[0] : out;
  }
  if (typeof v === 'object') return v.fulltext ?? v['*'] ?? null;
  return v;
};

async function ask(cat: string, props: string[]) {
  const query = `${cat}|?${props.join('|?')}|limit=5000`;
  const u = API + '?' + new URLSearchParams({ action: 'ask', query, format: 'json' });
  const r = await fetch(u, { headers: H });
  if (!r.ok) throw new Error(`ask ${r.status}`);
  const j: any = await r.json();
  const rows: any[] = [];
  for (const [name, v] of Object.entries<any>(j.query?.results ?? {})) {
    const row: any = { id: name };
    for (const p of props) row[p] = flat(v.printouts?.[p]);
    rows.push(row);
  }
  return rows;
}

async function wikitext(page: string) {
  const u = API + '?' + new URLSearchParams({ action: 'parse', page, prop: 'wikitext', format: 'json' });
  const r = await fetch(u, { headers: H });
  const j: any = await r.json();
  return j?.parse?.wikitext?.['*'] ?? '';
}

type Json = Record<string, unknown>;

function asRecord(v: unknown): Json | null {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Json) : null;
}

function str(v: unknown): string {
  return typeof v === 'string' ? v : '';
}

// 批量取页面源码（每批 50 个标题）
async function rawPages(titles: string[]): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  for (let i = 0; i < titles.length; i += 50) {
    const batch = titles.slice(i, i + 50);
    const u = API + '?' + new URLSearchParams({
      action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', formatversion: '2', format: 'json',
      titles: batch.join('|'),
    });
    try {
      const res = await fetch(u, { headers: H });
      const j = asRecord(await res.json());
      const query = asRecord(j?.query);
      const pages = query?.pages;
      const list = Array.isArray(pages) ? pages : Object.values(asRecord(pages) ?? {});
      for (const p of list) {
        const page = asRecord(p);
        if (!page) continue;
        const revisions = page.revisions;
        const rev = Array.isArray(revisions) ? asRecord(revisions[0]) : undefined;
        const slots = asRecord(rev?.slots);
        const main = asRecord(slots?.main);
        map.set(str(page.title), str(main?.content));
      }
    } catch (e) {
      process.stderr.write(`raw batch failed ${e}\n`);
    }
    process.stderr.write(`raw ${Math.min(i + 50, titles.length)}/${titles.length}\n`);
    await sleep(400);
  }
  return map;
}

// 家具「制作材料」原文形如「碎木*5、碎石*5」，SMW 只保留名称，故从模板源码取原文
async function craftMaterials(rows: Record<string, unknown>[]): Promise<void> {
  const targets = rows.filter((r) => r['制作材料']).map((r) => str(r['名称'])).filter(Boolean);
  if (!targets.length) return;
  const pages = await rawPages(targets);
  for (const r of rows) {
    if (!r['制作材料']) continue;
    const text = pages.get(str(r['名称'])) ?? '';
    const body = extractTemplate(text, '家具') || text;
    const m = /(?:^|\n)\|\s*制作材料\s*=([^\n]*)/.exec(body);
    const raw = m ? m[1].trim() : '';
    if (raw) r['制作材料'] = raw;
  }
}

function extractTemplate(text: string, name: string): string {
  const start = text.indexOf('{{' + name);
  if (start < 0) return '';
  let depth = 0;
  for (let i = start; i < text.length - 1; i++) {
    if (text[i] === '{' && text[i + 1] === '{') { depth++; i++; continue; }
    if (text[i] === '}' && text[i + 1] === '}') {
      depth--; i++;
      if (depth === 0) return text.slice(start + 2, i - 1);
    }
  }
  return '';
}

function fields(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  const body = extractTemplate(text, '友邻');
  if (!body) return out;
  for (const line of body.split('\n')) {
    const r = /^\|([^=]+)=([\s\S]*)$/.exec(line);
    if (!r) continue;
    const k = r[1].trim();
    if (/^\d+对话$/.test(k) || /^关于\d+(标题)?$/.test(k) || /^关于\d+解锁$/.test(k)) continue;
    out[k] = r[2].trim();
  }
  return out;
}

async function icons(names: string[]) {
  const map: Record<string, string> = {};
  for (let i = 0; i < names.length; i += 40) {
    const batch = names.slice(i, i + 40);
    const titles = batch.map((n) => `文件:${n}.png`).join('|');
    const u = API + '?' + new URLSearchParams({
      action: 'query', prop: 'imageinfo', iiprop: 'url', iiurlwidth: '160', titles, format: 'json',
    });
    try {
      const j: any = await (await fetch(u, { headers: H })).json();
      for (const p of Object.values<any>(j.query?.pages ?? {})) {
        const title = String(p.title || '').replace(/^文件:/, '').replace(/\.png$/i, '');
        const url = p.imageinfo?.[0]?.thumburl || p.imageinfo?.[0]?.url || '';
        if (url) map[title] = url;
      }
    } catch (e) {
      process.stderr.write(`icons batch failed ${e}\n`);
    }
    process.stderr.write(`icons ${Math.min(i + 40, names.length)}/${names.length}\n`);
    await sleep(500);
  }
  return map;
}

const DATASETS = [
  { file: 'plants', cat: '[[分类:植物]]', props: ['名称','稀有度','类别','类型','颜色','产地','获得途径','成熟周期','收获茬数','体力恢复','分组','编号','售价','杂交','杂交组合','促成变异','果实类型','万象收藏'] },
  { file: 'creatures', cat: '[[分类:生物]]', props: ['名称','稀有度','类别','类型','细分','出没地','出没时间','活跃天气','活跃季节','产地','分组','编号','体长','售价','万象收藏'] },
  { file: 'foods', cat: '[[分类:食物]]', props: ['名称','稀有度','类别','分类','难度','厨具','星系风味','标签','体力恢复','食用效果','调味','秘方','分组','编号','售价','口味','类型','食材配方','万象收藏'] },
  { file: 'furniture', cat: '[[分类:家具]]', props: ['名称','稀有度','类别','细分','颜色','材质','制作材料','占地尺寸','所属套组','获得途径','售价','万象收藏'] },
  { file: 'clothes', cat: '[[分类:服饰]]', props: ['名称','稀有度','类别','类型','细分','颜色','材质','风格','获得途径','相关友邻','售价','万象收藏'] },
  { file: 'materials', cat: '[[分类:杂物]]', props: ['名称','类别','类型','细分','稀有度','获得途径','售价','分组','编号','万象收藏'] },
];

// 家具「制作材料」里少数材料不在分类:杂物（如 新春红包封面 在分类:其他），按 类型=材料 补齐
async function supplementMaterials(rows: Record<string, unknown>[], props: string[]) {
  const elsewhere = new Set<string>();
  for (const d of DATASETS) {
    if (d.file === 'materials') continue;
    try {
      const j: unknown = await Bun.file(`data/${d.file}.json`).json();
      if (j && typeof j === 'object' && 'items' in j && Array.isArray(j.items)) {
        for (const it of j.items as Record<string, unknown>[]) {
          if (it && typeof it === 'object' && it['名称']) elsewhere.add(String(it['名称']));
        }
      }
    } catch { /* 缺失文件跳过 */ }
  }
  for (const r of await ask('[[类型::材料]]', props)) {
    const name = r['名称'];
    if (!name) continue;
    if (rows.some((x) => x['名称'] === name)) continue;
    if (elsewhere.has(String(name))) continue;
    rows.push(r);
  }
  // 与其它分类同名的条目（如 竹子）只保留在原分类，避免全站搜索出现重复卡片
  const kept = rows.filter((r) => !elsewhere.has(String(r['名称'])));
  if (kept.length !== rows.length) process.stderr.write(`materials: dropped ${rows.length - kept.length} cross-category dupes\n`);
  rows.length = 0;
  rows.push(...kept);
}

async function indexCounts() {
  const counts: Record<string, number> = {};
  for await (const path of new Bun.Glob('data/*.json').scan('.')) {
    const file = path.split('/').pop()!.replace(/\.json$/, '');
    if (file === 'index') continue;
    try {
      const j: unknown = await Bun.file(path).json();
      if (j && typeof j === 'object' && 'items' in j && Array.isArray(j.items)) counts[file] = j.items.length;
    } catch (e) {
      process.stderr.write(`count ${file} failed ${e}\n`);
    }
  }
  return counts;
}

async function main() {
  const only = process.argv[2];
  const picked = only ? DATASETS.filter((d) => d.file === only) : DATASETS;
  if (only && !picked.length && only !== 'neighbors') throw new Error(`unknown dataset: ${only}`);
  const out: Record<string, any[]> = {};
  for (const d of picked) {
    const rows = (await ask(d.cat, d.props)).filter((r) => r['名称']);
    const seen = new Set<string>();
    out[d.file] = rows.filter((r) => (seen.has(r['名称']) ? false : seen.add(r['名称'])));
    process.stderr.write(`${d.file}: ${out[d.file].length}\n`);
    if (d.file === 'furniture') await craftMaterials(out[d.file]);
    if (d.file === 'materials') await supplementMaterials(out[d.file], d.props);
    await sleep(only ? 500 : 1500);
  }
  if (only && picked[0] && out[only]?.length === 0) {
    process.stderr.write(`warning: ${picked[0].cat} returned 0 rows; upstream category may be empty\n`);
  }

  if (!only || only === 'neighbors') {
    const neighbors: any[] = [];
    const list = await ask('[[分类:友邻]]', ['名称', '生日']);
    for (const row of list) {
      const name = row['名称'];
      if (!name) continue;
      const f = fields(await wikitext(name));
      if (!f['名称']) continue;
      const pick = (k: string) => (f[k] ? f[k].replace(/<br\s*\/?>/g, '\n').trim() : null);
      neighbors.push({
        id: name,
        名称: f['名称'],
        英文名: pick('英文名'),
        职业: pick('职业'),
        星系: pick('星系'),
        标语: pick('标语'),
        介绍: pick('介绍'),
        生日: pick('生日'),
        日语CV: pick('日文CV'),
        喜爱: pick('喜爱'),
        好感: pick('好感'),
        反感: pick('反感'),
        亲密度: [1, 2, 3, 4, 5, 6, 7, 8].map((i) => pick(`亲密度${i}`)).filter(Boolean),
      });
      process.stderr.write(`neighbor ${name}\n`);
      await sleep(600);
    }
    out.neighbors = neighbors;
  }

  const allNames = new Set<string>();
  for (const [k, rows] of Object.entries(out)) {
    if (k === 'neighbors') continue;
    for (const r of rows) {
      allNames.add(r['名称']);
    }
  }
  process.stderr.write(`icons for ${allNames.size} items\n`);
  const iconMap = await icons([...allNames]);

  // 单类模式只重抓该类，其余类别的条数沿用磁盘上已有数据，保持各数据文件 meta.counts 一致
  const counts: Record<string, number> = {};
  for (const key of [...DATASETS.map((d) => d.file), 'neighbors']) {
    try {
      const j: unknown = await Bun.file(`data/${key}.json`).json();
      if (j && typeof j === 'object' && 'items' in j && Array.isArray(j.items)) counts[key] = j.items.length;
    } catch { /* 缺失文件跳过 */ }
  }
  for (const [k, rows] of Object.entries(out)) counts[k] = rows.length;
  const meta = {
    updated: new Date().toISOString(),
    source: 'https://wiki.biligame.com/xbgd',
    counts,
  };
  for (const [k, rows] of Object.entries(out)) {
    const items = rows.map((r) => ({ ...r, icon: iconMap[r['名称']] ?? null }));
    await Bun.write(`data/${k}.json`, JSON.stringify({ meta, items }));
  }
  const indexMeta = { ...meta, counts: await indexCounts() };
  await Bun.write('data/index.json', JSON.stringify({ meta: indexMeta, counts: indexMeta.counts }));
  console.log(JSON.stringify(indexMeta.counts, null, 2));
}
main();
