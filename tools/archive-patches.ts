/**
 * 《谷地档案》已审玩家共建补丁一键沉淀落盘脚本（将 D1 / SQLite 中 status='approved' 补丁写入 data/*.json）
 *
 * 用法 1（本地 / 223-bot SQLite 归档）：
 *   bun run tools/archive-patches.ts
 *
 * 用法 2（从小黄云线上 Cloudflare D1 拉取并归档回本地 Git 仓库）：
 *   bun run tools/archive-patches.ts --remote https://你的域名 --token 你的ADMIN_TOKEN
 *
 * 说明：归档后记录状态转为 'archived'，玩家的「✦ 档案协力」词条署名与「星辉荣誉榜」积分永久保留，
 *       同时实时增量补丁体积归零。
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { Database } from 'bun:sqlite';
import type { SubmissionRow } from '../functions/_shared/contrib-core';

const root = join(import.meta.dir, '..');
const dataDir = join(root, 'data');

const args = process.argv.slice(2);
const getArg = (flag: string) => {
  const i = args.indexOf(flag);
  return i >= 0 && args[i + 1] ? args[i + 1] : '';
};
const remoteOrigin = getArg('--remote').replace(/\/+$/, '');
const remoteToken = getArg('--token') || process.env.ADMIN_TOKEN || '';

async function loadApprovedPatches(): Promise<{
  patches: SubmissionRow[];
  markArchived: (ids: number[]) => Promise<void>;
}> {
  if (remoteOrigin) {
    if (!remoteToken) throw new Error('使用 --remote 时请提供 --token <ADMIN_TOKEN>');
    const r = await fetch(`${remoteOrigin}/api/contrib/admin/export`, {
      headers: { authorization: `Bearer ${remoteToken}` },
    });
    const j = (await r.json()) as { ok?: boolean; patches?: SubmissionRow[]; error?: string };
    if (!r.ok || !j.ok) throw new Error(`拉取远程补丁失败: ${j.error || r.status}`);
    return {
      patches: j.patches || [],
      async markArchived(ids: number[]) {
        if (!ids.length) return;
        await fetch(`${remoteOrigin}/api/contrib/admin/mark-archived`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${remoteToken}`,
          },
          body: JSON.stringify({ ids }),
        });
      },
    };
  }

  const dbPath = join(dataDir, '.contrib.sqlite');
  if (!existsSync(dbPath)) return { patches: [], async markArchived() {} };
  const db = new Database(dbPath);
  const patches = db
    .query(`SELECT * FROM contrib_submissions WHERE status = 'approved' ORDER BY id ASC`)
    .all() as SubmissionRow[];
  return {
    patches,
    async markArchived(ids: number[]) {
      if (!ids.length) return;
      const ph = ids.map(() => '?').join(',');
      db.query(`UPDATE contrib_submissions SET status = 'archived' WHERE id IN (${ph})`).run(...ids);
      db.close();
    },
  };
}

// 建立全物品名称 -> icon 速查表（供星屿新增特产/生物自动匹配本地 WebP 图标）
function buildIconLookup(): Map<string, string> {
  const map = new Map<string, string>();
  for (const cat of ['plants', 'creatures', 'foods', 'materials', 'furniture', 'clothes']) {
    const p = join(dataDir, `${cat}.json`);
    if (!existsSync(p)) continue;
    const j = JSON.parse(readFileSync(p, 'utf8'));
    for (const it of j.items || []) {
      if (it['名称'] && it.icon && !map.has(it['名称'])) {
        map.set(String(it['名称']), String(it.icon));
      }
    }
  }
  return map;
}

const { patches, markArchived } = await loadApprovedPatches();
if (!patches.length) {
  console.log('暂无待归档的已审补丁（status = approved 为空）。');
  process.exit(0);
}

const iconMap = buildIconLookup();
const touchedFiles = new Map<string, any>();
const loadJson = (file: string) => {
  if (!touchedFiles.has(file)) {
    touchedFiles.set(file, JSON.parse(readFileSync(join(dataDir, file), 'utf8')));
  }
  return touchedFiles.get(file);
};

const appliedIds: number[] = [];

for (const p of patches) {
  if (p.kind === 'starsea_prod' || p.kind === 'starsea_creature') {
    const ss = loadJson('starsea.json');
    const isl = (ss.islets || []).find((x: any) => String(x['编号']) === String(p.target_key));
    if (!isl) continue;
    const arrKey = p.kind === 'starsea_prod' ? '特产' : '生物';
    if (!Array.isArray(isl[arrKey])) isl[arrKey] = [];
    const names = p.new_value.split(/[、,，]/).map((s) => s.trim()).filter(Boolean);
    for (const nm of names) {
      if (!isl[arrKey].some((x: any) => x['名称'] === nm)) {
        isl[arrKey].push({ 名称: nm, icon: iconMap.get(nm) || '' });
      }
    }
    appliedIds.push(p.id);
    continue;
  }

  const file = `${p.category}.json`;
  if (!existsSync(join(dataDir, file))) continue;
  const doc = loadJson(file);
  const item = (doc.items || []).find((x: any) => String(x['名称']) === String(p.target_key));
  if (!item) continue;

  if (p.kind === 'hybrid_combo' || (p.category === 'plants' && p.field_name === '杂交组合')) {
    const existing = String(item['杂交组合'] || '')
      .split(/[;；\n]/)
      .map((s) => s.trim())
      .filter(Boolean);
    const additions = p.new_value
      .split(/[;；\n]/)
      .map((s) => s.trim())
      .filter(Boolean);
    for (const add of additions) {
      if (!existing.includes(add)) existing.push(add);
    }
    item['杂交组合'] = existing.join('；');
    appliedIds.push(p.id);
    continue;
  }

  item[p.field_name] = p.new_value;
  appliedIds.push(p.id);
}

for (const [file, doc] of touchedFiles.entries()) {
  writeFileSync(join(dataDir, file), JSON.stringify(doc, null, 2) + '\n', 'utf8');
  console.log(`✓ 已合并写入 data/${file}`);
}

if (appliedIds.length) {
  const idxPath = join(dataDir, 'index.json');
  if (existsSync(idxPath)) {
    const idxDoc = JSON.parse(readFileSync(idxPath, 'utf8'));
    if (idxDoc.meta) idxDoc.meta.updated = new Date().toISOString();
    writeFileSync(idxPath, JSON.stringify(idxDoc, null, 2) + '\n', 'utf8');
  }
  await markArchived(appliedIds);
  console.log(`✓ 共归档 ${appliedIds.length} 条玩家共建补丁（玩家协力署名与星辉积分已永久保留）。`);
}
