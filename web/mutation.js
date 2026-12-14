/**
 * 《谷地档案 · GLADE INDEX》花圃沙盘 · 作物变异与梦幻/焕彩果王培育实验室 (mutation.js)
 * 基于《星布谷地》V1.0 实测农耕机制与 data/plants.json 全部 17 种作物 × 9 形态 (153 条真实档案) 构建：
 * - 农田排布八邻域沙盘：丰硕 (2×3/3×3同种) / 奇异 (异种交替) / 梦幻果王 (Lv.6 丰硕+奇异未采摘移栽催化) / 焕彩果王 (Lv.12 四色闪耀)
 * - 9 形态全谱系图鉴联动：实时同步「印 已收录」印章与详情卡互跳
 * - 堆肥箱 50 份发酵模拟器 (优品肥/丰收肥/速生肥权重与神秘料理/枯萎作物配比) + 大力播洒料理速查
 * - 90+9 格全星球产能、16×16 四区块十字交界防负载超限图解 & 农耕 Lv.1-12 囤果秒升打卡表
 */
(() => {
  'use strict';

  const MUT_STORE_KEY = 'glade.mutation.v1';

  const gi = (name, size = 15, cls = '') => window.GladeIcons?.svg(name, size, cls) || '';
  const giArt = (name, size = 38, cls = '') => window.GladeIcons?.art(name, size, cls) || '';

  const COMP_ITEMS = [
    { key: 'mystery', name: '神秘料理（失败产物）', refFood: '神秘的菜', fallbackIcon: 'cooking-pot', desc: '每份同时 +5% 产量/活力/熟度，别吃别卖', yieldW: 5, vigorW: 5, matW: 5, bagVal: 2.2, max: 20 },
    { key: 'wither', name: '枯萎作物（3茬采尽）', refPlant: '瘦小卷心菜', fallbackIcon: 'flower-wilt', desc: '仅需 17 株即可直接填满 40 袋产出上限', yieldW: 2.5, vigorW: 4.5, matW: 1.0, bagVal: 2.4, max: 30 },
    { key: 'crops', name: '农作物 / 水果 / 料理', refPlant: '辣椒', fallbackIcon: 'carrot', desc: '主推「活力条 Vigor」→ 果王核心【优品肥】', yieldW: 0.6, vigorW: 3.6, matW: 0.2, bagVal: 0.9, max: 50 },
    { key: 'wood', name: '碎木 / 杂草植物', refMat: '碎木', fallbackIcon: 'log', desc: '主推「产量条 Yield」→【丰收肥】(31碎木≈30袋)', yieldW: 3.4, vigorW: 0.3, matW: 0.2, bagVal: 0.98, max: 50 },
    { key: 'rareBug', name: '紫色高稀鱼类 / 昆虫', refCreRank: 4, fallbackIcon: 'butterfly', desc: '强力拉升「熟度条」→ 压制稀释拿【速生肥】', yieldW: 0.4, vigorW: 0.4, matW: 4.8, bagVal: 1.5, max: 35 },
    { key: 'shell', name: '碎贝壳 / 珊瑚枝 / 普虫', refMat: '碎贝壳', fallbackIcon: 'shell', desc: '沙滩免费熟度料，低稀有度易被丰收肥保底稀释', yieldW: 1.6, vigorW: 0.3, matW: 1.9, bagVal: 0.85, max: 50 },
  ];

  const LV_MILESTONES = [
    { lv: 'Lv.1', icon: 'sprout', title: '解锁【丰硕】与【奇异】肥沃土壤技术', sub: '前置：露卡树升至 Lv.2 并在手机农耕 App 点升级（未领奖励前无法种出变异）' },
    { lv: 'Lv.2', icon: 'flask', title: '解锁【堆肥箱】与【丰收肥】+ 格连进货小麦/番茄', sub: '考核：累计收获 20 株作物（种 20 格 1 天水稻次日即可秒过）' },
    { lv: 'Lv.3 & 5', icon: 'leaf', title: '逐步解锁【优品肥】与【速生肥】进阶发酵配方', sub: '完成云果《成为优秀肥料》任务线可免费获赠三种试用肥' },
    { lv: 'Lv.4/5/8/11', icon: 'warning', title: '囤果秒升节点：要求采摘【丰硕】或【奇异】作物', sub: '升级前溢出的采摘不计入下一级！平时多余的丰硕/奇异用铲子挖进背包囤好，卡级时种下现摘秒过' },
    { lv: 'Lv.6', icon: 'crown', title: '核心质变：正式解锁【梦幻果王】培育能力', sub: '未达 Lv.6 前摆出丰硕+奇异也不会出果王；解锁后立即启用 2×3 双翼倍增阵' },
    { lv: 'Lv.12 满级', icon: 'shooting-star', title: '终极考核：采摘梦幻果王 → 解锁 4 色【焕彩果王】', sub: '满级后同一果王阵有几率爆出春翠/晴蓝/芝粉/青云/紫霓等 4 款高价焕彩果王（最高 540 碎钱）' },
  ];

  const mut = {
    ready: false,
    groups: new Map(), // groupName -> CropGroup
    groupNames: [],
    buffDishes: [],
    compIcons: {},
    farmingLv: 6,
    rightTab: 'lineage', // 'lineage' | 'composter' | 'planner'
    preset: 'dc2x3',
    rows: 2,
    cols: 3,
    cropA: '辣椒',
    cropB: '水稻',
    brush: 'seedA',
    board: [],
    dayCount: 0,
    kingHits: 0,
    logs: [],
    comp: { mystery: 3, wither: 10, crops: 35, wood: 0, rareBug: 0, shell: 0 },
    compPreset: 'vigor',
    plotCap: 90,
    yunguoGarden: true,
    planUnit: '2x3',
    checkedLvs: { 'Lv.1': true, 'Lv.2': true },
  };

  const app = () => window.GladeApp;

  function loadSaved() {
    try {
      const raw = JSON.parse(localStorage.getItem(MUT_STORE_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        if ([1, 2, 4, 6, 12].includes(Number(raw.farmingLv))) mut.farmingLv = Number(raw.farmingLv);
        if (typeof raw.cropA === 'string' && raw.cropA) mut.cropA = raw.cropA;
        if (typeof raw.cropB === 'string' && raw.cropB) mut.cropB = raw.cropB;
        if (typeof raw.plotCap === 'number') mut.plotCap = Math.min(90, Math.max(12, raw.plotCap));
        if (typeof raw.yunguoGarden === 'boolean') mut.yunguoGarden = raw.yunguoGarden;
        if (raw.checkedLvs && typeof raw.checkedLvs === 'object') mut.checkedLvs = { ...raw.checkedLvs };
      }
    } catch { /* ignore */ }
  }

  function saveState() {
    try {
      localStorage.setItem(MUT_STORE_KEY, JSON.stringify({
        farmingLv: mut.farmingLv,
        cropA: mut.cropA,
        cropB: mut.cropB,
        plotCap: mut.plotCap,
        yunguoGarden: mut.yunguoGarden,
        checkedLvs: mut.checkedLvs,
      }));
    } catch { /* ignore */ }
  }

  async function ensureCropData() {
    if (mut.ready) return;
    const A = app();
    if (!A) return;
    const [plants, foods, mats, creatures] = await Promise.all([
      A.loadCat('plants'),
      A.loadCat('foods'),
      A.loadCat('materials'),
      A.loadCat('creatures'),
    ]);

    const crops = plants.filter((p) => p['类别'] === '作物');
    const byG = new Map();
    for (const c of crops) {
      const g = c['分组'] || c['名称'];
      if (!byG.has(g)) byG.set(g, []);
      byG.get(g).push({ ...c, _cat: 'plants' });
    }

    // 排序：1天速熟主力优先，其次2天多茬作物
    const parsedGroups = [];
    for (const [g, arr] of byG.entries()) {
      const normal = arr.find((x) => x['果实类型'] === '普通') || arr[0];
      const stunted = arr.find((x) => x['果实类型'] === '瘦小') || null;
      const plump = arr.find((x) => x['果实类型'] === '丰硕') || null;
      const strange = arr.find((x) => x['果实类型'] === '奇异') || null;
      const dreamcrown = arr.find((x) => x['果实类型'] === '梦幻果王') || null;
      const radiants = arr
        .filter((x) => x['果实类型'] === '焕彩果王')
        .sort((a, b) => (A.num(a['售价']) || 0) - (A.num(b['售价']) || 0));
      const dMatch = /([\d.]+)\s*天/.exec(String(normal['成熟周期'] || ''));
      const days = dMatch ? Math.max(1, parseFloat(dMatch[1])) : 1;
      const harvests = Math.max(1, A.num(normal['收获茬数']) || 1);
      const maxRadiantPrice = radiants.length ? Math.max(...radiants.map((r) => A.num(r['售价']) || 0)) : 0;

      parsedGroups.push({
        group: g,
        type: normal['类型'] || '作物',
        origin: normal['产地'] || '谷地',
        days,
        harvests,
        normal,
        stunted,
        plump,
        strange,
        dreamcrown,
        radiants,
        maxRadiantPrice,
        all: [normal, plump, strange, dreamcrown, ...radiants, stunted].filter(Boolean),
      });
    }

    parsedGroups.sort((a, b) => a.days - b.days || a.group.localeCompare(b.group, 'zh'));
    mut.groups.clear();
    for (const pg of parsedGroups) mut.groups.set(pg.group, pg);
    mut.groupNames = parsedGroups.map((x) => x.group);

    if (!mut.groups.has(mut.cropA)) mut.cropA = mut.groups.has('辣椒') ? '辣椒' : mut.groupNames[0];
    if (!mut.groups.has(mut.cropB) || mut.cropB === mut.cropA) {
      mut.cropB = mut.groupNames.find((n) => n !== mut.cropA) || mut.groupNames[0];
    }

    // 整理大力播洒料理
    mut.buffDishes = foods
      .filter((f) => String(f['食用效果'] || '').includes('大力播洒'))
      .sort((a, b) => String(b['食用效果']).localeCompare(String(a['食用效果']), 'zh') || (A.num(b['体力恢复']) || 0) - (A.num(a['体力恢复']) || 0));

    // 整理堆肥箱代表图标
    const purpleCre = creatures.find((c) => (A.num(c['稀有度']) || 0) >= 4 && c.icon);
    for (const ci of COMP_ITEMS) {
      let hit = null;
      if (ci.refFood) hit = foods.find((x) => x['名称'] === ci.refFood);
      else if (ci.refPlant) hit = plants.find((x) => x['名称'] === ci.refPlant);
      else if (ci.refMat) hit = mats.find((x) => x['名称'] === ci.refMat);
      else if (ci.refCreRank) hit = purpleCre;
      mut.compIcons[ci.key] = hit?.icon || '';
    }

    mut.ready = true;
    if (!mut.board.length) applyMutPreset(mut.preset, true);
  }

  function makeCell(kind, fert, variantItem) {
    return { kind: kind || 'empty', fert: fert || '', variantName: variantItem ? variantItem['名称'] : '' };
  }

  function applyMutPreset(preset, skipRender) {
    mut.preset = preset;
    mut.dayCount = 0;
    mut.kingHits = 0;
    if (preset === 'plump2x3') {
      mut.rows = 2; mut.cols = 3;
      mut.board = Array.from({ length: 6 }, () => makeCell('seedA', 'Q'));
      mut.logs = [{ ico: 'sparkle', txt: `已载入「2×3 丰硕连片阵」：6 格同种【${mut.cropA}】紧密相连并施优品肥，专用于高效刷取丰硕母株。` }];
    } else if (preset === 'strange3x3') {
      mut.rows = 3; mut.cols = 3;
      mut.board = Array.from({ length: 9 }, (_, i) => makeCell(i % 2 === 0 ? 'seedA' : 'seedB', i % 2 === 0 ? 'Q' : ''));
      mut.logs = [{ ico: 'crystal', txt: `已载入「3×3 奇异棋盘混种阵」：【${mut.cropA}】与【${mut.cropB}】交替毗邻，诱导产出奇异母株。` }];
    } else if (preset === 'dc2x2') {
      mut.rows = 2; mut.cols = 2;
      mut.board = [
        makeCell('plumpA', ''), makeCell('strangeA', ''),
        makeCell('seedA', 'Q'), makeCell('seedA', 'Q'),
      ];
      mut.logs = [{ ico: 'crown', txt: `已载入「2×2 果王省地阵」：上方移栽未采摘的丰硕+奇异【${mut.cropA}】母株，下方 2 格新苗每日冲击果王。` }];
    } else if (preset === 'dc3x3') {
      mut.rows = 3; mut.cols = 3;
      mut.board = [
        makeCell('seedA', 'Q'), makeCell('seedA', 'Q'), makeCell('seedA', 'Q'),
        makeCell('seedA', 'Q'), makeCell('plumpA', ''), makeCell('seedA', 'Q'),
        makeCell('seedA', 'Q'), makeCell('strangeA', ''), makeCell('seedA', 'Q'),
      ];
      mut.logs = [{ ico: 'shooting-star', txt: '已载入「3×3 核心环绕冲刺阵」：7 格新苗环绕双母株，其中 4 格同时紧贴丰硕+奇异冲击果王，其余 3 格顺带刷丰硕！' }];
    } else {
      mut.preset = 'dc2x3';
      mut.rows = 2; mut.cols = 3;
      mut.board = [
        makeCell('seedA', 'Q'), makeCell('plumpA', ''), makeCell('seedA', 'Q'),
        makeCell('seedA', 'Q'), makeCell('strangeA', ''), makeCell('seedA', 'Q'),
      ];
      mut.logs = [{ ico: 'crown', txt: `已载入「2×3 双翼倍增主力阵」：中央未采摘的丰硕+奇异母株同时辐射左右 4 格【${mut.cropA}】新苗，单轮 ×2 倍果王判定且零废格！` }];
    }
    if (!skipRender) renderCropWorkbench();
  }

  function getNeighbors(idx) {
    const r0 = Math.floor(idx / mut.cols);
    const c0 = idx % mut.cols;
    const out = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r0 + dr, nc = c0 + dc;
        if (nr >= 0 && nr < mut.rows && nc >= 0 && nc < mut.cols) {
          out.push(mut.board[nr * mut.cols + nc]);
        }
      }
    }
    return out;
  }

  const isSpeciesA = (kind) => ['seedA', 'plumpA', 'strangeA', 'normalA', 'kingA', 'radiantA'].includes(kind);

  function analyzeTile(idx) {
    const cell = mut.board[idx];
    const gA = mut.groups.get(mut.cropA);
    const nbs = getNeighbors(idx);
    const lv = mut.farmingLv;

    const res = {
      dcChance: 0,
      plumpChance: 0,
      strangeChance: 0,
      tag: '',
      cls: '',
      wastedFast: cell.fert === 'F' && (gA?.days || 1) <= 1 && isSpeciesA(cell.kind),
      wastedOnCatalyst: !!cell.fert && (cell.kind === 'plumpA' || cell.kind === 'strangeA'),
    };

    if (cell.kind !== 'seedA' && cell.kind !== 'seedB') return res;
    const fertBonus = cell.fert === 'Q' ? 1.45 : 1.0;

    if (cell.kind === 'seedA') {
      const hasPlumpA = nbs.some((n) => n.kind === 'plumpA');
      const hasStrangeA = nbs.some((n) => n.kind === 'strangeA');
      const sameCount = nbs.filter((n) => isSpeciesA(n.kind)).length;
      const diffCount = nbs.filter((n) => n.kind === 'seedB' || n.kind === 'normalB').length;

      if (hasPlumpA && hasStrangeA && lv >= 6) {
        res.dcChance = Math.min(0.32, +(0.15 * fertBonus).toFixed(2));
        res.cls = 'dc-ready';
        res.tagIco = lv >= 12 ? 'shooting-star' : 'crown';
        res.tag = `${lv >= 12 ? '焕彩/果王' : '果王池'} ${Math.round(res.dcChance * 100)}%`;
      }
      if (lv >= 1 && diffCount >= 1) {
        res.strangeChance = Math.min(0.45, +((0.14 + diffCount * 0.05) * fertBonus).toFixed(2));
        if (!res.cls) {
          res.cls = 'strange-pool';
          res.tagIco = 'crystal';
          res.tag = `奇异池 ${Math.round(res.strangeChance * 100)}%`;
        }
      }
      if (lv >= 1 && sameCount >= 2) {
        res.plumpChance = Math.min(0.48, +((0.12 + sameCount * 0.04) * fertBonus).toFixed(2));
        if (!res.cls) {
          res.cls = 'plump-pool';
          res.tagIco = 'sparkle';
          res.tag = `丰硕池 ${Math.round(res.plumpChance * 100)}%`;
        }
      }
    } else {
      const diffCount = nbs.filter((n) => isSpeciesA(n.kind)).length;
      if (lv >= 1 && diffCount >= 1) {
        res.strangeChance = Math.min(0.38, +((0.12 + diffCount * 0.04) * fertBonus).toFixed(2));
        res.cls = 'strange-pool';
        res.tagIco = 'crystal';
        res.tag = `伴生奇异 ${Math.round(res.strangeChance * 100)}%`;
      }
    }
    return res;
  }

  function simulateDayReset() {
    const A = app();
    const gA = mut.groups.get(mut.cropA);
    const gB = mut.groups.get(mut.cropB);
    if (!A || !gA || !gB) return;

    const growing = mut.board.filter((c) => c.kind === 'seedA' || c.kind === 'seedB');
    if (!growing.length) {
      A.showToast('田里暂无生长中的新苗，请点「仅收普通株并原地补苗」或种下新苗', 3200, 'refresh');
      return;
    }

    mut.dayCount += gA.days;
    const snap = mut.board.map((_, i) => analyzeTile(i));
    const hits = [];

    mut.board.forEach((cell, idx) => {
      if (cell.kind !== 'seedA' && cell.kind !== 'seedB') return;
      const an = snap[idx];
      const r = Math.random();
      if (cell.kind === 'seedA') {
        if (an.dcChance > 0 && r < an.dcChance) {
          const canRadiant = mut.farmingLv >= 12 && gA.radiants.length > 0 && Math.random() < 0.32;
          if (canRadiant) {
            const pick = gA.radiants[Math.floor(Math.random() * gA.radiants.length)];
            cell.kind = 'radiantA';
            cell.variantName = pick['名称'];
            mut.kingHits++;
            hits.push(`[焕彩] ${pick['名称']}(${pick['售价']}碎钱)`);
          } else {
            cell.kind = 'kingA';
            cell.variantName = gA.dreamcrown?.['名称'] || `梦幻果王${gA.group}`;
            mut.kingHits++;
            hits.push(`[果王] ${cell.variantName}(${gA.dreamcrown?.['售价'] || 150}碎钱)`);
          }
        } else if (an.strangeChance > 0 && r < an.dcChance + an.strangeChance) {
          cell.kind = 'strangeA';
          cell.variantName = gA.strange?.['名称'] || `奇异${gA.group}`;
          hits.push(cell.variantName);
        } else if (an.plumpChance > 0 && r < an.dcChance + an.strangeChance + an.plumpChance) {
          cell.kind = 'plumpA';
          cell.variantName = gA.plump?.['名称'] || `丰硕${gA.group}`;
          hits.push(cell.variantName);
        } else {
          cell.kind = 'normalA';
          cell.variantName = gA.normal?.['名称'] || gA.group;
        }
      } else {
        cell.kind = 'normalB';
        cell.variantName = gB.normal?.['名称'] || gB.group;
        if (an.strangeChance > 0 && r < an.strangeChance) {
          hits.push(gB.strange?.['名称'] || `奇异${gB.group}`);
        }
      }
      cell.fert = '';
    });

    const logEntry = hits.length
      ? { ico: 'confetti', txt: `第 ${mut.dayCount} 天 06:00 成熟结算：成功收获 【${hits.join('、')}】！` }
      : { ico: 'cloud-sun', txt: `第 ${mut.dayCount} 天 06:00 成熟结算：新苗均长成普通${gA.group}。点「仅收普通株并补苗」保留母株继续冲刺！` };
    mut.logs.unshift(logEntry);
    A.showToast(hits.length ? `爆出 ${hits[0]}！` : '本轮未出果王，点「仅收普通株并补苗」继续循环', 3200, hits.length ? 'confetti' : 'refresh');
    renderCropWorkbench();
  }

  function replantNormalsOnly() {
    const A = app();
    let count = 0;
    mut.board.forEach((cell) => {
      if (cell.kind === 'normalA') {
        cell.kind = 'seedA';
        cell.fert = 'Q';
        cell.variantName = '';
        count++;
      } else if (cell.kind === 'normalB') {
        cell.kind = 'seedB';
        cell.fert = '';
        cell.variantName = '';
        count++;
      }
    });
    if (!count) {
      A?.showToast('当前田里没有可收割的普通成熟植株', 3000, 'lightbulb');
      return;
    }
    mut.logs.unshift({ ico: 'refresh', txt: `已仅收割 ${count} 株未变异普通作物（完整保留丰硕/奇异母株不动），并原地播撒新种子 + 优品肥！` });
    A?.showToast(`已原地补苗 ${count} 格并施优品肥`, 3000, 'refresh');
    renderCropWorkbench();
  }

  // ==================== 渲染花圃沙盘「作物变异培育」主工作台 ====================
  function renderTileVisual(cell, gA, gB) {
    const A = app();
    if (cell.kind === 'empty') {
      return { item: null, label: '空土坑', lock: '', subCls: 'empty' };
    }
    if (cell.kind === 'seedA') {
      return { item: gA.normal, label: `${gA.group}新苗`, lock: '生长中', subCls: 'is-seed' };
    }
    if (cell.kind === 'seedB') {
      return { item: gB.normal, label: `${gB.group}伴生苗`, lock: '混种苗', subCls: 'is-seed' };
    }
    if (cell.kind === 'plumpA') {
      return { item: gA.plump || gA.normal, label: gA.plump?.['名称'] || `丰硕${gA.group}`, lock: '母株勿摘', subCls: 'is-cat-plump' };
    }
    if (cell.kind === 'strangeA') {
      return { item: gA.strange || gA.normal, label: gA.strange?.['名称'] || `奇异${gA.group}`, lock: '母株勿摘', subCls: 'is-cat-strange' };
    }
    if (cell.kind === 'normalA') {
      return { item: gA.normal, label: `${gA.group}(熟)`, lock: '可收割重种', subCls: 'is-ripe' };
    }
    if (cell.kind === 'normalB') {
      return { item: gB.normal, label: `${gB.group}(熟)`, lock: '可收割重种', subCls: 'is-ripe' };
    }
    if (cell.kind === 'kingA') {
      const it = gA.dreamcrown || gA.normal;
      return { item: it, label: it['名称'], lockIco: 'crown', lock: '梦幻果王!', subCls: 'is-king' };
    }
    if (cell.kind === 'radiantA') {
      const it = gA.radiants.find((r) => r['名称'] === cell.variantName) || gA.radiants[gA.radiants.length - 1] || gA.dreamcrown || gA.normal;
      return { item: it, label: it['名称'], lockIco: 'shooting-star', lock: '焕彩果王!', subCls: 'is-radiant' };
    }
    return { item: null, label: A.esc(cell.kind), lock: '', subCls: '' };
  }

  function renderRightPaneHTML(gA) {
    const A = app();
    if (mut.rightTab === 'lineage') {
      const gotCount = gA.all.filter((it) => A.isCollected(it)).length;
      const renderVarCard = (it, tierTag, howHint, cls = '') => {
        if (!it) return '';
        const stamped = A.isCollected(it);
        const p = A.num(it['售价']) || 0;
        return `<div class="mut-var-card ${cls} ${stamped ? 'stamped' : ''}">
          <div class="mvc-ic" data-mut-jump="${A.esc(it['名称'])}">${A.icon(it)}</div>
          <div class="mvc-body" data-mut-jump="${A.esc(it['名称'])}">
            <div class="mvc-top">
              <b>${A.esc(it['名称'])}</b>
              <span class="mvc-tier">${tierTag}</span>
            </div>
            <div class="mvc-sub">${howHint}</div>
            <div class="mvc-price">图鉴底价 <b>${p}</b> 碎钱${it['果实类型']?.includes('果王') ? ` · 100%青集溢价更佳` : ''}</div>
          </div>
          <button type="button" class="mvc-stamp ${stamped ? 'on' : ''}" data-mut-stamp="${A.esc(it['名称'])}" title="切换已收录印章">
            ${stamped ? '印 已收' : `${gi('circle-dashed', 12)} 盖章`}
          </button>
        </div>`;
      };

      return `
        <div class="mut-sp-strip" id="mutCropStrip" role="tablist" aria-label="17种作物快速切换">
          ${mut.groupNames.map((gn) => {
            const g = mut.groups.get(gn);
            return `<button type="button" class="sp-pill" data-mut-sp="${A.esc(gn)}" aria-selected="${gn === mut.cropA}">${A.esc(gn)}<small>${g.days}天</small></button>`;
          }).join('')}
        </div>

        <div class="mut-tier-head">
          <span><b>${A.esc(gA.group)}</b> 全变异形态谱系（${gA.days}天成熟 · 可收 ${gA.harvests} 茬 · ${A.esc(gA.origin)}）</span>
          <b>已收录 ${gotCount} / ${gA.all.length}</b>
        </div>

        <div class="mut-var-list">
          ${renderVarCard(gA.normal, `${gi('star-fill', 11)}3 普通基准`, '格连商店 2 碎钱购种 · 按时浇水正常收获', 'normal')}
          ${renderVarCard(gA.plump, `${gi('star-fill', 11)}4 丰硕母株`, '农耕 Lv.1 解锁 · 2×3/3×3 同种连片密植 + 优品肥（留株勿摘作果王催化剂）', 'plump')}
          ${renderVarCard(gA.strange, `${gi('star-fill', 11)}4 奇异母株`, `农耕 Lv.1 解锁 · 与异种作物交替混种 + 优品肥（${gA.harvests > 1 ? '3茬奇异可摘果做菜，留1株作果王母株' : '单茬奇异留株作果王催化剂'}）`, 'strange')}
          ${renderVarCard(gA.dreamcrown, `${gi('star-fill', 11)}5 梦幻果王`, '农耕 Lv.6 解锁 · 铲子/星球建造将未采摘丰硕+奇异紧挨移栽，贴边种同种新苗+优品肥', 'king')}
          ${gA.radiants.map((rad) => renderVarCard(rad, `${gi('star-fill', 11)}5 焕彩果王`, '农耕 Lv.12 满级任务后解锁 · 在梦幻果王阵中极低概率闪耀诞生', 'radiant')).join('')}
          ${renderVarCard(gA.stunted, `${gi('star-fill', 11)}2 瘦小退化`, '避坑项：长期缺水或多茬作物逾期未采摘导致退化', 'stunted')}
        </div>
      `;
    }

    if (mut.rightTab === 'composter') {
      let totalItems = 0;
      for (const it of COMP_ITEMS) totalItems += (mut.comp[it.key] || 0);
      const overWarn = totalItems > 50;
      const effRatio = overWarn ? 50 / totalItems : 1;
      const usedItems = Math.min(50, totalItems);

      let yScore = 0, vScore = 0, mScore = 0, bagRaw = 0;
      for (const it of COMP_ITEMS) {
        const q = (mut.comp[it.key] || 0) * effRatio;
        yScore += q * it.yieldW;
        vScore += q * it.vigorW;
        mScore += q * it.matW;
        bagRaw += q * it.bagVal;
      }
      const sumScore = yScore + vScore + mScore;
      const yPct = sumScore > 0 ? Math.round((yScore / sumScore) * 100) : 0;
      const vPct = sumScore > 0 ? Math.round((vScore / sumScore) * 100) : 0;
      const mPct = sumScore > 0 ? Math.max(0, 100 - yPct - vPct) : 0;
      const bags = usedItems === 0 ? 0 : Math.min(40, Math.max(2, Math.round(bagRaw)));
      const mins = usedItems === 0 ? 0 : Math.round(160 + ((usedItems - 1) / 49) * 480);
      const hh = Math.floor(mins / 60), mm = mins % 60;

      const baseDilute = (mut.comp.shell > 10 && mut.comp.rareBug === 0) ? 0.25 : 0.12;
      const adjY = yPct * (1 + baseDilute) + 8;
      const adjV = vPct;
      const adjM = mPct * (mut.comp.rareBug > 0 ? 1.1 : 0.72);
      const adjSum = Math.max(1, adjY + adjV + adjM);
      const expVigor = Math.round(bags * (adjV / adjSum));
      const expMat = Math.round(bags * (adjM / adjSum));
      const expYield = Math.max(0, bags - expVigor - expMat);

      return `
        <div class="mut-cpreset-bar">
          <button type="button" class="mut-cpill ${mut.compPreset === 'vigor' ? 'active' : ''}" data-mut-cp="vigor">${gi('crown', 14)}<span>果王高浓优品肥</span></button>
          <button type="button" class="mut-cpill ${mut.compPreset === 'fast' ? 'active' : ''}" data-mut-cp="fast">${gi('lightning', 14)}<span>2天作物高紫速生肥</span></button>
          <button type="button" class="mut-cpill ${mut.compPreset === 'wood' ? 'active' : ''}" data-mut-cp="wood">${gi('coins', 14)}<span>31碎木换30袋丰收肥</span></button>
          <button type="button" class="mut-cpill ${mut.compPreset === 'wither' ? 'active' : ''}" data-mut-cp="wither">${gi('flower-wilt', 14)}<span>17枯萎株满40袋</span></button>
        </div>

        <div class="mut-comp-kpis">
          <div class="mut-ckpi">
            <small>投入量 ${overWarn ? '(超50按50折算)' : '(单锅上限50)'}</small>
            <b>${usedItems} / 50 份 → 产 ${bags} / 40 袋</b>
          </div>
          <div class="mut-ckpi">
            <small>发酵耗时：${usedItems ? `${hh}小时${mm}分` : '0分'}</small>
            <b>优品 ${expVigor} · 丰收 ${expYield} · 速生 ${expMat} 袋</b>
          </div>
        </div>

        <div class="mut-bars">
          <div class="mut-bar-row">
            <div class="mbr-lbl"><span>${gi('cooking-pot', 14)} 活力 Vigor → <b>优品肥</b>（丰硕/奇异/果王必用）</span><span>${vPct}%</span></div>
            <div class="mbr-track"><i class="vigor" style="width:${vPct}%"></i></div>
          </div>
          <div class="mut-bar-row">
            <div class="mbr-lbl"><span>${gi('leaf', 14)} 产量 Yield → <b>丰收肥</b>（多倍收成/刷20株任务）</span><span>${yPct}%</span></div>
            <div class="mbr-track"><i class="yield" style="width:${yPct}%"></i></div>
          </div>
          <div class="mut-bar-row">
            <div class="mbr-lbl"><span>${gi('fish', 14)} 熟度 Maturity → <b>速生肥</b>（仅 ≥2天作物有效）</span><span>${mPct}%</span></div>
            <div class="mbr-track"><i class="mat" style="width:${mPct}%"></i></div>
          </div>
        </div>

        ${stateCompWarningHTML(overWarn, mPct)}

        <div class="mut-sliders">
          ${COMP_ITEMS.map((ci) => {
            const v = mut.comp[ci.key] || 0;
            const ic = mut.compIcons[ci.key];
            return `<div class="mut-sl-row">
              <div class="msl-ic">${ic ? `<img src="${A.esc(ic)}" alt="" width="30" height="30" loading="lazy">` : gi(ci.fallbackIcon, 22)}</div>
              <div class="msl-info">
                <b>${A.esc(ci.name)}</b>
                <small>${A.esc(ci.desc)}</small>
              </div>
              <input type="range" min="0" max="${ci.max}" value="${v}" data-mut-slider="${ci.key}">
              <span class="msl-val">${v}</span>
            </div>`;
          }).join('')}
        </div>

        <div class="mut-buff-box">
          <h4>${gi('lightning', 15)} 水壶浇灌翻倍（6格 → 12格）「大力播洒」推荐料理</h4>
          <div class="mut-buff-chips">
            ${mut.buffDishes.slice(0, 8).map((f) => `
              <button type="button" class="mut-bchip" data-mut-food="${A.esc(f['名称'])}" title="点击打开菜谱详情，可一键加入备料车">
                ${f.icon ? `<img src="${A.esc(f.icon)}" alt="" width="20" height="20">` : gi('cooking-pot', 16)}
                <span>${A.esc(f['名称'])}</span>
                <small>${A.esc(String(f['食用效果']).replace('大力播洒 ', ''))}</small>
              </button>
            `).join('')}
          </div>
        </div>
      `;
    }

    // rightTab === 'planner'
    const totalPlots = mut.plotCap + (mut.yunguoGarden ? 9 : 0);
    const unitSize = mut.planUnit === '2x3' ? 6 : mut.planUnit === '2x2' ? 4 : 9;
    const checkPerUnit = mut.planUnit === '2x3' ? 4 : mut.planUnit === '2x2' ? 2 : 7;
    const units = Math.floor(totalPlots / unitSize);
    const activeSeeds = units * checkPerUnit;
    const leftover = totalPlots - units * unitSize;
    const expKings = +(activeSeeds * 0.18).toFixed(1);
    const kingBaseP = A.num(gA.dreamcrown?.['售价']) || 150;

    return `
      <div class="mut-plan-controls">
        <div class="mut-sl-row">
          <div class="msl-info">
            <b>已开垦星球农田格数（上限 90 格）</b>
            <small>未种作物的空坑也占上限，不用时用铲子再点一次铲平</small>
          </div>
          <input type="range" id="mutPlotRange" min="12" max="90" step="2" value="${mut.plotCap}">
          <span class="msl-val">${mut.plotCap}格</span>
        </div>
        <div class="mut-plan-toggles">
          <button type="button" class="mut-cpill ${mut.yunguoGarden ? 'active' : ''}" id="mutYgBtn">
            ${mut.yunguoGarden ? `${gi('check', 13)}<span>已含云果8级好感菜园 (+9格免体力托管)</span>` : '+ 计入云果菜园 (+9格)'}
          </button>
          <select id="mutUnitSel" class="mut-unit-sel">
            <option value="2x3" ${mut.planUnit === '2x3' ? 'selected' : ''}>2×3 双翼主力阵 (6格/组·4格判定)</option>
            <option value="2x2" ${mut.planUnit === '2x2' ? 'selected' : ''}>2×2 省地入门阵 (4格/组·2格判定)</option>
            <option value="3x3" ${mut.planUnit === '3x3' ? 'selected' : ''}>3×3 核心冲刺阵 (9格/组·7格新苗)</option>
          </select>
        </div>
      </div>

      <div class="mut-comp-kpis">
        <div class="mut-ckpi">
          <small>可铺设 ${mut.planUnit} 果王组数</small>
          <b>${units} 组（余 ${leftover} 格 · 共 ${totalPlots} 格）</b>
        </div>
        <div class="mut-ckpi">
          <small>每轮判定 ${activeSeeds} 格${A.esc(gA.group)}新苗</small>
          <b>期望 ~${expKings} 颗果王（底价 ~${Math.round(expKings * kingBaseP)} / 青集翻倍）</b>
        </div>
      </div>

      <div class="mut-chunk-card">
        <div class="mcc-grid">
          <div class="mcc-cell"><span>区块 A (16×16)</span><small>分摊 ~22 格</small></div>
          <div class="mcc-cell"><span>区块 B (16×16)</span><small>分摊 ~23 格</small></div>
          <div class="mcc-cell"><span>区块 C (16×16)</span><small>分摊 ~22 格</small></div>
          <div class="mcc-cell"><span>区块 D (16×16)</span><small>分摊 ~23 格</small></div>
          <div class="mcc-center">${gi('grains', 15)} 90 格大田跨「星球建造绿线十字交点」铺设<br><small>单区块负载上限约 75 格，跨 4 区块永不卡负载上限</small></div>
        </div>
      </div>

      <div class="mut-lv-box">
        <h4>${gi('clipboard', 15)} 农耕 Lv.1〜Lv.12 解锁与「囤变异果秒升」打卡</h4>
        ${LV_MILESTONES.map((m) => {
          const on = !!mut.checkedLvs[m.lv];
          return `<div class="mut-lv-row ${on ? 'done' : ''}" role="checkbox" aria-checked="${on}" tabindex="0" data-mut-lv="${A.esc(m.lv)}">
            <span class="mlv-chk">${on ? gi('check', 12) : ''}</span>
            <span class="mlv-tag">${A.esc(m.lv)}</span>
            <div class="mlv-txt"><b>${gi(m.icon || 'sprout', 14)} ${A.esc(m.title)}</b><small>${A.esc(m.sub)}</small></div>
          </div>`;
        }).join('')}
      </div>
    `;
  }

  function stateCompWarningHTML(overWarn, mPct) {
    if (overWarn) {
      return `<div class="mut-diag warn"><b>${gi('warning', 15)} 投入总数超过单锅 50 份上限</b><span>堆肥箱单次最多放入 50 份材料，已按 50 份比例折算预览。</span></div>`;
    }
    if (mut.comp.shell >= 14 && mut.comp.rareBug === 0 && mPct >= 38) {
      return `<div class="mut-diag warn"><b>${gi('lightbulb', 15)} 稀释预警：低稀有度贝壳/普通虫容易开出一堆丰收肥！</b><span>预览条是随机权重，想稳定拿【速生肥】请混入紫色高稀有度鱼虫。</span></div>`;
    }
    return '';
  }

  function renderCropWorkbench() {
    const A = app();
    const wrap = A?.$('#hybCropWorkbench');
    if (!A || !wrap || !mut.ready) return;

    const gA = mut.groups.get(mut.cropA) || [...mut.groups.values()][0];
    const gB = mut.groups.get(mut.cropB) || [...mut.groups.values()][1] || gA;

    let dcSlots = 0, plumpSlots = 0, strangeSlots = 0;
    let warnFast1D = false, warnCatFert = false;
    const hasPlumpCat = mut.board.some((c) => c.kind === 'plumpA');
    const hasStrangeCat = mut.board.some((c) => c.kind === 'strangeA');
    const missingLv6 = hasPlumpCat && hasStrangeCat && mut.farmingLv < 6;

    const tilesHTML = mut.board.map((cell, idx) => {
      const an = analyzeTile(idx);
      if (an.dcChance > 0) dcSlots++;
      else if (an.strangeChance > 0) strangeSlots++;
      else if (an.plumpChance > 0) plumpSlots++;
      if (an.wastedFast) warnFast1D = true;
      if (an.wastedOnCatalyst) warnCatFert = true;

      const vis = renderTileVisual(cell, gA, gB);
      const fertHTML = cell.fert === 'Q'
        ? '<span class="mt-fert">优品肥</span>'
        : cell.fert === 'F'
          ? '<span class="mt-fert fast">速生肥</span>'
          : '';

      return `<div class="mut-tile ${vis.subCls} ${an.cls}" role="button" tabindex="0" data-mt-idx="${idx}">
        ${vis.lock ? `<span class="mt-lock">${vis.lockIco ? gi(vis.lockIco, 11) : ''}<span>${A.esc(vis.lock)}</span></span>` : ''}
        ${fertHTML}
        <div class="mt-orb">${vis.item ? A.icon(vis.item) : `<span class="mt-hole">${giArt('soil-pit', 38)}</span>`}</div>
        <span class="mt-lbl">${A.esc(vis.label)}</span>
        ${an.tag ? `<span class="mt-rate">${an.tagIco ? gi(an.tagIco, 11) : ''}<span>${A.esc(an.tag)}</span></span>` : ''}
      </div>`;
    }).join('');

    let diagHTML = '';
    if (missingLv6) {
      diagHTML = `<div class="mut-diag warn"><b>${gi('warning', 15)} 农耕技能未达 Lv.6，果王判定尚未解锁！</b><span>田内已摆好丰硕+奇异母株，但上方农耕等级设为 Lv.${mut.farmingLv}。升至 Lv.6 后即可激活金色果王判定格！</span></div>`;
    } else if (warnFast1D) {
      diagHTML = `<div class="mut-diag warn"><b>${gi('warning', 15)} 避坑提醒：${A.esc(gA.group)}是 1 天成熟作物，施【速生肥】完全无效！</b><span>速生肥仅对 ≥2 天作物生效，请改用【优品肥】提升变异与果王概率。</span></div>`;
    } else if (warnCatFert) {
      diagHTML = `<div class="mut-diag warn"><b>${gi('warning', 15)} 避坑提醒：请勿给不采摘的丰硕/奇异母株浇肥料！</b><span>果王判定发生在新苗成熟瞬间，给母株施肥会白白浪费 1 袋肥料（水壶滚轮可切回「仅浇水」）。</span></div>`;
    } else if (dcSlots > 0) {
      const cycleProb = Math.round((1 - Math.pow(1 - 0.22, dcSlots)) * 100);
      diagHTML = `<div class="mut-diag ok"><b>${gi('crown', 15)} 果王催化阵已就绪（共 ${dcSlots} 个金色判定格 · 单轮综合出王率 ~${cycleProb}%）</b><span>切记母株用<b>铲子</b>或<b>星球建造 (免体力)</b> 整株移栽勿采摘；若次日新苗未变异，点「仅收普通株并补苗」循环即可！</span></div>`;
    } else if (plumpSlots > 0 || strangeSlots > 0) {
      diagHTML = `<div class="mut-diag ok"><b>${gi('sprout', 15)} 基础变异池已激活（丰硕格 ${plumpSlots} · 奇异格 ${strangeSlots}）</b><span>种出同品种【丰硕${A.esc(gA.group)}】与【奇异${A.esc(gA.group)}】后不要摘果，用铲子连根挖起拼成 2×3 果王主力阵！</span></div>`;
    } else {
      diagHTML = `<div class="mut-diag"><b>${gi('lightbulb', 15)} 点选上方 5 种预设阵型，或选画笔点击泥土格自由排布</b><span>累计模拟 ${mut.dayCount} 天 · 已爆出果王 ${mut.kingHits} 颗</span></div>`;
    }

    const cropOptions = (selected) => mut.groupNames.map((gn) => {
      const g = mut.groups.get(gn);
      const kp = g.dreamcrown?.['售价'] || '';
      return `<option value="${A.esc(gn)}" ${gn === selected ? 'selected' : ''}>${A.esc(gn)}（${g.days}天${g.harvests}茬 · 果王${kp}${g.maxRadiantPrice ? `/焕彩${g.maxRadiantPrice}` : ''}）</option>`;
    }).join('');

    wrap.innerHTML = `
      <!-- 左栏：农田变异与果王排布沙盘 -->
      <div class="hyb-sandbox-card mut-left-card">
        <div class="mut-lv-bar">
          <span class="mut-lv-lbl">${gi('sprout', 15)} 当前农耕技能：</span>
          <div class="mut-lv-pills" id="mutLvPills">
            ${[[1, 'Lv.1 丰硕/奇异'], [2, 'Lv.2 堆肥箱'], [6, 'Lv.6 梦幻果王'], [12, 'Lv.12 焕彩果王']].map(([v, txt]) =>
              `<button type="button" data-mut-setlv="${v}" aria-pressed="${mut.farmingLv === v}">${txt}</button>`
            ).join('')}
          </div>
        </div>

        <div class="mut-presets" id="mutPresets">
          <button type="button" data-mp="plump2x3" class="${mut.preset === 'plump2x3' ? 'active' : ''}">${gi('sparkle', 14)}<span>丰硕连片 (2×3)</span></button>
          <button type="button" data-mp="strange3x3" class="${mut.preset === 'strange3x3' ? 'active' : ''}">${gi('crystal', 14)}<span>奇异混种 (3×3)</span></button>
          <button type="button" data-mp="dc2x2" class="${mut.preset === 'dc2x2' ? 'active' : ''}">${gi('crown', 14)}<span>果王入门 (2×2)</span></button>
          <button type="button" data-mp="dc2x3" class="${mut.preset === 'dc2x3' ? 'active' : ''}">${gi('crown', 14)}<span>果王主力 (2×3双翼)</span></button>
          <button type="button" data-mp="dc3x3" class="${mut.preset === 'dc3x3' ? 'active' : ''}">${gi('shooting-star', 14)}<span>果王冲刺 (3×3环绕)</span></button>
        </div>

        <div class="mut-crop-picks">
          <label class="mut-cpick">
            <span>目标主作物 A（育丰硕 / 果王）</span>
            <div class="mut-cpick-row">
              ${A.icon(gA.normal)}
              <select id="mutCropASel">${cropOptions(mut.cropA)}</select>
            </div>
          </label>
          <label class="mut-cpick">
            <span>伴生异种作物 B（混种刷奇异）</span>
            <div class="mut-cpick-row">
              ${A.icon(gB.normal)}
              <select id="mutCropBSel">${cropOptions(mut.cropB)}</select>
            </div>
          </label>
        </div>

        <div class="mut-brushes" id="mutBrushes" role="group" aria-label="农田操作画笔">
          ${[
            ['seedA', 'sprout', `种${gA.group}苗`],
            ['seedB', 'leaf', `种${gB.group}苗`],
            ['plumpA', 'sparkle', '移栽丰硕株'],
            ['strangeA', 'crystal', '移栽奇异株'],
            ['fertQ', 'flask', '施优品肥'],
            ['fertF', 'lightning', '施速生肥'],
            ['empty', 'shovel', '铲平空坑'],
          ].map(([k, ico, txt]) => `<button type="button" data-mbrush="${k}" aria-pressed="${mut.brush === k}">${gi(ico, 14)}<span>${A.esc(txt)}</span></button>`).join('')}
        </div>

        <div class="mut-stage">
          <div class="mut-soil-grid" id="mutSoilGrid" style="grid-template-columns:repeat(${mut.cols}, minmax(76px, 114px))">
            ${tilesHTML}
          </div>
          <div class="mut-sim-btns">
            <button type="button" class="mut-btn-gold" id="mutSimDayBtn">${gi('dice', 16)}<span>模拟次日 06:00 成熟结算</span></button>
            <button type="button" class="mut-btn-sub" id="mutReplantBtn">${gi('refresh', 15)}<span>仅收普通株并原地补苗+优品肥</span></button>
            <button type="button" class="mut-btn-sub" id="mutResetBtn">${gi('undo', 15)}<span>还原阵型</span></button>
          </div>
        </div>

        ${diagHTML}

        <div class="mut-log-box">
          ${mut.logs.slice(0, 5).map((l) => {
            const ico = typeof l === 'object' && l.ico ? l.ico : 'sparkle';
            const txt = typeof l === 'object' ? l.txt : String(l);
            return `<div class="mut-log-line">${gi(ico, 14)}<span>${A.esc(txt)}</span></div>`;
          }).join('')}
        </div>
      </div>

      <!-- 右栏：9形态全谱系图鉴 / 堆肥箱配比台 / 90格跨区块与囤果备忘 -->
      <div class="hyb-lineage-card mut-right-card">
        <div class="mut-rtabs" id="mutRightTabs" role="tablist">
          <button type="button" data-mrt="lineage" aria-selected="${mut.rightTab === 'lineage'}">${gi('dna', 15)}<span>全变异谱系 (9形态)</span></button>
          <button type="button" data-mrt="composter" aria-selected="${mut.rightTab === 'composter'}">${gi('flask', 15)}<span>堆肥箱 &amp; 播洒菜</span></button>
          <button type="button" data-mrt="planner" aria-selected="${mut.rightTab === 'planner'}">${gi('ruler', 15)}<span>90格跨区 &amp; 囤果表</span></button>
        </div>
        <div class="mut-rbody" id="mutRightBody">
          ${renderRightPaneHTML(gA)}
        </div>
      </div>
    `;

    bindCropWorkbenchEvents(wrap, gA);
  }

  function bindCropWorkbenchEvents(wrap) {
    const A = app();
    if (!A) return;

    wrap.querySelectorAll('[data-mut-setlv]').forEach((btn) => {
      btn.onclick = () => {
        mut.farmingLv = Number(btn.dataset.mutSetlv) || 6;
        saveState();
        renderCropWorkbench();
      };
    });

    wrap.querySelectorAll('[data-mp]').forEach((btn) => {
      btn.onclick = () => applyMutPreset(btn.dataset.mp);
    });

    const selA = wrap.querySelector('#mutCropASel');
    const selB = wrap.querySelector('#mutCropBSel');
    if (selA) {
      selA.onchange = () => {
        mut.cropA = selA.value;
        if (mut.cropB === mut.cropA) {
          mut.cropB = mut.groupNames.find((n) => n !== mut.cropA) || mut.cropB;
        }
        saveState();
        renderCropWorkbench();
      };
    }
    if (selB) {
      selB.onchange = () => {
        if (selB.value === mut.cropA) {
          A.showToast('混种伴生作物 B 需与主作物不同才能诱导【奇异】变异');
          selB.value = mut.cropB;
          return;
        }
        mut.cropB = selB.value;
        saveState();
        renderCropWorkbench();
      };
    }

    wrap.querySelectorAll('[data-mbrush]').forEach((btn) => {
      btn.onclick = () => {
        mut.brush = btn.dataset.mbrush;
        wrap.querySelectorAll('[data-mbrush]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      };
    });

    const paintAt = (idx) => {
      const cell = mut.board[idx];
      if (!cell) return;
      const b = mut.brush;
      if (b === 'fertQ') {
        if (cell.kind === 'empty') { A.showToast('请先在空坑种下新苗再浇优品肥'); return; }
        cell.fert = cell.fert === 'Q' ? '' : 'Q';
      } else if (b === 'fertF') {
        if (cell.kind === 'empty') { A.showToast('请先在空坑种下新苗再浇速生肥'); return; }
        cell.fert = cell.fert === 'F' ? '' : 'F';
      } else if (b === 'empty') {
        cell.kind = 'empty';
        cell.fert = '';
        cell.variantName = '';
      } else {
        cell.kind = b;
        cell.fert = b === 'seedA' ? 'Q' : '';
        cell.variantName = '';
      }
      renderCropWorkbench();
    };

    wrap.querySelectorAll('[data-mt-idx]').forEach((tile) => {
      tile.onclick = () => paintAt(Number(tile.dataset.mtIdx));
      tile.onkeydown = (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); paintAt(Number(tile.dataset.mtIdx)); }
      };
    });

    const simBtn = wrap.querySelector('#mutSimDayBtn');
    const repBtn = wrap.querySelector('#mutReplantBtn');
    const rstBtn = wrap.querySelector('#mutResetBtn');
    if (simBtn) simBtn.onclick = simulateDayReset;
    if (repBtn) repBtn.onclick = replantNormalsOnly;
    if (rstBtn) rstBtn.onclick = () => applyMutPreset(mut.preset);

    wrap.querySelectorAll('[data-mrt]').forEach((btn) => {
      btn.onclick = () => {
        mut.rightTab = btn.dataset.mrt;
        renderCropWorkbench();
      };
    });

    // 右栏事件绑定
    wrap.querySelectorAll('[data-mut-sp]').forEach((btn) => {
      btn.onclick = () => {
        mut.cropA = btn.dataset.mutSp;
        if (mut.cropB === mut.cropA) {
          mut.cropB = mut.groupNames.find((n) => n !== mut.cropA) || mut.cropB;
        }
        saveState();
        renderCropWorkbench();
      };
    });

    wrap.querySelectorAll('[data-mut-jump]').forEach((el) => {
      el.onclick = () => A.openItemDeepLink('plants', el.dataset.mutJump);
    });

    wrap.querySelectorAll('[data-mut-stamp]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const plants = A.cache.plants || [];
        const hit = plants.find((p) => p['名称'] === btn.dataset.mutStamp);
        if (hit) A.toggleCollected({ ...hit, _cat: 'plants' });
      };
    });

    wrap.querySelectorAll('[data-mut-cp]').forEach((btn) => {
      btn.onclick = () => {
        const p = btn.dataset.mutCp;
        mut.compPreset = p;
        if (p === 'vigor') mut.comp = { mystery: 3, wither: 10, crops: 35, wood: 0, rareBug: 0, shell: 0 };
        else if (p === 'fast') mut.comp = { mystery: 3, wither: 0, crops: 0, wood: 0, rareBug: 28, shell: 15 };
        else if (p === 'wood') mut.comp = { mystery: 0, wither: 0, crops: 0, wood: 31, rareBug: 0, shell: 0 };
        else if (p === 'wither') mut.comp = { mystery: 0, wither: 17, crops: 0, wood: 0, rareBug: 0, shell: 0 };
        renderCropWorkbench();
      };
    });

    wrap.querySelectorAll('[data-mut-slider]').forEach((sl) => {
      sl.oninput = () => {
        mut.compPreset = '';
        mut.comp[sl.dataset.mutSlider] = Number(sl.value) || 0;
        renderCropWorkbench();
      };
    });

    wrap.querySelectorAll('[data-mut-food]').forEach((btn) => {
      btn.onclick = () => A.openItemDeepLink('foods', btn.dataset.mutFood);
    });

    const pRange = wrap.querySelector('#mutPlotRange');
    if (pRange) {
      pRange.oninput = () => {
        mut.plotCap = Number(pRange.value) || 90;
        saveState();
        renderCropWorkbench();
      };
    }
    const ygBtn = wrap.querySelector('#mutYgBtn');
    if (ygBtn) {
      ygBtn.onclick = () => {
        mut.yunguoGarden = !mut.yunguoGarden;
        saveState();
        renderCropWorkbench();
      };
    }
    const uSel = wrap.querySelector('#mutUnitSel');
    if (uSel) {
      uSel.onchange = () => {
        mut.planUnit = uSel.value;
        renderCropWorkbench();
      };
    }

    wrap.querySelectorAll('[data-mut-lv]').forEach((row) => {
      const toggle = () => {
        const k = row.dataset.mutLv;
        mut.checkedLvs[k] = !mut.checkedLvs[k];
        saveState();
        renderCropWorkbench();
      };
      row.onclick = toggle;
      row.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } };
    });
  }

  // ==================== 打开接口 & 图鉴详情抽屉作物变异联动块 ====================
  async function openCropLab(opts = {}) {
    loadSaved();
    await ensureCropData();
    if (opts.crop && mut.groups.has(opts.crop)) {
      mut.cropA = opts.crop;
      if (mut.cropB === mut.cropA) {
        mut.cropB = mut.groupNames.find((n) => n !== mut.cropA) || mut.cropB;
      }
    }
    if (opts.sub && mut.groups.has(opts.sub) && opts.sub !== mut.cropA) {
      mut.cropB = opts.sub;
    }
    if (opts.mp && ['plump2x3', 'strange3x3', 'dc2x2', 'dc2x3', 'dc3x3'].includes(opts.mp)) {
      applyMutPreset(opts.mp, true);
    } else if (!mut.board.length) {
      applyMutPreset(mut.preset, true);
    }
    renderCropWorkbench();
  }

  function cropDetailBlockHTML(it) {
    const A = app();
    if (!A || !it || it._cat !== 'plants' || it['类别'] !== '作物') return '';
    const gName = it['分组'] || it['名称'];
    const plants = A.cache.plants || [];
    const siblings = plants.filter((p) => p['类别'] === '作物' && (p['分组'] || p['名称']) === gName);
    if (!siblings.length) return '';

    const ft = it['果实类型'] || '普通';
    let guideTip = '同种 2×3 连片+优品肥刷【丰硕】，异种交替混种刷【奇异】；农耕 Lv.6 后用铲子将未采摘的丰硕+奇异紧挨移栽，围种新苗冲【梦幻果王】。';
    if (ft === '丰硕') guideTip = '培育方式：农耕 Lv.1 后同种作物 2×3 / 3×3 连片密植并浇优品肥。长出后切勿采摘，用铲子整株挖起作果王母株！';
    else if (ft === '奇异') guideTip = '培育方式：农耕 Lv.1 后与另一品种作物并排/棋盘交替混种并浇优品肥。留 1 株未采摘母株与丰硕株紧挨即可催化梦幻果王！';
    else if (ft === '梦幻果王') guideTip = '培育方式：农耕 Lv.6 解锁！将未采摘的同种【丰硕株 + 奇异株】用铲子/星球建造紧挨移栽，贴边种同种新苗+优品肥循环刷新。';
    else if (ft === '焕彩果王') guideTip = '培育方式：农耕 Lv.12 满级任务完成后解锁！在梦幻果王催化阵中成熟时有概率闪耀变异为 4 色高价焕彩果王。';
    else if (ft === '瘦小') guideTip = '成因避坑：作物缺水未浇或多茬作物成熟后逾期太久未摘导致退化。按时浇水收菜即可避免。';

    const order = { 普通: 1, 丰硕: 2, 奇异: 3, 梦幻果王: 4, 焕彩果王: 5, 瘦小: 6 };
    const sorted = [...siblings].sort((a, b) => (order[a['果实类型']] || 9) - (order[b['果实类型']] || 9) || (A.num(a['售价']) || 0) - (A.num(b['售价']) || 0));
    const got = sorted.filter((s) => A.isCollected({ ...s, _cat: 'plants' })).length;

    return `<div class="block mut-detail-card">
      <div class="heb-head">
        <h3>${gi('dna', 16)} ${A.esc(gName)}变异谱系 (${got}/${sorted.length})</h3>
        <span class="heb-badge ok">${A.esc(ft)}形态</span>
      </div>
      <p class="mut-dtip">${A.esc(guideTip)}</p>
      <div class="chiplist">
        ${sorted.map((s) => {
          const cur = s['名称'] === it['名称'];
          const st = A.isCollected({ ...s, _cat: 'plants' });
          return `<span class="chip ${cur ? 'like' : 'mat'}" role="button" tabindex="0" data-eco-jump="plants:${A.esc(s['名称'])}">${st ? `${gi('check', 11)} ` : ''}${A.esc(s['名称'])}${s['售价'] ? ` <b>${A.esc(s['售价'])}</b>` : ''}</span>`;
        }).join('')}
      </div>
      <button type="button" class="tk-inline-cta" data-goto-mut-crop="${A.esc(gName)}">${gi('crown', 15)}<span>在花圃沙盘中模拟培育「${A.esc(gName)}」丰硕与果王 →</span></button>
    </div>`;
  }

  function onCollectionChanged() {
    const A = app();
    if (A && A.state.view === 'hybrid' && A.hyb.tab === 'crop' && mut.ready) {
      renderCropWorkbench();
    }
  }

  function getShareState() {
    const gA = mut.groups.get(mut.cropA);
    const gB = mut.groups.get(mut.cropB);
    return {
      cropA: mut.cropA,
      cropB: mut.cropB,
      preset: mut.preset,
      rows: mut.rows,
      cols: mut.cols,
      board: mut.board,
      groupA: gA,
      groupB: gB,
    };
  }

  loadSaved();

  window.GladeMutation = {
    openCropLab,
    cropDetailBlockHTML,
    onCollectionChanged,
    getShareState,
    ensureCropData,
    _test: { mut, analyzeTile, applyMutPreset },
  };
})();
