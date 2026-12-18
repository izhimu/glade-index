/**
 * 《谷地档案》图鉴数据只读校验脚本（兼容 Bun 与 Node.js 22+）
 * 用法：bun run tools/validate-data.ts
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dir, '..');
const dataDir = join(root, 'data');
const webDir = join(root, 'web');

const PRIMARY_CATS = [
  'plants',
  'creatures',
  'foods',
  'furniture',
  'clothes',
  'materials',
  'neighbors',
  'habitats',
] as const;

const PRICED_CATS = ['plants', 'creatures', 'foods', 'furniture', 'clothes', 'materials'] as const;
const NUM_RE = /^-?\d+(?:\.\d+)?$/;
const MAT_PAIR_RE = /([^,，、;；]+?)\s*[×xX*]\s*(\d+)/g;
const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F1E6}-\u{1F1FF}\uFE0F]/u;

const errors: string[] = [];
const warnings: string[] = [];

function loadJson(file: string): any | null {
  const full = join(dataDir, file);
  if (!existsSync(full)) {
    errors.push(`Missing file: data/${file}`);
    return null;
  }
  try {
    return JSON.parse(readFileSync(full, 'utf8'));
  } catch (err) {
    errors.push(`Invalid JSON in data/${file}: ${err instanceof Error ? err.message : String(err)}`);
    return null;
  }
}

const docs: Record<string, any> = {};
for (const cat of [...PRIMARY_CATS, 'starsea', 'starsea-maps', 'index']) {
  const d = loadJson(`${cat}.json`);
  if (d) docs[cat] = d;
}

// 1. index.json count parity
if (docs.index) {
  const metaCounts = docs.index.meta?.counts || {};
  const topCounts = docs.index.counts || {};
  for (const cat of PRIMARY_CATS) {
    const actual = Array.isArray(docs[cat]?.items) ? docs[cat].items.length : -1;
    if (metaCounts[cat] !== actual) {
      errors.push(`index.json meta.counts.${cat}=${metaCounts[cat]} !== actual ${actual}`);
    }
    if (topCounts[cat] !== actual) {
      errors.push(`index.json counts.${cat}=${topCounts[cat]} !== actual ${actual}`);
    }
  }
}

// 2. Duplicate IDs / names & known item lookups
const knownItemNames = new Set<string>();
const creatureNames = new Set<string>();
const neighborNames = new Set<string>();
const priceMap = new Map<string, number>();

for (const cat of PRIMARY_CATS) {
  const items: any[] = docs[cat]?.items || [];
  const seenIds = new Set<string>();
  const seenNames = new Set<string>();
  let missingIcon = 0;

  for (const it of items) {
    const idVal = it.id ?? it['编号'];
    const idKey = idVal == null ? '' : String(idVal);
    if (idKey) {
      if (seenIds.has(idKey)) errors.push(`[${cat}] duplicate id: ${idKey}`);
      seenIds.add(idKey);
    }
    const name = String(it['名称'] ?? '');
    if (!name) {
      errors.push(`[${cat}] item missing 名称: ${JSON.stringify(it).slice(0, 80)}`);
      continue;
    }
    if (seenNames.has(name)) errors.push(`[${cat}] duplicate 名称: ${name}`);
    seenNames.add(name);

    if ((PRICED_CATS as readonly string[]).includes(cat)) {
      knownItemNames.add(name);
      const p = it['售价'];
      if (p !== null && p !== undefined && String(p).trim() !== '') {
        if (typeof p !== 'string') {
          errors.push(`[${cat}] ${name}: 售价 must be string, got ${typeof p}`);
        } else if (!NUM_RE.test(p.trim())) {
          errors.push(`[${cat}] ${name}: non-numeric 售价 "${p}"`);
        } else {
          const val = Number(p);
          if (val < 0) errors.push(`[${cat}] ${name}: negative 售价 ${val}`);
          if (!priceMap.has(name) || val < (priceMap.get(name) as number)) {
            priceMap.set(name, val);
          }
        }
      }
    }
    if (cat === 'creatures') creatureNames.add(name);
    if (cat === 'neighbors') neighborNames.add(name);

    // Icon existence check
    if (typeof it.icon === 'string' && it.icon.startsWith('/img/')) {
      const iconPath = join(webDir, it.icon.replace(/^\//, ''));
      if (!existsSync(iconPath)) {
        errors.push(`[${cat}] ${name}: missing icon file web${it.icon}`);
      }
    } else if (!it.icon) {
      missingIcon++;
    }

    // Single-line string field whitespace/newline check (excluding 亲密度 list items)
    for (const [k, v] of Object.entries(it)) {
      if (typeof v === 'string' && (/[\r\n]/.test(v) || v !== v.trim())) {
        warnings.push(`[${cat}] ${name}.${k}: whitespace/newline anomaly (${JSON.stringify(v.slice(0, 40))})`);
      }
    }
  }

  if (missingIcon > 0) {
    warnings.push(`[${cat}] ${missingIcon} item(s) missing icon`);
  }
}

// 3. Furniture 制作材料 cross-ref & sell < raw cost check
const lossFurniture: string[] = [];
for (const it of docs.furniture?.items || []) {
  const mat = it['制作材料'];
  if (!mat) continue;
  const pairs = [...String(mat).matchAll(MAT_PAIR_RE)];
  if (!pairs.length) {
    errors.push(`[furniture] ${it['名称']}: unparseable 制作材料 "${mat}"`);
    continue;
  }
  let cost = 0;
  let allPriced = true;
  for (const m of pairs) {
    const matName = m[1].trim();
    const qty = Number(m[2]);
    if (!knownItemNames.has(matName)) {
      errors.push(`[furniture] ${it['名称']}: unknown material "${matName}"`);
      allPriced = false;
    } else if (!priceMap.has(matName)) {
      allPriced = false;
    } else {
      cost += (priceMap.get(matName) as number) * qty;
    }
  }
  const sellStr = it['售价'];
  if (allPriced && sellStr !== null && sellStr !== undefined && NUM_RE.test(String(sellStr))) {
    const sell = Number(sellStr);
    if (sell < cost) {
      lossFurniture.push(`${it['名称']} (sell=${sell}, raw=${cost})`);
    }
  }
}
if (lossFurniture.length) {
  warnings.push(`[furniture] ${lossFurniture.length} craftable item(s) sell < raw cost: ${lossFurniture.join('; ')}`);
}

// 4. Foods 食材配方 syntax check
for (const it of docs.foods?.items || []) {
  const rec = it['食材配方'];
  if (!rec) continue;
  const pairs = [...String(rec).matchAll(MAT_PAIR_RE)];
  if (!pairs.length) {
    errors.push(`[foods] ${it['名称']}: unparseable 食材配方 "${rec}"`);
  }
}

// 5. Habitats creature/neighbor cross-ref
for (const h of docs.habitats?.items || []) {
  for (const [field, set] of [
    ['吸引生物', creatureNames],
    ['相关友邻', neighborNames],
  ] as const) {
    const v = String(h[field] || '').trim();
    if (!v) continue;
    for (const part of v.split(/[、,，/]/).map((s) => s.trim()).filter(Boolean)) {
      if (!set.has(part)) errors.push(`[habitats] ${h['名称']}: unknown ${field} "${part}"`);
    }
  }
}

// 6. Starsea cross-ref & empty islet warnings
let emptyIslets = 0;
for (const isl of docs.starsea?.islets || []) {
  const prods: any[] = isl['特产'] || [];
  const crs: any[] = isl['生物'] || [];
  if (!prods.length && !crs.length) emptyIslets++;
  for (const x of prods) {
    const nm = typeof x === 'object' ? x?.['名称'] : x;
    if (nm && !knownItemNames.has(String(nm))) {
      errors.push(`[starsea] #${isl['编号']} ${isl['名称']}: unknown 特产 "${nm}"`);
    }
  }
  for (const x of crs) {
    const nm = typeof x === 'object' ? x?.['名称'] : x;
    if (nm && !creatureNames.has(String(nm))) {
      errors.push(`[starsea] #${isl['编号']} ${isl['名称']}: unknown 生物 "${nm}"`);
    }
  }
}
if (emptyIslets > 0) {
  warnings.push(`[starsea] ${emptyIslets} islet(s) have empty 特产 and 生物`);
}

// 7. Strict zero-emoji check across data/*.json and web/* (code/markup/styles)
for (const f of readdirSync(dataDir)) {
  if (!f.endsWith('.json') || f.startsWith('.')) continue;
  const txt = readFileSync(join(dataDir, f), 'utf8');
  if (EMOJI_RE.test(txt)) errors.push(`[emoji] Found emoji character in data/${f}`);
}
for (const f of readdirSync(webDir)) {
  if (!/\.(js|html|css|webmanifest|svg)$/.test(f)) continue;
  const txt = readFileSync(join(webDir, f), 'utf8');
  if (EMOJI_RE.test(txt)) errors.push(`[emoji] Found emoji character in web/${f}`);
}

// Summary warnings for key missing fields
const missingPriceSummary = PRICED_CATS.map((cat) => {
  const n = (docs[cat]?.items || []).filter((it: any) => it['售价'] == null || String(it['售价']).trim() === '').length;
  return n > 0 ? `${cat}=${n}` : '';
}).filter(Boolean);
// 8. Validate data/events.json (ISO dates, start < end, item references)
const eventsDoc = loadJson('events.json');
if (eventsDoc) {
  const evList: any[] = Array.isArray(eventsDoc.events) ? eventsDoc.events : [];
  const seenEvIds = new Set<string>();
  const nameByCat = new Map<string, Set<string>>();
  for (const cat of PRIMARY_CATS) {
    nameByCat.set(cat, new Set((docs[cat]?.items || []).map((it: any) => String(it['名称'] ?? ''))));
  }
  for (const ev of evList) {
    if (!ev?.id || !ev?.name) {
      errors.push(`[events] event missing id or name: ${JSON.stringify(ev).slice(0, 80)}`);
      continue;
    }
    if (seenEvIds.has(ev.id)) errors.push(`[events] duplicate event id: ${ev.id}`);
    seenEvIds.add(ev.id);
    const s = Date.parse(ev.start);
    const e = Date.parse(ev.end);
    if (!Number.isFinite(s) || !Number.isFinite(e) || s >= e) {
      errors.push(`[events] ${ev.id}: invalid start/end range (${ev.start} .. ${ev.end})`);
    }
    for (const ph of ev.phases || []) {
      const ps = Date.parse(ph.start);
      const pe = Date.parse(ph.end);
      if (!Number.isFinite(ps) || !Number.isFinite(pe) || ps >= pe) {
        errors.push(`[events] ${ev.id} phase "${ph.name}": invalid start/end range (${ph.start} .. ${ph.end})`);
      }
    }
    for (const ref of ev.items || []) {
      const set = nameByCat.get(ref.category);
      if (!set) {
        errors.push(`[events] ${ev.id}: invalid item category "${ref.category}" for "${ref.name}"`);
      } else if (!set.has(ref.name)) {
        errors.push(`[events] ${ev.id}: referenced item not found: ${ref.category}/${ref.name}`);
      }
    }
  }
}

if (missingPriceSummary.length) {
  warnings.push(`[prices] missing/null 售价: ${missingPriceSummary.join(', ')}`);
}

const partialNeighbors = (docs.neighbors?.items || [])
  .filter((nb: any) => !nb['介绍'] || !nb['喜爱'])
  .map((nb: any) => nb['名称']);
if (partialNeighbors.length) {
  warnings.push(`[neighbors] incomplete profile: ${partialNeighbors.join(', ')}`);
}

console.log(`=== Glade Index Data Validation ===`);
console.log(`Errors:   ${errors.length}`);
console.log(`Warnings: ${warnings.length}`);
if (errors.length) {
  console.error('\nERRORS:');
  for (const e of errors) console.error(`  - ${e}`);
}
if (warnings.length) {
  console.warn('\nWARNINGS:');
  for (const w of warnings) console.warn(`  - ${w}`);
}
process.exit(errors.length ? 1 : 0);
