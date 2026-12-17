/**
 * 《谷地档案 · GLADE INDEX》赚钱账本与全链路变现精算引擎 (profit.js)
 * 核心能力：
 * 1. 怎么赚钱 · 致富路线总览：实时时段高价鱼虫雷达 + 四大阶段赚钱流派 + 三大防亏避坑铁律
 * 2. 原材变现反查器：任意原材料（木材/矿石/野果/蘑菇/作物/鲜花/鱼虫）直卖单价 vs 做菜/做家具溢价全拆解
 * 3. 手工家具暴利榜：300 款可定价手工家具原材成本、成品售价、净赚碎钱与溢价倍率排行（含 4 款亏本图纸预警）
 * 4. 料理溢价 & 回体精算榜：107 类泛用食材槽位 100% 精确解析，支持「最低拾荒成本」与「自种普通作物」双口径对比
 * 5. 背包清仓计算器：输入背包囤积原材数量，贪心求解最优手工/烹饪加工配单 vs 原材直卖净多赚收益
 * 6. 种田全变异矩阵 & 鱼虫直卖时薪榜 + 全站图鉴详情卡内嵌「赚钱与变现精算」模块
 */
(() => {
  'use strict';

  const INV_KEY = 'glade.profit.inv.v1';

  const gi = (name, size = 15, cls = '') => window.GladeIcons?.svg(name, size, cls) || '';
  const app = () => window.GladeApp;
  const tkApi = () => window.GladeToolkit;

  // 背包清仓预设模板（全部基于真实数据库物产名称）
  const INV_PRESETS = {
    bamboo: {
      label: '后山砍竹采花包',
      desc: '零门槛新手暴利：竹子 + 碎木 + 寒松木 + 1星野花',
      items: { '竹子': 40, '碎木': 28, '寒松木': 25, '白风铃草': 15, '粉月季': 10, '杂草': 40 },
    },
    lumber_mine: {
      label: '日常伐木挖矿包',
      desc: '中期主力清仓：铁矿石 + 石英 + 树胶 + 各色木材',
      items: { '铁矿石': 60, '石英': 25, '树胶': 20, '碎石': 40, '碎木': 36, '竹子': 24, '寒松木': 15 },
    },
    starsea: {
      label: '星屿流金满载包',
      desc: '跳岛挖矿高单价变现：流金石 + 铁矿石 + 石英 + 树胶',
      items: { '流金石': 8, '铁矿石': 45, '石英': 25, '树胶': 20, '碎石': 30 },
    },
    forage_farm: {
      label: '果园拾荒丰收包',
      desc: '验证「廉价野果做菜翻倍 vs 高价作物果王直卖」黄金法则',
      items: { '苹果': 12, '芒果': 12, '牛油果': 8, '仙人掌果': 8, '竹笋': 10, '平菇': 12, '白雏菊': 8, '草莓': 15, '梦幻果王玉米': 2 },
    },
  };

  // 泛用色彩食材精确映射（按游戏真实色彩与食材归属）
  const COLOR_SLOT_ITEMS = {
    '红色水果': ['苹果', '火龙果', '草莓', '瘦小火龙果', '瘦小草莓'],
    '绿色水果': ['牛油果', '甜瓜', '瘦小甜瓜'],
    '黄色水果': ['芒果', '仙人掌果', '菠萝', '百香果', '瘦小菠萝', '瘦小百香果'],
    '蓝色水果': ['李子', '蓝莓', '瘦小蓝莓'],
    '红色蔬菜': ['辣椒', '番茄', '胡萝卜', '瘦小辣椒', '瘦小番茄', '瘦小胡萝卜'],
    '绿色蔬菜': ['竹笋', '卷心菜', '黄瓜', '瘦小卷心菜', '瘦小黄瓜'],
    '黄色蔬菜': ['土豆', '瘦小土豆'],
  };

  // 同价位优先展示新手本岛最易获取的代表食材
  const PREFERRED_CHEAP_NAMES = new Set([
    '苹果', '芒果', '牛油果', '李子', '仙人掌果',
    '竹笋', '平菇', '香菇', '肉', '蛋', '奶',
    '白雏菊', '黄小丽花', '小麦', '水稻', '辣椒', '大蒜', '火龙果',
    '罗非鱼', '多宝鱼', '青蟹', '虎纹对虾', '盘鲍', '斑蘑海胆', '波纹龙虾',
  ]);

  const pf = {
    inited: false,
    tab: 'guide', // 'guide' | 'material' | 'furniture' | 'cooking' | 'inventory' | 'farmhunt'
    idx: null,

    // Tab 2: 原材变现反查
    mat: {
      q: '',
      group: 'all', // 'all' | 'wood' | 'ore' | 'forage' | 'crop' | 'flower' | 'creature'
      sort: 'mult', // 'mult' | 'profit' | 'raw'
      selected: '竹子',
    },

    // Tab 3: 家具加工暴利榜
    furn: {
      q: '',
      filter: 'all', // 'all' | 'boom' | 'high' | 'wood' | 'ore' | 'flower' | 'loss'
      matFilter: '',
      sort: 'ratio', // 'ratio' | 'profit' | 'perMat' | 'price' | 'loss'
    },

    // Tab 4: 料理溢价 & 回体榜
    cook: {
      q: '',
      strategy: 'min', // 'min' (最低拾荒选材) | 'crop' (常规自种作物)
      filter: 'all', // 'all' | 'profit' | 'stamina' | 'buff' | 'loss'
      tool: '',
      sort: 'profit', // 'profit' | 'ratio' | 'ePerCoin' | 'energy' | 'loss'
    },

    // Tab 5: 背包清仓计算器
    inv: {
      stock: { ...INV_PRESETS.bamboo.items },
      preset: 'bamboo',
      q: '',
      includeCooking: true,
    },

    // Tab 6: 种田全变异 & 鱼虫直卖榜
    fh: {
      sub: 'crop', // 'crop' | 'hunt'
      cropType: '',
      cropSort: 'daily', // 'daily' | 'king' | 'radiant' | 'plump'
      huntFilter: 'all', // 'all' | 'now' | 'weather' | 'night'
      huntCat: '',
      huntLoc: '',
    },
  };

  function loadInvStorage() {
    try {
      const raw = JSON.parse(localStorage.getItem(INV_KEY) || 'null');
      if (raw && typeof raw === 'object' && raw.stock && typeof raw.stock === 'object') {
        const clean = {};
        for (const [k, v] of Object.entries(raw.stock)) {
          const n = Math.max(0, Math.min(9999, Math.round(Number(v) || 0)));
          if (k && n > 0) clean[k] = n;
        }
        pf.inv.stock = clean;
        if (typeof raw.preset === 'string') pf.inv.preset = raw.preset;
        if (typeof raw.includeCooking === 'boolean') pf.inv.includeCooking = raw.includeCooking;
      }
    } catch { /* ignore */ }
  }

  function saveInvStorage() {
    try {
      localStorage.setItem(INV_KEY, JSON.stringify({
        stock: pf.inv.stock,
        preset: pf.inv.preset,
        includeCooking: pf.inv.includeCooking,
      }));
    } catch { /* ignore */ }
  }

  // 解析配方并自动合并同名槽位（例如 "小麦*1、小麦*1" -> [{ token: "小麦", qty: 2 }]）
  function parseMergedRecipe(rawStr) {
    if (!rawStr) return [];
    const map = new Map();
    for (const seg of String(rawStr).split(/[、,，;；]/)) {
      const s = seg.trim();
      if (!s) continue;
      const m = /^(.+?)[*×x]\s*(\d+)?$/i.exec(s);
      const token = (m ? m[1] : s).trim();
      const qty = m && m[2] ? Math.max(1, parseInt(m[2], 10) || 1) : 1;
      if (!token) continue;
      map.set(token, (map.get(token) || 0) + qty);
    }
    return [...map.entries()].map(([token, qty]) => ({ token, qty }));
  }

  function classifyRawGroup(it) {
    const cat = it._cat;
    const t = String(it['类型'] || '');
    const c = String(it['类别'] || '');
    if (cat === 'creatures') return 'creature';
    if (cat === 'plants' && c === '作物') return 'crop';
    if (cat === 'plants' && c === '花') return 'flower';
    if (cat === 'foods' || t === '食材' || t === '蘑菇' || t === '野外蔬菜' || t === '树生水果') return 'forage';
    if (t === '矿产' || t === '宝石基石' || it['名称'] === '纯净雪花' || it['名称'] === '雪晶') return 'ore';
    if (t === '木材' || c === '环境植物' || it['名称'] === '杂草' || it['名称'] === '树胶') return 'wood';
    return 'forage';
  }

  const RAW_GROUP_LABELS = {
    wood: '木材竹草',
    ore: '矿石晶石',
    forage: '野果蘑菇食材',
    crop: '农田作物',
    flower: '温室鲜花',
    creature: '鱼虫海鲜',
  };

  function classifyFurnTag(parts, byName) {
    let hasOre = false;
    let hasFlowerOrBug = false;
    let allEasyWood = true;
    for (const p of parts) {
      const hit = byName.get(p.token);
      const g = hit ? classifyRawGroup(hit) : '';
      if (g === 'ore') { hasOre = true; allEasyWood = false; }
      else if (g === 'flower' || g === 'creature') { hasFlowerOrBug = true; allEasyWood = false; }
      else if (g !== 'wood') { allEasyWood = false; }
    }
    if (allEasyWood) return 'wood';
    if (hasOre) return 'ore';
    if (hasFlowerOrBug) return 'flower';
    return 'other';
  }

  // ==================== 全站经济索引构建器 ====================
  function buildProfitIndexSync() {
    const A = app();
    if (!A) return null;
    const plants = (A.cache.plants || []).map((x) => ({ ...x, _cat: 'plants' }));
    const creatures = (A.cache.creatures || []).map((x) => ({ ...x, _cat: 'creatures' }));
    const foods = (A.cache.foods || []).map((x) => ({ ...x, _cat: 'foods' }));
    const furniture = (A.cache.furniture || []).map((x) => ({ ...x, _cat: 'furniture' }));
    const materials = (A.cache.materials || []).map((x) => ({ ...x, _cat: 'materials' }));
    if (!plants.length || !foods.length || !furniture.length) return null;

    const priceOf = (it) => {
      const raw = it?.['售价'];
      if (raw == null || String(raw).trim() === '' || raw === '—') return null;
      const n = A.num(raw);
      return n != null && n >= 0 ? n : null;
    };

    const byName = new Map();
    // 优先级：材料 / 植物 / 生物 / 采集果 -> 食物 / 家具
    const orderedPools = [
      materials,
      plants,
      creatures,
      foods.filter((x) => !x['食材配方']),
      foods.filter((x) => x['食材配方']),
      furniture,
    ];
    for (const pool of orderedPools) {
      for (const it of pool) {
        if (it['名称'] && !byName.has(it['名称'])) byName.set(it['名称'], it);
      }
    }

    // 全部可作为原材料的词条池
    const rawItems = [];
    const seenRaw = new Set();
    const pushRaw = (it) => {
      const nm = it?.['名称'];
      if (!nm || seenRaw.has(nm)) return;
      const p = priceOf(it);
      if (p == null) return;
      // 排除仅作为环境树种且非制作材料的树苗（保留竹子等真实入配方的植物）
      if (it._cat === 'plants' && it['类别'] === '环境植物' && nm !== '竹子') return;
      seenRaw.add(nm);
      rawItems.push({
        item: it,
        name: nm,
        cat: it._cat,
        rawPrice: p,
        rarity: A.num(it['稀有度']) || 1,
        group: classifyRawGroup(it),
        usages: [],
        bestUsage: null,
        bestPositive: null,
      });
    };
    materials.forEach(pushRaw);
    foods.filter((x) => x['类别'] !== '菜肴' && !x['食材配方']).forEach(pushRaw);
    plants.forEach(pushRaw);
    creatures.forEach(pushRaw);
    const rawRecByName = new Map(rawItems.map((r) => [r.name, r]));

    // 排序候选：价格升序，同价优先推荐新手易得本岛食材
    const sortCandidatesByPrice = (arr) => arr
      .filter((x) => priceOf(x) != null)
      .sort((a, b) => {
        const pa = priceOf(a), pb = priceOf(b);
        if (pa !== pb) return pa - pb;
        const wa = PREFERRED_CHEAP_NAMES.has(a['名称']) ? 0 : 1;
        const wb = PREFERRED_CHEAP_NAMES.has(b['名称']) ? 0 : 1;
        return wa - wb || String(a['名称']).localeCompare(String(b['名称']), 'zh');
      });

    const candCache = new Map();
    function matchFoodTokenCandidates(tok, strategy = 'min') {
      const cacheKey = `${strategy}:${tok}`;
      if (candCache.has(cacheKey)) return candCache.get(cacheKey);

      const excludeForage = strategy === 'crop';
      let result = [];

      if (tok.includes('/')) {
        const merged = new Map();
        for (const sub of tok.split('/').map((s) => s.trim()).filter(Boolean)) {
          for (const c of matchFoodTokenCandidates(sub, strategy)) merged.set(c['名称'], c);
        }
        result = sortCandidatesByPrice([...merged.values()]);
        candCache.set(cacheKey, result);
        return result;
      }

      if (byName.has(tok) && !COLOR_SLOT_ITEMS[tok]) {
        const exact = byName.get(tok);
        result = priceOf(exact) != null ? [exact] : [];
        candCache.set(cacheKey, result);
        return result;
      }

      if (COLOR_SLOT_ITEMS[tok]) {
        let list = COLOR_SLOT_ITEMS[tok].map((nm) => byName.get(nm)).filter(Boolean);
        if (excludeForage) {
          const normalCrops = list.filter((x) => x._cat === 'plants' && x['类别'] === '作物' && x['果实类型'] === '普通');
          if (normalCrops.length) list = normalCrops;
        }
        result = sortCandidatesByPrice(list);
        candCache.set(cacheKey, result);
        return result;
      }

      let rarFilter = null;
      let base = tok;
      if (tok.startsWith('紫色')) { rarFilter = '4'; base = tok.slice(2); }
      else if (tok.startsWith('金色')) { rarFilter = '5'; base = tok.slice(2); }

      const cropGroupAlias = base === '稻米' ? '水稻' : base;
      const groupHits = plants.filter((p) => p['类别'] === '作物' && p['分组'] === cropGroupAlias);

      let cands = [];
      if (groupHits.length) {
        cands = rarFilter
          ? groupHits.filter((p) => String(p['稀有度']) === rarFilter)
          : groupHits.filter((p) => (excludeForage ? p['果实类型'] === '普通' : true));
      } else if (base === '水果') {
        cands = [
          ...(!rarFilter && !excludeForage ? foods.filter((f) => f['类型'] === '树生水果') : []),
          ...plants.filter((p) => p['类型'] === '水果作物' && (rarFilter ? String(p['稀有度']) === rarFilter : (excludeForage ? p['果实类型'] === '普通' : true))),
        ];
      } else if (base === '蔬菜') {
        cands = [
          ...(!rarFilter && !excludeForage ? plants.filter((p) => p['类型'] === '野外蔬菜') : []),
          ...plants.filter((p) => p['类型'] === '蔬菜作物' && (rarFilter ? String(p['稀有度']) === rarFilter : (excludeForage ? p['果实类型'] === '普通' : true))),
        ];
      } else if (base === '素菜') {
        cands = [
          ...(!rarFilter && !excludeForage ? plants.filter((p) => p['类型'] === '野外蔬菜' || p['类型'] === '蘑菇') : []),
          ...plants.filter((p) => p['类型'] === '蔬菜作物' && (rarFilter ? String(p['稀有度']) === rarFilter : (excludeForage ? p['果实类型'] === '普通' : true))),
        ];
      } else if (base === '谷物') {
        cands = plants.filter((p) => p['类型'] === '谷类作物' && (rarFilter ? String(p['稀有度']) === rarFilter : (excludeForage ? p['果实类型'] === '普通' : true)));
      } else if (base === '蘑菇') {
        cands = plants.filter((p) => p['类型'] === '蘑菇' && (!rarFilter || String(p['稀有度']) === rarFilter));
      } else if (base === '鲜花') {
        cands = plants.filter((p) => p['类别'] === '花' && (!rarFilter || String(p['稀有度']) === rarFilter));
      } else if (base === '鱼') {
        cands = creatures.filter((c) => (c['细分'] === '河鱼' || c['细分'] === '海鱼') && (!rarFilter || String(c['稀有度']) === rarFilter));
      } else if (base === '淡水鱼') {
        cands = creatures.filter((c) => c['细分'] === '河鱼' && (!rarFilter || String(c['稀有度']) === rarFilter));
      } else if (base === '海鱼') {
        cands = creatures.filter((c) => c['细分'] === '海鱼' && (!rarFilter || String(c['稀有度']) === rarFilter));
      } else if (base === '海鲜') {
        cands = creatures.filter((c) => c['类别'] === '海岸生物' && (!rarFilter || String(c['稀有度']) === rarFilter));
      } else if (base === '荤菜') {
        cands = [
          ...(!rarFilter ? materials.filter((m) => m['名称'] === '肉' || m['名称'] === '蛋') : []),
          ...creatures.filter((c) => (c['类别'] === '水生生物' || c['类别'] === '海岸生物') && (!rarFilter || String(c['稀有度']) === rarFilter)),
        ];
      } else if (base === '贝类') {
        cands = creatures.filter((c) => (c['细分'] === '贝' || c['细分'] === '螺') && (!rarFilter || String(c['稀有度']) === rarFilter));
      } else if (base === '虾') {
        cands = creatures.filter((c) => (c['细分'] === '虾' || c['细分'] === '螯虾' || c['细分'] === '虾蛄') && (!rarFilter || String(c['稀有度']) === rarFilter));
      } else if (base === '蟹') {
        cands = creatures.filter((c) => (c['细分'] === '蟹' || c['细分'] === '寄居蟹') && (!rarFilter || String(c['稀有度']) === rarFilter));
      } else if (base === '龙虾') {
        cands = creatures.filter((c) => (c['细分'] === '龙虾' || c['细分'] === '螯虾') && (!rarFilter || String(c['稀有度']) === rarFilter));
      } else if (base === '海胆') {
        cands = creatures.filter((c) => c['细分'] === '海胆' && (!rarFilter || String(c['稀有度']) === rarFilter));
      }

      result = sortCandidatesByPrice(cands);
      candCache.set(cacheKey, result);
      return result;
    }

    // 1. 解析全部可制作家具 (300 款含售价)
    const furnRows = [];
    const furnByName = new Map();
    for (const f of furniture) {
      if (!f['制作材料']) continue;
      const price = priceOf(f);
      if (price == null) continue;
      const rawParts = parseMergedRecipe(f['制作材料']);
      if (!rawParts.length) continue;

      let cost = 0;
      let totalQty = 0;
      let hasRareMat = false;
      const parts = rawParts.map((p) => {
        const hit = byName.get(p.token);
        const unit = priceOf(hit) ?? 0;
        const sub = unit * p.qty;
        cost += sub;
        totalQty += p.qty;
        if ((A.num(hit?.['稀有度']) || 1) >= 4 && unit >= 40) hasRareMat = true;
        return { token: p.token, qty: p.qty, item: hit, unitPrice: unit, subtotal: sub };
      });

      const profit = price - cost;
      const ratio = cost > 0 ? +(price / cost).toFixed(2) : 0;
      const perMat = totalQty > 0 ? +(profit / totalQty).toFixed(1) : 0;
      const matTag = classifyFurnTag(parts, byName);

      const rec = {
        kind: 'furniture',
        cat: 'furniture',
        item: f,
        name: f['名称'],
        set: f['所属套组'] || '',
        rarity: A.num(f['稀有度']) || 3,
        price,
        cost,
        profit,
        ratio,
        totalQty,
        perMat,
        matTag,
        hasRareMat,
        parts,
      };
      furnRows.push(rec);
      furnByName.set(rec.name, rec);

      // 注册到原材反向变现图谱
      for (const p of parts) {
        const rawRec = rawRecByName.get(p.token);
        if (!rawRec) continue;
        const companionCost = cost - p.subtotal;
        const propUnitVal = +(rawRec.rawPrice * ratio).toFixed(1);
        rawRec.usages.push({
          kind: 'furniture',
          cat: 'furniture',
          targetName: rec.name,
          targetItem: f,
          slotToken: p.token,
          isGenericSlot: false,
          qtyUsed: p.qty,
          price,
          totalCost: cost,
          companionCost,
          profit,
          ratio,
          propUnitVal,
          hasRareCompanion: parts.some((op) => op.token !== p.token && (A.num(op.item?.['稀有度']) || 1) >= 4 && op.unitPrice >= 40),
          partsSummary: parts.map((op) => `${op.token}×${op.qty}(${op.subtotal})`).join(' + '),
        });
      }
    }

    // 2. 解析全部可烹饪菜谱 (153 款)
    const foodRows = [];
    const foodByName = new Map();
    for (const fd of foods) {
      if (!fd['食材配方']) continue;
      const price = priceOf(fd);
      if (price == null) continue;
      const rawParts = parseMergedRecipe(fd['食材配方']);
      if (!rawParts.length) continue;

      const energy = A.num(fd['体力恢复']) || 0;
      const buff = String(fd['食用效果'] || '').trim();
      const tool = String(fd['厨具'] || '').trim();

      const buildStrategyEval = (strategy) => {
        let totalCost = 0;
        let totalQty = 0;
        const resolved = rawParts.map((p) => {
          const cands = matchFoodTokenCandidates(p.token, strategy);
          const pick = cands[0] || matchFoodTokenCandidates(p.token, 'min')[0] || null;
          const unit = priceOf(pick) ?? 0;
          const sub = unit * p.qty;
          totalCost += sub;
          totalQty += p.qty;
          return {
            token: p.token,
            qty: p.qty,
            isGeneric: !byName.has(p.token) || !!COLOR_SLOT_ITEMS[p.token] || p.token.includes('/'),
            chosen: pick,
            chosenName: pick?.['名称'] || p.token,
            unitPrice: unit,
            subtotal: sub,
            candCount: cands.length,
          };
        });
        const profit = price - totalCost;
        const ratio = totalCost > 0 ? +(price / totalCost).toFixed(2) : 0;
        const ePerCoin = totalCost > 0 ? +(energy / totalCost).toFixed(1) : energy;
        return { totalCost, totalQty, profit, ratio, ePerCoin, parts: resolved };
      };

      const minEval = buildStrategyEval('min');
      const cropEval = buildStrategyEval('crop');

      const rec = {
        kind: 'foods',
        cat: 'foods',
        item: fd,
        name: fd['名称'],
        rarity: A.num(fd['稀有度']) || 3,
        price,
        energy,
        buff,
        tool,
        recipeRaw: fd['食材配方'],
        min: minEval,
        crop: cropEval,
      };
      foodRows.push(rec);
      foodByName.set(rec.name, rec);

      // 将该菜谱的每个槽位候选关联到原材反向变现图谱（针对特定原材料代入该槽位，其余槽位取最低成本）
      rawParts.forEach((slot, slotIdx) => {
        const allValidForSlot = matchFoodTokenCandidates(slot.token, 'min');
        const companionMinCost = minEval.totalCost - minEval.parts[slotIdx].subtotal;
        const companionSummary = minEval.parts
          .filter((_, idx) => idx !== slotIdx)
          .map((op) => (op.isGeneric ? `${op.token}[${op.chosenName}${op.unitPrice}]×${op.qty}` : `${op.token}(${op.unitPrice})×${op.qty}`));

        for (const cand of allValidForSlot) {
          const rawRec = rawRecByName.get(cand['名称']);
          if (!rawRec) continue;
          // 若同一道菜有多个槽位可匹配同一原材，避免重复写入同一菜名，保留对玩家最有利/首个匹配槽位
          if (rawRec.usages.some((u) => u.kind === 'foods' && u.targetName === rec.name)) continue;

          const subThis = rawRec.rawPrice * slot.qty;
          const totalCostWithThis = companionMinCost + subThis;
          const profitWithThis = price - totalCostWithThis;
          const ratioWithThis = totalCostWithThis > 0 ? +(price / totalCostWithThis).toFixed(2) : 0;
          const propUnitVal = +(rawRec.rawPrice * ratioWithThis).toFixed(1);
          const thisDesc = slot.token === rawRec.name
            ? `${rawRec.name}(${rawRec.rawPrice})×${slot.qty}`
            : `${slot.token}[用${rawRec.name}:${rawRec.rawPrice}]×${slot.qty}`;

          rawRec.usages.push({
            kind: 'foods',
            cat: 'foods',
            targetName: rec.name,
            targetItem: fd,
            slotToken: slot.token,
            isGenericSlot: slot.token !== rawRec.name,
            qtyUsed: slot.qty,
            price,
            energy,
            buff,
            totalCost: totalCostWithThis,
            companionCost: companionMinCost,
            profit: profitWithThis,
            ratio: ratioWithThis,
            propUnitVal,
            hasRareCompanion: false,
            partsSummary: [thisDesc, ...companionSummary].join(' + '),
          });
        }
      });
    }

    // 3. 为每种原材料排序去向并提取最佳盈利方案
    for (const r of rawItems) {
      r.usages.sort((a, b) => {
        // 正收益优先，其次按溢价倍率与净赚金额排序
        const pa = a.profit > 0 ? 1 : 0;
        const pb = b.profit > 0 ? 1 : 0;
        if (pa !== pb) return pb - pa;
        if (pa === 1) {
          // 优先不依赖稀有高价伴生材的高倍率配方
          if (a.hasRareCompanion !== b.hasRareCompanion) return a.hasRareCompanion ? 1 : -1;
          return b.ratio - a.ratio || b.profit - a.profit;
        }
        return b.profit - a.profit;
      });
      r.bestUsage = r.usages[0] || null;
      r.bestPositive = r.usages.find((u) => u.profit > 0 && !u.hasRareCompanion)
        || r.usages.find((u) => u.profit > 0)
        || null;
    }

    // 4. 17 种农作物全变异收益矩阵
    const cropGroupMap = new Map();
    for (const p of plants) {
      if (p['类别'] !== '作物' || !p['分组']) continue;
      const g = p['分组'];
      if (!cropGroupMap.has(g)) {
        cropGroupMap.set(g, {
          group: g,
          type: p['类型'] || '作物',
          normal: null,
          skinny: null,
          plump: null,
          strange: null,
          king: null,
          radiants: [],
        });
      }
      const entry = cropGroupMap.get(g);
      const ft = p['果实类型'] || '普通';
      if (ft === '普通') entry.normal = p;
      else if (ft === '瘦小') entry.skinny = p;
      else if (ft === '丰硕') entry.plump = p;
      else if (ft === '奇异') entry.strange = p;
      else if (ft === '梦幻果王') entry.king = p;
      else if (ft === '焕彩果王') entry.radiants.push(p);
    }

    const cropMatrix = [...cropGroupMap.values()].map((c) => {
      const ref = c.normal || c.plump || c.king;
      const dm = /([\d.]+)\s*天/.exec(String(ref?.['成熟周期'] || '1天'));
      const days = dm ? Math.max(0.5, parseFloat(dm[1])) : 1;
      const harvests = Math.max(1, A.num(ref?.['收获茬数']) || 1);
      const normP = priceOf(c.normal) || 0;
      const plumpP = priceOf(c.plump) || 0;
      const kingP = priceOf(c.king) || 0;
      const radPrices = c.radiants.map((x) => priceOf(x) || 0);
      const radMin = radPrices.length ? Math.min(...radPrices) : 0;
      const radMax = radPrices.length ? Math.max(...radPrices) : 0;
      const totalNorm = normP * harvests;
      const dailyNorm = +(totalNorm / days).toFixed(1);
      const dailyPlump = +((plumpP * harvests) / days).toFixed(1);
      return {
        ...c,
        ref,
        days,
        harvests,
        normP,
        plumpP,
        kingP,
        radMin,
        radMax,
        totalNorm,
        dailyNorm,
        dailyPlump,
      };
    });

    // 5. 背包清仓可选的正收益精炼配方池（家具 + 最低成本正收益料理）
    const positiveCraftRecipes = [
      ...furnRows
        .filter((f) => f.profit > 0)
        .map((f) => ({
          kind: 'furniture',
          cat: 'furniture',
          name: f.name,
          item: f.item,
          price: f.price,
          cost: f.cost,
          profit: f.profit,
          ratio: f.ratio,
          reqs: f.parts.map((p) => ({ candidates: [p.token], qty: p.qty })),
        })),
      ...foodRows
        .filter((fd) => fd.min.profit > 0)
        .map((fd) => ({
          kind: 'foods',
          cat: 'foods',
          name: fd.name,
          item: fd.item,
          price: fd.price,
          cost: fd.min.totalCost,
          profit: fd.min.profit,
          ratio: fd.min.ratio,
          // 允许用背包里任意低价匹配原料填入泛用槽位（仅当单价 <= 4 碎钱时才下锅，避免把高价作物煮亏！）
          reqs: parseMergedRecipe(fd.recipeRaw).map((p) => ({
            token: p.token,
            candidates: matchFoodTokenCandidates(p.token, 'min')
              .filter((c) => (priceOf(c) ?? 999) <= 6)
              .map((c) => c['名称']),
            qty: p.qty,
          })),
        })),
    ];

    pf.idx = {
      byName,
      rawItems,
      rawRecByName,
      furnRows,
      furnByName,
      foodRows,
      foodByName,
      cropMatrix,
      creatures,
      positiveCraftRecipes,
      matchFoodTokenCandidates,
    };
    return pf.idx;
  }

  async function ensureProfitIndex() {
    const A = app();
    if (!A) return null;
    if (pf.idx) return pf.idx;
    await A.ensureAll();
    return buildProfitIndexSync();
  }

  function invalidate() {
    pf.idx = null;
    const A = app();
    if (A && A.state.view === 'profit') {
      openProfit();
    }
  }

  // ==================== 背包清仓最优加工配单求解器 ====================
  function solveInventoryLiquidation(idx, stockObj, includeCooking = true) {
    const stock = {};
    let directTotal = 0;
    const inputEntries = [];

    for (const [nm, qRaw] of Object.entries(stockObj || {})) {
      const qty = Math.max(0, Math.floor(Number(qRaw) || 0));
      if (!qty) continue;
      const rawRec = idx.rawRecByName.get(nm) || (idx.byName.get(nm) ? {
        name: nm,
        item: idx.byName.get(nm),
        rawPrice: Number(idx.byName.get(nm)?.['售价']) || 0,
      } : null);
      if (!rawRec) continue;
      stock[nm] = qty;
      const sub = rawRec.rawPrice * qty;
      directTotal += sub;
      inputEntries.push({ name: nm, item: rawRec.item, rawPrice: rawRec.rawPrice, qty, subtotal: sub });
    }

    const pool = idx.positiveCraftRecipes.filter((r) => includeCooking || r.kind === 'furniture');
    const craftedMap = new Map();

    // 迭代贪心：每轮挑出当前背包可制作且「单次实际净赚 × 倍率权重」最高的配方执行 1 次
    let guard = 0;
    while (guard++ < 2500) {
      let bestPick = null;
      let bestScore = 0;

      for (const rec of pool) {
        // 为每个槽位从当前剩余 stock 中挑选最便宜且存量足够的候选原材
        const tempDeduct = {};
        let actualCost = 0;
        let feasible = true;
        const usedParts = [];

        for (const req of rec.reqs) {
          let left = req.qty;
          // 候选按单价从低到高尝试消耗
          const availCands = (req.candidates || [])
            .filter((cn) => (stock[cn] || 0) - (tempDeduct[cn] || 0) > 0)
            .sort((a, b) => (idx.rawRecByName.get(a)?.rawPrice || 0) - (idx.rawRecByName.get(b)?.rawPrice || 0));

          for (const cn of availCands) {
            if (left <= 0) break;
            const canTake = Math.min(left, (stock[cn] || 0) - (tempDeduct[cn] || 0));
            if (canTake > 0) {
              tempDeduct[cn] = (tempDeduct[cn] || 0) + canTake;
              const up = idx.rawRecByName.get(cn)?.rawPrice || 0;
              actualCost += up * canTake;
              usedParts.push({ name: cn, qty: canTake, unitPrice: up });
              left -= canTake;
            }
          }
          if (left > 0) { feasible = false; break; }
        }

        if (!feasible) continue;
        const actualProfit = rec.price - actualCost;
        if (actualProfit <= 0) continue;

        const totalUnitsUsed = Object.values(tempDeduct).reduce((s, n) => s + n, 0) || 1;
        const profitPerUnit = actualProfit / totalUnitsUsed;
        const ratio = actualCost > 0 ? rec.price / actualCost : 10;
        // 兼顾每单位稀缺原材净增值与总利润
        const score = profitPerUnit * (1 + Math.min(3, Math.log2(Math.max(1, ratio)))) + actualProfit * 0.12;

        if (score > bestScore) {
          bestScore = score;
          bestPick = { rec, tempDeduct, actualCost, actualProfit, usedParts };
        }
      }

      if (!bestPick) break;

      for (const [cn, dq] of Object.entries(bestPick.tempDeduct)) {
        stock[cn] -= dq;
      }
      if (!craftedMap.has(bestPick.rec.name)) {
        craftedMap.set(bestPick.rec.name, {
          kind: bestPick.rec.kind,
          cat: bestPick.rec.cat,
          name: bestPick.rec.name,
          item: bestPick.rec.item,
          unitPrice: bestPick.rec.price,
          qty: 0,
          rawCostSum: 0,
          revenueSum: 0,
          profitSum: 0,
          consumed: {},
        });
      }
      const entry = craftedMap.get(bestPick.rec.name);
      entry.qty += 1;
      entry.rawCostSum += bestPick.actualCost;
      entry.revenueSum += bestPick.rec.price;
      entry.profitSum += bestPick.actualProfit;
      for (const up of bestPick.usedParts) {
        entry.consumed[up.name] = (entry.consumed[up.name] || 0) + up.qty;
      }
    }

    const craftedList = [...craftedMap.values()].sort((a, b) => b.profitSum - a.profitSum);
    const leftovers = [];
    let leftoverTotal = 0;
    for (const [nm, remQty] of Object.entries(stock)) {
      if (remQty <= 0) continue;
      const r = idx.rawRecByName.get(nm) || { item: idx.byName.get(nm), rawPrice: Number(idx.byName.get(nm)?.['售价']) || 0 };
      const sub = r.rawPrice * remQty;
      leftoverTotal += sub;
      leftovers.push({
        name: nm,
        item: r.item,
        rawPrice: r.rawPrice,
        qty: remQty,
        subtotal: sub,
        keepRawBest: !r.bestPositive,
      });
    }
    leftovers.sort((a, b) => b.subtotal - a.subtotal);

    const craftedRevenue = craftedList.reduce((s, c) => s + c.revenueSum, 0);
    const optimizedTotal = craftedRevenue + leftoverTotal;
    const netGain = optimizedTotal - directTotal;
    const gainPct = directTotal > 0 ? Math.round((netGain / directTotal) * 100) : 0;

    return {
      inputEntries,
      directTotal,
      craftedList,
      craftedRevenue,
      leftovers,
      leftoverTotal,
      optimizedTotal,
      netGain,
      gainPct,
    };
  }

  // ==================== 全站图鉴详情卡内嵌「收益与变现精算」模块 ====================
  function itemProfitBlockHTML(it) {
    const A = app();
    if (!A || !it || it._ph) return '';
    if (it._cat === 'neighbors' || it._cat === 'habitats') return '';
    const idx = pf.idx || buildProfitIndexSync();
    if (!idx) return '';

    const nm = it['名称'];
    const rawVal = it['售价'];
    const rawPrice = (rawVal == null || String(rawVal).trim() === '' || rawVal === '—') ? null : A.num(rawVal);

    // 1. 可手工制作家具详情卡
    if (it._cat === 'furniture' && idx.furnByName.has(nm)) {
      const f = idx.furnByName.get(nm);
      const isGain = f.profit > 0;
      const badgeCls = f.ratio >= 2 ? 'boom' : isGain ? 'gain' : 'loss';
      const badgeTxt = f.ratio >= 2
        ? `${gi('trend-up', 13)}<span>暴利图纸 · 净赚 +${f.profit} 碎钱 (${f.ratio}×)</span>`
        : isGain
          ? `${gi('trend-up', 13)}<span>加工增值 · 净赚 +${f.profit} 碎钱 (${f.ratio}×)</span>`
          : `${gi('trend-down', 13)}<span>亏本图纸 · 卖店倒亏 ${f.profit} 碎钱 (直卖原材更赚)</span>`;

      return `<div class="block pf-detail-box ${badgeCls}">
        <div class="pfd-head">
          <h3>${gi('coins', 16)} 赚钱与加工溢价精算</h3>
          <span class="pfd-badge ${badgeCls}">${badgeTxt}</span>
        </div>
        <div class="pfd-kpis">
          <div class="pfd-kpi"><span>原材直卖总价</span><b>${f.cost} <small>碎钱</small></b></div>
          <div class="pfd-arrow">${gi('arrow-right', 14)}</div>
          <div class="pfd-kpi"><span>做成家具售价</span><b>${f.price} <small>碎钱</small></b></div>
          <div class="pfd-kpi hi"><span>单件净收益</span><b class="${isGain ? 'pos' : 'neg'}">${isGain ? '+' : ''}${f.profit} <small>碎钱</small></b></div>
        </div>
        <div class="pfd-parts">
          ${f.parts.map((p) => `<span class="pfd-chip" role="button" tabindex="0" data-pf-mat="${A.esc(p.token)}">${A.esc(p.token)} ×${p.qty} <small>(单价${p.unitPrice}·小计${p.subtotal})</small></span>`).join('')}
        </div>
        <button type="button" class="tk-inline-cta" data-pf-goto="furniture:${A.esc(nm)}">
          ${gi('chart-bar', 15)}<span>去赚钱账本对比全部 300 款手工家具暴利榜 →</span>
        </button>
      </div>`;
    }

    // 2. 含菜谱食物详情卡
    if (it._cat === 'foods' && idx.foodByName.has(nm)) {
      const fd = idx.foodByName.get(nm);
      const m = fd.min;
      const isGain = m.profit > 0;
      const badgeCls = isGain ? 'boom' : 'warn';
      const badgeTxt = isGain
        ? `${gi('trend-up', 13)}<span>可赚钱料理 · 最低选材净赚 +${m.profit} (${m.ratio}×)</span>`
        : `${gi('shield-warning', 13)}<span>卖店亏 ${m.profit} 碎钱 · 宜自用回体 (+${fd.energy}体) 或送礼</span>`;

      const cropWarn = fd.crop.totalCost > m.totalCost
        ? `<div class="pfd-note">${gi('lightbulb', 13)} <span>选材秘诀：按上方推荐拾荒食材仅需 <b>${m.totalCost} 碎钱</b>；若投入自种普通农作物成本将升至 <b>${fd.crop.totalCost} 碎钱</b>（卖店净亏 ${fd.crop.profit} 碎钱）。</span></div>`
        : '';

      return `<div class="block pf-detail-box ${badgeCls}">
        <div class="pfd-head">
          <h3>${gi('cooking-pot', 16)} 烹饪成本、售价 &amp; 回体精算</h3>
          <span class="pfd-badge ${badgeCls}">${badgeTxt}</span>
        </div>
        <div class="pfd-kpis">
          <div class="pfd-kpi"><span>最低食材成本</span><b>${m.totalCost} <small>碎钱</small></b></div>
          <div class="pfd-arrow">${gi('arrow-right', 14)}</div>
          <div class="pfd-kpi"><span>成菜出售价</span><b>${fd.price} <small>碎钱</small></b></div>
          <div class="pfd-kpi hi"><span>回体性价比</span><b>+${m.ePerCoin} <small>体力/碎钱</small></b></div>
        </div>
        <div class="pfd-parts">
          ${m.parts.map((p) => `<span class="pfd-chip" role="button" tabindex="0" data-pf-mat="${A.esc(p.chosenName)}">${p.isGeneric ? `${A.esc(p.token)} → 荐·<b>${A.esc(p.chosenName)}</b>` : A.esc(p.token)} ×${p.qty} <small>(${p.subtotal}碎钱)</small></span>`).join('')}
        </div>
        ${cropWarn}
        <button type="button" class="tk-inline-cta" data-pf-goto="cooking:${A.esc(nm)}">
          ${gi('coins', 15)}<span>去赚钱账本查看 24 道正收益料理与回体神菜榜 →</span>
        </button>
      </div>`;
    }

    // 3. 原材料 / 植物 / 作物 / 鲜花 / 鱼虫 / 树果详情卡
    const rawRec = idx.rawRecByName.get(nm);
    if (!rawRec) {
      if (rawPrice != null) {
        return `<div class="block pf-detail-box neutral">
          <div class="pfd-head">
            <h3>${gi('coins', 16)} 商店回收参考价</h3>
            <span class="pfd-badge neutral">${gi('coins', 12)}<span>直卖 ${rawPrice} 碎钱</span></span>
          </div>
        </div>`;
      }
      return '';
    }

    const bestPos = rawRec.bestPositive;
    const topUsages = rawRec.usages.slice(0, 3);
    let badgeCls = 'neutral';
    let badgeTxt = `${gi('hand-coins', 13)}<span>纯直卖物产 · 单价 ${rawRec.rawPrice} 碎钱</span>`;
    if (bestPos) {
      badgeCls = bestPos.ratio >= 2 ? 'boom' : 'gain';
      badgeTxt = `${gi('trend-up', 13)}<span>推荐加工「${A.esc(bestPos.targetName)}」· 溢价 ${bestPos.ratio}× (+${bestPos.profit})</span>`;
    } else if (rawRec.usages.length > 0) {
      badgeCls = 'warn';
      badgeTxt = `${gi('shield-warning', 13)}<span>直卖原材最赚 (${rawRec.rawPrice}碎钱) · 下锅加工反亏</span>`;
    }

    const usageRowsHTML = topUsages.length
      ? `<div class="pfd-usages">
          ${topUsages.map((u) => {
            const pos = u.profit > 0;
            return `<div class="pfd-urow" role="button" tabindex="0" data-pf-jump="${u.cat}:${A.esc(u.targetName)}">
              <span class="pfd-ukind">${gi(u.kind === 'furniture' ? 'hammer' : 'cooking-pot', 13)}</span>
              <div class="pfd-umain">
                <b>${A.esc(u.targetName)} <small>(成品售 ${u.price} · 总成本 ${u.totalCost})</small></b>
                <span>${A.esc(u.partsSummary)}</span>
              </div>
              <span class="pfd-uval ${pos ? 'pos' : 'neg'}">${pos ? `净赚 +${u.profit} (${u.ratio}×)` : `亏 ${u.profit}`}</span>
            </div>`;
          }).join('')}
        </div>`
      : `<p class="pfd-plain">该物产不参与手工家具或菜谱消耗，获取后除留存图鉴/小栖地/友邻赠礼外，可<b>直接出售变现（${rawRec.rawPrice} 碎钱/个）</b>。</p>`;

    return `<div class="block pf-detail-box ${badgeCls}">
      <div class="pfd-head">
        <h3>${gi('scales', 16)} 原材售价与最佳变现去向</h3>
        <span class="pfd-badge ${badgeCls}">${badgeTxt}</span>
      </div>
      <div class="pfd-kpis">
        <div class="pfd-kpi"><span>原材直卖单价</span><b>${rawRec.rawPrice} <small>碎钱/个</small></b></div>
        <div class="pfd-arrow">${gi('arrow-right', 14)}</div>
        <div class="pfd-kpi hi">
          <span>${bestPos ? '最优加工折算单价' : '最高收益方式'}</span>
          <b class="${bestPos ? 'pos' : ''}">${bestPos ? `${bestPos.propUnitVal} <small>碎钱/个 (${bestPos.ratio}×)</small>` : `直接卖商店 <small>(${rawRec.rawPrice}碎钱)</small>`}</b>
        </div>
      </div>
      ${usageRowsHTML}
      <div class="pfd-actions">
        <button type="button" class="tk-inline-cta" data-pf-mat="${A.esc(nm)}">
          ${gi('calculator', 15)}<span>在赚钱账本查看「${A.esc(nm)}」全部变现方案 (${rawRec.usages.length})</span>
        </button>
        <button type="button" class="pfd-inv-btn" data-pf-addinv="${A.esc(nm)}" title="加入背包清仓计算器模拟批量收益">
          ${gi('backpack', 14)}<span>+10 入清仓包</span>
        </button>
      </div>
    </div>`;
  }

  function bindDetailProfitEvents(node) {
    const A = app();
    if (!A || !node) return;
    node.querySelectorAll('[data-pf-mat]').forEach((el) => {
      const go = (e) => {
        e.stopPropagation();
        const nm = el.dataset.pfMat;
        if (!nm) return;
        pf.mat.selected = nm;
        pf.mat.group = 'all';
        pf.mat.q = '';
        A.showView('profit', { tab: 'material', mat: nm });
      };
      el.onclick = go;
      el.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(e); } };
    });
    node.querySelectorAll('[data-pf-goto]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const [tab, q] = String(btn.dataset.pfGoto || '').split(':');
        if (tab === 'furniture') { pf.furn.q = ''; pf.furn.filter = 'all'; }
        if (tab === 'cooking') { pf.cook.q = ''; pf.cook.filter = 'all'; }
        A.showView('profit', { tab: tab || 'guide', q });
      };
    });
    node.querySelectorAll('[data-pf-jump]').forEach((row) => {
      row.onclick = (e) => {
        e.stopPropagation();
        const [cat, nm] = String(row.dataset.pfJump || '').split(':');
        if (cat && nm) A.openItemDeepLink(cat, nm);
      };
    });
    node.querySelectorAll('[data-pf-addinv]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const nm = btn.dataset.pfAddinv;
        if (!nm) return;
        pf.inv.stock[nm] = Math.min(9999, (pf.inv.stock[nm] || 0) + 10);
        pf.inv.preset = 'custom';
        saveInvStorage();
        A.showToast(`已向清仓计算器加入：${nm} +10（当前 ×${pf.inv.stock[nm]}）`, 3200, 'backpack');
      };
    });
  }

  // ==================== 赚钱账本主视图 (#profitPage) 渲染 ====================
  function buildProfitShareUrl() {
    const base = `${location.origin}${location.pathname}`;
    if (pf.tab === 'material' && pf.mat.selected) {
      return `${base}#profit/material?q=${encodeURIComponent(pf.mat.selected)}`;
    }
    return `${base}#profit/${pf.tab}`;
  }

  function syncProfitTabsUI() {
    document.querySelectorAll('#pfTabs .tk-tab').forEach((b) => {
      b.setAttribute('aria-selected', String(b.dataset.pfTab === pf.tab));
    });
  }

  async function openProfit(opts = {}) {
    const A = app();
    if (!A) return;
    if (opts.tab && ['guide', 'material', 'furniture', 'cooking', 'inventory', 'farmhunt'].includes(opts.tab)) {
      pf.tab = opts.tab;
    }
    if (opts.mat) {
      pf.mat.selected = opts.mat;
      pf.mat.group = 'all';
    }
    syncProfitTabsUI();

    const box = A.$('#pfBody');
    if (box && !pf.idx) {
      box.innerHTML = `<div class="tk-loading">${gi('coins', 16)} 正在核算谷地 2,931 项物产原材单价、家具溢价与料理配方收益…</div>`;
    }
    await Promise.all([ensureProfitIndex(), A.buildEcoIndex()]);
    renderProfitBody();
  }

  function renderProfitBody() {
    const A = app();
    const box = A?.$('#pfBody');
    const idx = pf.idx;
    if (!A || !box || !idx) return;

    if (pf.tab === 'guide') renderGuideTab(box, idx);
    else if (pf.tab === 'material') renderMaterialTab(box, idx);
    else if (pf.tab === 'furniture') renderFurnitureTab(box, idx);
    else if (pf.tab === 'cooking') renderCookingTab(box, idx);
    else if (pf.tab === 'inventory') renderInventoryTab(box, idx);
    else if (pf.tab === 'farmhunt') renderFarmHuntTab(box, idx);
  }

  // -------------------- Tab 1: 怎么赚钱 · 致富路线总览 --------------------
  function renderGuideTab(box, idx) {
    const A = app();
    const info = A.currentTimeInfo();
    const isActiveNow = (c) => {
      const p = info.activePeriod;
      const w = A.state.simWeather;
      const tOk = c['出没时间'] === p || c['出没时间'] === '全天';
      const wOk = w === '任意天气' ? c['活跃天气'] === '任意天气' : (c['活跃天气'] === w || c['活跃天气'] === '任意天气');
      return tOk && wOk;
    };

    const liveCreatures = idx.creatures
      .filter((c) => isActiveNow(c))
      .sort((a, b) => (A.num(b['售价']) || 0) - (A.num(a['售价']) || 0))
      .slice(0, 4);

    const topRatioFurn = idx.furnRows
      .filter((f) => f.profit > 0 && !f.hasRareMat)
      .sort((a, b) => b.ratio - a.ratio || b.profit - a.profit)
      .slice(0, 4);

    const topProfitFoods = idx.foodRows
      .filter((f) => f.min.profit > 0)
      .sort((a, b) => b.min.profit - a.min.profit || b.energy - a.energy)
      .slice(0, 4);

    const lossFurn = idx.furnRows.filter((f) => f.profit < 0).sort((a, b) => a.profit - b.profit);

    box.innerHTML = `
      <!-- 顶部黄金数据总览条 -->
      <div class="tk-summary-strip pf-kpi-strip">
        <div class="tk-kpi pf-kpi-gold">
          <span>${gi('hammer', 14)} 手工家具最高翻倍王</span>
          <b>得闲竹椅 · 20.0× <small>(成本4 → 售80)</small></b>
          <small class="tk-muted">300 款可定价手工家具中 296 款稳赚正溢价</small>
        </div>
        <div class="tk-kpi">
          <span>${gi('cooking-pot', 14)} 拾荒野果赚钱菜上限</span>
          <b>2.5× 溢价 <small>(成本4 → 售10 · 共24道正收益)</small></b>
          <small class="tk-muted">树果/野花/蘑菇/肉蛋奶下锅翻倍；高价农作物下锅必亏</small>
        </div>
        <div class="tk-kpi">
          <span>${gi('crown', 14)} 农田变异 &amp; 赶海单件天花板</span>
          <b>540 <small>碎钱 (焕彩果王)</small> · 277 <small>碎钱 (锦绣龙虾)</small></b>
          <small class="tk-muted">2天3茬主力作物日均 36~75/格；传说鱼鲜直接出售</small>
        </div>
      </div>

      <!-- 此刻实时来钱快报 -->
      <section class="tk-panel pf-live-radar">
        <div class="tk-panel-head">
          <div>
            <h2>${gi('live-dot', 14)} 此刻谷地实时来钱快报 <small>同步当前星历：${A.esc(info.activePeriod)} · ${A.esc(A.state.simWeather)}</small></h2>
            <p>打开游戏不知道干什么最来钱？直接照着下面三列「此刻最高时薪行动」开刷：</p>
          </div>
          <button type="button" class="tk-link-btn" data-pf-switch="inventory">${gi('backpack', 15)}<span>打开背包清仓计算器 →</span></button>
        </div>

        <div class="pf-radar-cols">
          <div class="pf-rcol">
            <div class="pf-rcol-hd">
              <b>${gi('fish', 15)} 此刻可抓高价鱼鲜 (直卖)</b>
              <button type="button" data-pf-switch="farmhunt:hunt">全榜 →</button>
            </div>
            ${liveCreatures.map((c) => `
              <div class="pf-mini-row" data-jump-item="creatures:${A.esc(c['名称'])}">
                <div class="pf-mr-ic">${A.icon(c)}</div>
                <div class="pf-mr-txt">
                  <b>${A.esc(c['名称'])}</b>
                  <small>${A.esc(c['出没地'])} · ${A.esc(c['出没时间'])}</small>
                </div>
                <span class="pf-mr-val">${A.esc(c['售价'])} 碎钱</span>
              </div>
            `).join('')}
          </div>

          <div class="pf-rcol">
            <div class="pf-rcol-hd">
              <b>${gi('hammer', 15)} 零门槛手工暴利王 (图桌制作)</b>
              <button type="button" data-pf-switch="furniture">全榜 →</button>
            </div>
            ${topRatioFurn.map((f) => `
              <div class="pf-mini-row" data-jump-item="furniture:${A.esc(f.name)}">
                <div class="pf-mr-ic">${A.icon(f.item)}</div>
                <div class="pf-mr-txt">
                  <b>${A.esc(f.name)}</b>
                  <small>成本 ${f.cost} (${A.esc(f.parts.map((p) => `${p.token}×${p.qty}`).join('+'))}) → 售 ${f.price}</small>
                </div>
                <span class="pf-mr-val pos">+${f.profit} (${f.ratio}×)</span>
              </div>
            `).join('')}
          </div>

          <div class="pf-rcol">
            <div class="pf-rcol-hd">
              <b>${gi('cooking-pot', 15)} 拾荒野果赚钱 &amp; 回体菜</b>
              <button type="button" data-pf-switch="cooking">全榜 →</button>
            </div>
            ${topProfitFoods.map((fd) => `
              <div class="pf-mini-row" data-jump-item="foods:${A.esc(fd.name)}">
                <div class="pf-mr-ic">${A.icon(fd.item)}</div>
                <div class="pf-mr-txt">
                  <b>${A.esc(fd.name)}</b>
                  <small>最低成本 ${fd.min.totalCost} → 售 ${fd.price} · +${fd.energy}体力</small>
                </div>
                <span class="pf-mr-val pos">+${fd.min.profit} (${fd.min.ratio}×)</span>
              </div>
            `).join('')}
          </div>
        </div>
      </section>

      <!-- 四大阶段怎么赚钱完整流派手账 -->
      <section class="tk-panel">
        <div class="tk-panel-head">
          <div>
            <h2>${gi('compass', 18)} 谷地四大赚钱流派与阶段路线图 <small>从开荒第一桶金到日入数千碎钱</small></h2>
            <p>所有收益倍率均基于《谷地档案》全量实测售价与配方数据库实时验算，点任意词条可直接查看材料产地或加入备料车。</p>
          </div>
        </div>

        <div class="pf-playbook-grid">
          <article class="pf-play-card">
            <div class="pf-pc-badge">阶段 1 · 零本金开荒暴利</div>
            <h3>${gi('log', 17)} 砍竹搓椅 + 摇果煮茶流</h3>
            <p>新手最容易犯的错是把<b>竹子 (1碎钱)</b>、<b>寒松木 (2碎钱)</b>、<b>1星野花 (2碎钱)</b> 直接卖给商店。去手工图桌搓成竹椅或挂画，单材价值直接翻 <b>4 倍 ~ 20 倍</b>！摇树掉的 2 碎钱树果与平菇用来煮 3 星茶饮，既翻 <b>2.5 倍</b>又能低成本补满体力继续肝采集。</p>
            <div class="pf-formula-list">
              <div class="pf-fline" data-jump-item="furniture:得闲竹椅"><span>竹子×4 (原材仅 4)</span><b>→ 得闲竹椅 售 80 (+76 · 20×)</b></div>
              <div class="pf-fline" data-jump-item="furniture:得闲茶几"><span>竹子×4 + 碎木×4 (原材 12)</span><b>→ 得闲茶几 售 92 (+80 · 7.7×)</b></div>
              <div class="pf-fline" data-jump-item="furniture:白风铃草挂画"><span>1星野花×5 + 寒松木×5 (原材 20)</span><b>→ 5款花卉挂画 售 80 (+60 · 4.0×)</b></div>
              <div class="pf-fline" data-jump-item="foods:和煦花果茶"><span>树果×1 + 1星花×1 (原材 4)</span><b>→ 和煦花果茶 售 10 (+6 · 2.5×)</b></div>
            </div>
            <button type="button" class="pf-play-cta" data-pf-preset="bamboo">${gi('calculator', 14)}<span>载入「后山砍竹采花包」实算收益 →</span></button>
          </article>

          <article class="pf-play-card">
            <div class="pf-pc-badge">阶段 2 · 中期批量印钞机</div>
            <h3>${gi('ore', 17)} 星屿矿工 + 手工大宗变现流</h3>
            <p>乘星海航线跳岛敲<b>铁矿石 (20)</b>、<b>石英 (20)</b>、<b>流金石 (150)</b> 并开箱攒<b>树胶 (20)</b>。全系矿石与花箱图纸在图桌拥有稳定 <b>+20% (1.2×)</b> 工业级溢价，且单笔吞吐量极高，一锤子就能把整组矿石多变现上百碎钱。</p>
            <div class="pf-formula-list">
              <div class="pf-fline" data-jump-item="furniture:绿意铁桥"><span>铁矿石×30 (原材 600)</span><b>→ 绿意铁桥 售 720 (单件净赚 +120)</b></div>
              <div class="pf-fline" data-jump-item="furniture:缤纷大花马齿苋"><span>5色4星杂交花 (原材 552)</span><b>→ 缤纷花箱 售 662 (单件净赚 +110)</b></div>
              <div class="pf-fline" data-jump-item="furniture:萤雪岩沙发"><span>流金石×2 + 铁矿/石英×5 (400)</span><b>→ 萤雪岩三件套 售 480 (净赚 +80)</b></div>
              <div class="pf-fline" data-jump-item="furniture:露芽星地板"><span>树胶×10 + 铁矿/石英×10 (400)</span><b>→ 露芽星墙地 售 480 (净赚 +80)</b></div>
            </div>
            <button type="button" class="pf-play-cta" data-pf-switch="furniture:high">${gi('hammer', 14)}<span>查看单件净赚 ≥+50 碎钱家具榜 →</span></button>
          </article>

          <article class="pf-play-card">
            <div class="pf-pc-badge">阶段 3 · 高时薪主动现金流</div>
            <h3>${gi('butterfly', 17)} 潮汐赶海 &amp; 雨夜传说狩猎流</h3>
            <p>吃一份低成本<b>多彩萃蔬汁 (+50体，成本仅6)</b>，直奔<b>潮汐带</b>与<b>山地湖泊</b>。海岸传说甲壳与深海螺贝全天刷新且单价高达 <b>220~277 碎钱</b>；夜晚加蹲深海珊瑚蟹，雨天蹲招潮蟹 —— <b>切记全部直接卖原材，千万别下锅！</b></p>
            <div class="pf-formula-list">
              <div class="pf-fline" data-jump-item="creatures:锦绣龙虾"><span>潮汐带 · 全天任意天气</span><b>→ 锦绣龙虾 直卖 277 碎钱</b></div>
              <div class="pf-fline" data-jump-item="creatures:海神后海螯虾"><span>潮汐带 · 全天任意天气</span><b>→ 海神后海螯虾 直卖 263 碎钱</b></div>
              <div class="pf-fline" data-jump-item="creatures:深海珊瑚蟹"><span>潮汐带 · 夜晚 18:00–06:00</span><b>→ 深海珊瑚蟹 直卖 250 碎钱</b></div>
              <div class="pf-fline" data-jump-item="creatures:哲罗鲑"><span>山地湖泊 · 全天河鱼王</span><b>→ 哲罗鲑 直卖 220 碎钱</b></div>
            </div>
            <button type="button" class="pf-play-cta" data-pf-switch="farmhunt:hunt">${gi('fish', 14)}<span>打开高价鱼虫实时狩猎与盯盘榜 →</span></button>
          </article>

          <article class="pf-play-card">
            <div class="pf-pc-badge">阶段 4 · 后期农田被动天花板</div>
            <h3>${gi('crown', 17)} 2天3茬主力轮作 &amp; 焕彩果王流</h3>
            <p>17 种作物分两档：1天1茬作物（小麦/水稻/辣椒/大蒜/火龙果）日均仅 <b>12 碎钱/天</b>；而 12 种 <b>2天成熟×可收3茬作物</b>（草莓/玉米/番茄/甜瓜/蓝莓/菠萝等）普通单株总产 <b>72 碎钱（日均 36/天，3倍收益！）</b>，催化果王后单颗飙至 <b>300~540 碎钱</b>！</p>
            <div class="pf-formula-list">
              <div class="pf-fline" data-jump-item="plants:草莓"><span>2天×3茬普通作物 (12款并列)</span><b>→ 单株总产 72 · 日均 36/格</b></div>
              <div class="pf-fline" data-jump-item="plants:丰硕草莓"><span>同种连片变异「丰硕果实」</span><b>→ 单株总产 150 · 日均 75/格</b></div>
              <div class="pf-fline" data-jump-item="plants:梦幻果王玉米"><span>丰硕+奇异母株不摘催化果王</span><b>→ 梦幻果王 单颗直卖 300 碎钱</b></div>
              <div class="pf-fline" data-pf-hybrid-crop="草莓"><span>Lv.12 农田进阶「焕彩果王」</span><b>→ 最高档焕彩果王 单颗 540 碎钱</b></div>
            </div>
            <button type="button" class="pf-play-cta" data-pf-switch="farmhunt:crop">${gi('grains', 14)}<span>对比 17 种作物全变异阶梯收益表 →</span></button>
          </article>
        </div>
      </section>

      <!-- 三大破产防亏铁律（红黑榜） -->
      <section class="tk-panel pf-trap-panel">
        <div class="tk-panel-head">
          <div>
            <h2>${gi('shield-warning', 18)} 谷地赚钱三大防亏铁律 <small>避开这些隐形吞金陷阱，少亏就是多赚</small></h2>
          </div>
        </div>
        <div class="pf-trap-grid">
          <div class="pf-trap-card">
            <b>${gi('trend-down', 15)} 铁律一：高价农作物与果王千万别做菜卖店</b>
            <p>谷地常规料理售价固定为 <b>3星 10 / 4星 20 / 5星梦幻菜 50 碎钱</b>（仅 8 道无配方奇迹盛宴为 200）。一旦把 <b>24 碎钱的番茄/草莓</b> 或 <b>300 碎钱的梦幻果王</b> 煮成菜卖给商店，每做一道立亏 <b>-28 至 -300 碎钱</b>！料理只用 <b>2 碎钱野果/蘑菇/肉蛋奶</b> 做来卖钱或自用回体。</p>
          </div>
          <div class="pf-trap-card">
            <b>${gi('warning', 15)} 铁律二：认准全部 ${lossFurn.length} 张「倒亏钱」的手工家具图纸</b>
            <p>全图鉴 300 款可定价手工家具里只有这 <b>${lossFurn.length} 款成品卖价低于原材总价</b>（仅供造景摆设或盖章收录，切勿批量搓来卖钱）：</p>
            <div class="pf-loss-chips">
              ${lossFurn.map((f) => `<button type="button" class="pf-loss-chip" data-jump-item="furniture:${A.esc(f.name)}">${A.esc(f.name)} <small>(本${f.cost}→售${f.price} · 亏${f.profit})</small></button>`).join('')}
            </div>
          </div>
          <div class="pf-trap-card">
            <b>${gi('trend-up', 15)} 铁律三：这 6 种底材严禁直接丢商店贱卖</b>
            <p>背包满了也别直卖以下廉价原材，去图桌/灶台点两下身价立涨：</p>
            <div class="pf-gain-chips">
              ${[
                ['竹子', '直卖1 → 做竹椅折20 (20×)'],
                ['碎木', '直卖2 → 配竹子做茶几 (7.7×)'],
                ['寒松木', '直卖2 → 配野花做挂画 (4.0×)'],
                ['白风铃草', '直卖2 → 做挂画折8 (4.0×)'],
                ['苹果', '直卖2 → 做花果茶折5 (2.5×)'],
                ['铁矿石', '直卖20 → 做绿意铁桥 (+120/座)'],
              ].map(([mName, tip]) => `<button type="button" class="pf-gain-chip" data-pf-pickmat="${mName}"><b>${mName}</b> <small>${tip}</small></button>`).join('')}
            </div>
          </div>
        </div>
      </section>
    `;

    bindCommonProfitJumps(box);
  }

  // -------------------- Tab 2: 原材变现反查器 --------------------
  function renderMaterialTab(box, idx) {
    const A = app();
    const q = pf.mat.q.trim().toLowerCase();

    let list = idx.rawItems.filter((r) => {
      if (pf.mat.group !== 'all' && r.group !== pf.mat.group) return false;
      if (q && !r.name.toLowerCase().includes(q) && !String(r.item['类型'] || '').toLowerCase().includes(q)) return false;
      return true;
    });

    const sorters = {
      mult: (a, b) => (b.bestPositive?.ratio || 0) - (a.bestPositive?.ratio || 0) || (b.bestPositive?.profit || -999) - (a.bestPositive?.profit || -999) || b.rawPrice - a.rawPrice,
      profit: (a, b) => (b.bestPositive?.profit || -999) - (a.bestPositive?.profit || -999) || (b.bestPositive?.ratio || 0) - (a.bestPositive?.ratio || 0) || b.rawPrice - a.rawPrice,
      raw: (a, b) => b.rawPrice - a.rawPrice || (b.bestPositive?.ratio || 0) - (a.bestPositive?.ratio || 0),
    };
    list.sort(sorters[pf.mat.sort] || sorters.mult);

    if (!pf.mat.selected || !idx.rawRecByName.has(pf.mat.selected)) {
      pf.mat.selected = (list[0] || idx.rawItems[0])?.name || '竹子';
    }
    const sel = idx.rawRecByName.get(pf.mat.selected);

    const groups = [
      ['all', '全部原材', 'grid-four'],
      ['wood', '木材竹草', 'log'],
      ['ore', '矿石晶石', 'ore'],
      ['forage', '野果蘑菇食材', 'orange'],
      ['crop', '农田作物', 'grains'],
      ['flower', '温室鲜花', 'flower'],
      ['creature', '鱼虫海鲜', 'fish'],
    ];

    const hotPicks = ['竹子', '碎木', '寒松木', '白风铃草', '铁矿石', '流金石', '苹果', '竹笋', '平菇', '小麦', '草莓', '梦幻果王玉米', '锦绣龙虾']
      .filter((nm) => idx.rawRecByName.has(nm));

    const posUsages = sel ? sel.usages.filter((u) => u.profit > 0) : [];
    const lossUsages = sel ? sel.usages.filter((u) => u.profit <= 0) : [];
    const islets = sel ? (A.eco.isletsByItem.get(sel.name) || []) : [];

    box.innerHTML = `
      <section class="tk-panel">
        <div class="tk-calc-controls">
          <div class="tk-pill-group">
            ${groups.map(([gk, gl, gic]) => `<button type="button" class="tk-f-pill" data-mat-grp="${gk}" aria-pressed="${pf.mat.group === gk}">${gi(gic, 13)}<span>${gl}</span></button>`).join('')}
          </div>
          <div class="tk-sel-group">
            <input type="search" id="pfMatSearch" class="tk-inline-search" value="${A.esc(pf.mat.q)}" placeholder="搜任意原材名（如 竹子、铁矿石、苹果、玉米）…">
            <select id="pfMatSort">
              <option value="mult" ${pf.mat.sort === 'mult' ? 'selected' : ''}>按最高加工翻倍倍率</option>
              <option value="profit" ${pf.mat.sort === 'profit' ? 'selected' : ''}>按单次加工最高净赚</option>
              <option value="raw" ${pf.mat.sort === 'raw' ? 'selected' : ''}>按原材直卖单价最高</option>
            </select>
          </div>
        </div>

        <div class="pf-hot-bar">
          <span class="pf-hot-lbl">${gi('fire', 13)} 热门速查：</span>
          ${hotPicks.map((nm) => {
            const r = idx.rawRecByName.get(nm);
            const bp = r?.bestPositive;
            return `<button type="button" class="pf-hot-chip ${pf.mat.selected === nm ? 'on' : ''}" data-sel-mat="${A.esc(nm)}">
              <span>${A.esc(nm)}</span>
              <small>${bp ? `${bp.ratio}×` : `直卖${r.rawPrice}`}</small>
            </button>`;
          }).join('')}
        </div>

        <div class="pf-mat-workbench">
          <!-- 左侧：原材料名录列表 -->
          <div class="pf-mat-list" role="listbox" aria-label="原材料列表">
            ${list.slice(0, 120).map((r) => {
              const bp = r.bestPositive;
              const active = r.name === pf.mat.selected;
              return `<div class="pf-mat-item ${active ? 'active' : ''}" role="option" aria-selected="${active}" data-sel-mat="${A.esc(r.name)}">
                <div class="pf-mi-ic">${A.icon(r.item)}</div>
                <div class="pf-mi-body">
                  <div class="pf-mi-top">
                    <b>${A.esc(r.name)}</b>
                    <span class="tk-tag-lite">${RAW_GROUP_LABELS[r.group] || '物产'}</span>
                  </div>
                  <small>直卖 <b>${r.rawPrice}</b> 碎钱${bp ? ` → 做「${A.esc(bp.targetName)}」净赚 +${bp.profit}` : ' · 直接卖原材最划算'}</small>
                </div>
                <div class="pf-mi-badge ${bp ? (bp.ratio >= 2 ? 'boom' : 'gain') : 'raw'}">
                  ${bp ? `<b>${bp.ratio}×</b><small>+${bp.profit}</small>` : `<b>${r.rawPrice}</b><small>直卖</small>`}
                </div>
              </div>`;
            }).join('') || '<div class="tk-empty-box"><p>未匹配到对应原材料</p></div>'}
          </div>

          <!-- 右侧：选中原材料的全去向深度收益账单 -->
          <div class="pf-mat-detail">
            ${sel ? `
              <div class="pf-md-hero">
                <div class="pf-md-ic" data-jump-item="${sel.cat}:${A.esc(sel.name)}">${A.icon(sel.item)}</div>
                <div class="pf-md-title">
                  <div class="pf-md-trow">
                    <h2 data-jump-item="${sel.cat}:${A.esc(sel.name)}">${A.esc(sel.name)}</h2>
                    <span class="tk-tag-lite">${RAW_GROUP_LABELS[sel.group] || '原材'}</span>
                    <button type="button" class="tk-btn-lite" data-add-inv="${A.esc(sel.name)}:10">${gi('backpack', 13)}<span>+10 加入清仓计算器</span></button>
                  </div>
                  <p class="pf-md-src">
                    ${A.esc(Array.isArray(sel.item['获得途径']) ? sel.item['获得途径'].join(' / ') : (sel.item['获得途径'] || sel.item['出没地'] || sel.item['产地'] || '谷地采集 / 种植'))}
                    ${islets.length ? ` · 产出星屿：${islets.slice(0, 3).map((x) => A.esc(x.name)).join('、')}` : ''}
                  </p>
                </div>
              </div>

              <!-- 核心结论对比卡 -->
              <div class="pf-verdict-strip ${sel.bestPositive ? 'is-craft' : 'is-raw'}">
                <div class="pf-vd-box">
                  <span>方案 A · 直接卖给商店</span>
                  <b>${sel.rawPrice} <small>碎钱 / 个</small></b>
                  <small>${sel.bestPositive ? '不加工直卖会损失加工溢价' : '当前最高收益方案（无需加工）'}</small>
                </div>
                <div class="pf-vd-vs">${gi('arrows-lr', 18)}</div>
                <div class="pf-vd-box hi">
                  <span>方案 B · ${sel.bestPositive ? `最优加工：${A.esc(sel.bestPositive.targetName)}` : '加工做菜 / 做家具'}</span>
                  ${sel.bestPositive ? `
                    <b class="pos">折合 ${sel.bestPositive.propUnitVal} <small>碎钱 / 个 (${sel.bestPositive.ratio}×)</small></b>
                    <small>成品售 ${sel.bestPositive.price} − 总成本 ${sel.bestPositive.totalCost} = <b>单件净赚 +${sel.bestPositive.profit} 碎钱</b></small>
                  ` : `
                    <b>${sel.usages.length ? '全部配方均低于原材价' : '无消耗此物产的配方'}</b>
                    <small>${sel.usages.length ? `下锅后最高仅售 ${sel.usages[0].price} 碎钱，直卖立省亏损！` : '留足收藏/送礼后直接卖商店变现即可'}</small>
                  `}
                </div>
              </div>

              ${posUsages.length ? `
                <div class="pf-sec-block">
                  <h3>${gi('trend-up', 16)} 赚钱加工方案 (${posUsages.length} 款正溢价成品)</h3>
                  <div class="tk-rank-table">
                    ${posUsages.map((u, idxNo) => {
                      const inCart = tkApi()?.cartQtyOf?.(u.cat, u.targetName) || 0;
                      return `<div class="tk-rank-row">
                        <span class="tk-rk-no ${idxNo < 3 ? 'top' : ''}">${idxNo + 1}</span>
                        <div class="tk-rk-ic" data-jump-item="${u.cat}:${A.esc(u.targetName)}">${A.icon(u.targetItem)}</div>
                        <div class="tk-rk-main" data-jump-item="${u.cat}:${A.esc(u.targetName)}">
                          <div class="tk-rk-title">
                            <b>${A.esc(u.targetName)}</b>
                            <span class="tk-tag-lite">${u.kind === 'furniture' ? `${gi('hammer', 11)} 手工家具` : `${gi('cooking-pot', 11)} 料理 (+${u.energy}体)`}</span>
                            ${u.hasRareCompanion ? `<span class="tk-tag-lite">${gi('sparkle', 11)} 需配高阶矿/材</span>` : ''}
                          </div>
                          <small class="pf-row-sub">配方成本 <b>${u.totalCost}</b> (${A.esc(u.partsSummary)}) → 成品卖 <b>${u.price} 碎钱</b> · 折算单材 <b>${u.propUnitVal}</b>/个</small>
                        </div>
                        <div class="tk-rk-metric">
                          <b class="pos">+${u.profit}</b>
                          <small>${u.ratio}× 溢价</small>
                        </div>
                        <button type="button" class="tk-mini-cart ${inCart ? 'on' : ''}" data-quick-cart="${u.cat}:${A.esc(u.targetName)}">${inCart ? `${gi('basket', 12)}×${inCart}` : '+备料'}</button>
                      </div>`;
                    }).join('')}
                  </div>
                </div>
              ` : ''}

              ${lossUsages.length ? `
                <div class="pf-sec-block">
                  <h3>${gi('shield-warning', 16)} 卖店亏本预警 (${lossUsages.length} 款 · 仅限开图鉴/自用回体，切勿做了卖钱)</h3>
                  <div class="tk-rank-table">
                    ${lossUsages.slice(0, 18).map((u) => `
                      <div class="tk-rank-row pf-row-loss" data-jump-item="${u.cat}:${A.esc(u.targetName)}">
                        <div class="tk-rk-ic">${A.icon(u.targetItem)}</div>
                        <div class="tk-rk-main">
                          <div class="tk-rk-title">
                            <b>${A.esc(u.targetName)}</b>
                            <span class="tk-tag-lite">${u.kind === 'furniture' ? '家具' : `料理 · +${u.energy}体`}</span>
                            ${u.buff ? `<span class="tk-tag-buff">${A.esc(u.buff)}</span>` : ''}
                          </div>
                          <small class="pf-row-sub">原材总值 <b>${u.totalCost}</b> (${A.esc(u.partsSummary)}) → 成品仅售 <b>${u.price} 碎钱</b></small>
                        </div>
                        <div class="tk-rk-metric">
                          <b class="neg">${u.profit}</b>
                          <small>卖店净亏</small>
                        </div>
                      </div>
                    `).join('')}
                  </div>
                </div>
              ` : ''}
            ` : ''}
          </div>
        </div>
      </section>
    `;

    box.querySelectorAll('[data-mat-grp]').forEach((b) => {
      b.onclick = () => { pf.mat.group = b.dataset.matGrp; renderMaterialTab(box, idx); };
    });
    const mSearch = box.querySelector('#pfMatSearch');
    if (mSearch) {
      mSearch.oninput = (e) => {
        pf.mat.q = e.target.value;
        const pos = e.target.selectionStart;
        renderMaterialTab(box, idx);
        const again = box.querySelector('#pfMatSearch');
        if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch {} }
      };
    }
    const mSort = box.querySelector('#pfMatSort');
    if (mSort) mSort.onchange = () => { pf.mat.sort = mSort.value; renderMaterialTab(box, idx); };

    box.querySelectorAll('[data-sel-mat]').forEach((el) => {
      el.onclick = () => {
        pf.mat.selected = el.dataset.selMat;
        history.replaceState(null, '', `#profit/material?q=${encodeURIComponent(pf.mat.selected)}`);
        renderMaterialTab(box, idx);
      };
    });

    bindCommonProfitJumps(box);
  }

  // -------------------- Tab 3: 手工家具加工暴利榜 (300 款) --------------------
  function renderFurnitureTab(box, idx) {
    const A = app();
    const q = pf.furn.q.trim().toLowerCase();

    // 统计高频制作材料供下拉快筛
    const matFreq = new Map();
    for (const f of idx.furnRows) {
      for (const p of f.parts) matFreq.set(p.token, (matFreq.get(p.token) || 0) + 1);
    }
    const topMats = [...matFreq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 24);

    let rows = idx.furnRows.filter((f) => {
      if (pf.furn.filter === 'boom' && f.ratio < 2) return false;
      if (pf.furn.filter === 'high' && f.profit < 50) return false;
      if (pf.furn.filter === 'wood' && (f.matTag !== 'wood' || f.profit <= 0)) return false;
      if (pf.furn.filter === 'ore' && (f.matTag !== 'ore' || f.profit <= 0)) return false;
      if (pf.furn.filter === 'flower' && (f.matTag !== 'flower' || f.profit <= 0)) return false;
      if (pf.furn.filter === 'loss' && f.profit >= 0) return false;
      if (pf.furn.matFilter && !f.parts.some((p) => p.token === pf.furn.matFilter)) return false;
      if (q && !f.name.toLowerCase().includes(q) && !f.set.toLowerCase().includes(q) && !f.parts.some((p) => p.token.toLowerCase().includes(q))) return false;
      return true;
    });

    const sorters = {
      ratio: (a, b) => b.ratio - a.ratio || b.profit - a.profit,
      profit: (a, b) => b.profit - a.profit || b.ratio - a.ratio,
      perMat: (a, b) => b.perMat - a.perMat || b.profit - a.profit,
      price: (a, b) => b.price - a.price || b.profit - a.profit,
      loss: (a, b) => a.profit - b.profit || a.ratio - b.ratio,
    };
    const effectiveSort = pf.furn.filter === 'loss' ? 'loss' : pf.furn.sort;
    rows.sort(sorters[effectiveSort] || sorters.ratio);

    const boomCount = idx.furnRows.filter((x) => x.ratio >= 2).length;
    const highCount = idx.furnRows.filter((x) => x.profit >= 50).length;
    const lossCount = idx.furnRows.filter((x) => x.profit < 0).length;
    const maxProfit = Math.max(1, ...rows.map((r) => Math.abs(r.profit)));
    const top1 = rows[0];

    const filters = [
      ['all', `全部图纸 (${idx.furnRows.length})`, 'hammer'],
      ['boom', `暴利翻倍 ≥2× (${boomCount})`, 'fire'],
      ['high', `单件净赚 ≥+50 (${highCount})`, 'coins'],
      ['wood', '竹木草零门槛', 'log'],
      ['ore', '矿石晶石变现', 'ore'],
      ['flower', '鲜花昆虫造景', 'flower'],
      ['loss', `亏本避坑 (${lossCount})`, 'shield-warning'],
    ];

    box.innerHTML = `
      <section class="tk-panel">
        <div class="tk-calc-controls">
          <div class="tk-pill-group">
            ${filters.map(([fk, fl, fic]) => `<button type="button" class="tk-f-pill" data-furn-f="${fk}" aria-pressed="${pf.furn.filter === fk}">${gi(fic, 13)}<span>${fl}</span></button>`).join('')}
          </div>
          <div class="tk-sel-group">
            <input type="search" id="pfFurnSearch" class="tk-inline-search" value="${A.esc(pf.furn.q)}" placeholder="搜家具名、套组或材料…">
            <select id="pfFurnMatSel">
              <option value="">按消耗原材筛选</option>
              ${topMats.map(([mn, cnt]) => `<option value="${A.esc(mn)}" ${pf.furn.matFilter === mn ? 'selected' : ''}>${A.esc(mn)} (${cnt}款)</option>`).join('')}
            </select>
            <select id="pfFurnSortSel">
              <option value="ratio" ${pf.furn.sort === 'ratio' ? 'selected' : ''}>按溢价倍率排序 (最高 20×)</option>
              <option value="profit" ${pf.furn.sort === 'profit' ? 'selected' : ''}>按单件净赚碎钱排序 (最高 +120)</option>
              <option value="perMat" ${pf.furn.sort === 'perMat' ? 'selected' : ''}>按每份材料净赚排序</option>
              <option value="price" ${pf.furn.sort === 'price' ? 'selected' : ''}>按成品总售价排序</option>
              <option value="loss" ${pf.furn.sort === 'loss' ? 'selected' : ''}>按亏损金额排序 (避坑)</option>
            </select>
          </div>
        </div>

        ${top1 ? `<div class="tk-highlight-tip">${gi(top1.profit >= 0 ? 'lightbulb' : 'warning', 15)} ${
          top1.profit >= 0
            ? `当前榜单冠军：<b>${A.esc(top1.name)}</b> — 原材总成本仅 <b>${top1.cost} 碎钱</b>（${A.esc(top1.parts.map((p) => `${p.token}×${p.qty}`).join('、'))}），做成家具直卖 <b>${top1.price} 碎钱</b>，单件净赚 <b>+${top1.profit} 碎钱 (${top1.ratio}×)</b>！`
            : `亏本警示榜首：<b>${A.esc(top1.name)}</b> — 原材直卖可达 <b>${top1.cost} 碎钱</b>，做成家具仅卖 <b>${top1.price} 碎钱</b>，每做一件倒亏 <b>${top1.profit} 碎钱</b>！`
        }</div>` : ''}

        <div class="tk-rank-table">
          ${rows.slice(0, 120).map((r, idxNo) => {
            const isPos = r.profit >= 0;
            const inCart = tkApi()?.cartQtyOf?.('furniture', r.name) || 0;
            return `<div class="tk-rank-row ${!isPos ? 'pf-row-loss' : ''}">
              <span class="tk-rk-no ${idxNo < 3 && isPos ? 'top' : ''}">${idxNo + 1}</span>
              <div class="tk-rk-ic" data-jump-item="furniture:${A.esc(r.name)}">${A.icon(r.item)}</div>
              <div class="tk-rk-main" data-jump-item="furniture:${A.esc(r.name)}">
                <div class="tk-rk-title">
                  <b>${A.esc(r.name)}</b>
                  ${r.set ? `<span class="tk-tag-lite">套组·${A.esc(r.set)}</span>` : ''}
                  <span class="pf-mult-pill ${r.ratio >= 2 ? 'boom' : isPos ? 'gain' : 'loss'}">${r.ratio}×</span>
                </div>
                <div class="tk-bar-wrap">
                  <div class="tk-bar ${!isPos ? 'danger' : r.ratio >= 2 ? '' : 'cyan'}"><i style="width:${Math.max(6, Math.round((Math.abs(r.profit) / maxProfit) * 100))}%"></i></div>
                  <small>原材成本 <b>${r.cost}</b>（${A.esc(r.parts.map((p) => `${p.token}×${p.qty}[${p.subtotal}]`).join(' + '))}）→ 成品卖 <b>${r.price} 碎钱</b> · 单材均赚 ${r.perMat >= 0 ? '+' : ''}${r.perMat}</small>
                </div>
              </div>
              <div class="tk-rk-metric">
                <b class="${isPos ? 'pos' : 'neg'}">${isPos ? '+' : ''}${r.profit}</b>
                <small>${isPos ? '净赚碎钱' : '倒亏碎钱'}</small>
              </div>
              <button type="button" class="tk-mini-cart ${inCart ? 'on' : ''}" data-quick-cart="furniture:${A.esc(r.name)}">${inCart ? `${gi('basket', 12)}×${inCart}` : '+备料'}</button>
            </div>`;
          }).join('') || '<div class="tk-empty-box"><p>当前筛选条件下没有匹配的手工家具图纸</p></div>'}
        </div>
      </section>
    `;

    box.querySelectorAll('[data-furn-f]').forEach((b) => {
      b.onclick = () => { pf.furn.filter = b.dataset.furnF; renderFurnitureTab(box, idx); };
    });
    const fSearch = box.querySelector('#pfFurnSearch');
    if (fSearch) {
      fSearch.oninput = (e) => {
        pf.furn.q = e.target.value;
        const pos = e.target.selectionStart;
        renderFurnitureTab(box, idx);
        const again = box.querySelector('#pfFurnSearch');
        if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch {} }
      };
    }
    const fMat = box.querySelector('#pfFurnMatSel');
    if (fMat) fMat.onchange = () => { pf.furn.matFilter = fMat.value; renderFurnitureTab(box, idx); };
    const fSort = box.querySelector('#pfFurnSortSel');
    if (fSort) fSort.onchange = () => { pf.furn.sort = fSort.value; renderFurnitureTab(box, idx); };

    bindCommonProfitJumps(box);
  }

  // -------------------- Tab 4: 料理溢价 & 回体精算榜 (153 款) --------------------
  function renderCookingTab(box, idx) {
    const A = app();
    const strat = pf.cook.strategy; // 'min' | 'crop'
    const q = pf.cook.q.trim().toLowerCase();
    const tools = [...new Set(idx.foodRows.map((f) => f.tool).filter(Boolean))];

    const evalOf = (f) => (strat === 'crop' ? f.crop : f.min);
    const profitCount = idx.foodRows.filter((f) => evalOf(f).profit > 0).length;

    let rows = idx.foodRows.filter((f) => {
      const ev = evalOf(f);
      if (pf.cook.filter === 'profit' && ev.profit <= 0) return false;
      if (pf.cook.filter === 'stamina' && (ev.totalCost > 12 || f.energy < 35)) return false;
      if (pf.cook.filter === 'buff' && !f.buff) return false;
      if (pf.cook.filter === 'loss' && ev.profit >= -30) return false;
      if (pf.cook.tool && f.tool !== pf.cook.tool) return false;
      if (q && !f.name.toLowerCase().includes(q) && !f.recipeRaw.toLowerCase().includes(q) && !f.buff.toLowerCase().includes(q)) return false;
      return true;
    });

    const sorters = {
      profit: (a, b) => evalOf(b).profit - evalOf(a).profit || evalOf(b).ratio - evalOf(a).ratio || b.energy - a.energy,
      ratio: (a, b) => evalOf(b).ratio - evalOf(a).ratio || evalOf(b).profit - evalOf(a).profit,
      ePerCoin: (a, b) => evalOf(b).ePerCoin - evalOf(a).ePerCoin || b.energy - a.energy,
      energy: (a, b) => b.energy - a.energy || evalOf(b).ePerCoin - evalOf(a).ePerCoin,
      loss: (a, b) => evalOf(a).profit - evalOf(b).profit,
    };
    const effSort = pf.cook.filter === 'loss' ? 'loss' : pf.cook.filter === 'stamina' ? 'ePerCoin' : pf.cook.sort;
    rows.sort(sorters[effSort] || sorters.profit);

    const filters = [
      ['all', `全部菜谱 (${idx.foodRows.length})`, 'cooking-pot'],
      ['profit', `卖店净赚菜 (${profitCount})`, 'coins'],
      ['stamina', '低成本回体神菜', 'fire'],
      ['buff', '特殊增益 Buff', 'lightning'],
      ['loss', '卖店血亏避坑榜', 'shield-warning'],
    ];

    box.innerHTML = `
      <section class="tk-panel">
        <!-- 双口径食材成本切换横幅 -->
        <div class="pf-strat-banner">
          <div class="pf-sb-txt">
            <b>${gi('scales', 15)} 泛用食材槽位（如“水果/蔬菜/鲜花”）选材成本口径：</b>
            <span>切换口径即可直观看到：为什么<b>用 2 碎钱树果/野花/平菇/竹笋下锅能净赚 2.5 倍</b>，而把自种农作物丢进锅里卖店会倒亏！</span>
          </div>
          <div class="pf-strat-btns" role="group" aria-label="食材成本策略">
            <button type="button" data-cook-strat="min" aria-pressed="${strat === 'min'}">${gi('leaf', 14)}<span>最低拾荒选材 (树果/竹笋/平菇优先)</span></button>
            <button type="button" data-cook-strat="crop" aria-pressed="${strat === 'crop'}">${gi('grains', 14)}<span>自种普通农作物选材 (对比看亏损)</span></button>
          </div>
        </div>

        <div class="tk-calc-controls">
          <div class="tk-pill-group">
            ${filters.map(([fk, fl, fic]) => `<button type="button" class="tk-f-pill" data-cook-f="${fk}" aria-pressed="${pf.cook.filter === fk}">${gi(fic, 13)}<span>${fl}</span></button>`).join('')}
          </div>
          <div class="tk-sel-group">
            <input type="search" id="pfCookSearch" class="tk-inline-search" value="${A.esc(pf.cook.q)}" placeholder="搜菜名、食材或增益效果…">
            <select id="pfCookToolSel">
              <option value="">全部厨具</option>
              ${tools.map((t) => `<option value="${A.esc(t)}" ${pf.cook.tool === t ? 'selected' : ''}>${A.esc(t)}</option>`).join('')}
            </select>
            <select id="pfCookSortSel">
              <option value="profit" ${pf.cook.sort === 'profit' ? 'selected' : ''}>按卖店净赚碎钱排序</option>
              <option value="ratio" ${pf.cook.sort === 'ratio' ? 'selected' : ''}>按溢价倍率排序 (最高 2.5×)</option>
              <option value="ePerCoin" ${pf.cook.sort === 'ePerCoin' ? 'selected' : ''}>按每 1 碎钱换取体力排序</option>
              <option value="energy" ${pf.cook.sort === 'energy' ? 'selected' : ''}>按单道总回体最高排序</option>
              <option value="loss" ${pf.cook.sort === 'loss' ? 'selected' : ''}>按做菜亏损金额排序 (避坑)</option>
            </select>
          </div>
        </div>

        <div class="tk-rank-table">
          ${rows.slice(0, 100).map((f, idxNo) => {
            const ev = evalOf(f);
            const isPos = ev.profit > 0;
            const isEven = ev.profit === 0;
            const inCart = tkApi()?.cartQtyOf?.('foods', f.name) || 0;
            const partsTxt = ev.parts.map((p) => (p.isGeneric ? `${p.token}[荐:${p.chosenName} ${p.unitPrice}]×${p.qty}` : `${p.token}[${p.unitPrice}]×${p.qty}`)).join(' + ');
            return `<div class="tk-rank-row ${ev.profit < 0 ? 'pf-row-loss' : ''}">
              <span class="tk-rk-no ${idxNo < 3 && isPos ? 'top' : ''}">${idxNo + 1}</span>
              <div class="tk-rk-ic" data-jump-item="foods:${A.esc(f.name)}">${A.icon(f.item)}</div>
              <div class="tk-rk-main" data-jump-item="foods:${A.esc(f.name)}">
                <div class="tk-rk-title">
                  <b>${A.esc(f.name)}</b>
                  ${f.tool ? `<span class="tk-tag-lite">${gi('cooking-pot', 11)} ${A.esc(f.tool)}</span>` : ''}
                  <span class="tk-tag-lite">+${f.energy} 体力 (${ev.ePerCoin}体/碎钱)</span>
                  ${f.buff ? `<span class="tk-tag-buff">${gi('lightning', 11)} ${A.esc(f.buff)}</span>` : ''}
                </div>
                <small class="pf-row-sub">成本 <b>${ev.totalCost}</b>（${A.esc(partsTxt)}）→ 成菜售 <b>${f.price} 碎钱</b></small>
              </div>
              <div class="tk-rk-metric">
                <b class="${isPos ? 'pos' : isEven ? '' : 'neg'}">${isPos ? `+${ev.profit}` : ev.profit}</b>
                <small>${isPos ? `${ev.ratio}× 净赚` : isEven ? '保本' : '卖店净亏'}</small>
              </div>
              <button type="button" class="tk-mini-cart ${inCart ? 'on' : ''}" data-quick-cart="foods:${A.esc(f.name)}">${inCart ? `${gi('basket', 12)}×${inCart}` : '+备料'}</button>
            </div>`;
          }).join('') || '<div class="tk-empty-box"><p>当前口径与筛选下没有匹配的料理（试着切换至「最低拾荒选材」查看 24 道赚钱菜！）</p></div>'}
        </div>
      </section>
    `;

    box.querySelectorAll('[data-cook-strat]').forEach((b) => {
      b.onclick = () => { pf.cook.strategy = b.dataset.cookStrat; renderCookingTab(box, idx); };
    });
    box.querySelectorAll('[data-cook-f]').forEach((b) => {
      b.onclick = () => { pf.cook.filter = b.dataset.cookF; renderCookingTab(box, idx); };
    });
    const cSearch = box.querySelector('#pfCookSearch');
    if (cSearch) {
      cSearch.oninput = (e) => {
        pf.cook.q = e.target.value;
        const pos = e.target.selectionStart;
        renderCookingTab(box, idx);
        const again = box.querySelector('#pfCookSearch');
        if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch {} }
      };
    }
    const cTool = box.querySelector('#pfCookToolSel');
    if (cTool) cTool.onchange = () => { pf.cook.tool = cTool.value; renderCookingTab(box, idx); };
    const cSort = box.querySelector('#pfCookSortSel');
    if (cSort) cSort.onchange = () => { pf.cook.sort = cSort.value; renderCookingTab(box, idx); };

    bindCommonProfitJumps(box);
  }

  // -------------------- Tab 5: 背包清仓最优加工计算器 --------------------
  function renderInventoryTab(box, idx) {
    const A = app();
    const res = solveInventoryLiquidation(idx, pf.inv.stock, pf.inv.includeCooking);
    const q = pf.inv.q.trim().toLowerCase();

    const searchHits = q
      ? idx.rawItems
        .filter((r) => r.name.toLowerCase().includes(q) || String(r.item['类型'] || '').toLowerCase().includes(q))
        .slice(0, 10)
      : [];

    const quickAddPool = ['竹子', '碎木', '寒松木', '白风铃草', '粉月季', '铁矿石', '石英', '流金石', '树胶', '碎石', '杂草', '苹果', '芒果', '竹笋', '平菇']
      .filter((nm) => idx.rawRecByName.has(nm) && !pf.inv.stock[nm]);

    box.innerHTML = `
      <!-- 顶部三大对比结果条 -->
      <div class="tk-summary-strip pf-inv-summary">
        <div class="tk-kpi">
          <span>${gi('hand-coins', 14)} 全部原材直接卖商店</span>
          <b>${res.directTotal.toLocaleString()} <small>碎钱</small></b>
          <small class="tk-muted">共 ${res.inputEntries.length} 种原材 · ${res.inputEntries.reduce((s, x) => s + x.qty, 0)} 件存货</small>
        </div>
        <div class="tk-kpi pf-kpi-gold">
          <span>${gi('hammer', 14)} 最优加工后再卖总收入</span>
          <b>${res.optimizedTotal.toLocaleString()} <small>碎钱</small></b>
          <small class="tk-muted">加工成品卖 ${res.craftedRevenue.toLocaleString()} + 剩余原材直卖 ${res.leftoverTotal.toLocaleString()}</small>
        </div>
        <div class="tk-kpi">
          <span>${gi('trend-up', 14)} 相比直卖净多赚收益</span>
          <b class="pos">+${res.netGain.toLocaleString()} <small>碎钱 (+${res.gainPct}%)</small></b>
          <small class="tk-muted">自动规避一切负溢价配方，高价农作物/果王保留直卖</small>
        </div>
      </div>

      <section class="tk-panel">
        <div class="pf-inv-toolbar">
          <div class="tk-pill-group">
            <span class="pf-hot-lbl">${gi('backpack', 14)} 一键载入背包模板：</span>
            ${Object.entries(INV_PRESETS).map(([pk, pv]) => `
              <button type="button" class="tk-f-pill" data-inv-preset="${pk}" aria-pressed="${pf.inv.preset === pk}" title="${A.esc(pv.desc)}">${A.esc(pv.label)}</button>
            `).join('')}
          </div>
          <div class="tk-head-acts">
            <label class="pf-chk-toggle">
              <input type="checkbox" id="pfInvCookToggle" ${pf.inv.includeCooking ? 'checked' : ''}>
              <span>允许低价野果下锅煮赚钱菜</span>
            </label>
            ${res.inputEntries.length ? `<button type="button" class="tk-btn-lite danger" id="pfInvClearBtn">清空背包</button>` : ''}
          </div>
        </div>

        <!-- 搜索添加任意原材料 -->
        <div class="tk-cart-search-bar pf-inv-search">
          <div class="tk-search-input-wrap">
            <span>${gi('search', 16)}</span>
            <input type="search" id="pfInvSearch" value="${A.esc(pf.inv.q)}" placeholder="搜任意木材、矿石、野果、鲜花、农作物或鱼虫加入背包清仓模拟…" autocomplete="off">
            ${pf.inv.q ? '<button type="button" id="pfInvSearchClr" class="tk-s-clr">×</button>' : ''}
          </div>
          ${q ? `
            <div class="tk-search-results">
              ${searchHits.length ? searchHits.map((r) => `
                <div class="tk-sr-row">
                  <div class="tk-sr-ic">${A.icon(r.item)}</div>
                  <div class="tk-sr-info">
                    <b>${A.esc(r.name)}</b>
                    <small>原材直卖 ${r.rawPrice} 碎钱${r.bestPositive ? ` · 最高溢价 ${r.bestPositive.ratio}× (${r.bestPositive.targetName})` : ' · 建议直卖'}</small>
                  </div>
                  <button type="button" class="tk-sr-add" data-inv-delta="${A.esc(r.name)}:10">+10 入包 (当前 ${pf.inv.stock[r.name] || 0})</button>
                </div>
              `).join('') : '<div class="tk-sr-empty">没有匹配的原材料</div>'}
            </div>
          ` : ''}
        </div>

        ${quickAddPool.length ? `
          <div class="pf-hot-bar">
            <span class="pf-hot-lbl">+ 快速添材：</span>
            ${quickAddPool.slice(0, 10).map((nm) => `<button type="button" class="pf-hot-chip" data-inv-delta="${A.esc(nm)}:10">+ ${A.esc(nm)} ×10</button>`).join('')}
          </div>
        ` : ''}

        <div class="tk-cart-workbench pf-inv-workbench">
          <!-- 左栏：当前背包原材存货输入 -->
          <div class="pf-inv-col">
            <div class="pf-subhead">
              <h3>${gi('backpack', 16)} 我的待清仓原材存货 (${res.inputEntries.length} 种)</h3>
              <small>调整数量即刻实时重算右侧最优加工方案</small>
            </div>
            ${res.inputEntries.length ? `
              <div class="tk-cart-items">
                ${res.inputEntries.map((e) => `
                  <div class="tk-ci-row">
                    <div class="tk-ci-ic" data-jump-item="${e.item?._cat || 'materials'}:${A.esc(e.name)}">${A.icon(e.item)}</div>
                    <div class="tk-ci-body" data-pf-pickmat="${A.esc(e.name)}">
                      <b>${A.esc(e.name)}</b>
                      <small>单价 ${e.rawPrice} · 直卖小计 <b>${e.subtotal}</b> 碎钱</small>
                    </div>
                    <div class="pf-inv-stepper">
                      <button type="button" data-inv-delta="${A.esc(e.name)}:-5" title="-5">-5</button>
                      <input type="number" min="0" max="9999" value="${e.qty}" data-inv-input="${A.esc(e.name)}" aria-label="${A.esc(e.name)}数量">
                      <button type="button" data-inv-delta="${A.esc(e.name)}:5" title="+5">+5</button>
                      <button type="button" data-inv-delta="${A.esc(e.name)}:20" title="+20">+20</button>
                    </div>
                  </div>
                `).join('')}
              </div>
            ` : '<div class="tk-empty-box"><p>背包为空，点上方预设模板或添加原材即可自动计算最优加工清仓方案</p></div>'}
          </div>

          <!-- 右栏：最优加工执行清单 + 剩余直卖清单 -->
          <div class="pf-inv-col">
            <div class="pf-subhead">
              <h3>${gi('calculator', 16)} 最优变现执行方案</h3>
              ${res.craftedList.length ? `<button type="button" class="tk-cta-gold pf-sync-cart-btn" id="pfInvSyncCart">${gi('basket', 14)}<span>一键同步加工单至备料车</span></button>` : ''}
            </div>

            ${res.craftedList.length ? `
              <div class="pf-plan-sec">
                <div class="pf-plan-lbl pos">${gi('hammer', 14)} 第一步：先去图桌 / 灶台制作以下 ${res.craftedList.length} 款高溢价成品再出售（净多赚 +${res.netGain} 碎钱）</div>
                <div class="tk-mat-list">
                  ${res.craftedList.map((c) => `
                    <div class="tk-mat-row">
                      <div class="tk-mat-ic" data-jump-item="${c.cat}:${A.esc(c.name)}">${A.icon(c.item)}</div>
                      <div class="tk-mat-main">
                        <div class="tk-mat-top">
                          <b>${A.esc(c.name)} ×${c.qty}</b>
                          <span class="tk-mat-qty">卖 ${c.revenueSum} 碎钱 (多赚 +${c.profitSum})</span>
                        </div>
                        <div class="tk-mat-src">消耗：${A.esc(Object.entries(c.consumed).map(([k, v]) => `${k}×${v}`).join('、'))}（原材值 ${c.rawCostSum}）</div>
                      </div>
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : ''}

            ${res.leftovers.length ? `
              <div class="pf-plan-sec">
                <div class="pf-plan-lbl">${gi('hand-coins', 14)} ${res.craftedList.length ? '第二步：其余零头或高单价作物/鱼鲜直接卖给商店' : '全部存货直接卖给商店最划算'}（共 ${res.leftoverTotal} 碎钱）</div>
                <div class="pf-leftover-chips">
                  ${res.leftovers.map((l) => `
                    <span class="pf-lo-chip" data-pf-pickmat="${A.esc(l.name)}" title="${l.keepRawBest ? '该物产直卖收益高于加工' : '不够凑齐下一份配方，零头直卖或留存'}">
                      <b>${A.esc(l.name)} ×${l.qty}</b>
                      <small>直卖 ${l.subtotal}</small>
                    </span>
                  `).join('')}
                </div>
              </div>
            ` : ''}
          </div>
        </div>
      </section>
    `;

    box.querySelectorAll('[data-inv-preset]').forEach((b) => {
      b.onclick = () => {
        const pk = b.dataset.invPreset;
        if (!INV_PRESETS[pk]) return;
        pf.inv.preset = pk;
        pf.inv.stock = { ...INV_PRESETS[pk].items };
        saveInvStorage();
        renderInventoryTab(box, idx);
      };
    });
    const cookTog = box.querySelector('#pfInvCookToggle');
    if (cookTog) {
      cookTog.onchange = () => {
        pf.inv.includeCooking = cookTog.checked;
        saveInvStorage();
        renderInventoryTab(box, idx);
      };
    }
    const clrBtn = box.querySelector('#pfInvClearBtn');
    if (clrBtn) {
      clrBtn.onclick = () => {
        pf.inv.stock = {};
        pf.inv.preset = 'custom';
        saveInvStorage();
        renderInventoryTab(box, idx);
      };
    }
    const invSearch = box.querySelector('#pfInvSearch');
    if (invSearch) {
      invSearch.oninput = (e) => {
        pf.inv.q = e.target.value;
        const pos = e.target.selectionStart;
        renderInventoryTab(box, idx);
        const again = box.querySelector('#pfInvSearch');
        if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch {} }
      };
    }
    const invClr = box.querySelector('#pfInvSearchClr');
    if (invClr) invClr.onclick = () => { pf.inv.q = ''; renderInventoryTab(box, idx); };

    box.querySelectorAll('[data-inv-delta]').forEach((btn) => {
      btn.onclick = () => {
        const [nm, dStr] = btn.dataset.invDelta.split(':');
        const next = Math.max(0, Math.min(9999, (pf.inv.stock[nm] || 0) + Number(dStr)));
        if (next <= 0) delete pf.inv.stock[nm];
        else pf.inv.stock[nm] = next;
        pf.inv.preset = 'custom';
        saveInvStorage();
        renderInventoryTab(box, idx);
      };
    });
    box.querySelectorAll('[data-inv-input]').forEach((inp) => {
      inp.onchange = () => {
        const nm = inp.dataset.invInput;
        const next = Math.max(0, Math.min(9999, Math.round(Number(inp.value) || 0)));
        if (next <= 0) delete pf.inv.stock[nm];
        else pf.inv.stock[nm] = next;
        pf.inv.preset = 'custom';
        saveInvStorage();
        renderInventoryTab(box, idx);
      };
    });

    const syncCartBtn = box.querySelector('#pfInvSyncCart');
    if (syncCartBtn && tkApi()?.addToCart) {
      syncCartBtn.onclick = () => {
        res.craftedList.forEach((c) => tkApi().addToCart(c.cat, c.name, c.qty, true));
        A.showToast(`已将 ${res.craftedList.length} 款最优加工方案同步至工坊备料购物车！`, 3500, 'basket');
        A.showView('toolkit', { tab: 'cart' });
      };
    }

    bindCommonProfitJumps(box);
  }

  // -------------------- Tab 6: 种田全变异矩阵 & 鱼虫直卖高价榜 --------------------
  function renderFarmHuntTab(box, idx) {
    const A = app();
    const sub = pf.fh.sub;
    let innerHTML = '';

    if (sub === 'crop') {
      const types = [...new Set(idx.cropMatrix.map((c) => c.type).filter(Boolean))];
      let rows = idx.cropMatrix.filter((c) => (!pf.fh.cropType || c.type === pf.fh.cropType));
      const sorters = {
        daily: (a, b) => b.dailyNorm - a.dailyNorm || b.radMax - a.radMax,
        plump: (a, b) => b.dailyPlump - a.dailyPlump || b.dailyNorm - a.dailyNorm,
        king: (a, b) => b.kingP - a.kingP || b.dailyNorm - a.dailyNorm,
        radiant: (a, b) => b.radMax - a.radMax || b.kingP - a.kingP,
      };
      rows.sort(sorters[pf.fh.cropSort] || sorters.daily);

      innerHTML = `
        <div class="tk-calc-controls">
          <div class="tk-pill-group">
            <button type="button" class="tk-f-pill" data-fh-ctype="" aria-pressed="${!pf.fh.cropType}">全部 17 种农作物</button>
            ${types.map((t) => `<button type="button" class="tk-f-pill" data-fh-ctype="${A.esc(t)}" aria-pressed="${pf.fh.cropType === t}">${A.esc(t)}</button>`).join('')}
          </div>
          <div class="tk-sel-group">
            <select id="pfCropMatrixSort">
              <option value="daily" ${pf.fh.cropSort === 'daily' ? 'selected' : ''}>按普通日均碎钱/格排序</option>
              <option value="plump" ${pf.fh.cropSort === 'plump' ? 'selected' : ''}>按丰硕变异日均排序</option>
              <option value="king" ${pf.fh.cropSort === 'king' ? 'selected' : ''}>按梦幻果王单价排序</option>
              <option value="radiant" ${pf.fh.cropSort === 'radiant' ? 'selected' : ''}>按焕彩果王最高单价排序</option>
            </select>
          </div>
        </div>

        <div class="tk-highlight-tip">${gi('crown', 15)} <b>种田致富结论</b>：优先满铺 <b>2天成熟 × 可收3茬</b> 的 12 种高产作物（普通总产 <b>72 碎钱 = 36/天</b>，是 1天1茬作物 12/天 的 <b>3 倍</b>）；留「丰硕 + 奇异」母株不摘配合优品肥催化果王，单格直冲 <b>300~540 碎钱</b>，收获后<b>全部直接出售</b>！</div>

        <div class="pf-crop-table-wrap">
          <table class="pf-crop-table">
            <thead>
              <tr>
                <th>作物组</th>
                <th>周期 × 茬数</th>
                <th>普通直卖 (日均)</th>
                <th>丰硕/奇异 (日均)</th>
                <th>梦幻果王</th>
                <th>焕彩果王</th>
                <th>果王布阵</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map((r) => `
                <tr>
                  <td>
                    <div class="pf-ct-name" data-jump-item="plants:${A.esc(r.ref?.['名称'] || r.group)}">
                      <span class="pf-ct-ic">${A.icon(r.ref)}</span>
                      <div><b>${A.esc(r.group)}</b><small>${A.esc(r.type)}</small></div>
                    </div>
                  </td>
                  <td><b>${r.days}天</b> × ${r.harvests}茬</td>
                  <td><b>${r.normP}</b> ×${r.harvests} = ${r.totalNorm} <small class="pos">(${r.dailyNorm}/天)</small></td>
                  <td><b>${r.plumpP}</b> ×${r.harvests} <small class="pos">(${r.dailyPlump}/天)</small></td>
                  <td><b class="gold">${r.kingP}</b> <small>碎钱</small></td>
                  <td><b class="gold">${r.radMin === r.radMax ? r.radMax : `${r.radMin}~${r.radMax}`}</b> <small>碎钱</small></td>
                  <td><button type="button" class="tk-mini-cart" data-pf-hybrid-crop="${A.esc(r.group)}">${gi('sprout', 12)} 沙盘布阵</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else {
      const info = A.currentTimeInfo();
      const isLive = (c) => {
        const p = info.activePeriod;
        const w = A.state.simWeather;
        const tOk = c['出没时间'] === p || c['出没时间'] === '全天';
        const wOk = w === '任意天气' ? c['活跃天气'] === '任意天气' : (c['活跃天气'] === w || c['活跃天气'] === '任意天气');
        return tOk && wOk;
      };
      const cats = [...new Set(idx.creatures.map((c) => c['类别']).filter(Boolean))];
      const locs = [...new Set(idx.creatures.map((c) => c['出没地']).filter(Boolean))];

      const rows = idx.creatures
        .filter((c) => {
          if (pf.fh.huntFilter === 'now') return isLive(c);
          if (pf.fh.huntFilter === 'weather') return c['活跃天气'] === '雨天' || c['活跃天气'] === '雪天';
          if (pf.fh.huntFilter === 'night') return c['出没时间'] === '夜晚';
          return true;
        })
        .filter((c) => (!pf.fh.huntCat || c['类别'] === pf.fh.huntCat))
        .filter((c) => (!pf.fh.huntLoc || c['出没地'] === pf.fh.huntLoc))
        .sort((a, b) => (A.num(b['售价']) || 0) - (A.num(a['售价']) || 0));

      const maxP = Math.max(1, ...rows.map((c) => A.num(c['售价']) || 0));

      innerHTML = `
        <div class="tk-calc-controls">
          <div class="tk-pill-group">
            <button type="button" class="tk-f-pill" data-fh-hf="all" aria-pressed="${pf.fh.huntFilter === 'all'}">全部高价榜 (${idx.creatures.length})</button>
            <button type="button" class="tk-f-pill" data-fh-hf="now" aria-pressed="${pf.fh.huntFilter === 'now'}">${gi('live-dot', 11)}<span>此刻可抓 (${A.esc(info.activePeriod)})</span></button>
            <button type="button" class="tk-f-pill" data-fh-hf="weather" aria-pressed="${pf.fh.huntFilter === 'weather'}">${gi('cloud-rain', 13)}<span>雨雪稀有</span></button>
            <button type="button" class="tk-f-pill" data-fh-hf="night" aria-pressed="${pf.fh.huntFilter === 'night'}">${gi('moon', 13)}<span>夜晚限定</span></button>
          </div>
          <div class="tk-sel-group">
            <select id="pfHuntCatSel">
              <option value="">全部生态门类</option>
              ${cats.map((c) => `<option value="${A.esc(c)}" ${pf.fh.huntCat === c ? 'selected' : ''}>${A.esc(c)}</option>`).join('')}
            </select>
            <select id="pfHuntLocSel">
              <option value="">全部出没地</option>
              ${locs.map((l) => `<option value="${A.esc(l)}" ${pf.fh.huntLoc === l ? 'selected' : ''}>${A.esc(l)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="tk-rank-table">
          ${rows.slice(0, 90).map((c, idxNo) => {
            const p = A.num(c['售价']) || 0;
            const live = isLive(c);
            const watched = tkApi()?.isWatched?.(c['名称']) || false;
            return `<div class="tk-rank-row">
              <span class="tk-rk-no ${idxNo < 3 ? 'top' : ''}">${idxNo + 1}</span>
              <div class="tk-rk-ic" data-jump-item="creatures:${A.esc(c['名称'])}">${A.icon(c)}</div>
              <div class="tk-rk-main" data-jump-item="creatures:${A.esc(c['名称'])}">
                <div class="tk-rk-title">
                  <b>${A.esc(c['名称'])}</b>
                  ${live ? `<span class="tk-tag-live">${gi('live-dot', 10)} 此刻活跃</span>` : ''}
                  <span class="tk-tag-lite">${A.esc(c['细分'])} · ${A.esc(c['出没地'])}</span>
                </div>
                <div class="tk-bar-wrap">
                  <div class="tk-bar cyan"><i style="width:${Math.max(6, Math.round((p / maxP) * 100))}%"></i></div>
                  <small>${A.esc(c['出没时间'])} · ${A.esc(c['活跃天气'])} · 产地：${A.esc(c['产地'] || '谷地')} · <b>直卖变现</b></small>
                </div>
              </div>
              <div class="tk-rk-metric">
                <b>${p}</b>
                <small>直卖碎钱</small>
              </div>
              <button type="button" class="tk-mini-cart ${watched ? 'watch-on' : ''}" data-quick-watch="${A.esc(c['名称'])}">${gi(watched ? 'bell-ringing' : 'bell', 12)}${watched ? '盯盘中' : '盯盘'}</button>
            </div>`;
          }).join('')}
        </div>
      `;
    }

    box.innerHTML = `
      <section class="tk-panel">
        <div class="tk-subtabs" role="tablist">
          <button type="button" class="tk-subtab" data-fh-sub="crop" aria-selected="${sub === 'crop'}">${gi('grains', 15)}<span>17 种农作物全变异阶梯收益表</span></button>
          <button type="button" class="tk-subtab" data-fh-sub="hunt" aria-selected="${sub === 'hunt'}">${gi('fish', 15)}<span>317 种鱼虫海鲜直卖高价狩猎榜</span></button>
        </div>
        ${innerHTML}
      </section>
    `;

    box.querySelectorAll('[data-fh-sub]').forEach((b) => {
      b.onclick = () => { pf.fh.sub = b.dataset.fhSub; renderFarmHuntTab(box, idx); };
    });
    box.querySelectorAll('[data-fh-ctype]').forEach((b) => {
      b.onclick = () => { pf.fh.cropType = b.dataset.fhCtype; renderFarmHuntTab(box, idx); };
    });
    const cmSort = box.querySelector('#pfCropMatrixSort');
    if (cmSort) cmSort.onchange = () => { pf.fh.cropSort = cmSort.value; renderFarmHuntTab(box, idx); };

    box.querySelectorAll('[data-fh-hf]').forEach((b) => {
      b.onclick = () => { pf.fh.huntFilter = b.dataset.fhHf; renderFarmHuntTab(box, idx); };
    });
    const hcSel = box.querySelector('#pfHuntCatSel');
    if (hcSel) hcSel.onchange = () => { pf.fh.huntCat = hcSel.value; renderFarmHuntTab(box, idx); };
    const hlSel = box.querySelector('#pfHuntLocSel');
    if (hlSel) hlSel.onchange = () => { pf.fh.huntLoc = hlSel.value; renderFarmHuntTab(box, idx); };

    bindCommonProfitJumps(box);
  }

  // ==================== 公共交互事件绑定 ====================
  function bindCommonProfitJumps(box) {
    const A = app();
    if (!A || !box) return;

    box.querySelectorAll('[data-jump-item]').forEach((el) => {
      el.onclick = () => {
        const [cat, nm] = el.dataset.jumpItem.split(':');
        if (cat && nm) A.openItemDeepLink(cat, nm);
      };
    });
    box.querySelectorAll('[data-pf-switch]').forEach((btn) => {
      btn.onclick = () => {
        const [tab, arg] = btn.dataset.pfSwitch.split(':');
        if (tab === 'furniture' && arg) pf.furn.filter = arg;
        if (tab === 'farmhunt' && arg) pf.fh.sub = arg;
        pf.tab = tab;
        syncProfitTabsUI();
        history.replaceState(null, '', `#profit/${pf.tab}`);
        renderProfitBody();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      };
    });
    box.querySelectorAll('[data-pf-pickmat]').forEach((btn) => {
      btn.onclick = () => {
        pf.mat.selected = btn.dataset.pfPickmat;
        pf.mat.group = 'all';
        pf.mat.q = '';
        pf.tab = 'material';
        syncProfitTabsUI();
        history.replaceState(null, '', `#profit/material?q=${encodeURIComponent(pf.mat.selected)}`);
        renderProfitBody();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      };
    });
    box.querySelectorAll('[data-pf-preset]').forEach((btn) => {
      btn.onclick = () => {
        const pk = btn.dataset.pfPreset;
        if (INV_PRESETS[pk]) {
          pf.inv.preset = pk;
          pf.inv.stock = { ...INV_PRESETS[pk].items };
          saveInvStorage();
        }
        pf.tab = 'inventory';
        syncProfitTabsUI();
        history.replaceState(null, '', '#profit/inventory');
        renderProfitBody();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      };
    });
    box.querySelectorAll('[data-add-inv]').forEach((btn) => {
      btn.onclick = () => {
        const [nm, qStr] = btn.dataset.addInv.split(':');
        const d = Number(qStr) || 10;
        pf.inv.stock[nm] = Math.min(9999, (pf.inv.stock[nm] || 0) + d);
        pf.inv.preset = 'custom';
        saveInvStorage();
        A.showToast(`已加入清仓计算器：${nm} +${d}（共 ×${pf.inv.stock[nm]}）`, 3000, 'backpack');
      };
    });
    box.querySelectorAll('[data-quick-cart]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const [cat, nm] = btn.dataset.quickCart.split(':');
        tkApi()?.addToCart?.(cat, nm, 1);
        renderProfitBody();
      };
    });
    box.querySelectorAll('[data-quick-watch]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        tkApi()?.toggleWatchCreature?.(btn.dataset.quickWatch);
        renderProfitBody();
      };
    });
    box.querySelectorAll('[data-pf-hybrid-crop]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        A.showView('hybrid', { tab: 'crop', crop: btn.dataset.pfHybridCrop });
      };
    });
  }

  function getPosterSummary() {
    const idx = pf.idx || buildProfitIndexSync();
    return {
      tab: pf.tab,
      shareUrl: buildProfitShareUrl(),
      selectedMat: pf.mat.selected ? idx?.rawRecByName.get(pf.mat.selected) : null,
      topFurn: idx?.furnRows.filter((f) => f.profit > 0 && !f.hasRareMat).sort((a, b) => b.ratio - a.ratio).slice(0, 4) || [],
      topBigFurn: idx?.furnRows.filter((f) => f.profit > 0).sort((a, b) => b.profit - a.profit).slice(0, 3) || [],
      topFoods: idx?.foodRows.filter((f) => f.min.profit > 0).sort((a, b) => b.min.profit - a.min.profit).slice(0, 3) || [],
    };
  }

  function init() {
    if (pf.inited) return;
    pf.inited = true;
    loadInvStorage();

    const A = app();
    if (!A) return;

    const tabsEl = A.$('#pfTabs');
    if (tabsEl) {
      tabsEl.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-pf-tab]');
        if (!btn) return;
        pf.tab = btn.dataset.pfTab;
        syncProfitTabsUI();
        const targetHash = pf.tab === 'material' && pf.mat.selected
          ? `#profit/material?q=${encodeURIComponent(pf.mat.selected)}`
          : `#profit/${pf.tab}`;
        if (location.hash !== targetHash) history.replaceState(null, '', targetHash);
        renderProfitBody();
      });
    }

    const linkBtn = A.$('#pfShareLinkBtn');
    if (linkBtn) {
      linkBtn.onclick = () => tkApi()?.copyText?.(buildProfitShareUrl(), '已复制当前赚钱账本直达链接');
    }
    const posterBtn = A.$('#pfSharePosterBtn');
    if (posterBtn) {
      posterBtn.onclick = () => tkApi()?.openProfitPoster?.();
    }
  }

  window.GladeProfit = {
    init,
    openProfit,
    invalidate,
    ensureProfitIndex,
    itemProfitBlockHTML,
    bindDetailProfitEvents,
    getPosterSummary,
    buildProfitShareUrl,
    _test: {
      pf,
      parseMergedRecipe,
      solveInventoryLiquidation,
      buildProfitIndexSync,
    },
  };

  if (window.GladeApp) init();
})();
