(() => {
  const gi = (name, size = 16, cls = '') => window.GladeIcons?.svg(name, size, cls) || '';
  const giStars = (filled, max = 5, size = 11) => window.GladeIcons?.starsHTML(filled, max, size) || '';
  const giArt = (name, size = 48, cls = '') => window.GladeIcons?.art(name, size, cls) || '';
  const giRank = (lv, size = 22, cls = '') => window.GladeIcons?.rankArt(lv, size, cls) || '';
  const giMedal = (place, size = 24) => window.GladeIcons?.medalArt(place, size) || '';

  const CATS = [
    { key: 'plants', name: '植物', color: '#4C7A3F', icon: 'cat-plants', fields: [['类别','类别'],['类型','类型'],['原产星系','产地'],['成熟周期','成熟周期'],['收获茬数','收获茬数'],['售价','售价'],['体力恢复','体力恢复'],['分组','分组'],['编号','编号'],['获得途径','获得途径']] },
    { key: 'creatures', name: '生物', color: '#3A6E8E', icon: 'cat-creatures', fields: [['类别','类别'],['类型','类型'],['细分','细分'],['出没地','出没地'],['出没时间','出没时间'],['活跃天气','活跃天气'],['活跃季节','活跃季节'],['体长','体长'],['售价','售价'],['编号','编号']] },
    { key: 'foods', name: '食物', color: '#B4602C', icon: 'cat-foods', fields: [['类别','类别'],['难度','难度'],['厨具','厨具'],['星系风味','星系风味'],['体力恢复','体力恢复'],['食用效果','食用效果'],['售价','售价'],['食材配方','食材配方'],['秘方','秘方'],['编号','编号']] },
    { key: 'furniture', name: '家具', color: '#8A6A3C', icon: 'cat-furniture', fields: [['类别','类别'],['细分','细分'],['材质','材质'],['颜色','颜色'],['占地尺寸','占地尺寸'],['所属套组','所属套组'],['获得途径','获得途径'],['售价','售价']] },
    { key: 'clothes', name: '服饰', color: '#8A4C6B', icon: 'cat-clothes', fields: [['类别','类别'],['类型','类型'],['细分','细分'],['风格','风格'],['材质','材质'],['颜色','颜色'],['获得途径','获得途径'],['相关友邻','相关友邻'],['售价','售价']] },
    { key: 'materials', name: '材料', color: '#6B6152', icon: 'cat-materials', fields: [['类型','类型'],['细分','细分'],['获得途径','获得途径'],['售价','售价']] },
    { key: 'neighbors', name: '友邻', color: '#5F5391', icon: 'cat-neighbors', fields: [['职业','职业'],['星系','星系'],['生日','生日'],['日语CV','日语CV']] },
    { key: 'habitats', name: '小栖地', color: '#2E7D6B', icon: 'cat-habitats', fields: [['类型','类型'],['星级','星级'],['布景范围','布景范围'],['布景位置','布景位置']] },
  ];
  const RARITY = [
    [1, '普通', '#B8B3A6'],
    [2, '优良', '#7EB37A'],
    [3, '稀有', '#5F99D9'],
    [4, '史诗', '#9E7AC2'],
    [5, '传说', '#DFA83C'],
  ];
  const SORTS = {
    plants: [['rarity','稀有度优先'],['name','名称'],['price','售价'],['time','成熟周期']],
    creatures: [['rarity','稀有度优先'],['name','名称'],['price','售价'],['size','体长']],
    foods: [['rarity','稀有度优先'],['name','名称'],['price','售价'],['energy','体力恢复']],
    furniture: [['rarity','稀有度优先'],['name','名称'],['price','售价']],
    clothes: [['rarity','稀有度优先'],['name','名称'],['price','售价']],
    materials: [['name','名称'],['price','售价']],
    neighbors: [['name','名称'],['birthday','生日']],
    habitats: [['star','星级优先'],['name','名称']],
  };

  const $ = (s, r = document) => r.querySelector(s);
  const el = (t, c, h) => { const n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const num = (v) => { const n = Number(String(v ?? '').replace(/[^\d.-]/g, '')); return Number.isFinite(n) ? n : null; };
  const catOf = (k) => CATS.find((c) => c.key === k) || CATS[0];
  const rarOf = (v) => RARITY.find((x) => x[0] === num(v)) || null;
  const starsOf = (v) => { const n = num(v); return n && n >= 1 && n <= 5 ? giStars(n, n, 11) : ''; };
  const stampBtnInner = (on) => on ? '印 已收录' : `${gi('circle-dashed', 13)}<span>标记收录</span>`;
  const icon = (it, cls) => it && it.icon
    ? `<img class="${cls || ''}" src="${esc(it.icon)}" alt="" width="88" height="88" loading="lazy" decoding="async" referrerpolicy="no-referrer">`
    : `<span class="ph">${esc(String(it?.['名称'] || '?').slice(0, 1))}</span>`;

  // ==================== 万象收录印章存档 (glade.collected.v1) ====================
  const COL_KEY = 'glade.collected.v1';
  const colSet = new Set();
  function colLoad() {
    try {
      const raw = localStorage.getItem(COL_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      if (Array.isArray(arr)) arr.forEach((k) => { if (typeof k === 'string') colSet.add(k); });
    } catch { /* ignore */ }
    try {
      const savedTheme = localStorage.getItem('glade.theme.v1');
      if (savedTheme === 'paper' || savedTheme === 'star' || savedTheme === 'auto') {
        state.themePref = savedTheme;
      }
    } catch { /* ignore */ }
  }
  function colPersist() {
    try { localStorage.setItem(COL_KEY, JSON.stringify([...colSet])); } catch { /* ignore */ }
    syncPassportBadge();
  }
  const itemKey = (it) => `${it._cat || state.cat}:${it.id ?? it['编号'] ?? it['名称']}`;
  const isCollected = (it) => colSet.has(itemKey(it));
  function toggleCollected(it) {
    const k = itemKey(it);
    if (colSet.has(k)) colSet.delete(k); else colSet.add(k);
    colPersist();
    const on = colSet.has(k);
    document.querySelectorAll(`[data-stamp-key="${CSS.escape(k)}"]`).forEach((btn) => {
      btn.classList.toggle('stamped', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    const dBtn = $('#detail .d-stamp-btn');
    if (dBtn && state.sel && itemKey(state.sel) === k) {
      dBtn.classList.toggle('on', on);
      dBtn.innerHTML = stampBtnInner(on);
      const bar = $('#detail .d-prog-bar i');
      const txt = $('#detail .d-prog-txt');
      if (bar) bar.style.width = on ? '100%' : '38%';
      if (txt) txt.textContent = on ? '已盖章入册 · 100%' : '待收录归档';
    }
    if (state.onlyCollected) renderAll();
    else if (state.cat === 'habitats' && state.view === 'catalog') renderAll();
    if (window.GladeToolkit?.onCollectionChanged) window.GladeToolkit.onCollectionChanged(it);
    if (window.GladeMutation?.onCollectionChanged) window.GladeMutation.onCollectionChanged(it);
  }
  function syncPassportBadge() {
    const b = $('#ppBadge');
    if (b) b.textContent = String(colSet.size);
  }

  // ==================== 全局状态 ====================
  const state = {
    cat: 'plants',
    q: '',
    rarity: 0,
    sort: 'rarity',
    type: '',
    onlyCollected: false,
    onlyEvent: false,
    shown: window.matchMedia('(max-width:720px)').matches ? 24 : 36,
    sel: null,
    view: 'catalog',
    navFocus: 'radar', // 'radar' | 'catalog'
    simTime: 'auto',   // 'auto' | '白天' | '夜晚'
    simWeather: '任意天气', // '任意天气' | '雨天' | '雪天'
    radarMode: 'now',  // 'now' | 'night' | 'day' | 'weather'
    themePref: 'auto', // 'auto' | 'star' | 'paper'
  };
  const cache = {};
  let meta = null;
  let renderSeq = 0;
  let allWarmed = false;

  // ==================== 当前活动 / 限时索引 ====================
  const eventsState = {
    loaded: false,
    list: [],
    byKey: new Map(), // `${category}:${name}` -> [{ event, item }]
  };

  async function loadEvents() {
    try {
      const r = await fetch('/data/events.json', { cache: 'no-store' });
      if (!r.ok) return;
      const j = await r.json();
      const list = Array.isArray(j?.events) ? j.events : [];
      eventsState.list = list;
      eventsState.byKey.clear();
      for (const ev of list) {
        for (const ref of (ev.items || [])) {
          if (!ref?.category || !ref?.name) continue;
          const k = `${ref.category}:${ref.name}`;
          if (!eventsState.byKey.has(k)) eventsState.byKey.set(k, []);
          eventsState.byKey.get(k).push({ event: ev, item: ref });
        }
      }
      eventsState.loaded = true;
    } catch {
      // events.json 缺失或网络异常时优雅降级
    }
  }

  function computeEventStatus(ev, nowMs = Date.now()) {
    const startMs = Date.parse(ev.start);
    const endMs = Date.parse(ev.end);
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) {
      return { status: 'ended', label: '往期活动', detailLabel: '已结束', daysText: '', icon: 'calendar' };
    }
    if (nowMs < startMs) {
      const days = Math.max(1, Math.ceil((startMs - nowMs) / 86400000));
      return { status: 'upcoming', label: '即将开启', detailLabel: '即将开启', daysText: `${days} 天后开启`, icon: 'calendar' };
    }
    if (nowMs <= endMs) {
      const days = Math.max(1, Math.ceil((endMs - nowMs) / 86400000));
      return { status: 'active', label: '当前活动', detailLabel: '进行中', daysText: `剩 ${days} 天`, icon: 'gift' };
    }
    return { status: 'ended', label: '往期活动', detailLabel: '已结束', daysText: '已结束', icon: 'calendar' };
  }

  function itemEventMeta(it, catKey) {
    const k = `${catKey}:${it['名称']}`;
    const hits = eventsState.byKey.get(k);
    if (hits && hits.length) {
      const ranked = hits
        .map((h) => ({ ...h, st: computeEventStatus(h.event) }))
        .sort((a, b) => {
          const ord = { active: 0, upcoming: 1, ended: 2 };
          return (ord[a.st.status] ?? 9) - (ord[b.st.status] ?? 9);
        });
      return { kind: 'event', ...ranked[0] };
    }
    const acq = Array.isArray(it['获得途径']) ? it['获得途径'].join(' ') : String(it['获得途径'] || '');
    if (acq.includes('限时')) {
      return { kind: 'limited', st: { status: 'limited', label: '限时', detailLabel: '限时获取', daysText: '', icon: 'timer' } };
    }
    return null;
  }

  function eventBadgeHTML(it, catKey) {
    const metaEv = itemEventMeta(it, catKey);
    if (!metaEv) return '';
    const { status, label, icon } = metaEv.st;
    return `<span class="ev-badge ev-${status}" title="${esc(metaEv.event ? `${metaEv.event.name}${metaEv.st.daysText ? ' · ' + metaEv.st.daysText : ''}` : '限时获取')}">${gi(icon, 11)}<span>${esc(label)}</span></span>`;
  }

  function itemEventStripHTML(it, catKey) {
    const metaEv = itemEventMeta(it, catKey);
    if (!metaEv) return '';
    if (metaEv.kind === 'limited') {
      return `<div class="d-event-strip ev-limited">
        <span class="des-ico">${gi('timer', 15)}</span>
        <div class="des-body">
          <div class="des-top"><b>限时获取</b><span class="des-pill">限时</span></div>
          <small>${esc(Array.isArray(it['获得途径']) ? it['获得途径'].join(' / ') : String(it['获得途径'] || '限时活动获得'))}</small>
        </div>
      </div>`;
    }
    const { event, item, st } = metaEv;
    const period = `${String(event.start).slice(5, 10).replace('-', '/')} – ${String(event.end).slice(5, 10).replace('-', '/')}`;
    const note = item.note || event.summary || '';
    const tag = item.tag ? ` · ${item.tag}` : '';
    return `<div class="d-event-strip ev-${st.status}">
      <span class="des-ico">${gi(st.icon, 15)}</span>
      <div class="des-body">
        <div class="des-top">
          <b>${esc(event.name)}${esc(tag)}</b>
          <span class="des-pill">${esc(st.detailLabel)}${st.daysText && st.status !== 'ended' ? ` · ${esc(st.daysText)}` : ''}</span>
        </div>
        <small>${esc(period)}${note ? ` · ${esc(note)}` : ''}</small>
      </div>
    </div>`;
  }

  function isEventOrLimited(it) {
    return !!itemEventMeta(it, it._cat);
  }

  // ==================== 跨分类生态链路反向索引 ====================
  const eco = {
    built: false,
    isletsByItem: new Map(),    // 名称 -> [{id, name, region}]
    foodsByIng: new Map(),      // 食材名 -> [foodItem]
    craftsByMat: new Map(),     // 材料/家具名 -> [furniture/habitatItem]
    neighborsByLike: new Map(), // 喜好词/物品名 -> [{neighbor, kind:'喜爱'|'好感'|'关联'}]
  };

  function pushMap(map, key, val) {
    const k = String(key || '').trim();
    if (!k) return;
    if (!map.has(k)) map.set(k, []);
    const arr = map.get(k);
    if (!arr.includes(val)) arr.push(val);
  }

  async function buildEcoIndex() {
    if (eco.built) return;
    await Promise.all([ensureAll(), ensureStarsea()]);
    if (eco.built) return;
    eco.built = true;

    // 1. 星屿物产 & 生物产地索引
    for (const isl of (ss.data?.islets || [])) {
      const ref = { id: isl.id, name: isl.name, region: isl.region };
      for (const p of isl.prods) pushMap(eco.isletsByItem, p.name, ref);
      for (const c of isl.creatures) pushMap(eco.isletsByItem, c.name, ref);
    }
    // 2. 菜谱食材反向索引
    for (const fd of (cache.foods || [])) {
      if (!fd['食材配方']) continue;
      String(fd['食材配方']).split(/[、,，]/).forEach((part) => {
        const nm = part.replace(/[*×x]\s*\d+$/i, '').trim();
        if (nm) pushMap(eco.foodsByIng, nm, { ...fd, _cat: 'foods' });
      });
    }
    // 3. 家具制作材料 & 小栖地需求反向索引
    for (const fur of (cache.furniture || [])) {
      if (!fur['制作材料']) continue;
      String(fur['制作材料']).split(/[、,，]/).forEach((part) => {
        const nm = part.replace(/[*×x]\s*\d+$/i, '').trim();
        if (nm) pushMap(eco.craftsByMat, nm, { ...fur, _cat: 'furniture' });
      });
    }
    for (const hab of (cache.habitats || [])) {
      for (const r of (hab.requirements || [])) {
        if (r?.label) pushMap(eco.craftsByMat, r.label.trim(), { ...hab, _cat: 'habitats' });
        for (const m of (r?.matches || [])) {
          if (m?.name) pushMap(eco.craftsByMat, String(m.name).replace(/(株|花苞|幼苗)$/, ''), { ...hab, _cat: 'habitats' });
        }
      }
    }
    // 4. 友邻喜好反向索引
    for (const nb of (cache.neighbors || [])) {
      const nbItem = { ...nb, _cat: 'neighbors' };
      String(nb['喜爱'] || '').split(/[、,，]/).map((s) => s.trim()).filter(Boolean).forEach((k) => {
        pushMap(eco.neighborsByLike, k, { nb: nbItem, kind: '最爱' });
      });
      String(nb['好感'] || '').split(/[、,，]/).map((s) => s.trim()).filter(Boolean).forEach((k) => {
        pushMap(eco.neighborsByLike, k, { nb: nbItem, kind: '好感' });
      });
    }
    if (state.sel) renderDetail(state.sel);
  }

  // ==================== 数据加载 ====================
  async function loadIndex() {
    const j = await (await fetch('/data/index.json', { cache: 'no-store' })).json();
    meta = j.meta;
    $('#updated').textContent = '档案同步于 ' + new Date(meta.updated).toLocaleString('zh-CN', { hour12: false });
  }
  const haystack = (it) => [
    it['名称'], it['英文名'], it['类别'], it['类型'], it['细分'], it['分组'], it['标签'],
    it['食材配方'], it['职业'], it['星系'], it['产地'], it['出没地'], it['出没时间'], it['活跃天气'],
    it['喜爱'], it['好感'], it['反感'], it['获得途径'], it['所属套组'], it['材质'], it['风格'],
    it['吸引生物'], it['布景要求'], it['布景位置'], it['布景范围'], it['相关友邻'],
  ].filter(Boolean).map((x) => (Array.isArray(x) ? x.join(' ') : x)).join(' ').toLowerCase();

  // ==================== 玩家共建热补丁 & 星辉荣誉激励状态 ====================
  const CONTRIB_FIELDS = {
    plants: ['售价', '成熟周期', '收获茬数', '体力恢复', '获得途径', '产地', '分组', '杂交组合'],
    creatures: ['售价', '出没地', '出没时间', '活跃天气', '活跃季节', '体长', '产地', '细分'],
    foods: ['售价', '体力恢复', '食用效果', '厨具', '难度', '食材配方', '秘方', '获得途径'],
    furniture: ['售价', '占地尺寸', '材质', '颜色', '风格', '所属套组', '制作材料', '获得途径'],
    clothes: ['售价', '风格', '材质', '颜色', '相关友邻', '获得途径', '细分'],
    materials: ['售价', '获得途径', '类型', '细分'],
    neighbors: ['喜爱', '好感', '反感', '生日', '职业', '星系', '介绍'],
    habitats: ['吸引生物', '相关友邻', '布景位置', '布景范围', '类型'],
  };
  const FIELD_PRESETS = {
    '出没时间': ['全天', '白天', '夜晚'],
    '活跃天气': ['任意天气', '雨天', '雪天'],
    '难度': ['1星', '2星', '3星', '4星', '5星'],
  };
  const CONTRIB_USER_KEY = 'glade.contributor.v1';
  const ADMIN_TOK_KEY = 'glade.admin_token.v1';
  const contrib = {
    loaded: false,
    patches: [],
    credits: {},
    leaderboard: [],
    recent: [],
    turnstileSiteKey: '',
    nickname: '',
    localSubmitted: 0,
    ppTab: 'collect', // 'collect' | 'honor'
  };

  function loadContribProfile() {
    try {
      const raw = localStorage.getItem(CONTRIB_USER_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (typeof p.nickname === 'string') contrib.nickname = p.nickname.trim().slice(0, 18);
        if (Number.isFinite(p.localSubmitted)) contrib.localSubmitted = p.localSubmitted;
      }
    } catch { /* ignore */ }
  }
  function saveContribProfile() {
    try {
      localStorage.setItem(CONTRIB_USER_KEY, JSON.stringify({
        nickname: contrib.nickname,
        localSubmitted: contrib.localSubmitted,
      }));
    } catch { /* ignore */ }
    syncContribRankBadge();
  }

  function computeRankClient(points) {
    if (points >= 360) return { level: 4, title: '万象星航学者', icon: 'rank-4', nextAt: null, prevAt: 360 };
    if (points >= 150) return { level: 3, title: '星屿博物官', icon: 'rank-3', nextAt: 360, prevAt: 150 };
    if (points >= 50) return { level: 2, title: '谷地观测员', icon: 'rank-2', nextAt: 150, prevAt: 50 };
    if (points >= 10) return { level: 1, title: '见习拾穗者', icon: 'rank-1', nextAt: 50, prevAt: 10 };
    return { level: 0, title: '星谷旅人', icon: 'rank-0', nextAt: 10, prevAt: 0 };
  }

  function myContribStats() {
    const nick = contrib.nickname.trim();
    const hit = nick ? contrib.leaderboard.find((x) => x.nickname === nick) : null;
    const pts = hit ? hit.points : 0;
    const rk = computeRankClient(pts);
    return {
      nickname: nick,
      points: pts,
      approvedCount: hit ? hit.approvedCount : 0,
      missingFills: hit ? hit.missingFills : 0,
      rank: rk,
    };
  }

  function syncContribRankBadge() {
    const av = $('#ppAvatar');
    const btn = $('#passportBtn');
    if (!av || !btn) return;
    const me = myContribStats();
    av.innerHTML = giRank(me.rank.level, 24);
    if (me.rank.level >= 1) {
      btn.classList.add('has-rank');
      btn.title = `${me.rank.title} (@${me.nickname} · ${me.points} 星辉) · 点击查看收集护照与协力榜`;
    } else {
      btn.classList.remove('has-rank');
      btn.title = '查看我的万象收集进度与星谷博物协力榜';
    }
  }

  let toastTimer = null;
  function showToast(msg, duration = 3200, iconName = '') {
    const t = $('#gladeToast');
    if (!t) return;
    const clean = String(msg ?? '').trim();
    const resolvedIcon = iconName || (/失败|异常|无效|请先|上限/.test(clean) ? 'warning' : 'sparkle');
    t.innerHTML = `<span class="gt-ico">${gi(resolvedIcon, 16)}</span><span>${esc(clean)}</span>`;
    t.hidden = false;
    t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      t.classList.remove('on');
      setTimeout(() => { if (!t.classList.contains('on')) t.hidden = true; }, 220);
    }, duration);
  }

  function applyContribPatchesToCat(catKey) {
    const arr = cache[catKey];
    if (!arr) return false;
    let touchedHybrid = false;
    // 1. 先恢复曾被热补丁修改过的基准字段，确保多次热刷新幂等
    for (const it of arr) {
      if (it._patchedBase) {
        for (const [fk, fv] of Object.entries(it._patchedBase)) {
          if (fv === undefined) delete it[fk];
          else it[fk] = fv;
        }
        it._s = haystack(it);
      }
    }
    // 2. 按审核顺序叠加最新有效补丁
    const catPatches = contrib.patches.filter((p) => p.category === catKey && (p.kind === 'item_field' || p.kind === 'hybrid_combo'));
    if (!catPatches.length) return false;

    const byName = new Map(arr.map((x) => [String(x['名称']), x]));
    for (const p of catPatches) {
      const it = byName.get(String(p.target_key));
      if (!it) continue;
      if (!it._patchedBase) it._patchedBase = {};
      const fk = p.kind === 'hybrid_combo' ? '杂交组合' : p.field_name;
      if (!(fk in it._patchedBase)) it._patchedBase[fk] = it[fk];

      if (p.kind === 'hybrid_combo' || (catKey === 'plants' && fk === '杂交组合')) {
        const cur = String(it['杂交组合'] || '').split(/[;；\n]/).map((s) => s.trim()).filter(Boolean);
        for (const seg of String(p.new_value).split(/[;；\n]/).map((s) => s.trim()).filter(Boolean)) {
          if (!cur.includes(seg)) cur.push(seg);
        }
        it['杂交组合'] = cur.join('；');
        touchedHybrid = true;
      } else {
        it[fk] = p.new_value;
      }
      it._s = haystack(it);
    }
    return touchedHybrid;
  }

  function findIconAcrossCache(itemName) {
    for (const k of Object.keys(cache)) {
      const hit = (cache[k] || []).find((x) => x['名称'] === itemName && x.icon);
      if (hit) return hit.icon;
    }
    return '';
  }

  function applyContribPatchesToStarsea() {
    if (!ss.data?.islets) return;
    for (const isl of ss.data.islets) {
      if (isl._baseProds) isl.prods = isl._baseProds.map((x) => ({ ...x }));
      if (isl._baseCres) isl.creatures = isl._baseCres.map((x) => ({ ...x }));
    }
    const ssPatches = contrib.patches.filter((p) => p.category === 'starsea');
    for (const p of ssPatches) {
      const isl = ss.byId.get(String(p.target_key));
      if (!isl) continue;
      if (!isl._baseProds) isl._baseProds = isl.prods.map((x) => ({ ...x }));
      if (!isl._baseCres) isl._baseCres = isl.creatures.map((x) => ({ ...x }));
      const list = p.kind === 'starsea_creature' ? isl.creatures : isl.prods;
      for (const nm of String(p.new_value).split(/[、,，]/).map((s) => s.trim()).filter(Boolean)) {
        if (!list.some((x) => x.name === nm)) {
          list.push({ name: nm, icon: findIconAcrossCache(nm) || '/img/icons/plants_1001.webp' });
        }
      }
    }
    for (const isl of ss.data.islets) {
      isl._s = [isl.name, isl.region, ...isl.prods.map((p) => p.name), ...isl.creatures.map((c) => c.name)].join(' ').toLowerCase();
    }
  }

  async function refreshContribBootstrap(reRender = false) {
    try {
      const r = await fetch('/api/contrib/bootstrap', { cache: 'no-store' });
      if (!r.ok) return;
      const j = await r.json();
      if (!j || !j.ok) return;
      contrib.loaded = true;
      contrib.patches = Array.isArray(j.patches) ? j.patches : [];
      contrib.credits = j.credits || {};
      contrib.leaderboard = Array.isArray(j.leaderboard) ? j.leaderboard : [];
      contrib.recent = Array.isArray(j.recent) ? j.recent : [];
      contrib.turnstileSiteKey = j.turnstileSiteKey || '';

      let hybChanged = false;
      for (const k of Object.keys(cache)) {
        if (applyContribPatchesToCat(k)) hybChanged = true;
      }
      applyContribPatchesToStarsea();
      if (hybChanged && hyb.data) {
        hyb.promise = null;
        hyb.data = null;
      }
      if (eco.built) {
        eco.built = false;
        eco.isletsByItem.clear();
        eco.foodsByIng.clear();
        eco.craftsByMat.clear();
        eco.neighborsByLike.clear();
        buildEcoIndex();
      }
      window.GladeProfit?.invalidate?.();
      syncContribRankBadge();
      if (reRender) {
        if (state.view === 'catalog') {
          await renderAll();
          if (state.sel) {
            const updated = (cache[state.sel._cat] || []).find((x) => x['名称'] === state.sel['名称']);
            if (updated) { state.sel = { ...updated, _cat: state.sel._cat }; renderDetail(state.sel); }
          }
        } else if (state.view === 'hybrid') {
          await openHyb();
        } else if (state.view === 'starsea') {
          renderStarsea();
        } else if (state.view === 'profit') {
          window.GladeProfit?.openProfit?.();
        }
      }
    } catch { /* ignore offline */ }
  }

  async function loadCat(key) {
    if (!cache[key]) {
      const j = await (await fetch('/data/' + key + '.json', { cache: 'no-store' })).json();
      cache[key] = (j.items || []).map((it) => ({ ...it, _s: haystack(it) }));
      applyContribPatchesToCat(key);
    }
    return cache[key];
  }
  const ensureAll = async () => {
    await Promise.all(CATS.map((c) => loadCat(c.key)));
    allWarmed = true;
  };

  // ==================== 星历时钟、天色主题与实时生态天幕 ====================
  function applyResolvedTheme(info) {
    const tInfo = info || currentTimeInfo();
    const resolved = state.themePref === 'auto'
      ? (tInfo.activePeriod === '白天' ? 'paper' : 'star')
      : state.themePref;
    document.body.dataset.theme = resolved;
    const metaTheme = $('meta[name="theme-color"]');
    if (metaTheme) metaTheme.content = resolved === 'paper' ? '#F2ECDD' : '#121B31';
    document.querySelectorAll('#envThemeChips button').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.themePick === state.themePref));
    });
  }

  function setTheme(pref, skipSave) {
    state.themePref = (pref === 'paper' || pref === 'star' || pref === 'auto') ? pref : 'auto';
    applyResolvedTheme();
    if (!skipSave) {
      try { localStorage.setItem('glade.theme.v1', state.themePref); } catch { /* ignore */ }
    }
  }

  function currentTimeInfo() {
    const now = new Date();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const hh = now.getHours();
    const mm = now.getMinutes();
    const hm = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    const realDay = hh >= 6 && hh < 18;
    const activePeriod = state.simTime === 'auto' ? (realDay ? '白天' : '夜晚') : state.simTime;

    let phase = '星夜';
    if (hh >= 5 && hh < 9) phase = '晨曦';
    else if (hh >= 9 && hh < 16) phase = '晴昼';
    else if (hh >= 16 && hh < 20) phase = '暮色';
    if (state.simTime !== 'auto') phase = state.simTime === '白天' ? '模拟晴昼' : '模拟星夜';

    // 距离 06:00 或 18:00 换班剩余时间
    let minsLeft;
    if (realDay) minsLeft = (18 - hh) * 60 - mm;
    else minsLeft = ((hh < 6 ? 6 : 30) - hh) * 60 - mm;
    const rh = String(Math.floor(minsLeft / 60)).padStart(2, '0');
    const rm = String(minsLeft % 60).padStart(2, '0');
    const countdown = `${rh}h ${rm}m`;

    return { now, md: `${m}-${d}`, hm, phase, activePeriod, realDay, countdown };
  }

  function updateEnvPill() {
    const info = currentTimeInfo();
    $('#envIcon').innerHTML = gi(info.activePeriod === '白天' ? 'sun' : 'moon', 16);
    const wthMap = { '任意天气': 'cloud-sun', '雨天': 'cloud-rain', '雪天': 'snowflake' };
    $('#envWeatherIcon').innerHTML = gi(wthMap[state.simWeather] || 'cloud-sun', 16);
    $('#envText').textContent = `星历 ${info.md} · ${info.phase} ${info.hm}`;
    if (state.themePref === 'auto') applyResolvedTheme(info);
  }

  function syncCanopyAtmosphere(info) {
    const heroEl = $('#hero');
    if (!heroEl) return;
    let period = info.activePeriod === '白天' ? 'day' : 'night';
    if (state.radarMode === 'day') period = 'day';
    else if (state.radarMode === 'night') period = 'night';

    let weather = 'clear';
    if (state.simWeather === '雨天') weather = 'rain';
    else if (state.simWeather === '雪天') weather = 'snow';
    else if (state.radarMode === 'weather') weather = 'rain';

    heroEl.dataset.period = period;
    heroEl.dataset.weather = weather;
  }

  // 首屏立即同步昼夜天幕底色，并在空闲时预热另一时段场景底图，切换零闪烁
  syncCanopyAtmosphere(currentTimeInfo());
  const warmCanopyImgs = () => {
    ['/img/hero-day.webp', '/img/hero-night.webp'].forEach((u) => { const im = new Image(); im.src = u; });
  };
  if ('requestIdleCallback' in window) window.requestIdleCallback(warmCanopyImgs);
  else setTimeout(warmCanopyImgs, 600);

  async function renderRadar() {
    updateEnvPill();
    const info0 = currentTimeInfo();
    syncCanopyAtmosphere(info0);
    const [creatures, neighbors] = await Promise.all([loadCat('creatures'), loadCat('neighbors')]);
    const info = currentTimeInfo();
    syncCanopyAtmosphere(info);

    // 1. 筛选实时活跃稀有生物
    let pool = creatures.map((c) => ({ ...c, _cat: 'creatures' }));
    let subtitle = '';
    if (state.radarMode === 'night') {
      pool = pool.filter((x) => x['出没时间'] === '夜晚');
      subtitle = '夜晚 18:00–06:00 限定出没稀有物种';
    } else if (state.radarMode === 'day') {
      pool = pool.filter((x) => x['出没时间'] === '白天');
      subtitle = '白天 06:00–18:00 限定出没稀有物种';
    } else if (state.radarMode === 'weather') {
      pool = pool.filter((x) => x['活跃天气'] === '雨天' || x['活跃天气'] === '雪天');
      subtitle = '雨天 / 雪天特殊气象限定出没物种';
    } else {
      const p = info.activePeriod;
      const w = state.simWeather;
      pool = pool.filter((x) => {
        const tOk = x['出没时间'] === p || x['出没时间'] === '全天';
        const wOk = w === '任意天气' ? x['活跃天气'] === '任意天气' : (x['活跃天气'] === w || x['活跃天气'] === '任意天气');
        return tOk && wOk;
      });
      // 优先展示当前时段限定或特殊天气的高稀有度物种
      pool.sort((a, b) => {
        const aSpec = (a['出没时间'] !== '全天' ? 2 : 0) + (a['活跃天气'] !== '任意天气' ? 3 : 0);
        const bSpec = (b['出没时间'] !== '全天' ? 2 : 0) + (b['活跃天气'] !== '任意天气' ? 3 : 0);
        return bSpec - aSpec || (num(b['稀有度']) || 0) - (num(a['稀有度']) || 0);
      });
      subtitle = `当前时段：${p}${w !== '任意天气' ? ' · ' + w : ''} · 距离时段轮换还有 ${info.countdown}`;
    }

    if (state.radarMode !== 'now') {
      pool.sort((a, b) => (num(b['稀有度']) || 0) - (num(a['稀有度']) || 0));
    }

    $('#radarSub').textContent = subtitle;
    const watchedSet = window.GladeToolkit?.getWatchedNames?.() || new Set();
    const watchedActive = pool.filter((x) => watchedSet.has(x['名称']));
    // 用日期小时做稳定切片偏移，既丰富又不乱跳；盯盘且当前活跃的生物优先置顶！
    const seed = info.now.getDate() + (state.radarMode === 'now' ? 0 : 1);
    const topPool = pool.slice(0, 12);
    const picks = [...watchedActive.slice(0, 4)];
    for (let i = 0; i < Math.min(4, topPool.length); i++) {
      picks.push(topPool[(i * 2 + seed) % topPool.length]);
    }
    const uniq = [...new Map(picks.map((x) => [x['名称'], x])).values()].slice(0, 4);
    for (const c of topPool) {
      if (uniq.length >= 4) break;
      if (!uniq.some((u) => u['名称'] === c['名称'])) uniq.push(c);
    }

    const rBox = $('#radarCreatures');
    rBox.innerHTML = uniq.map((c) => {
      const isWatched = watchedSet.has(c['名称']);
      let badgeIco = 'timer';
      let badgeTxt = info.countdown;
      if (isWatched) {
        badgeIco = 'bell-ringing';
        badgeTxt = `提醒出没 · ${c['活跃天气'] && c['活跃天气'] !== '任意天气' ? c['活跃天气'] : info.countdown}`;
      } else if (c['活跃天气'] && c['活跃天气'] !== '任意天气') {
        badgeIco = c['活跃天气'] === '雨天' ? 'cloud-rain' : 'snowflake';
        badgeTxt = `${c['活跃天气']}限定`;
      } else if (state.radarMode !== 'now') {
        badgeIco = 'timer';
        badgeTxt = `${c['出没时间']}活跃`;
      } else if (c['出没时间'] === '全天') {
        badgeIco = 'sparkle';
        badgeTxt = '全天活跃';
      }
      const fullLoc = [c['产地'], c['出没地']].filter(Boolean).join(' · ') || c['细分'] || '谷地';
      const shortOrigin = String(c['产地'] || '').replace(/星屿特产$/, '星屿');
      const dispLoc = [shortOrigin, c['出没地']].filter(Boolean).join(' · ') || c['细分'] || '谷地';
      return `<div class="rc-slot${isWatched ? ' watched' : ''}" role="button" tabindex="0" data-rc="${esc(c['名称'])}" title="${esc(c['名称'] + ' · ' + fullLoc)}">
        <div class="rc-orb">${icon(c)}</div>
        <div class="rc-body">
          <div class="rc-name">${esc(c['名称'])}</div>
          <div class="rc-loc">${esc(dispLoc)}</div>
          <span class="rc-timer${isWatched ? ' watch' : ''}">${gi(badgeIco, 12)}<span>${esc(badgeTxt)}</span></span>
        </div>
      </div>`;
    }).join('');
    rBox.querySelectorAll('.rc-slot').forEach((slot) => {
      const act = () => {
        const hit = creatures.find((x) => x['名称'] === slot.dataset.rc);
        if (hit) select({ ...hit, _cat: 'creatures' });
      };
      slot.onclick = act;
      slot.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } };
    });

    // 2. 右侧寿星友邻提醒：计算今日或距离最近过生日的友邻
    const curMonth = info.now.getMonth() + 1;
    const curDay = info.now.getDate();
    const dayOfYear = (m, d) => m * 31 + d;
    const nowDOY = dayOfYear(curMonth, curDay);

    let bestNb = neighbors[0];
    let bestDiff = 9999;
    for (const nb of neighbors) {
      const m = /(\d+)\s*月\s*(\d+)\s*日/.exec(String(nb['生日'] || ''));
      if (!m) continue;
      const bm = Number(m[1]), bd = Number(m[2]);
      let diff = dayOfYear(bm, bd) - nowDOY;
      if (diff < 0) diff += 12 * 31;
      if (diff < bestDiff) { bestDiff = diff; bestNb = nb; }
    }
    if (bestNb) {
      const isToday = bestDiff === 0;
      const bLabelHTML = isToday ? `${gi('cake', 12)} 今日寿星` : `近期寿星 · ${esc(bestNb['生日'])}`;
      const fullTitle = bestNb['英文名'] ? `${bestNb['名称']} (${bestNb['英文名']})` : bestNb['名称'];
      const bBox = $('#radarBday');
      bBox.innerHTML = `
        <span class="rb-corners" aria-hidden="true"></span>
        <div class="rb-frame">
          ${icon(bestNb)}
          <span class="rb-cake" aria-hidden="true">${giArt('bday-cake', 17)}</span>
        </div>
        <div class="rb-body">
          <div class="rb-meta">
            <div class="rb-tag">${bLabelHTML}</div>
            <div class="rb-name" title="${esc(fullTitle)}">${esc(bestNb['名称'])}</div>
          </div>
          <button class="rb-gift" type="button" id="rbGiftBtn">${gi('gift', 13)}<span>前往送礼</span></button>
        </div>`;
      $('#rbGiftBtn').onclick = () => select({ ...bestNb, _cat: 'neighbors' });
    }
  }

  // ==================== 分类条与筛选器 ====================
  function buildTabs() {
    const box = $('#cats');
    box.innerHTML = '';
    for (const c of CATS) {
      const b = el('button', 'cat');
      b.type = 'button';
      b.dataset.cat = c.key;
      b.setAttribute('role', 'tab');
      b.style.setProperty('--c', c.color);
      b.innerHTML = `<span class="c-ico">${gi(c.icon, 15)}</span>${c.name}<span class="n">${meta?.counts?.[c.key] ?? ''}</span>`;
      b.setAttribute('aria-selected', String(state.cat === c.key));
      b.onclick = () => {
        state.cat = c.key;
        state.q = '';
        state.rarity = 0;
        state.type = '';
        state.sel = null;
        state.sort = SORTS[c.key]?.[0]?.[0] || 'name';
        state.shown = window.matchMedia('(max-width:720px)').matches ? 24 : 36;
        $('#q').value = '';
        $('#clear').hidden = true;
        syncTabs();
        renderAll();
      };
      box.appendChild(b);
    }
  }
  const syncTabs = () => [...document.querySelectorAll('.cat')].forEach((b, i) => b.setAttribute('aria-selected', String(CATS[i].key === state.cat)));

  function buildRarity() {
    const box = $('#rarity');
    box.innerHTML = '';
    const all = el('button', 'rbtn');
    all.type = 'button';
    all.textContent = '全部品质';
    all.setAttribute('aria-pressed', String(state.rarity === 0));
    all.onclick = () => { state.rarity = 0; renderAll(); };
    box.appendChild(all);

    if (state.cat === 'habitats') {
      for (const v of [1, 2, 3]) {
        const b = el('button', 'rbtn star');
        b.type = 'button';
        b.innerHTML = giStars(v, v, 12);
        b.setAttribute('aria-pressed', String(state.rarity === v));
        b.onclick = () => { state.rarity = state.rarity === v ? 0 : v; renderAll(); };
        box.appendChild(b);
      }
      return;
    }
    for (const [v, label, color] of RARITY) {
      const b = el('button', 'rbtn');
      b.type = 'button';
      b.innerHTML = `<span class="rd" style="background:${color}"></span>${label}`;
      b.setAttribute('aria-pressed', String(state.rarity === v));
      b.onclick = () => { state.rarity = state.rarity === v ? 0 : v; renderAll(); };
      box.appendChild(b);
    }
  }

  function buildSorts() {
    const s = $('#sort');
    const opts = SORTS[state.cat] || SORTS.plants;
    if (!opts.some(([v]) => v === state.sort)) state.sort = opts[0][0];
    s.innerHTML = opts.map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
    s.value = state.sort;
    s.onchange = () => { state.sort = s.value; renderAll(); };
  }

  function buildTypes(items) {
    const sel = $('#type');
    const set = new Map();
    for (const it of items) {
      const t = it['类别'] || it['类型'] || '';
      if (t) set.set(t, (set.get(t) || 0) + 1);
    }
    const arr = [...set.entries()].sort((a, b) => b[1] - a[1]);
    sel.innerHTML = '<option value="">全部类型</option>' + arr.map(([t, n]) => `<option value="${esc(t)}">${esc(t)} (${n})</option>`).join('');
    sel.value = state.type;
    sel.onchange = () => { state.type = sel.value; renderAll(); };
  }

  const match = (it, q) => !q || (it._s || (it._s = haystack(it))).includes(q.toLowerCase());

  function sortItems(items) {
    const r = (x) => num(x['稀有度']) ?? 0;
    const p = (x) => num(x['售价']) ?? -1;
    const by = {
      rarity: (a, b) => r(b) - r(a) || String(a['名称']).localeCompare(String(b['名称']), 'zh'),
      price: (a, b) => p(b) - p(a) || String(a['名称']).localeCompare(String(b['名称']), 'zh'),
      time: (a, b) => (num(a['成熟周期']) ?? 99) - (num(b['成熟周期']) ?? 99),
      size: (a, b) => (num(b['体长']) ?? -1) - (num(a['体长']) ?? -1),
      energy: (a, b) => (num(b['体力恢复']) ?? -1) - (num(a['体力恢复']) ?? -1),
      birthday: (a, b) => String(a['生日'] || '99').localeCompare(String(b['生日'] || '99'), 'zh'),
      star: (a, b) => (num(b['星级']) ?? 0) - (num(a['星级']) ?? 0) || String(a['名称']).localeCompare(String(b['名称']), 'zh'),
      name: (a, b) => String(a['名称']).localeCompare(String(b['名称']), 'zh'),
    }[state.sort] || ((a, b) => String(a['名称']).localeCompare(String(b['名称']), 'zh'));
    return [...items].sort(by);
  }

  // ==================== 暖棉纸博物标本卡片渲染 ====================
  function cardStarsHTML(it, catKey) {
    const n = catKey === 'habitats' ? (num(it['星级']) || 1) : (num(it['稀有度']) || 3);
    const max = catKey === 'habitats' ? 3 : 5;
    const clamped = Math.max(1, Math.min(max, n));
    return `<div class="ic-stars" aria-hidden="true">${giStars(clamped, max, 11)}</div>`;
  }

  function cardBadgeHTML(it, catKey) {
    if (catKey === 'furniture' && it['占地尺寸']) return `<span class="ic-badge">${gi('grid-four', 12)}<span>${esc(it['占地尺寸'])}</span></span>`;
    if (catKey === 'habitats' && it['布景范围']) return `<span class="ic-badge">${gi('grid-four', 12)}<span>${esc(String(it['布景范围']).replace(/\s+/g, ''))}</span></span>`;
    if (catKey === 'foods' && it['厨具']) return `<span class="ic-badge">${gi('cooking-pot', 12)}<span>${esc(it['厨具'])}</span></span>`;
    if (catKey === 'plants' && it['杂交组合']) return `<span class="ic-badge">${gi('sparkle', 12)}<span>杂交种</span></span>`;
    if (catKey === 'plants' && it['成熟周期']) return `<span class="ic-badge">${gi('sprout', 12)}<span>${esc(it['成熟周期'])}</span></span>`;
    if (catKey === 'creatures' && it['出没时间'] && it['出没时间'] !== '全天') return `<span class="ic-badge">${gi(it['出没时间'] === '夜晚' ? 'moon' : 'sun', 12)}<span>${esc(it['出没时间'])}</span></span>`;
    if (catKey === 'neighbors' && it['星系']) return `<span class="ic-badge">${gi('planet', 12)}<span>${esc(it['星系'])}</span></span>`;
    return '';
  }

  function cardCalloutText(it, catKey) {
    if (it['英文名']) return it['英文名'];
    if (catKey === 'plants') return it['分组'] ? `${it['分组']}系` : (it['类型'] || '');
    if (catKey === 'creatures') return it['出没地'] || it['细分'] || '';
    if (catKey === 'foods') return it['食用效果'] || it['分组'] || '';
    if (catKey === 'furniture') return it['所属套组'] || it['细分'] || '';
    if (catKey === 'clothes') return it['风格'] ? `${it['风格']}风` : (it['细分'] || '');
    return it['分组'] || it['类型'] || '';
  }

  function parseMaxSize(sizeStr) {
    if (!sizeStr) return '';
    const matches = String(sizeStr).match(/[\d.]+/g);
    if (!matches || !matches.length) return String(sizeStr);
    const maxV = parseFloat(matches[matches.length - 1]);
    return Number.isFinite(maxV) ? `${maxV}cm` : String(sizeStr);
  }

  function card(it) {
    const c = catOf(it._cat);
    const rar = rarOf(it['稀有度']);
    const k = itemKey(it);
    const stamped = colSet.has(k);
    const badge = cardBadgeHTML(it, c.key);
    const callout = cardCalloutText(it, c.key);
    const hasRuler = c.key === 'creatures' && it['体长'];
    const hasDim = c.key === 'furniture' && it['占地尺寸'];
    const isWatched = c.key === 'creatures' && (window.GladeToolkit?.isWatched?.(it['名称']) || false);
    const habBadge = c.key === 'habitats' ? (window.GladeToolkit?.habitatCardBadgeHTML?.(it) || '') : '';

    const sub = c.key === 'habitats'
      ? [it['布景位置'], it['类型']].filter(Boolean).join(' · ')
      : [state.q ? c.name : null, it['类别'], it['细分'] || it['类型'] || it['产地']].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).slice(0, 2).join(' · ');

    const n = el('article', 'ic');
    const rarNum = c.key === 'habitats'
      ? Math.min(5, (num(it['星级']) || 1) + 2)
      : (num(it['稀有度']) || 0);
    if (rarNum >= 1) n.dataset.rarity = String(rarNum);
    n.tabIndex = 0;
    n.setAttribute('role', 'button');
    n.style.setProperty('--c', c.color);
    n.style.setProperty('--rc', rar ? rar[2] : '#DCD6C5');

    n.innerHTML = `
      <div class="ic-head">
        <div class="ic-title-wrap">
          <h3>${esc(it['名称'])}</h3>
          <div class="ic-meta-line">${cardStarsHTML(it, c.key)}${eventBadgeHTML(it, c.key)}</div>
        </div>
        ${badge}
      </div>
      <div class="thumb">
        ${isWatched ? `<span class="sp-watch-pin" title="已开启出没提醒">${gi('bell-ringing', 12)}<span>提醒中</span></span>` : (callout && c.key !== 'habitats' ? `<span class="sp-callout">${esc(callout)}</span>` : '')}
        ${hasDim ? `<div class="sp-dim-frame" aria-hidden="true"><span>${esc(it['占地尺寸'])}</span></div>` : ''}
        ${icon(it, c.key === 'habitats' ? 'cover' : '')}
      </div>
      ${hasRuler ? `
        <div class="sp-ruler" aria-label="体长 ${esc(it['体长'])}">
          <div class="sp-ruler-ticks"></div>
          <div class="sp-ruler-lbls"><span>0</span><span>${esc(parseMaxSize(it['体长']))}</span></div>
        </div>` : ''}
      <div class="c-foot">
        <span class="sub">${esc(sub || c.name)}</span>
        ${habBadge || (it['售价'] ? `<span class="price">${esc(it['售价'])}<small>碎钱</small></span>` : '')}
      </div>
      <button class="wax-stamp${stamped ? ' stamped' : ''}" type="button" data-stamp-key="${esc(k)}" aria-pressed="${stamped}" title="${stamped ? '点击取消收录印章' : '点击盖章标记已收录'}">
        <span class="ws-stars">${giStars(3, 3, 7)}</span>
        <span class="ws-txt">已收录</span>
        <span class="ws-stars">${gi('sparkle-fill', 8)}</span>
      </button>`;

    const stampBtn = n.querySelector('.wax-stamp');
    stampBtn.onclick = (e) => {
      e.stopPropagation();
      toggleCollected(it);
    };
    n.onclick = () => select(it, n);
    n.onkeydown = (e) => {
      if (e.target === stampBtn) return;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(it, n); }
    };
    return n;
  }

  async function renderAll() {
    const seq = ++renderSeq;
    let items;
    if (state.q || state.onlyEvent) {
      await ensureAll();
      if (seq !== renderSeq) return;
      items = CATS.flatMap((c) => (cache[c.key] || []).map((it) => ({ ...it, _cat: c.key })));
    } else {
      const raw = await loadCat(state.cat);
      if (seq !== renderSeq) return;
      items = raw.map((it) => ({ ...it, _cat: state.cat }));
    }
    if (seq !== renderSeq) return;

    const searching = !!state.q;
    $('#hero').hidden = searching;
    $('#hero').style.display = searching ? 'none' : '';

    buildTypes(items);
    buildSorts();
    buildRarity();

    const filtered = sortItems(items
      .filter((it) => (state.onlyCollected ? isCollected(it) : true))
      .filter((it) => (state.onlyEvent ? isEventOrLimited(it) : true))
      .filter((it) => (state.rarity ? (it._cat === 'habitats' ? num(it['星级']) === state.rarity : num(it['稀有度']) === state.rarity) : true))
      .filter((it) => (state.type ? (it['类别'] || it['类型']) === state.type : true))
      .filter((it) => match(it, state.q)));

    const list = $('#list');
    list.innerHTML = '';
    const slice = filtered.slice(0, state.shown);
    if (!slice.length) {
      list.appendChild(el('div', 'empty', state.onlyCollected ? '当前分类下还没有盖章收录的标本，点卡片右下角即可盖章收录' : '没有匹配的标本档案，换个关键词试试'));
    }
    const frag = document.createDocumentFragment();
    slice.forEach((it, i) => {
      const n = card(it);
      if (i < 12) n.style.animationDelay = i * 14 + 'ms';
      else n.style.animation = 'none';
      frag.appendChild(n);
    });
    list.appendChild(frag);

    if (filtered.length > slice.length) {
      const b = el('button', 'more', `展开更多档案 · 剩余 ${filtered.length - slice.length} 条`);
      b.type = 'button';
      b.onclick = () => { state.shown += 48; renderAll(); };
      list.appendChild(b);
    }

    const c = catOf(state.cat);
    $('#hint').innerHTML = searching
      ? `全站检索「${esc(state.q)}」· 共命中 <b>${filtered.length}</b> 份档案`
      : state.onlyEvent
        ? `当前活动 / 限时 · 共 <b>${filtered.length}</b> 份标本${state.onlyCollected ? '（已盖章收录）' : ''}`
        : `${c.name}档案库 · 共 <b>${filtered.length}</b> 份标本${state.onlyCollected ? '（已盖章收录）' : ''}`;

    // 桌面端首次进入时默认自动点亮第一张高稀有度标本，让右侧流金详情卡即刻呈现
    if (!state.sel && filtered.length && window.matchMedia('(min-width: 1041px)').matches) {
      state.sel = filtered[0];
      markSelected();
      renderDetail(state.sel);
    } else if (state.sel) {
      const again = filtered.find((x) => x['名称'] === state.sel['名称'] && x._cat === state.sel._cat);
      if (again) { state.sel = again; markSelected(); renderDetail(again); }
    }
  }

  function markSelected() {
    document.querySelectorAll('.ic[aria-selected="true"]').forEach((n) => n.removeAttribute('aria-selected'));
    if (!state.sel) return;
    const hit = [...document.querySelectorAll('.ic')].find((n) => n.querySelector('h3')?.textContent === state.sel['名称']);
    if (hit) hit.setAttribute('aria-selected', 'true');
  }

  function select(it, node) {
    if (state.view !== 'catalog') showView('catalog');
    if (it._cat && it._cat !== state.cat && !state.q) {
      state.cat = it._cat;
      syncTabs();
      renderAll();
    }
    state.sel = it;
    document.querySelectorAll('.ic[aria-selected="true"]').forEach((n) => n.removeAttribute('aria-selected'));
    if (node) node.setAttribute('aria-selected', 'true');
    else markSelected();
    renderDetail(it);

    if (window.matchMedia('(max-width:1040px)').matches) {
      clearTimeout(closingTimer);
      $('#detail').classList.remove('closing');
      $('#detail').classList.add('open');
      document.body.classList.add('sheet-open');
      $('#scrim').classList.add('on');
    }
  }

  // ==================== 右侧流金「图鉴详情 · 生态链路」构建 ====================
  let closingTimer = null;
  function resetDetail() {
    const d = $('#detail');
    state.sel = null;
    document.querySelectorAll('.ic[aria-selected="true"]').forEach((n) => n.removeAttribute('aria-selected'));
    d.innerHTML = `<div class="d-empty"><span class="d-glyph" aria-hidden="true">${giArt('specimen-book', 68)}</span><p>挑一张喜欢的卡片看看吧</p><small>展开产地星屿、手作配方、售价与友邻喜好小记</small></div>`;
  }
  function closeDetail() {
    const d = $('#detail');
    if ($('#detail2').classList.contains('open')) closeSub();
    if (!d.classList.contains('open')) { resetDetail(); return; }
    clearTimeout(closingTimer);
    d.classList.add('closing');
    $('#scrim').classList.remove('on');
    closingTimer = setTimeout(() => {
      d.classList.remove('open', 'closing');
      document.body.classList.remove('sheet-open');
    }, 280);
  }

  function buildEcoSummaryHTML(it) {
    const name = it['名称'];
    const islets = eco.isletsByItem.get(name) || [];
    const foods = eco.foodsByIng.get(name) || [];
    const crafts = eco.craftsByMat.get(name) || [];

    // 匹配喜爱此物品或该类标签的友邻
    const nbHits = [...(eco.neighborsByLike.get(name) || [])];
    for (const tagKey of [it['分组'], it['类别'], it['类型'], it['风格'], it['颜色']]) {
      const vals = Array.isArray(tagKey) ? tagKey : [tagKey];
      for (const v of vals) {
        if (!v) continue;
        for (const h of (eco.neighborsByLike.get(String(v).trim()) || [])) {
          if (!nbHits.some((x) => x.nb['名称'] === h.nb['名称'])) nbHits.push(h);
        }
      }
    }
    if (it['相关友邻']) {
      String(it['相关友邻']).split(/[、,，]/).map((s) => s.trim()).filter(Boolean).forEach((nm) => {
        const found = (cache.neighbors || []).find((n) => n['名称'] === nm);
        if (found && !nbHits.some((x) => x.nb['名称'] === nm)) nbHits.unshift({ nb: { ...found, _cat: 'neighbors' }, kind: '关联' });
      });
    }

    // 1. 产地星屿 / 来源
    let originPills = islets.slice(0, 3).map((isl) =>
      `<button type="button" class="eco-pill islet" data-goto-islet="${esc(isl.id)}">${gi('planet', 13)}<span>${esc(isl.name)} (#${esc(isl.id)})</span></button>`
    ).join('');
    if (!originPills) {
      const originText = it['产地'] || it['出没地'] || it['获得途径'] || it['星系'] || it['布景位置'] || '星布谷地全域';
      originPills = `<span>${gi('tag', 13)} ${esc(originText)}</span>`;
    }

    // 2. 推荐配方 / 衍生用途
    let recipePills = '';
    const linkedUses = [...foods.slice(0, 2), ...crafts.slice(0, 2)];
    if (linkedUses.length) {
      recipePills = linkedUses.slice(0, 3).map((u) =>
        `<button type="button" class="eco-pill" data-eco-jump="${esc(u._cat)}:${esc(u['名称'])}">${gi('flask', 13)}<span>${esc(u['名称'])}</span></button>`
      ).join('');
    } else if (it._cat === 'foods' && it['食材配方']) {
      const firstTwo = String(it['食材配方']).split(/[、,，]/).slice(0, 2).map((s) => s.trim());
      recipePills = firstTwo.map((s) => `<span class="eco-pill" data-tok-jump="${esc(s.replace(/[*×x]\s*\d+$/i, '').trim())}">${gi('cooking-pot', 13)}<span>${esc(s)}</span></span>`).join('');
    } else if (it._cat === 'plants' && it['杂交组合']) {
      recipePills = `<button type="button" class="eco-pill" data-hyb-src="${esc(name)}">${gi('sprout', 13)}<span>花圃杂交培育</span></button>`;
    } else if (it['食用效果']) {
      recipePills = `<span>${gi('sparkle', 13)} ${esc(it['食用效果'])}</span>`;
    } else {
      recipePills = `<span>${esc(it['获得途径'] || it['所属套组'] || it['职业'] || '博物图鉴常驻条目')}</span>`;
    }

    // 3. 喜爱友邻
    let favPills = '';
    if (nbHits.length && it._cat !== 'neighbors') {
      favPills = nbHits.slice(0, 3).map(({ nb, kind }) =>
        `<button type="button" class="eco-pill heart" data-eco-jump="neighbors:${esc(nb['名称'])}">${gi('heart-fill', 12)}<span>${esc(nb['名称'])} (${esc(kind)})</span></button>`
      ).join('');
    } else if (it._cat === 'neighbors' && it['喜爱']) {
      favPills = String(it['喜爱']).split(/[、,，]/).slice(0, 3).map((g) =>
        `<button type="button" class="eco-pill heart" data-tag-jump="${esc(g.trim())}">${gi('gift', 13)}<span>${esc(g.trim())}</span></button>`
      ).join('');
    } else {
      favPills = `<span>${gi('sparkle', 13)} 万象博物收藏</span>`;
    }

    // 底部生态关联流向胶囊
    const chainLeft = islets[0]
      ? `<button type="button" class="eco-pill islet" data-goto-islet="${esc(islets[0].id)}">${gi('planet', 13)}<span>${esc(islets[0].name)}</span></button>`
      : `<span class="eco-pill">${esc(it['产地'] || it['类别'] || catOf(it._cat).name)}</span>`;
    const chainRight = linkedUses[0]
      ? `<button type="button" class="eco-pill" data-eco-jump="${esc(linkedUses[0]._cat)}:${esc(linkedUses[0]['名称'])}">${gi('sparkle', 13)}<span>${esc(linkedUses[0]['名称'])}</span></button>`
      : (nbHits[0] && it._cat !== 'neighbors'
        ? `<button type="button" class="eco-pill heart" data-eco-jump="neighbors:${esc(nbHits[0].nb['名称'])}">${gi('heart-fill', 12)}<span>${esc(nbHits[0].nb['名称'])}</span></button>`
        : `<span class="eco-pill">${gi('sparkle', 13)}<span>${esc(it['万象收藏'] === '是' ? '万象收藏' : catOf(it._cat).name)}</span></span>`);

    return `
      <div class="d-eco-box">
        <svg class="d-eco-astrolabe" viewBox="0 0 80 80" fill="none" stroke="#B68B40" aria-hidden="true">
          <circle cx="40" cy="40" r="34" stroke-width="1"/>
          <circle cx="40" cy="40" r="23" stroke-width="1" stroke-dasharray="3 3"/>
          <ellipse cx="40" cy="40" rx="34" ry="14" transform="rotate(-28 40 40)" stroke-width="0.9"/>
          <circle cx="40" cy="40" r="3.5" fill="#C69B4B"/>
          <circle cx="62" cy="27" r="2" fill="#C69B4B"/>
          <circle cx="21" cy="51" r="2" fill="#C69B4B"/>
        </svg>
        <div class="d-eco-row">
          <span class="d-eco-lbl">产地岛屿 / Origin</span>
          <div class="d-eco-val">${originPills}</div>
        </div>
        <div class="d-eco-row">
          <span class="d-eco-lbl">推荐配方与用途 / Recipe</span>
          <div class="d-eco-val">${recipePills}</div>
        </div>
        <div class="d-eco-row">
          <span class="d-eco-lbl">${it._cat === 'neighbors' ? '最爱礼物 / Favorite Gifts' : '喜爱友邻 / Favorite'}</span>
          <div class="d-eco-val">${favPills}</div>
        </div>
      </div>
      <div class="d-prog-wrap">
        <div class="d-prog-head"><span>档案收录状态</span><span class="d-prog-txt">${isCollected(it) ? '已盖章入册 · 100%' : '待收录归档'}</span></div>
        <div class="d-prog-bar"><i style="width:${isCollected(it) ? '100%' : '38%'}"></i></div>
      </div>
      <div class="d-chain-box">
        <span class="d-chain-lbl">生态关联链路</span>
        <div class="d-chain-flow">
          ${chainLeft}
          <span class="d-chain-arrow">→</span>
          ${chainRight}
        </div>
      </div>`;
  }

  function buildDetailHTML(it, isSubDrawer) {
    const c = catOf(it._cat);
    const rar = rarOf(it['稀有度']);
    const stamped = isCollected(it);
    const stats = [];
    for (const [label, key] of (it._ph ? [] : c.fields)) {
      if (c.key === 'foods' && key === '食材配方') continue;
      const v = it[key];
      if (v == null || v === '' || v === '—') continue;
      if (c.key === 'habitats' && key === '星级') { const s = starsOf(v); if (s) stats.push([label, s]); continue; }
      stats.push([label, Array.isArray(v) ? v.join('、') : String(v)]);
    }

    const chips = (v, cls) => (Array.isArray(v) ? v : String(v || '').split('、')).map((x) => String(x).trim()).filter(Boolean).map((x) => `<span class="chip ${cls}" role="button" tabindex="0" data-tok="${esc(x)}">${esc(x)}</span>`).join('');
    let extra = '';

    if (c.key === 'foods' && it['食材配方']) {
      const mats = String(it['食材配方']).split(/[、,，]/).map((s) => s.trim()).filter(Boolean).map((part) => {
        const m = /^(.+?)[*×x]\s*(\d+)?$/i.exec(part);
        return { name: (m ? m[1] : part).trim(), qty: m && m[2] ? m[2] : '' };
      }).filter((x) => x.name);
      extra += `<div class="block"><h3>食材配方 · 点材料追查来源</h3><div class="chiplist">${mats.map((m) => `<span class="chip mat" role="button" tabindex="0" data-tok="${esc(m.name)}">${esc(m.name)}${m.qty ? ` <b>×${esc(m.qty)}</b>` : ''}</span>`).join('')}</div></div>`;
    }
    if (c.key === 'furniture' && it['材质']) {
      const mats = Array.isArray(it['材质']) ? it['材质'] : [it['材质']];
      extra += `<div class="block"><h3>家具材质 · 点开看同材质</h3><div class="chiplist">${mats.filter(Boolean).map((m) => `<span class="chip mat" role="button" tabindex="0" data-tok="${esc(String(m))}">${esc(String(m))}</span>`).join('')}</div></div>`;
    }
    if (c.key === 'furniture' && it['制作材料']) {
      const mats = String(it['制作材料']).split(/[、,，]/).map((s) => s.trim()).filter(Boolean).map((part) => {
        const m = /^(.+?)[*×x]\s*(\d+)?$/i.exec(part);
        return { name: (m ? m[1] : part).trim(), qty: m && m[2] ? m[2] : '' };
      }).filter((x) => x.name);
      if (mats.length) {
        extra += `<div class="block"><h3>制作材料 · 点材料查看</h3><div class="chiplist">${mats.map((m) => `<span class="chip mat" role="button" tabindex="0" data-tok="${esc(m.name)}" data-craft="1">${esc(m.name)}${m.qty ? ` <b>×${esc(m.qty)}</b>` : ''}</span>`).join('')}</div></div>`;
      }
    }
    if (c.key === 'habitats') {
      if (window.GladeToolkit?.habitatDetailBlockHTML) {
        extra += window.GladeToolkit.habitatDetailBlockHTML(it);
      }
      const reqs = Array.isArray(it.requirements) ? it.requirements : [];
      if (reqs.length) {
        const list = reqs.map((r, i) => `<span class="chip req" role="button" tabindex="0" data-req="${i}">${esc(r.label)}<b> ×${esc(String(r.quantity))}</b></span>`).join('');
        const notes = reqs.map((r) => {
          const ins = Array.isArray(r.instructions) ? r.instructions : (r.instructions ? [r.instructions] : []);
          const text = ins.map((x) => String(x).trim()).filter(Boolean);
          return text.length ? `<small class="req-note">${esc(r.label)}：${esc(text.join('；'))}</small>` : '';
        }).join('');
        extra += `<div class="block"><h3>布景要求 · 点条件看候选家具</h3><div class="chiplist">${list}</div>${notes}</div>`;
      }
      for (const key of ['吸引生物', '相关友邻']) {
        const v = it[key];
        if (!v) continue;
        const vals = Array.isArray(v) ? v : String(v).split(/[、,，;；\n]/);
        const list = vals.map((x) => String(x).trim()).filter(Boolean).map((x) => `<span class="chip mat" role="button" tabindex="0" data-tok="${esc(x)}">${esc(x)}</span>`).join('');
        if (list) extra += `<div class="block"><h3>${key} · 点名称查看</h3><div class="chiplist">${list}</div></div>`;
      }
    }
    if (c.key === 'plants' && it['类别'] === '作物' && window.GladeMutation?.cropDetailBlockHTML) {
      extra += window.GladeMutation.cropDetailBlockHTML(it);
    }
    if (c.key === 'plants' && it['类别'] === '花' && parseCombos(it['杂交组合']).length) {
      const rows = parseCombos(it['杂交组合']).map(([a, b]) => `<div class="hyb-row"><span class="chip hyb-chip" role="button" tabindex="0" data-hyb="${esc(a)}" data-hyb-b="${esc(b)}">${esc(a)}</span><i aria-hidden="true">+</i><span class="chip hyb-chip" role="button" tabindex="0" data-hyb="${esc(b)}" data-hyb-b="${esc(a)}">${esc(b)}</span></div>`).join('');
      extra += `<div class="block"><h3>杂交配方 · 点亲本载入花圃沙盘</h3><div class="hyb-rows">${rows}</div><button class="hyb-src-btn" type="button" data-src="${esc(it['名称'])}">在花圃沙盘里寻迹这朵花</button></div>`;
    }
    if (c.key === 'neighbors') {
      if (it['喜爱'] && String(it['喜爱']).trim()) extra += `<div class="block"><h3>最爱礼物</h3><div class="chiplist">${chips(it['喜爱'], 'like')}</div></div>`;
      if (it['好感'] && String(it['好感']).trim()) extra += `<div class="block"><h3>好感偏好</h3><div class="chiplist">${chips(it['好感'], 'good')}</div></div>`;
      if (it['反感'] && String(it['反感']).trim()) extra += `<div class="block"><h3>不太喜欢</h3><div class="chiplist">${chips(it['反感'], 'bad')}</div></div>`;
      if (it['介绍']) extra += `<div class="block"><h3>人物小传</h3><p>${esc(it['介绍'])}</p></div>`;
      if (it['亲密度']?.length) extra += `<div class="block"><h3>亲密度解锁奖励</h3><p>${it['亲密度'].map((x, i) => `${i + 1}. ${esc(x)}`).join('\n')}</p></div>`;
    }

    const relKey = it['所属套组'] || it['分组'];
    const relItems = relKey ? (cache[it._cat] || []).filter((x) => x['名称'] !== it['名称'] && (x['所属套组'] === relKey || x['分组'] === relKey)).slice(0, 10) : [];
    const related = relItems.length ? `<div class="block"><h3>同系列档案 · ${esc(relKey)}</h3><div class="related" data-rel-box="1"></div></div>` : '';

    const ribbonKind = rar && rar[0] >= 4 ? `${rar[1]}特产` : `${c.name}档案`;
    const noteText = cardCalloutText(it, c.key);
    const creditUsers = !it._ph ? (contrib.credits[`${c.key}:${it['名称']}`] || []) : [];
    const creditHTML = creditUsers.length
      ? `<div class="d-credit-plaque" title="感谢社区旅人实测补充与勘误">
          <span class="dcp-ico">${gi('sparkle-fill', 13)}</span>
          <span class="dcp-lbl">档案协力：</span>
          <span class="dcp-names">${creditUsers.map((u) => `<b>@${esc(u)}</b>`).join(' ')}</span>
        </div>`
      : '';

    const allowedFields = CONTRIB_FIELDS[c.key] || [];
    const missingFields = !it._ph
      ? allowedFields.filter((fk) => it[fk] == null || String(it[fk]).trim() === '' || it[fk] === '—')
      : [];
    const contribBoxHTML = !it._ph && allowedFields.length
      ? `<div class="d-contrib-box">
          <div class="dcb-text">
            <b>${missingFields.length ? `${gi('compass', 14)} 待补全悬赏 · 缺 ${missingFields.length} 项记录` : `${gi('pencil', 14)} 档案协力勘误`}</b>
            <span>${missingFields.length ? `待补：${esc(missingFields.slice(0, 3).join('、'))}${missingFields.length > 3 ? '…' : ''}（采纳获双倍 +20 星辉）` : '发现版本数值变动或实测新情报？点此投递可获 +10 星辉'}</span>
          </div>
          <button type="button" class="dcb-btn${missingFields.length ? ' bounty' : ''}" data-open-contrib="1">
            ${gi('pencil', 13)}<span>${missingFields.length ? '补全 +20星辉' : '补充/纠错'}</span>
          </button>
        </div>`
      : '';

    return `
      <div class="d-inner" style="--c:${c.color}">
        ${!isSubDrawer ? `<div class="d-top-bar">
          ${!it._ph ? `<button class="d-stamp-btn${stamped ? ' on' : ''}" type="button">${stampBtnInner(stamped)}</button>` : '<span></span>'}
          <div class="d-ribbon"><i>${gi('sparkle-fill', 10)}</i> 图鉴详情 · ${esc(ribbonKind)} <i>${gi('sparkle-fill', 10)}</i></div>
          <button class="d-close" type="button" aria-label="关闭">×</button>
        </div>` : `<div class="d-ribbon"><i>${gi('sparkle-fill', 10)}</i> 图鉴详情 · ${esc(ribbonKind)} <i>${gi('sparkle-fill', 10)}</i></div>`}
        <div class="d-stage">
          <div class="d-stage-aura"></div>
          ${noteText && c.key !== 'habitats' ? `<span class="d-stage-note">${esc(noteText)}</span>` : ''}
          ${icon(it, c.key === 'habitats' ? 'cover' : '')}
        </div>
        <div class="d-hero-title">
          <h2 class="serif">${esc(it['名称'])}</h2>
          <div class="meta">
            <span class="tag c">${it._ph ? '材料' : c.name}</span>
            ${rar ? `<span class="tag" style="border-color:${rar[2]}">${rar[1]}</span>` : ''}
            ${it['类别'] && !it._ph ? `<span class="tag">${esc(it['类别'])}</span>` : ''}
            ${it['编号'] ? `<span class="tag">#${esc(it['编号'])}</span>` : ''}
          </div>
        </div>
        ${!it._ph ? itemEventStripHTML(it, c.key) : ''}
        ${!it._ph && window.GladeToolkit?.detailActionsHTML ? window.GladeToolkit.detailActionsHTML(it) : ''}
        ${creditHTML}
        <div class="d-divider">${gi('sparkle-fill', 11)}</div>
        ${!it._ph ? buildEcoSummaryHTML(it) : ''}
        <div class="d-body">
          ${stats.length ? `<div class="stats">${stats.map(([k, val]) => `<div class="stat"><label>${esc(k)}</label><b>${esc(val)}</b></div>`).join('')}</div>` : ''}
          ${!it._ph && window.GladeProfit?.itemProfitBlockHTML ? window.GladeProfit.itemProfitBlockHTML(it) : ''}
          ${extra}
          ${related}
          ${contribBoxHTML}
          ${c.key === 'habitats' ? '<div class="block"><small class="lic">小栖地数据来自 loomix.fun，CC BY-NC-SA 4.0</small></div>' : ''}
        </div>
      </div>`;
  }

  function bindHybDetail(node) {
    node.querySelectorAll('.chip.hyb-chip').forEach((chip) => {
      const go = (e) => {
        e.stopPropagation();
        gotoHybrid({ tab: 'pair', a: chip.dataset.hyb, b: chip.dataset.hybB || '' });
      };
      chip.onclick = go;
      chip.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(e); } };
    });
    node.querySelectorAll('.hyb-src-btn, [data-hyb-src]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        gotoHybrid({ tab: 'src', src: btn.dataset.src || btn.dataset.hybSrc });
      };
    });
  }

  function bindTagChips(node) {
    node.querySelectorAll('.chip.like, .chip.good, .chip.bad, [data-tag-jump]').forEach((chip) => {
      const tok = chip.dataset.tok || chip.dataset.tagJump;
      chip.onclick = (e) => { e.stopPropagation(); openSubByTag(tok); };
      chip.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); openSubByTag(tok); } };
    });
  }

  function bindDetail(node, html, onClose, item) {
    node.innerHTML = html;
    const close = node.querySelector('.d-close');
    if (close) close.onclick = (e) => { e.stopPropagation(); onClose(); };

    const stampBtn = node.querySelector('.d-stamp-btn');
    if (stampBtn && item) {
      stampBtn.onclick = (e) => { e.stopPropagation(); toggleCollected(item); };
    }

    // 生态链路跳转按钮绑定
    node.querySelectorAll('[data-goto-islet]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const id = btn.dataset.gotoIslet;
        showView('starsea');
        ensureStarsea().then(() => {
          const isl = ssIslet(id);
          if (isl && isl.region && ss.data.regions.includes(isl.region)) ss.region = isl.region;
          ss.mode = 'sector';
          renderStarsea();
          ssFocusIslet(id, true);
        });
      };
    });
    node.querySelectorAll('[data-eco-jump]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const [catKey, nm] = String(btn.dataset.ecoJump || '').split(':');
        loadCat(catKey).then((arr) => {
          const target = arr.find((x) => x['名称'] === nm);
          if (target) openSubPayload({ mode: 'item', item: { ...target, _cat: catKey } });
        });
      };
    });
    node.querySelectorAll('[data-tok-jump]').forEach((btn) => {
      btn.onclick = (e) => { e.stopPropagation(); openSubByName(btn.dataset.tokJump); };
    });

    const rel = node.querySelector('[data-rel-box]');
    if (rel && item) {
      const relKey = item['所属套组'] || item['分组'];
      const relItems = relKey ? (cache[item._cat] || []).filter((x) => x['名称'] !== item['名称'] && (x['所属套组'] === relKey || x['分组'] === relKey)).slice(0, 10) : [];
      rel.innerHTML = relItems.map((x) => `<div class="rel" data-n="${esc(x['名称'])}"><div class="rimg">${icon(x)}</div><span>${esc(x['名称'])}</span></div>`).join('');
      rel.querySelectorAll('.rel').forEach((n) => {
        n.onclick = () => {
          const tt = relItems.find((x) => x['名称'] === n.dataset.n);
          if (tt) {
            const nextItem = { ...tt, _cat: item._cat };
            if (node.id === 'detail') { state.sel = nextItem; markSelected(); }
            bindDetail(node, buildDetailHTML(nextItem, node.id === 'detail2'), onClose, nextItem);
          }
        };
      });
    }

    node.querySelectorAll('.chip.mat').forEach((chip) => {
      chip.onclick = (e) => { e.stopPropagation(); openSubByName(chip.dataset.tok, undefined, chip.dataset.craft === '1'); };
    });
    bindTagChips(node);
    bindHybDetail(node);
    const openCbBtn = node.querySelector('[data-open-contrib]');
    if (openCbBtn && item) {
      openCbBtn.onclick = (e) => { e.stopPropagation(); openContribItem(item); };
    }
    node.querySelectorAll('[data-tk-act]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        window.GladeToolkit?.handleDetailAction?.(btn.dataset.tkAct, item, btn, node);
      };
    });
    window.GladeProfit?.bindDetailProfitEvents?.(node);
    node.querySelectorAll('[data-goto-mut-crop]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        gotoHybrid({ tab: 'crop', crop: btn.dataset.gotoMutCrop });
      };
    });
    node.querySelectorAll('.chip.req').forEach((chip) => {
      chip.onclick = (e) => {
        e.stopPropagation();
        const r = Array.isArray(item?.requirements) ? item.requirements[Number(chip.dataset.req)] : null;
        if (r) openSubByName(r.label, r.matches);
      };
    });
  }

  function renderDetail(it) {
    if (!eco.built) buildEcoIndex();
    bindDetail($('#detail'), buildDetailHTML(it, false), closeDetail, it);
  }

  // ==================== 二级材料/标签抽屉 ====================
  const subState = { mode: 'item', list: null, title: '', item: null, emptyMsg: '' };
  let closeSubTimer = 0;
  let subWanted = false;
  const MAT_SKIP = new Set(['菜肴', '饮品']);
  const MAT_COLORS = '紫绿红黄金蓝白粉橙'.split('');
  const MAT_NOUN = {
    水果: ['水果作物'], 蔬菜: ['蔬菜作物'], 谷物: ['谷类作物'], 稻米: ['谷类作物'],
    鲜花: ['鲜花'], 花: ['鲜花'], 蘑菇: ['蘑菇'],
    鱼: ['水生生物'], 海鱼: ['水生生物'], 淡水鱼: ['水生生物'], 海鲜: ['海岸生物'],
    贝类: ['海洋软体动物'], 虾: ['甲壳动物'], 蟹: ['甲壳动物'], 海胆: ['棘皮动物'],
    肉: ['采集物'], 蛋: ['采集物'], 奶: ['采集物'],
  };
  const MAT_NARROW = new Set(['肉', '蛋', '奶']);
  const MAT_CAT_RANK = { plants: 0, creatures: 1, foods: 2, furniture: 3, clothes: 4, materials: 5, neighbors: 6, habitats: 7 };

  function openSubByName(tok, candidates, allowUnknown) {
    subState.list = null;
    ensureAll().then(() => {
      const all = CATS.flatMap((c) => (cache[c.key] || []).map((it) => ({ ...it, _cat: c.key })));
      const token = String(tok || '').trim();
      const q = token.toLowerCase();
      const flat = (v) => (Array.isArray(v) ? v.join(' ') : v == null ? '' : String(v)).toLowerCase();
      const nameOf = (x) => flat(x['名称']);
      const typesOf = (x) => [flat(x['类型']), flat(x['类别'])].filter(Boolean);

      if (Array.isArray(candidates) && candidates.length) {
        const stripVar = (s) => String(s || '').replace(/(株|花苞|幼苗)$/, '');
        const seen = new Set();
        const out = [];
        for (const m of candidates) {
          if (!m || !m.name) continue;
          const nm = String(m.name);
          const bare = stripVar(nm);
          const local = all.find((x) => nameOf(x) === nm.toLowerCase())
            || (bare && bare !== nm ? all.find((x) => nameOf(x) === bare.toLowerCase()) : null);
          const key = local ? `${local._cat}|${local['名称']}` : `ph|${nm}`;
          if (seen.has(key)) continue;
          seen.add(key);
          if (local) out.push({ ...local, _orig: nm !== local['名称'] ? nm : '' });
          else out.push({ 名称: nm, 类别: '', icon: null, _cat: 'plants', _byname: true, _ph: true });
        }
        return { mode: 'list', title: token, list: out };
      }

      const pool0 = all.filter((x) => !MAT_SKIP.has(String(x['类别'] || '').trim()));
      const exact = pool0.find((x) => nameOf(x) === q);
      if (exact) return { mode: 'item', item: exact };

      const c0 = MAT_COLORS.find((c) => token.startsWith(c));
      const color = c0 && token !== c0 ? c0 : '';
      const noun = color ? token.slice(c0.length).replace(/^色/, '') : token;
      const base = noun.trim();
      const targets = MAT_NOUN[base];
      const byName = (n) => { const k = n.toLowerCase(); return k ? pool0.filter((x) => nameOf(x).includes(k)) : []; };
      let cands = targets
        ? pool0.filter((x) => typesOf(x).some((t) => targets.includes(t)))
        : byName(base);
      if (targets && MAT_NARROW.has(base)) cands = cands.filter((x) => nameOf(x).includes(base));

      let fallback = false;
      if (color) {
        const sub = cands.filter((x) => nameOf(x).includes(color));
        if (sub.length) cands = sub;
        else if (cands.length) fallback = true;
      }
      if (!cands.length && noun !== token) {
        const named = byName(token);
        if (named.length) cands = named;
      }

      const score = (x) => {
        const n = nameOf(x);
        if (n === q) return 4;
        if (n.includes(q)) return 3;
        if (color && n.includes(color)) return 2;
        return 1;
      };
      const rank = (x) => MAT_CAT_RANK[x._cat] ?? 9;
      cands.sort((a, b) => score(b) - score(a) || rank(a) - rank(b) || String(a['名称']).localeCompare(String(b['名称']), 'zh'));
      const list = cands.slice(0, 24);
      if (!list.length && allowUnknown) {
        return { mode: 'item', item: { 名称: token, 类别: '材料', icon: null, _cat: 'materials', _ph: true } };
      }
      return { mode: 'list', title: token + (fallback ? '（按类别）' : ''), list };
    }).then((payload) => openSubPayload(payload));
  }

  function openSubPayload(payload) {
    const d2 = $('#detail2');
    subWanted = true;
    clearTimeout(closeSubTimer);
    closeSubTimer = 0;
    d2.classList.remove('closing');
    if (payload.mode === 'item') { subState.mode = 'item'; subState.item = payload.item; subState.emptyMsg = ''; }
    else { subState.mode = 'list'; subState.title = payload.title; subState.list = payload.list; subState.emptyMsg = payload.emptyMsg || ''; }
    d2.classList.add('open');
    d2.setAttribute('aria-hidden', 'false');
    document.body.classList.add('sub-open');
    $('#detail').classList.add('behind');
    renderSub();
  }

  const TAG_FIELDS = [
    ['名称', '名称'], ['类别', '类别'], ['类型', '类型'], ['细分', '细分'], ['标签', '标签'],
    ['颜色', '颜色'], ['材质', '材质'], ['风格', '风格'], ['分组', '分组'], ['口味', '口味'],
    ['食用效果', '食用效果'], ['获得途径', '获得途径'], ['产地', '产地'], ['出没地', '出没地'],
    ['百科关键词', '分类'],
  ];
  const TAG_SPLIT = /[、，,;；\s]+/;
  function openSubByTag(tag) {
    const token = String(tag || '').trim();
    if (!token) return;
    subState.list = null;
    ensureAll().then(() => {
      const all = CATS.flatMap((c) => (cache[c.key] || []).map((it) => ({ ...it, _cat: c.key })));
      const exact = all.find((x) => String(x['名称'] || '').trim() === token);
      if (exact) return { mode: 'item', item: exact };

      const wordsOf = (v) => (Array.isArray(v) ? v : v == null ? [] : [v])
        .flatMap((x) => String(x).split(TAG_SPLIT)).map((x) => x.trim()).filter((x) => x.length >= 2);
      const shortTag = token.length < 2;
      const hits = [];
      for (const it of all) {
        let best = 0;
        for (const [, key] of TAG_FIELDS) {
          const v = it[key];
          if (v == null || v === '') continue;
          for (const w of wordsOf(v)) {
            let s = 0;
            if (w === token) s = 3;
            else if (shortTag) s = 0;
            else if (w.startsWith(token)) s = 2;
            else if (w.includes(token) || token.includes(w)) s = 1;
            if (s > best) best = s;
          }
        }
        if (best) hits.push({ ...it, _score: best });
      }
      const rank = (x) => MAT_CAT_RANK[x._cat] ?? 9;
      hits.sort((a, b) => b._score - a._score || rank(a) - rank(b) || String(a['名称']).localeCompare(String(b['名称']), 'zh'));
      const list = hits.slice(0, 40).map(({ _score, ...it }) => it);
      return { mode: 'list', title: `关联检索：${token}`, list, emptyMsg: '没有匹配的条目' };
    }).then((payload) => openSubPayload(payload));
  }

  function renderSub() {
    const d2 = $('#detail2');
    subWanted = true;
    d2.classList.remove('closing');
    const title = subState.mode === 'list' ? subState.title : (subState.item?.['名称'] || '关联详情');
    const bar = `<div class="sub-bar"><button class="sub-back" type="button">← 返回</button><span class="sub-title">${esc(title)}</span><button class="sub-close" type="button" aria-label="关闭">×</button></div>`;
    if (subState.mode === 'list') {
      const rows = (subState.list || []).map((x, i) => `<div class="sub-row" data-i="${i}"><div>${icon(x)}</div><div><div class="n">${esc(x['名称'])}</div><div class="s">${x._ph ? '材料' : esc([catOf(x._cat).name, x['类别']].filter(Boolean).join(' · '))}${x._orig ? ` · ${esc(x._orig)}` : ''}</div></div><div class="c">${x['售价'] ? esc(x['售价']) + ' 碎钱' : ''}</div></div>`).join('');
      d2.innerHTML = bar + `<div class="sub-list">${rows || `<div class="empty">${esc(subState.emptyMsg || '没有匹配的材料')}</div>`}</div>`;
      d2.querySelectorAll('.sub-row').forEach((r) => {
        r.onclick = () => {
          const item = subState.list[Number(r.dataset.i)];
          if (!item) return;
          if (item._byname) { openSubByName(item['名称']); return; }
          subState.mode = 'item'; subState.item = item; renderSub();
        };
      });
    } else {
      const bodyWrap = el('div');
      bindDetail(bodyWrap, buildDetailHTML(subState.item, true), closeSub, subState.item);
      d2.innerHTML = bar;
      d2.appendChild(bodyWrap);
    }
    d2.querySelector('.sub-back').onclick = () => {
      if (subState.mode === 'item' && subState.list) { subState.mode = 'list'; renderSub(); }
      else closeSub();
    };
    d2.querySelector('.sub-close').onclick = closeSub;
  }

  function closeSub() {
    const d2 = $('#detail2');
    subWanted = false;
    d2.classList.add('closing');
    clearTimeout(closeSubTimer);
    closeSubTimer = setTimeout(() => {
      closeSubTimer = 0;
      if (subWanted) return;
      d2.classList.remove('open', 'closing');
      d2.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('sub-open');
      d2.innerHTML = '';
      subState.list = null;
      $('#detail').classList.remove('behind');
    }, 260);
  }

  // ==================== 视图 2：交互式 3×3 等距花圃沙盘 + 杂交基因谱系树 ====================
  const parseCombos = (v) => String(v || '').split('、').map((s) => s.split('+').map((x) => x.trim()).filter(Boolean)).filter((p) => p.length === 2);
  const pairKey = (a, b) => [a, b].sort().join('\u0001');
  const hyb = {
    data: null,
    idx: null,
    tab: 'pair',
    a: '蓝月季',
    b: '粉月季',
    src: '',
    species: '月季',
    brush: 'A', // 'A' | 'B' | 'E'
    preset: 'corners',
    board: ['A', '', 'A', '', 'B', '', 'A', '', 'A'], // 3x3 默认四角+中心阵型，中间四格即刻发光育种！
  };

  const hybIndex = () => hyb.idx || (hyb.idx = ensureAll().then(() => {
    const flowers = (cache.plants || []).filter((it) => it['类别'] === '花');
    const byName = new Map(flowers.map((f) => [f['名称'], f]));
    const byChild = new Map();
    const byPair = new Map();
    const pairs = new Map();
    const bySpecies = new Map();
    const link = (x, y) => { if (!pairs.has(x)) pairs.set(x, new Set()); pairs.get(x).add(y); };

    for (const f of flowers) {
      const sp = f['分组'] || '其他';
      if (!bySpecies.has(sp)) bySpecies.set(sp, []);
      bySpecies.get(sp).push(f);

      for (const [a, b] of parseCombos(f['杂交组合'])) {
        if (!byChild.has(f['名称'])) byChild.set(f['名称'], []);
        byChild.get(f['名称']).push([a, b]);
        const k = pairKey(a, b);
        if (!byPair.has(k)) byPair.set(k, []);
        if (!byPair.get(k).includes(f['名称'])) byPair.get(k).push(f['名称']);
        link(a, b); link(b, a);
      }
    }
    const sorted = [...flowers].sort((x, y) => String(x['分组'] || '').localeCompare(String(y['分组'] || ''), 'zh') || String(x['名称']).localeCompare(String(y['名称']), 'zh'));
    return { flowers: sorted, byName, byChild, byPair, pairs, bySpecies, withCombo: sorted.filter((f) => byChild.has(f['名称'])) };
  }));

  const qualOf = (f) => { const r = f ? rarOf(f['稀有度']) : null; return r ? { n: r[0], label: r[1], color: r[2] } : null; };
  const hybOptions = (list) => {
    const groups = new Map();
    for (const f of list) { const g = f['分组'] || '其他'; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(f); }
    return [...groups].map(([g, arr]) => `<optgroup label="${esc(g)}">${arr.map((f) => `<option value="${esc(f['名称'])}">${esc(f['名称'])}（${esc(qualOf(f)?.label || '—')}）</option>`).join('')}</optgroup>`).join('');
  };
  const hybMini = (name) => {
    const f = hyb.data.byName.get(name);
    const q = qualOf(f);
    return `<div class="hyb-fl">${icon(f || { 名称: name })}<div class="hyb-fl-t"><b>${esc(name)}</b><span class="hyb-q" style="--q:${q ? q.color : '#DCD6C5'}">${q ? esc(q.label) : '—'}</span></div></div>`;
  };

  function applyIsoPreset(preset) {
    hyb.preset = preset;
    if (preset === 'corners') hyb.board = ['A', '', 'A', '', 'B', '', 'A', '', 'A'];
    else if (preset === 'checker') hyb.board = ['A', 'B', 'A', 'B', 'A', 'B', 'A', 'B', 'A'];
    else if (preset === 'self') hyb.board = ['A', 'A', 'A', 'A', '', 'A', 'A', 'A', 'A'];
    document.querySelectorAll('#isoPresets button').forEach((b) => b.classList.toggle('active', b.dataset.preset === preset));
    renderIsoBoard();
  }

  // 计算 3x3 沙盘上每个格子的八邻域杂交可育状态
  function evalTileHybrid(idx) {
    if (!hyb.data) return null;
    const r0 = Math.floor(idx / 3), c0 = idx % 3;
    const cellVal = hyb.board[idx];
    const flowerOfSlot = (s) => (s === 'A' ? hyb.a : s === 'B' ? hyb.b : '');

    // 空位：检查周围 8 格里已栽种的花朵能否配出新花
    const adjFlowers = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r0 + dr, nc = c0 + dc;
        if (nr < 0 || nr > 2 || nc < 0 || nc > 2) continue;
        const fn = flowerOfSlot(hyb.board[nr * 3 + nc]);
        if (fn) adjFlowers.push(fn);
      }
    }
    if (!cellVal) {
      const foundKids = new Set();
      // 异株杂交或相邻同色自交
      for (let i = 0; i < adjFlowers.length; i++) {
        for (let j = i + 1; j < adjFlowers.length; j++) {
          const kids = hyb.data.byPair.get(pairKey(adjFlowers[i], adjFlowers[j])) || [];
          kids.forEach((k) => foundKids.add(k));
        }
      }
      if (foundKids.size) return [...foundKids];
      return null;
    }
    // 若全盘种满（如棋盘格），在中心格提示配对激活
    const curFn = flowerOfSlot(cellVal);
    if (curFn && idx === 4 && hyb.board.every(Boolean)) {
      const foundKids = new Set();
      for (const nf of adjFlowers) {
        (hyb.data.byPair.get(pairKey(curFn, nf)) || []).forEach((k) => foundKids.add(k));
      }
      if (foundKids.size) return [...foundKids];
    }
    return null;
  }

  function renderIsoBoard() {
    if (!hyb.data) return;
    const box = $('#isoBoard');
    const fA = hyb.data.byName.get(hyb.a);
    const fB = hyb.data.byName.get(hyb.b);

    box.innerHTML = hyb.board.map((slot, idx) => {
      const fertileKids = evalTileHybrid(idx);
      const flower = slot === 'A' ? fA : slot === 'B' ? fB : null;
      const flowerName = slot === 'A' ? hyb.a : slot === 'B' ? hyb.b : '';
      const cls = [
        'iso-tile',
        slot === 'A' ? 'slot-a' : slot === 'B' ? 'slot-b' : 'is-empty',
        fertileKids ? 'fertile' : '',
      ].filter(Boolean).join(' ');

      let inner = '';
      if (flower || flowerName) {
        inner = `
          <span class="iso-slot-tag ${slot === 'A' ? 'a' : 'b'}">${slot === 'A' ? '亲本 A' : '亲本 B'}</span>
          <div class="iso-orb">${icon(flower || { 名称: flowerName })}</div>
          <span class="iso-tag">${esc(flowerName)}</span>
          ${fertileKids ? `<span class="iso-fertile-pill">${gi('sparkle-fill', 10)} 激活·<b>${esc(fertileKids[0])}</b></span>` : ''}
        `;
      } else if (fertileKids) {
        const kidItem = hyb.data.byName.get(fertileKids[0]);
        inner = `
          <span class="iso-slot-tag sprout">${gi('sparkle-fill', 10)} 出花位</span>
          <div class="iso-orb sprout-preview">${kidItem ? icon(kidItem) : `<span class="iso-sparkles" aria-hidden="true">${gi('sparkle', 20)}</span>`}</div>
          <span class="iso-fertile-pill">可育<b>${esc(fertileKids[0])}</b></span>
        `;
      } else {
        inner = `
          <div class="iso-orb empty-orb" aria-hidden="true">${giArt('soil-pit', 40)}</div>
          <span class="iso-empty-lbl">留空土格</span>
        `;
      }
      return `<div class="${cls}" role="button" tabindex="0" data-iso="${idx}" aria-label="花圃格子 ${idx + 1}">${inner}</div>`;
    }).join('');

    box.querySelectorAll('.iso-tile').forEach((tile) => {
      const act = () => {
        const i = Number(tile.dataset.iso);
        const targetVal = hyb.brush === 'E' ? '' : hyb.brush;
        // 如果点的格子已经是当前画笔值，贴心切换为空或另一亲本
        hyb.board[i] = hyb.board[i] === targetVal ? (targetVal === 'A' ? 'B' : '') : targetVal;
        hyb.preset = '';
        document.querySelectorAll('#isoPresets button').forEach((b) => b.classList.remove('active'));
        renderIsoBoard();
      };
      tile.onclick = act;
      tile.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } };
    });
  }

  function renderHybResult() {
    const box = $('#hybResult');
    if (!hyb.a || !hyb.b) {
      box.innerHTML = `<div class="hyb-none"><p>请选择亲本 ${hyb.a ? 'B' : 'A'}</p></div>`;
      return;
    }
    const qa = qualOf(hyb.data.byName.get(hyb.a));
    const qb = qualOf(hyb.data.byName.get(hyb.b));
    const kids = hyb.data.byPair.get(pairKey(hyb.a, hyb.b)) || [];
    if (!kids.length) {
      const routes = [...new Set([hyb.a, hyb.b])].filter((n) => hyb.data.byChild.has(n));
      const tips = [];
      if (qa && qb && qa.n !== qb.n) tips.push('提示：游戏内通常需要同花种、同品质相邻浇水触发');
      tips.push('可在右侧「杂交谱系」点选任意已知配方直接载入沙盘');
      box.innerHTML = `<div class="hyb-none"><p>当前亲本组合暂无已知杂交子代</p>${tips.map((t) => `<p class="hyb-tip">${esc(t)}</p>`).join('')}<div class="hyb-links">${routes.map((n) => `<button class="hyb-link" type="button" data-src="${esc(n)}">反查「${esc(n)}」来源</button>`).join('')}<button class="hyb-link hyb-cb-btn" type="button" data-hyb-contrib="1">${gi('sprout', 14)}<span>种出了新子代？点此上报配方 (+20星辉)</span></button></div></div>`;
      box.querySelectorAll('.hyb-link[data-src]').forEach((b) => { b.onclick = () => { hyb.src = b.dataset.src; syncHybSrc(); setHybTab('src'); }; });
      box.querySelectorAll('[data-hyb-contrib]').forEach((b) => { b.onclick = () => openContribHybrid(); });
      return;
    }
    const kind = hyb.a === hyb.b ? '同色自交' : '异色杂交';
    box.innerHTML = `<div class="hyb-kids">${kids.map((k) => {
      const f = hyb.data.byName.get(k);
      const q = qualOf(f);
      return `<div class="hyb-kid">${icon(f || { 名称: k })}<div class="hyb-fl-t"><b>${gi('sparkle', 14)} 预期子代：${esc(k)}</b><span class="hyb-q" style="--q:${q ? q.color : '#DCD6C5'}">${q ? esc(q.label) : '—'}</span><span class="hyb-kind">${kind}</span></div></div>`;
    }).join('')}</div><div class="hyb-cb-foot"><button class="hyb-link hyb-cb-btn" type="button" data-hyb-contrib="1">${gi('sprout', 14)}<span>实测还能种出其他异色花？上报新配方 (+20星辉)</span></button></div>`;
    box.querySelectorAll('[data-hyb-contrib]').forEach((b) => { b.onclick = () => openContribHybrid(); });
  }

  function renderHybLineage() {
    if (!hyb.data) return;
    // 自动同步物种为亲本A所属花种（若该花种有杂交谱系）
    const speciesWithCombos = [...hyb.data.bySpecies.entries()]
      .filter(([, arr]) => arr.some((f) => hyb.data.byChild.has(f['名称'])))
      .map(([sp]) => sp);

    if (!speciesWithCombos.includes(hyb.species)) {
      const aSp = hyb.data.byName.get(hyb.a)?.['分组'];
      hyb.species = speciesWithCombos.includes(aSp) ? aSp : (speciesWithCombos[0] || '月季');
    }

    const bar = $('#hybSpeciesBar');
    bar.innerHTML = speciesWithCombos.map((sp) =>
      `<button type="button" class="sp-pill" role="tab" data-sp="${esc(sp)}" aria-selected="${String(sp === hyb.species)}">${esc(sp)}</button>`
    ).join('');
    bar.querySelectorAll('.sp-pill').forEach((btn) => {
      btn.onclick = () => {
        hyb.species = btn.dataset.sp;
        renderHybLineage();
      };
    });
    requestAnimationFrame(() => {
      const curPill = bar.querySelector('.sp-pill[aria-selected="true"]');
      if (curPill && bar.scrollWidth > bar.clientWidth) {
        bar.scrollLeft = Math.max(0, curPill.offsetLeft - (bar.clientWidth - curPill.offsetWidth) / 2);
      }
    });

    const spFlowers = (hyb.data.bySpecies.get(hyb.species) || [])
      .filter((f) => hyb.data.byChild.has(f['名称']))
      .sort((a, b) => (num(a['稀有度']) || 0) - (num(b['稀有度']) || 0));

    const tiers = new Map();
    for (const f of spFlowers) {
      const r = num(f['稀有度']) || 3;
      if (!tiers.has(r)) tiers.set(r, []);
      for (const [pa, pb] of (hyb.data.byChild.get(f['名称']) || [])) {
        tiers.get(r).push({ pa, pb, kid: f });
      }
    }

    const tierTitle = {
      2: `优良 ${gi('star-fill', 11)}2 阶谱系`,
      3: `稀有 ${gi('star-fill', 11)}3 阶谱系`,
      4: `史诗 ${gi('star-fill', 11)}4 阶进阶`,
      5: `传说 ${gi('star-fill', 11)}5 阶终极`,
    };
    const tree = $('#hybTree');
    tree.innerHTML = [...tiers.entries()].map(([r, rows]) => `
      <div class="gt-tier">
        <div class="gt-tier-lbl">${tierTitle[r] || `品质 ${gi('star-fill', 11)}${esc(r)} 谱系`}</div>
        ${rows.map(({ pa, pb, kid }) => {
          const fa = hyb.data.byName.get(pa), fb = hyb.data.byName.get(pb);
          const q = qualOf(kid);
          const isCur = pairKey(pa, pb) === pairKey(hyb.a || '', hyb.b || '');
          return `<div class="gt-row${isCur ? ' active' : ''}" role="button" tabindex="0" data-pa="${esc(pa)}" data-pb="${esc(pb)}" title="点击载入 3×3 花圃沙盘">
            <span class="gt-node">${icon(fa || { 名称: pa })}<span>${esc(pa)}</span></span>
            <span class="gt-op">×</span>
            <span class="gt-node">${icon(fb || { 名称: pb })}<span>${esc(pb)}</span></span>
            <span class="gt-op">→</span>
            <span class="gt-kid" style="--q:${q ? q.color : '#DCD6C5'}">${icon(kid)}<b>${esc(kid['名称'])}</b></span>
          </div>`;
        }).join('')}
      </div>`).join('') || '<div class="hyb-none"><p>该花种暂无多代杂交谱系</p></div>';

    tree.querySelectorAll('.gt-row').forEach((row) => {
      const load = () => {
        hyb.a = row.dataset.pa;
        hyb.b = row.dataset.pb;
        $('#hybA').value = hyb.a;
        $('#hybB').value = hyb.b;
        if (hyb.a === hyb.b) applyIsoPreset('self');
        else if (hyb.preset === 'self' || !hyb.preset) applyIsoPreset('corners');
        else renderIsoBoard();
        renderHybResult();
        refreshHybTriggers();
        setHybTab('pair');
        renderHybLineage();
        if (window.matchMedia('(max-width:1040px)').matches) {
          $('.hyb-sandbox-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      };
      row.onclick = load;
      row.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); load(); } };
    });
  }

  function renderHybSrc() {
    const name = $('#hybSrc').value;
    hyb.src = name;
    const combos = hyb.data.byChild.get(name) || [];
    const box = $('#hybSrcList');
    if (!combos.length) { box.innerHTML = '<div class="hyb-none"><p>暂无记录</p></div>'; return; }
    box.innerHTML = combos.map(([a, b], i) => `<div class="hyb-combo">${hybMini(a)}<span class="hyb-plus" aria-hidden="true">+</span>${hybMini(b)}<button class="hyb-use" type="button" data-i="${i}">载入沙盘</button></div>`).join('');
    box.querySelectorAll('.hyb-use').forEach((btn) => {
      btn.onclick = () => {
        const [a, b] = combos[Number(btn.dataset.i)];
        hyb.a = a; hyb.b = b;
        const sp = hyb.data.byName.get(a)?.['分组'];
        if (sp) hyb.species = sp;
        $('#hybA').value = a; $('#hybB').value = b;
        applyIsoPreset(a === b ? 'self' : 'corners');
        renderHybResult(); refreshHybTriggers(); renderHybLineage();
        setHybTab('pair');
      };
    });
  }
  const syncHybSrc = () => { $('#hybSrc').value = hyb.src; renderHybSrc(); };

  // 花朵选择器弹窗
  const HP_Q = { 1: '#B8B3A6', 2: '#7EB37A', 3: '#5F99D9', 4: '#9E7AC2', 5: '#DFA83C' };
  const HP_TARGETS = {
    a: { sel: '#hybA', btn: '#hybABtn', icon: '#hybAIcon', name: '#hybAName', title: '选择亲本 A', empty: '请选择亲本 A' },
    b: { sel: '#hybB', btn: '#hybBBtn', icon: '#hybBIcon', name: '#hybBName', title: '选择亲本 B', empty: '请选择亲本 B' },
    src: { sel: '#hybSrc', btn: '#hybSrcBtn', icon: '#hybSrcIcon', name: '#hybSrcName', title: '选择目标花', empty: '选择花' },
  };
  const hp = { target: '', q: '', group: '' };
  const hpPairSet = () => (hp.target === 'b' && hyb.a ? hyb.data.pairs.get(hyb.a) || null : null);
  const hpBase = () => {
    if (hp.target === 'src') return hyb.data.withCombo;
    const set = hpPairSet();
    return set ? hyb.data.flowers.filter((f) => set.has(f['名称'])) : hyb.data.flowers;
  };
  const hpTitle = (count) => {
    const t = HP_TARGETS[hp.target];
    if (!t) return '';
    if (hp.target === 'src') return t.title;
    return hpPairSet() ? `${t.title} · 可与 ${hyb.a} 配对 (${count})` : `${t.title} · 任选 (${count})`;
  };
  const hpIcon = (f) => (f.icon
    ? `<img src="${esc(f.icon)}" alt="" width="44" height="44" referrerpolicy="no-referrer">`
    : `<span class="ph">${esc(String(f['名称'] || '?').slice(0, 1))}</span>`);

  function refreshHybTriggers() {
    if (!hyb.data) return;
    for (const t of Object.values(HP_TARGETS)) {
      const name = $(t.sel).value || '';
      const f = hyb.data.byName.get(name);
      const img = $(t.icon);
      $(t.name).textContent = name || t.empty;
      if (f && f.icon) { img.src = f.icon; img.hidden = false; } else { img.removeAttribute('src'); img.hidden = true; }
    }
  }
  function renderHybGroups() {
    const groups = [...new Set(hpBase().map((f) => f['分组'] || '其他'))];
    $('#hybGroups').innerHTML = ['全部', ...groups].map((g) => `<button class="hp-chip" type="button" data-g="${esc(g)}" aria-pressed="${String(hp.group === (g === '全部' ? '' : g))}">${esc(g)}</button>`).join('');
  }
  function renderHybGrid() {
    const q = hp.q.trim().toLowerCase();
    const cur = $(HP_TARGETS[hp.target].sel).value;
    const list = hpBase().filter((f) => (!hp.group || (f['分组'] || '其他') === hp.group) && (!q || String(f['名称']).toLowerCase().includes(q)));
    $('#hybPickerTitle').textContent = hpTitle(list.length);
    const grid = $('#hybGrid');
    if (!list.length) { grid.innerHTML = '<div class="hp-empty">没有匹配的花</div>'; return; }
    grid.innerHTML = list.map((f) => {
      const name = f['名称'];
      const on = name === cur;
      return `<button class="hp-cell" type="button" role="option" aria-selected="${String(on)}" data-n="${esc(name)}" title="${esc(name)}"><span class="hp-ic">${hpIcon(f)}</span><span class="hp-nm">${esc(name)}</span><i class="hp-dot" style="background:${HP_Q[num(f['稀有度'])] || '#DCD6C5'}"></i>${on ? `<i class="hp-ok" aria-hidden="true">${gi('check', 11)}</i>` : ''}</button>`;
    }).join('');
  }

  let hpPad = '';
  function lockHybScroll() {
    if (document.body.classList.contains('hp-open')) return;
    hpPad = document.body.style.paddingRight;
    const sb = window.innerWidth - document.documentElement.clientWidth;
    if (sb > 0) document.body.style.paddingRight = sb + 'px';
    document.body.classList.add('hp-open');
  }
  function unlockHybScroll() {
    document.body.classList.remove('hp-open');
    document.body.style.paddingRight = hpPad;
  }

  let hpCloseTimer = null;
  let hpClosing = false;
  const modalCloseMs = () => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 10 : 200);

  function openHybPicker(target) {
    if (!hyb.data) return;
    const pk = $('#hybPicker');
    const wasHidden = pk.hidden;
    const wasClosing = hpClosing;
    clearTimeout(hpCloseTimer); hpCloseTimer = null;
    hpClosing = false;
    hp.target = target; hp.q = ''; hp.group = '';
    $('#hybSearch').value = '';
    pk.hidden = false;
    pk.classList.remove('hp-closing');
    for (const [k, t] of Object.entries(HP_TARGETS)) $(t.btn).setAttribute('aria-expanded', String(k === target));
    lockHybScroll();
    renderHybGroups(); renderHybGrid();
    if (wasClosing) pk.classList.add('hp-in');
    else if (wasHidden) {
      pk.classList.remove('hp-in');
      void pk.offsetWidth;
      requestAnimationFrame(() => pk.classList.add('hp-in'));
    }
    $('#hpPanel').focus({ preventScroll: true });
  }

  function closeHybPicker() {
    const pk = $('#hybPicker');
    if (pk.hidden || hpClosing) return;
    const t = HP_TARGETS[hp.target];
    hpClosing = true;
    pk.classList.remove('hp-in');
    pk.classList.add('hp-closing');
    for (const x of Object.values(HP_TARGETS)) $(x.btn).setAttribute('aria-expanded', 'false');
    clearTimeout(hpCloseTimer);
    hpCloseTimer = setTimeout(() => {
      hpCloseTimer = null;
      hpClosing = false;
      pk.hidden = true;
      pk.classList.remove('hp-closing');
      hp.target = '';
      unlockHybScroll();
      if (t) $(t.btn).focus({ preventScroll: true });
    }, modalCloseMs());
  }

  function pickHyb(name) {
    const t = HP_TARGETS[hp.target];
    if (!t) return;
    const picked = hp.target;
    const sel = $(t.sel);
    sel.value = name;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    closeHybPicker();
    refreshHybTriggers();
    if (picked !== 'a') return;
    const sp = hyb.data.byName.get(name)?.['分组'];
    if (sp) { hyb.species = sp; renderHybLineage(); }
    if (hyb.b && !hyb.data.pairs.get(name)?.has(hyb.b)) {
      const nextB = [...(hyb.data.pairs.get(name) || [])][0] || '';
      hyb.b = nextB;
      $('#hybB').value = nextB;
      renderIsoBoard(); renderHybResult(); refreshHybTriggers();
      if (!nextB) openHybPicker('b');
    }
  }

  function setHybTab(tab) {
    hyb.tab = tab;
    if (hp.target) closeHybPicker();
    const isCrop = tab === 'crop';
    $('#hybTabPair').setAttribute('aria-selected', String(tab === 'pair'));
    $('#hybTabSrc').setAttribute('aria-selected', String(tab === 'src'));
    if ($('#hybTabCrop')) $('#hybTabCrop').setAttribute('aria-selected', String(isCrop));

    if ($('#hybFlowerWorkbench')) $('#hybFlowerWorkbench').hidden = isCrop;
    if ($('#hybCropWorkbench')) $('#hybCropWorkbench').hidden = !isCrop;

    if (!isCrop) {
      $('#hybPanePair').hidden = tab !== 'pair';
      $('#hybPaneSrc').hidden = tab !== 'src';
    }
    const pill = $('#hybSubPill');
    if (pill) {
      pill.textContent = isCrop
        ? '农田变异实验室 · 丰硕 / 奇异 / 梦幻果王 / 焕彩果王 & 堆肥配比'
        : '温室杂交实验室 · 八格邻接实时推演';
    }
    if (isCrop) {
      window.GladeMutation?.openCropLab?.(hyb.cropOpts || {});
      hyb.cropOpts = null;
    }
  }

  function openHyb(opts = {}) {
    if (opts.tab) hyb.tab = opts.tab;
    if (opts.a) hyb.a = opts.a;
    if (opts.b) hyb.b = opts.b;
    if (opts.src) hyb.src = opts.src;
    if (opts.crop || opts.sub || opts.mp) {
      hyb.cropOpts = { crop: opts.crop, sub: opts.sub, mp: opts.mp };
    }
    const wantPreset = opts.preset || '';
    setHybTab(hyb.tab);
    const ready = (data) => {
      hyb.data = data;
      if (hyb.a && !data.byName.has(hyb.a)) hyb.a = '蓝月季';
      if (hyb.b && !data.byName.has(hyb.b)) hyb.b = '粉月季';
      const aSp = data.byName.get(hyb.a)?.['分组'];
      if (aSp) hyb.species = aSp;
      $('#hybA').innerHTML = hybOptions(data.flowers);
      $('#hybB').innerHTML = hybOptions(data.flowers);
      $('#hybSrc').innerHTML = hybOptions(data.withCombo);
      $('#hybA').value = hyb.a;
      $('#hybB').value = hyb.b;
      if (!data.byChild.has(hyb.src)) hyb.src = data.withCombo[0]?.['名称'] || '';
      if (wantPreset && ['corners', 'checker', 'self'].includes(wantPreset)) applyIsoPreset(wantPreset);
      else renderIsoBoard();
      renderHybResult();
      syncHybSrc();
      refreshHybTriggers();
      renderHybLineage();
    };
    if (hyb.data) ready(hyb.data);
    else {
      $('#hybResult').innerHTML = '<div class="hyb-none"><p>正在加载花圃基因库…</p></div>';
      hybIndex().then(ready);
    }
  }

  // ==================== 视图 3：星海航图 + 全域浮岛星图 + 航线规划 + 常驻登岛手账 ====================
  const SS_KEY = 'glade.starsea.v1';
  const ssSave = { starred: {}, collected: {} };
  const ss = {
    data: null,
    byId: new Map(),
    region: '',
    q: '',
    mode: 'galaxy', // 'galaxy' (全域浮岛星图，100% 还原桌面设计稿) | 'sector' (星区详细星轨) | 'route' (跳岛航线规划)
    activeId: '10',
    route: [],
    promise: null,
  };
  let ssOpenId = null;
  let ssClosing = false;
  let ssCloseTimer = null;

  function ssPersist() {
    try { localStorage.setItem(SS_KEY, JSON.stringify(ssSave)); } catch { /* ignore */ }
  }
  function ssLoad() {
    let raw = null, j = null;
    try { raw = localStorage.getItem(SS_KEY); j = raw == null ? null : JSON.parse(raw); } catch { j = null; }
    const obj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
    if (obj(j) && obj(j.starred) && obj(j.collected)) {
      for (const [k, v] of Object.entries(j.starred)) if (v === true) ssSave.starred[k] = true;
      for (const [k, v] of Object.entries(j.collected)) if (Array.isArray(v)) ssSave.collected[k] = v.filter((x) => typeof x === 'string');
      return;
    }
    ssSave.starred = {}; ssSave.collected = {};
    if (raw != null) ssPersist();
  }

  const ssIslet = (id) => ss.byId.get(String(id)) || null;
  const ssHas = (id, name) => (ssSave.collected[id] || []).includes(name);
  const ssCountOf = (it) => { let n = 0; for (const p of it.prods) if (ssHas(it.id, p.name)) n++; return n; };
  const ssCardCount = (it) => `已采集 ${ssCountOf(it)}/${it.prods.length}`;
  const ssDetailCount = (it) => `本屿已采集 ${ssCountOf(it)}/${it.prods.length}`;

  const SS_TYPE_COLOR = { crop: '#7BC67E', ore: '#C2BCB0', fish: '#6FB6E8', riverFish: '#6FB6E8', seaFish: '#4E97C9', shore: '#66C7C7', insect: '#B48CD9', specialty: '#E8BC62', play: '#E08FB0', encounter: '#78C7B0' };
  const SS_LEGEND = [['作物', '#7BC67E'], ['矿石', '#C2BCB0'], ['鱼类', '#6FB6E8'], ['昆虫', '#B48CD9'], ['特产', '#E8BC62'], ['游乐', '#E08FB0'], ['邂逅', '#78C7B0'], ['岸线', '#66C7C7']];
  const ssMaps = { data: null, promise: null };

  function ensureSsMaps() {
    if (!ssMaps.promise) {
      ssMaps.promise = fetch('/data/starsea-maps.json', { cache: 'no-store' })
        .then((r) => r.json())
        .then((j) => { ssMaps.data = j; return j; })
        .catch(() => null);
    }
    return ssMaps.promise;
  }
  const ssMapRegion = (name) => (ssMaps.data?.regions || []).find((r) => r['名称'] === name) || null;
  const ssMappedIds = () => {
    const set = new Set();
    for (const r of ssMaps.data?.regions || []) for (const id of Object.keys(r.points || {})) set.add(id);
    return set;
  };

  function ensureStarsea() {
    if (!ss.promise) {
      ss.promise = Promise.all([
        fetch('/data/starsea.json', { cache: 'no-store' }).then((r) => r.json()),
        ensureSsMaps(),
      ]).then(([j]) => {
        const islets = (j.islets || []).map((it) => ({
          id: String(it['编号']),
          name: String(it['名称'] || ''),
          region: String(it['区域'] || ''),
          cover: it['插画'] || '',
          prods: (it['特产'] || []).map((x) => ({ name: String(x['名称'] || ''), icon: x.icon || '' })),
          creatures: (it['生物'] || []).map((x) => ({ name: String(x['名称'] || ''), icon: x.icon || '' })),
        })).sort((a, b) => Number(a.id) - Number(b.id));
        for (const it of islets) {
          it._s = [it.name, it.region, ...it.prods.map((p) => p.name), ...it.creatures.map((c) => c.name)].join(' ').toLowerCase();
          ss.byId.set(it.id, it);
        }
        ss.data = { regions: (j.regions || []).map((r) => String(r.name || '')), islets };
        applyContribPatchesToStarsea();
        if (!ss.byId.has(ss.activeId) && islets[0]) ss.activeId = islets[0].id;
        return ss.data;
      });
    }
    return ss.promise;
  }

  // 生成极坐标星盘背景网格 + 0°/60°/180° 刻度 + 星座连线 + 金色飞艇 SVG
  function polarAstrolabeSVG(W, H, seed) {
    const cx = W * 0.5, cy = H * 0.5;
    const maxR = Math.hypot(W, H) * 0.48;
    let rings = '';
    for (let i = 1; i <= 4; i++) {
      const r = (maxR * i / 4).toFixed(1);
      rings += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#E2BD75" stroke-opacity="${i === 2 ? 0.2 : 0.11}" stroke-width="0.9" ${i % 2 === 0 ? 'stroke-dasharray="4 6"' : ''}/>`;
    }
    let rays = '';
    for (let deg = 0; deg < 360; deg += 30) {
      const rad = deg * Math.PI / 180;
      const x2 = (cx + Math.cos(rad) * maxR).toFixed(1);
      const y2 = (cy + Math.sin(rad) * maxR).toFixed(1);
      rays += `<line x1="${cx}" y1="${cy}" x2="${x2}" y2="${y2}" stroke="#E2BD75" stroke-opacity="0.08" stroke-width="0.8"/>`;
    }
    const degLabels = `
      <text x="${cx}" y="16" text-anchor="middle" font-size="9.5" fill="#B6A888" opacity="0.72">0°</text>
      <text x="18" y="${cy + 3}" text-anchor="start" font-size="9.5" fill="#B6A888" opacity="0.72">180°</text>
      <text x="${cx + 42}" y="${H - 10}" text-anchor="middle" font-size="9.5" fill="#B6A888" opacity="0.72">60°</text>`;

    // 固定随机繁星
    let s = seed >>> 0;
    const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
    let stars = '';
    for (let i = 0; i < 85; i++) {
      const x = (rnd() * W).toFixed(1), y = (rnd() * H).toFixed(1);
      const r = (0.4 + rnd() * 1.1).toFixed(2), o = (0.2 + rnd() * 0.65).toFixed(2);
      const tint = rnd() < 0.35 ? '#F6DFA4' : (rnd() < 0.6 ? '#BFD8FF' : '#FFFFFF');
      stars += `<circle cx="${x}" cy="${y}" r="${r}" fill="${tint}" opacity="${o}"/>`;
    }
    return `<g aria-hidden="true">${stars}${rings}${rays}${degLabels}</g>`;
  }

  function airshipSVG(x, y, scale = 1) {
    return `<g transform="translate(${x.toFixed(1)}, ${y.toFixed(1)}) scale(${scale})" pointer-events="none" aria-hidden="true">
      <ellipse cx="0" cy="14" rx="16" ry="4" fill="#000" opacity="0.35"/>
      <ellipse cx="0" cy="-3" rx="18" ry="10.5" fill="url(#shipBalloon)" stroke="#FCE7B2" stroke-width="1.1"/>
      <path d="M-13 -3 Q0 -9 13 -3 M-14 0 Q0 6 14 0" fill="none" stroke="#8C5E24" stroke-width="0.9" opacity="0.65"/>
      <path d="M-18 -5 L-23 -10 L-22 1 L-18 -1 Z" fill="#D9A44E" stroke="#FCE7B2" stroke-width="0.8"/>
      <line x1="-6" y1="7" x2="-4" y2="12" stroke="#E5C37E" stroke-width="1"/>
      <line x1="6" y1="7" x2="4" y2="12" stroke="#E5C37E" stroke-width="1"/>
      <rect x="-7" y="11" width="14" height="6" rx="2" fill="#7D522B" stroke="#F4D38C" stroke-width="0.9"/>
      <circle cx="0" cy="-3" r="24" fill="none" stroke="#F6DBA0" stroke-opacity="0.24" stroke-dasharray="2 4"/>
    </g>`;
  }

  // 模式1：全域三大星区浮岛总览星图（桌面与窄屏自适应字号与球体排布）
  function renderGalaxyOverviewSVG() {
    const small = ssSmall();
    const W = small ? 480 : 760, H = small ? 368 : 430;
    const sectors = small
      ? [
          { region: '禾夏H83区', short: '禾夏 H83', sub: '12 座星屿', x: 120, y: 120, repId: '10', r: 46, bx: -48, by: -64 },
          { region: '沐雪季·禾夏H84区', short: '沐雪季 H84', sub: '12 座星屿', x: 240, y: 266, repId: '26', r: 45, bx: -48, by: -63 },
          { region: '塔法T31区', short: '塔法 T31', sub: '12 座星屿', x: 360, y: 120, repId: '35', r: 46, bx: -48, by: -64 },
        ]
      : [
          { region: '禾夏H83区', short: '禾夏 H83', sub: '田园风车 · 12 座星屿', x: 192, y: 176, repId: '10', r: 60, bx: 52, by: -44 },
          { region: '沐雪季·禾夏H84区', short: '沐雪季 H84', sub: '雪泉松林 · 12 座星屿', x: 366, y: 316, repId: '26', r: 52, bx: -134, by: -36 },
          { region: '塔法T31区', short: '塔法 T31', sub: '晶簇高瀑 · 12 座星屿', x: 576, y: 190, repId: '35', r: 58, bx: 48, by: -44 },
        ];
    const q = ss.q.trim().toLowerCase();

    const defs = `<defs>
      <radialGradient id="ssSkyGrad" cx="48%" cy="44%" r="72%">
        <stop offset="0%" stop-color="#1E315C"/>
        <stop offset="52%" stop-color="#101B37"/>
        <stop offset="100%" stop-color="#070C1B"/>
      </radialGradient>
      <linearGradient id="shipBalloon" x1="0" y1="-14" x2="0" y2="10" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#FFF3D1"/>
        <stop offset="55%" stop-color="#E5B968"/>
        <stop offset="100%" stop-color="#A8742D"/>
      </linearGradient>
      ${sectors.map((s, i) => `<clipPath id="galClip${i}"><circle cx="${s.x}" cy="${s.y}" r="${s.r}"/></clipPath>`).join('')}
    </defs>`;

    // 金色星座装饰
    const constellations = small
      ? `<g stroke="#F0CB7E" stroke-width="1" stroke-opacity="0.45" fill="#FFF3C4" aria-hidden="true">
          <path d="M40 286 L68 272 L94 292 L118 276" fill="none"/>
          <circle cx="40" cy="286" r="2.2"/><circle cx="68" cy="272" r="2.5"/><circle cx="94" cy="292" r="2"/><circle cx="118" cy="276" r="2.3"/>
          <path d="M368 278 L398 264 L426 286 L404 306 Z" fill="none"/>
          <circle cx="368" cy="278" r="2.2"/><circle cx="398" cy="264" r="2.5"/><circle cx="426" cy="286" r="2.2"/><circle cx="404" cy="306" r="2.2"/>
        </g>`
      : `<g stroke="#F0CB7E" stroke-width="1" stroke-opacity="0.55" fill="#FFF3C4" aria-hidden="true">
          <path d="M510 66 L548 54 L568 86 L532 108 Z" fill="none"/>
          <circle cx="510" cy="66" r="2.5"/><circle cx="548" cy="54" r="3"/><circle cx="568" cy="86" r="2.4"/><circle cx="532" cy="108" r="2.6"/>
          <path d="M96 332 L134 314 L168 338 L206 310 L226 344" fill="none"/>
          <circle cx="96" cy="332" r="2.4"/><circle cx="134" cy="314" r="2.8"/><circle cx="168" cy="338" r="2.2"/><circle cx="206" cy="310" r="2.6"/><circle cx="226" cy="344" r="2.4"/>
        </g>`;

    // 星区之间金色虚线航道 + 中央飞艇
    const routes = small
      ? `<g fill="none" aria-hidden="true">
          <path d="M168 124 Q240 156 312 124" stroke="#F5D38A" stroke-width="2" stroke-dasharray="5 5" opacity="0.88"/>
          <path d="M148 162 Q180 218 202 238" stroke="#8FD6E6" stroke-width="1.6" stroke-dasharray="4 5" opacity="0.65"/>
          <path d="M278 238 Q302 216 332 162" stroke="#8FD6E6" stroke-width="1.6" stroke-dasharray="4 5" opacity="0.65"/>
        </g>`
      : `<g fill="none" aria-hidden="true">
          <path d="M254 184 Q384 224 516 194" stroke="#F5D38A" stroke-width="2" stroke-dasharray="5 5" opacity="0.88"/>
          <path d="M226 228 Q284 288 316 306" stroke="#8FD6E6" stroke-width="1.5" stroke-dasharray="4 5" opacity="0.6"/>
          <path d="M418 308 Q498 278 538 242" stroke="#8FD6E6" stroke-width="1.5" stroke-dasharray="4 5" opacity="0.6"/>
        </g>`;

    const badgeW = small ? 96 : 88;
    const badgeH = small ? 26 : 24;
    const badgeFs = small ? 13 : 11.5;
    const subFs = small ? 12.5 : 11;

    const nodes = sectors.map((s, i) => {
      const rep = ssIslet(s.repId);
      const regIslets = ss.data.islets.filter((it) => it.region === s.region);
      const totalProds = regIslets.reduce((acc, it) => acc + it.prods.length, 0);
      const gotProds = regIslets.reduce((acc, it) => acc + ssCountOf(it), 0);
      const hitCount = q ? regIslets.filter((it) => it._s.includes(q)).length : 0;
      const isCur = ss.region === s.region;

      return `<g class="ss-gal-node" role="button" tabindex="0" data-gal-reg="${esc(s.region)}" aria-label="进入 ${esc(s.region)}">
        <circle cx="${s.x}" cy="${s.y}" r="${s.r + 9}" fill="none" stroke="${isCur || hitCount ? '#F7D992' : '#DFB668'}" stroke-opacity="${isCur || hitCount ? '0.78' : '0.32'}" stroke-width="${isCur ? '2' : '1.2'}" stroke-dasharray="4 4"/>
        <circle cx="${s.x}" cy="${s.y}" r="${s.r + 3}" fill="rgba(16,26,52,0.85)" stroke="#E9C57A" stroke-width="2"/>
        ${rep?.cover ? `<image href="${esc(rep.cover)}" x="${s.x - s.r}" y="${s.y - s.r}" width="${s.r * 2}" height="${s.r * 2}" preserveAspectRatio="xMidYMid slice" clip-path="url(#galClip${i})"/>` : ''}
        <circle cx="${s.x}" cy="${s.y}" r="${s.r}" fill="none" stroke="rgba(255,244,214,0.55)" stroke-width="1.2"/>
        <g transform="translate(${s.x + s.bx}, ${s.y + s.by})">
          <rect x="0" y="${-badgeH / 2}" width="${badgeW}" height="${badgeH}" rx="8" fill="rgba(24, 33, 52, 0.95)" stroke="#E5C075" stroke-width="1.3"/>
          <text x="${badgeW / 2}" y="0" text-anchor="middle" dominant-baseline="central" font-size="${badgeFs}" font-weight="700" fill="#F9E8BE">${esc(s.short)}</text>
        </g>
        <text x="${s.x}" y="${s.y + s.r + (small ? 21 : 22)}" text-anchor="middle" font-size="${subFs}" font-weight="600" fill="#D5DEF0" paint-order="stroke" stroke="#080E1F" stroke-width="2.5">${esc(s.sub)} · 已集 ${gotProds}/${totalProds}</text>
        ${hitCount ? `<text x="${s.x}" y="${s.y + s.r + (small ? 37 : 38)}" text-anchor="middle" font-size="${subFs}" font-weight="700" fill="#F8D98B">命中 ${hitCount} 座星屿</text>` : ''}
      </g>`;
    }).join('');

    $('#ssAtlasTitle').textContent = '全域星海航图';
    $('#ssAtlasHint').textContent = '三大星区浮岛航道总览 · 点选任意星区切入详细星轨';
    $('#ssRouteTools').hidden = true;
    $('#ssLegend').innerHTML = '';

    $('#ssAtlasSvg').innerHTML = `<svg class="ss-atlas-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="group" aria-label="全域星海航图">
      ${defs}
      <rect width="${W}" height="${H}" fill="url(#ssSkyGrad)"/>
      ${polarAstrolabeSVG(W, H, 20261213)}
      ${constellations}
      ${routes}
      ${airshipSVG(small ? 240 : 384, small ? 152 : 204, small ? 0.95 : 1.05)}
      ${nodes}
    </svg>`;
  }

  // 模式2 & 3：分区详细坐标星图 + 浮岛圆形缩略徽章 + 航线规划飞艇连线
  const ssClamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
  const ssSmall = () => window.matchMedia('(max-width:720px)').matches;
  const ssTextW = (s, fs) => { let w = 0; for (const ch of String(s)) { const c = ch.codePointAt(0); w += c > 0x2e7f ? fs : c === 32 ? fs * 0.3 : fs * 0.56; } return w; };
  const ssSeed = (s) => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0; return h || 1; };

  function ssGateSVG(reg, g) {
    const [x0, y0, W, H] = reg.crop;
    const small = ssSmall();
    const fs = small ? 14 : 10;
    const gx = g.at[0] - x0, gy = g.at[1] - y0;
    const m = Math.min(gx, W - gx, gy, H - gy);
    const bw = ssTextW('→ ' + g['名称'], fs) + (small ? 18 : 14), bh = fs + (small ? 10 : 8);
    let ex = gx, ey = gy, lx, ly;
    if (m === gy) { ey = 0; lx = gx - bw / 2; ly = gy + 8; }
    else if (m === H - gy) { ey = H; lx = gx - bw / 2; ly = gy - 8 - bh; }
    else if (m === gx) { ex = 0; lx = gx + 8; ly = gy - bh / 2; }
    else { ex = W; lx = gx - 8 - bw; ly = gy - bh / 2; }
    lx = ssClamp(lx, 4, W - bw - 4); ly = ssClamp(ly, 4, H - bh - 4);
    const cx = (lx + bw / 2).toFixed(1), cy = (ly + bh / 2).toFixed(1);
    const hx = Math.min(gx, ex, lx) - 4, hy = Math.min(gy, ey, ly) - 4;
    const hw = Math.max(gx, ex, lx + bw) + 4 - hx, hh = Math.max(gy, ey, ly + bh) + 4 - hy;
    return `<g class="ss-gate" role="button" tabindex="0" data-ss-gate="${esc(g['名称'])}" aria-label="跃迁至 ${esc(g['名称'])}">
      <rect class="hit" x="${hx.toFixed(1)}" y="${hy.toFixed(1)}" width="${hw.toFixed(1)}" height="${hh.toFixed(1)}" fill="transparent"/>
      <line x1="${gx}" y1="${gy}" x2="${ex}" y2="${ey}" stroke="#8FD6E6" stroke-width="1.3" stroke-dasharray="4 3"/>
      <circle cx="${gx}" cy="${gy}" r="3.2" fill="#8FD6E6"/>
      <rect x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh}" rx="7" fill="rgba(18,40,58,.92)" stroke="rgba(143,214,230,.6)"/>
      <text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="central" font-size="${fs}" fill="#D8F2F8">→ ${esc(g['名称'])}</text>
    </g>`;
  }

  function renderSectorAtlasSVG() {
    const reg = ssMapRegion(ss.region) || ssMapRegion('禾夏H83区') || ssMaps.data?.regions?.[0];
    if (!reg) return;
    const [x0, y0, W, H] = reg.crop;
    const small = ssSmall();
    const FS = small ? 16 : 10.5;
    const R = small ? 17 : 13.5; // 浮岛圆形徽章半径
    const ids = Object.keys(reg.points || {});
    const q = ss.q.trim().toLowerCase();

    // 若搜索了物产且处于星区/航线视图，自动串联所有命中的星屿形成推荐航线
    const matchedIds = q ? ids.filter((id) => ssIslet(id)?._s.includes(q)) : [];
    const activeRoute = ss.mode === 'route'
      ? (ss.route.filter((id) => reg.points[id]).length ? ss.route.filter((id) => reg.points[id]) : matchedIds)
      : matchedIds;

    $('#ssAtlasTitle').textContent = ss.mode === 'route' ? `${reg['名称']} · 航线规划` : `${reg['名称']} · 星轨详图`;
    $('#ssAtlasHint').textContent = ss.mode === 'route'
      ? '依次点选浮岛节点即可串联金色跳岛航线'
      : (q ? `检索「${ss.q}」命中 ${matchedIds.length} 座星屿` : `${ids.length} 座坐标星屿 · 点选浮岛查看右侧登岛手账`);
    $('#ssRouteTools').hidden = ss.mode !== 'route';
    if (ss.mode === 'route') $('#ssRouteCount').textContent = `航线已串联 ${activeRoute.length} 站`;
    $('#ssLegend').innerHTML = SS_LEGEND.map(([n, c]) => `<li><i style="background:${c}"></i>${n}</li>`).join('');

    const clips = [], nodes = [], labels = [], placed = [];
    // 背景星座弱连线（连接相近星屿营造星图感）
    const coords = ids.map((id) => ({ id, x: reg.points[id][0] - x0, y: reg.points[id][1] - y0 }));
    let faintLines = '';
    for (let i = 0; i < coords.length; i++) {
      let bestJ = -1, bestD = 155;
      for (let j = i + 1; j < coords.length; j++) {
        const d = Math.hypot(coords[i].x - coords[j].x, coords[i].y - coords[j].y);
        if (d < bestD) { bestD = d; bestJ = j; }
      }
      if (bestJ >= 0) {
        faintLines += `<line x1="${coords[i].x}" y1="${coords[i].y}" x2="${coords[bestJ].x}" y2="${coords[bestJ].y}" stroke="#DFB668" stroke-opacity="0.16" stroke-width="0.9"/>`;
      }
    }

    // 航线连线与飞艇
    let routeSVG = '';
    if (activeRoute.length >= 2) {
      const pts = activeRoute.map((id) => [reg.points[id][0] - x0, reg.points[id][1] - y0]);
      const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
      const midA = pts[0], midB = pts[1];
      const shipX = (midA[0] + midB[0]) / 2, shipY = (midA[1] + midB[1]) / 2 - 8;
      routeSVG = `<g aria-hidden="true">
        <path d="${d}" fill="none" stroke="#F8D889" stroke-width="2.6" stroke-dasharray="6 5" opacity="0.92"/>
        ${airshipSVG(shipX, shipY, 0.82)}
      </g>`;
    } else if (reg.station && activeRoute.length === 1) {
      const sx = reg.station[0] - x0, sy = reg.station[1] - y0;
      const tx = reg.points[activeRoute[0]][0] - x0, ty = reg.points[activeRoute[0]][1] - y0;
      routeSVG = `<g aria-hidden="true">
        <line x1="${sx}" y1="${sy}" x2="${tx}" y2="${ty}" stroke="#F8D889" stroke-width="2.4" stroke-dasharray="6 5"/>
        ${airshipSVG((sx + tx) / 2, (sy + ty) / 2 - 8, 0.8)}
      </g>`;
    }

    for (const id of ids) {
      const p = reg.points[id];
      const cx = p[0] - x0, cy = p[1] - y0;
      const isl = ssIslet(id);
      const name = (reg.names && reg.names[id]) || isl?.name || '#' + id;
      const color = SS_TYPE_COLOR[(reg.types || {})[id]] || '#9AA5B1';
      const fav = !!ssSave.starred[id];
      const isSel = ss.activeId === id;
      const isMatch = !q || matchedIds.includes(id);
      const routeIdx = activeRoute.indexOf(id);

      clips.push(`<clipPath id="islClip${id}"><circle cx="${cx}" cy="${cy}" r="${R}"/></clipPath>`);

      const cls = ['ss-pt', fav ? 'fav' : '', isSel ? 'on' : '', q && isMatch ? 'match' : '', q && !isMatch ? 'dim' : ''].filter(Boolean).join(' ');
      nodes.push(`<g class="${cls}" role="button" tabindex="0" data-ss-pt="${esc(id)}" aria-label="${esc(name)}">
        <circle class="hit" cx="${cx}" cy="${cy}" r="${R + 8}" fill="transparent"/>
        <circle class="ring" cx="${cx}" cy="${cy}" r="${(R + 4.5).toFixed(1)}"/>
        <circle cx="${cx}" cy="${cy}" r="${R + 1.2}" fill="#0E172F"/>
        ${isl?.cover ? `<image href="${esc(isl.cover)}" x="${cx - R}" y="${cy - R}" width="${R * 2}" height="${R * 2}" preserveAspectRatio="xMidYMid slice" clip-path="url(#islClip${id})"/>` : `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${color}"/>`}
        <circle class="medallion" cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${color}" stroke-width="2"/>
        ${routeIdx >= 0 && ss.mode === 'route' ? `<circle cx="${cx - R + 2}" cy="${cy - R + 2}" r="7.5" fill="#F4C96B" stroke="#181208" stroke-width="1"/><text x="${cx - R + 2}" y="${cy - R + 2.5}" text-anchor="middle" dominant-baseline="central" font-size="9" font-weight="800" fill="#181208">${routeIdx + 1}</text>` : ''}
      </g>`);

      const w = ssTextW(name, FS);
      let lx = cx + R + 5;
      if (lx + w > W - 8) lx = Math.max(8, cx - R - 5 - w);
      const ly0 = ssClamp(cy + 4, FS + 4, H - 6);
      let dy = 0;
      while (dy <= 32 && placed.some((b) => lx < b.x + b.w + 3 && lx + w + 3 > b.x && ly0 + dy < b.y + 4 && ly0 + dy > b.y - FS)) dy += (FS + 2);
      const finalY = ssClamp(ly0 + dy, FS + 4, H - 6);
      const box = { x: lx, y: finalY, w };
      placed.push(box);
      labels.push(`<g class="ss-lb${q && !isMatch ? ' dim' : ''}${isSel ? ' show' : ''}" data-ss-lb="${esc(id)}">
        <text class="ss-nm" x="${box.x.toFixed(1)}" y="${box.y.toFixed(1)}" font-size="${FS}" font-weight="650" fill="#F2ECDC" paint-order="stroke" stroke="#080E1E" stroke-width="3" data-ss-pt="${esc(id)}">${esc(name)}</text>
      </g>`);
    }

    const stationSVG = reg.station ? (() => {
      const sx = reg.station[0] - x0, sy = reg.station[1] - y0;
      return `<g aria-hidden="true"><title>${esc(reg['名称'])} 航站</title>
        <circle cx="${sx}" cy="${sy}" r="10" fill="rgba(246,217,152,0.18)" stroke="#F6D998" stroke-width="1.2"/>
        <path d="M${sx - 5} ${sy}L${sx} ${sy - 6}L${sx + 5} ${sy}Z" fill="#FFF7E2"/>
        <rect x="${sx - 3.8}" y="${sy - 0.5}" width="7.6" height="5.5" rx="1" fill="#FFF7E2"/>
      </g>`;
    })() : '';

    const gates = (reg.gates || []).map((g) => ssGateSVG(reg, g)).join('');

    $('#ssAtlasSvg').innerHTML = `<svg class="ss-atlas-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="group" aria-label="${esc(reg['名称'])} 星图">
      <defs>
        <radialGradient id="ssSkyGrad" cx="50%" cy="42%" r="76%">
          <stop offset="0%" stop-color="#1D2F59"/>
          <stop offset="56%" stop-color="#101B36"/>
          <stop offset="100%" stop-color="#070C1B"/>
        </radialGradient>
        <linearGradient id="shipBalloon" x1="0" y1="-14" x2="0" y2="10" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFF3D1"/>
          <stop offset="55%" stop-color="#E5B968"/>
          <stop offset="100%" stop-color="#A8742D"/>
        </linearGradient>
        ${clips.join('')}
      </defs>
      <rect width="${W}" height="${H}" fill="url(#ssSkyGrad)"/>
      ${polarAstrolabeSVG(W, H, ssSeed(reg.key))}
      <g aria-hidden="true">${faintLines}</g>
      ${routeSVG}
      ${gates}
      ${stationSVG}
      <g class="ss-dots">${nodes.join('')}</g>
      <g class="ss-labels">${labels.join('')}</g>
    </svg>`;
  }

  function renderSsEnc() {
    const mapped = ssMappedIds();
    const enc = ss.data.islets.filter((it) => (mapped.size ? !mapped.has(it.id) : it.name.startsWith('邂逅')));
    $('#ssEnc').innerHTML = `<span class="ss-enc-t">${gi('sparkle', 14)} 奇遇邂逅星屿：</span>` + enc.map((it) =>
      `<button class="ss-enc-chip" type="button" data-ss-enc="${esc(it.id)}"><i style="background:${SS_TYPE_COLOR.encounter}"></i>${esc(it.name)}</button>`
    ).join('');
  }

  const ssStarInner = (on, withLabel = false) => withLabel
    ? `${gi(on ? 'star-fill' : 'star', 13)}<span>${on ? '已标星标' : '标记航点'}</span>`
    : gi(on ? 'star-fill' : 'star', 14);

  // 右侧常驻毛玻璃「登岛手账」渲染
  function renderSsJournal() {
    const box = $('#ssJournal');
    if (!box || !ss.data) return;
    const it = ssIslet(ss.activeId) || ss.data.islets.find((x) => !ss.region || x.region === ss.region) || ss.data.islets[0];
    if (!it) return;
    ss.activeId = it.id;

    const on = !!ssSave.starred[it.id];
    const done = ssCountOf(it);
    const total = it.prods.length || 1;
    const pct = it.prods.length ? Math.round((done / total) * 100) : 100;

    const prodRows = it.prods.map((p) => {
      const got = ssHas(it.id, p.name);
      return `<button class="ss-j-item${got ? ' on' : ''}" type="button" role="checkbox" aria-checked="${got}" data-jn="${esc(p.name)}">
        <img src="${esc(p.icon)}" alt="" width="28" height="28" decoding="async">
        <span>${esc(p.name)}</span>
        <i class="ss-j-chk" aria-hidden="true">${gi('check', 11)}</i>
      </button>`;
    }).join('');

    const creChips = it.creatures.slice(0, 14).map((c) =>
      `<button type="button" class="ss-j-cre" data-jcre="${esc(c.name)}" title="点击在博物图鉴查看 ${esc(c.name)}">
        <img src="${esc(c.icon)}" alt="" width="17" height="17" loading="lazy">${esc(c.name)}
      </button>`
    ).join('');

    const ssCredits = contrib.credits[`starsea:${it.id}`] || [];
    const ssCreditLine = ssCredits.length
      ? `<div class="ss-j-credit">${gi('sparkle-fill', 12)} 探察协力：${ssCredits.map((u) => `@${esc(u)}`).join('、')}</div>`
      : '';

    box.innerHTML = `
      <div class="ss-j-top">
        <b>登岛手账 · #${esc(it.id)}</b>
        <button type="button" class="ss-j-star" data-ss-star="${esc(it.id)}" aria-pressed="${on}">${ssStarInner(on, true)}</button>
      </div>
      <div class="ss-j-cover">
        <img src="${esc(it.cover)}" alt="" width="480" height="270">
        <div class="ss-j-cover-title">
          <h3>${esc(it.name)}</h3>
          <span>${esc(it.region)}</span>
        </div>
      </div>
      ${ssCreditLine}
      <div class="ss-j-sec">
        <h4>特产采集打卡（点击勾选）</h4>
        <div class="ss-j-list">${prodRows || '<small style="color:#9BA7C0">本屿无固定特产记录</small>'}</div>
      </div>
      ${creChips ? `<div class="ss-j-sec"><h4>生态栖息物种（点击查图鉴）</h4><div class="ss-j-cres">${creChips}</div></div>` : ''}
      <button type="button" class="ss-cb-btn" data-ss-contrib="${esc(it.id)}">${gi('planet', 15)}<span>补充本屿遗漏物产 / 生物 (+20星辉)</span></button>
      <div class="ss-j-prog">
        <div class="ss-j-prog-top"><span>探察进度</span><b>${pct}% (${done}/${it.prods.length})</b></div>
        <div class="ss-j-bar"><i style="width:${pct}%"></i></div>
      </div>`;
  }

  function renderSsRegions() {
    const counts = new Map();
    for (const it of ss.data.islets) counts.set(it.region, (counts.get(it.region) || 0) + 1);
    const chips = [['', '全部星屿', ss.data.islets.length], ...ss.data.regions.map((r) => [r, r, counts.get(r) || 0])];
    $('#ssRegions').innerHTML = chips.map(([v, label, n]) =>
      `<button class="ss-chip" type="button" data-r="${esc(v)}" aria-pressed="${String(ss.region === v)}">${esc(label)}<span class="n">${n}</span></button>`
    ).join('');
  }

  function ssCardHTML(it) {
    const on = !!ssSave.starred[it.id];
    const cap = window.matchMedia('(max-width:480px)').matches ? 3 : 5;
    const icons = it.prods.slice(0, cap).map((p) => `<img src="${esc(p.icon)}" alt="" width="22" height="22" loading="lazy" decoding="async">`).join('');
    const more = it.prods.length > cap ? `<span class="ss-more">+${it.prods.length - cap}</span>` : '';
    return `<article class="ss-card" data-id="${esc(it.id)}" role="button" tabindex="0" aria-label="${esc(it.name)}">
      <div class="ss-cover">
        <img src="${esc(it.cover)}" alt="" width="640" height="360" loading="lazy" decoding="async">
        <span class="ss-region">${esc(it.region)}</span>
        <button class="ss-star" type="button" data-ss-star="${esc(it.id)}" aria-pressed="${on}" aria-label="收藏 ${esc(it.name)}">${ssStarInner(on, false)}</button>
        <div class="ss-name">${esc(it.name)}</div>
      </div>
      <div class="ss-meta">
        <div class="ss-prods">${icons}${more}</div>
        <div class="ss-count" data-ss-count="${esc(it.id)}">${ssCardCount(it)}</div>
      </div>
    </article>`;
  }

  function renderSsAtlas() {
    document.querySelectorAll('#ssModes button').forEach((b) => {
      b.setAttribute('aria-selected', String(b.dataset.ssm === ss.mode));
    });
    if (ss.mode === 'galaxy') renderGalaxyOverviewSVG();
    else renderSectorAtlasSVG();
    renderSsEnc();
    renderSsJournal();
  }

  function renderStarsea() {
    if (!ss.data) return;
    $('#ssSub').textContent = `${ss.data.islets.length} 座星屿 · ${ss.data.regions.length} 大星区 · 采集进度实时保存在本地手账`;
    renderSsRegions();
    renderSsAtlas();

    const q = ss.q.trim().toLowerCase();
    const list = ss.data.islets.filter((it) => (!ss.region || it.region === ss.region) && (!q || it._s.includes(q)));
    const grid = $('#ssGrid');
    grid.innerHTML = list.length ? list.map(ssCardHTML).join('') : '<div class="ss-empty">没有匹配的星屿或物产，换个关键词试试</div>';
    grid.querySelectorAll('.ss-card').forEach((cNode) => {
      const star = cNode.querySelector('[data-ss-star]');
      star.onclick = (e) => { e.stopPropagation(); ssToggleStar(star.dataset.ssStar); };
      cNode.onclick = () => ssOpenDetail(cNode.dataset.id);
      cNode.onkeydown = (e) => { if (e.target === cNode && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); ssOpenDetail(cNode.dataset.id); } };
    });
  }

  function ssSync(id) {
    const it = ssIslet(id);
    if (!it) return;
    const on = !!ssSave.starred[id];
    document.querySelectorAll(`[data-ss-count="${id}"]`).forEach((n) => { n.textContent = ssCardCount(it); });
    document.querySelectorAll(`[data-ss-dcount="${id}"]`).forEach((n) => { n.textContent = ssDetailCount(it); });
    document.querySelectorAll(`[data-ss-star="${id}"]`).forEach((n) => {
      n.setAttribute('aria-pressed', String(on));
      const withLbl = n.classList.contains('ss-fav') || n.classList.contains('ss-j-star');
      n.innerHTML = ssStarInner(on, withLbl);
    });
    document.querySelectorAll(`#ssAtlasSvg [data-ss-pt="${id}"]`).forEach((n) => n.classList.toggle('fav', on));
    if (ss.activeId === id) renderSsJournal();
    if (ss.mode === 'galaxy') renderGalaxyOverviewSVG();
  }

  function ssToggleStar(id) {
    if (ssSave.starred[id]) delete ssSave.starred[id]; else ssSave.starred[id] = true;
    ssPersist();
    ssSync(id);
  }

  function ssToggleCollected(id, name, row) {
    if (!ssIslet(id)) return;
    const list = ssSave.collected[id] || [];
    const i = list.indexOf(name);
    if (i >= 0) list.splice(i, 1); else list.push(name);
    if (list.length) ssSave.collected[id] = list; else delete ssSave.collected[id];
    ssPersist();
    const on = i < 0;
    if (row) { row.classList.toggle('on', on); row.setAttribute('aria-checked', String(on)); }
    ssSync(id);
  }

  function ssDetailHTML(it) {
    const on = !!ssSave.starred[it.id];
    const rows = it.prods.map((p) => {
      const got = ssHas(it.id, p.name);
      return `<button class="ss-prod${got ? ' on' : ''}" type="button" role="checkbox" aria-checked="${got}" data-n="${esc(p.name)}"><img src="${esc(p.icon)}" alt="" width="34" height="34" decoding="async"><span class="ss-prod-name">${esc(p.name)}</span><i class="ss-box" aria-hidden="true"></i></button>`;
    }).join('');
    const creatures = it.creatures.slice(0, 24).map((c) => `<button type="button" class="ss-cre" data-mcre="${esc(c.name)}" title="在图鉴中查看 ${esc(c.name)}"><img src="${esc(c.icon)}" alt="" width="20" height="20" loading="lazy">${esc(c.name)}</button>`).join('');
    const ssCredits = contrib.credits[`starsea:${it.id}`] || [];
    const ssCreditLine = ssCredits.length
      ? `<div class="ss-d-credit">${gi('sparkle-fill', 12)} 探察协力：${ssCredits.map((u) => `<b>@${esc(u)}</b>`).join(' ')}</div>`
      : '';
    return `<div class="ss-d-cover"><img src="${esc(it.cover)}" alt="" width="800" height="450"></div>
      <div class="ss-d-head">
        <div class="ss-d-title"><h2 id="ssTitle">${esc(it.name)}</h2><span class="ss-tag">${esc(it.region)}</span></div>
        <button class="ss-fav" type="button" data-ss-star="${esc(it.id)}" aria-pressed="${on}">${ssStarInner(on, true)}</button>
      </div>
      ${ssCreditLine}
      <section class="ss-block"><h3>特产采集清单 · 点击勾选</h3><div class="ss-prod-list">${rows}</div></section>
      ${creatures ? `<section class="ss-block"><h3>栖息生物</h3><div class="ss-cre-list">${creatures}</div></section>` : ''}
      <button type="button" class="ss-cb-btn modal" data-ss-contrib="${esc(it.id)}">${gi('planet', 15)}<span>补充本屿遗漏物产 / 生物 (+20星辉)</span></button>
      <div class="ss-d-foot" data-ss-dcount="${esc(it.id)}">${ssDetailCount(it)}</div>`;
  }

  function ssShowModal() {
    const pk = $('#ssPicker');
    const wasHidden = pk.hidden;
    const wasClosing = ssClosing;
    clearTimeout(ssCloseTimer); ssCloseTimer = null;
    ssClosing = false;
    pk.hidden = false;
    pk.classList.remove('hp-closing');
    lockHybScroll();
    if (wasClosing) pk.classList.add('hp-in');
    else if (wasHidden) {
      pk.classList.remove('hp-in');
      void pk.offsetWidth;
      requestAnimationFrame(() => pk.classList.add('hp-in'));
    }
    $('#ssPanel').scrollTop = 0;
    $('#ssPanel').focus({ preventScroll: true });
  }

  function ssHideModal() {
    const pk = $('#ssPicker');
    if (pk.hidden || ssClosing) return;
    ssClosing = true;
    pk.classList.remove('hp-in');
    pk.classList.add('hp-closing');
    clearTimeout(ssCloseTimer);
    ssCloseTimer = setTimeout(() => {
      ssCloseTimer = null;
      ssClosing = false;
      pk.hidden = true;
      pk.classList.remove('hp-closing');
      $('#ssBody').innerHTML = '';
      unlockHybScroll();
    }, modalCloseMs());
  }

  // 桌面端点星图节点直接刷新右侧「登岛手账」；窄屏（非航线规划模式）或点下方卡片弹出详情抽屉
  function ssFocusIslet(id, fromAtlas) {
    const it = ssIslet(id);
    if (!it) return;
    ss.activeId = it.id;
    if (ss.mode === 'route' && fromAtlas) {
      const idx = ss.route.indexOf(it.id);
      if (idx >= 0) ss.route.splice(idx, 1);
      else ss.route.push(it.id);
      renderSsAtlas();
      return;
    }
    renderSsAtlas();
    if (window.matchMedia('(max-width:1040px)').matches || !fromAtlas) {
      ssOpenDetail(it.id);
    }
  }

  function ssOpenDetail(id) {
    const it = ssIslet(id);
    if (!it) return;
    ss.activeId = it.id;
    renderSsJournal();
    ssOpenId = it.id;
    $('#ssBody').innerHTML = ssDetailHTML(it);
    ssShowModal();
    if (location.hash !== '#starsea/' + it.id) history.replaceState(null, '', '#starsea/' + it.id);
  }

  function ssCloseDetail(opts = {}) {
    if (!ssOpenId) return;
    ssOpenId = null;
    ssHideModal();
    if (!opts.skipHash && location.hash.startsWith('#starsea/')) history.replaceState(null, '', '#starsea');
  }

  // ==================== 万象收集护照 & 星谷博物协力荣誉中心 ====================
  function syncPpTabsUI() {
    document.querySelectorAll('#ppTabs button').forEach((b) => {
      b.setAttribute('aria-selected', String(b.dataset.ppTab === contrib.ppTab));
    });
  }

  async function renderPassportContent() {
    syncPpTabsUI();
    if (contrib.ppTab === 'honor') {
      if (!contrib.loaded) await refreshContribBootstrap(false);
      const me = myContribStats();
      const rk = me.rank;
      const nextPct = rk.nextAt
        ? Math.min(100, Math.round(((me.points - rk.prevAt) / Math.max(1, rk.nextAt - rk.prevAt)) * 100))
        : 100;

      const boardRows = contrib.leaderboard.length
        ? contrib.leaderboard.map((u, idx) => {
            const medalHTML = idx < 3 ? giMedal(idx + 1, 25) : `${idx + 1}`;
            const isMe = me.nickname && u.nickname === me.nickname;
            return `<div class="cb-lb-row${isMe ? ' is-me' : ''}">
              <span class="cb-lb-rank">${medalHTML}</span>
              <div class="cb-lb-user">
                <b>@${esc(u.nickname)}${isMe ? ' <i>(我)</i>' : ''}</b>
                <span class="cb-rank-pill lv-${u.rankLevel}">${giRank(u.rankLevel, 15)}<span>${esc(u.rankTitle)}</span></span>
              </div>
              <div class="cb-lb-score">
                <b>${gi('sparkle-fill', 12)} ${u.points}</b>
                <small>采纳 ${u.approvedCount} 条</small>
              </div>
            </div>`;
          }).join('')
        : `<div class="cb-empty">虚位以待！提交第一条实测补全或勘误，成为首位星谷博物协力官 ${gi('sparkle', 15)}</div>`;

      const recentRows = contrib.recent.length
        ? contrib.recent.map((r) => `
            <button type="button" class="cb-rec-row" data-rec-cat="${esc(r.category)}" data-rec-key="${esc(r.target_key)}">
              <span class="cb-rec-who">@${esc(r.nickname)}</span>
              <span class="cb-rec-what">完善了 <b>${esc(r.target_title)}</b> 的「${esc(r.field_name)}」→ <i>${esc(r.new_value)}</i></span>
              <span class="cb-rec-pts">+${r.points} ${gi('sparkle-fill', 11)}</span>
            </button>`).join('')
        : '';

      $('#ppContent').innerHTML = `
        <div class="cb-me-card">
          <div class="cb-me-top">
            <div class="cb-me-badge">${giRank(rk.level, 38)}</div>
            <div class="cb-me-info">
              <div class="cb-me-title">
                <b>${esc(rk.title)}</b>
                <span class="cb-me-pts">${gi('sparkle-fill', 12)} ${me.points} 星辉 · 已采纳 ${me.approvedCount} 条${contrib.localSubmitted ? ` · 本机投递 ${contrib.localSubmitted} 次` : ''}</span>
              </div>
              <div class="cb-me-bar"><i style="width:${nextPct}%"></i></div>
              <small class="cb-me-next">${rk.nextAt ? `再获 ${rk.nextAt - me.points} 星辉晋升下一阶博物头衔（填补空白缺项 +20 星辉 / 常规勘误 +10 星辉）` : '已登顶最高阶星谷博物学者头衔'}</small>
            </div>
          </div>
          <div class="cb-me-actions">
            <div class="cb-nick-box">
              <input type="text" id="ppNickInput" maxlength="18" placeholder="绑定你的谷地旅人昵称（免注册署名）" value="${esc(contrib.nickname)}">
              <button type="button" id="ppNickSave">保存署名</button>
            </div>
            <button type="button" class="cb-bounty-jump" id="ppBountyBtn">${gi('compass', 15)}<span>随机寻宝补缺 (+20星辉)</span></button>
          </div>
        </div>

        <div class="cb-sec-head">
          <h4>${gi('trophy', 15)} 星谷博物协力荣誉榜</h4>
          <span class="cb-rank-legend">4 阶头衔：<span>${giRank(1, 15)}拾穗(10)</span> · <span>${giRank(2, 15)}观测(50)</span> · <span>${giRank(3, 15)}博物(150)</span> · <span>${giRank(4, 15)}星航(360)</span></span>
        </div>
        <div class="cb-lb-list">${boardRows}</div>

        ${recentRows ? `<div class="cb-sec-head"><h4>${gi('broadcast', 15)} 最新协力实录（点击直达词条）</h4></div><div class="cb-rec-list">${recentRows}</div>` : ''}

        <div class="cb-foot-bar">
          <span>所有协力补丁经交叉印证审核后实时热更新全网并永久保留署名</span>
          <button type="button" class="cb-admin-link" id="ppOpenAdmin">${gi('gear', 14)}<span>站长审核台</span></button>
        </div>`;

      $('#ppNickSave').onclick = () => {
        const val = $('#ppNickInput').value.trim().slice(0, 18);
        contrib.nickname = val;
        saveContribProfile();
        renderPassportContent();
        showToast(val ? `已绑定旅人署名：@${val}` : '已清空本地旅人署名', 3200, 'sparkle');
      };
      $('#ppNickInput').onkeydown = (e) => { if (e.key === 'Enter') $('#ppNickSave').click(); };
      $('#ppBountyBtn').onclick = () => jumpToRandomMissingItem();
      $('#ppOpenAdmin').onclick = () => { closePassport(); setTimeout(() => openAdminModal(), 180); };
      $('#ppContent').querySelectorAll('.cb-rec-row').forEach((btn) => {
        btn.onclick = async () => {
          const cat = btn.dataset.recCat;
          const key = btn.dataset.recKey;
          closePassport();
          if (cat === 'starsea') {
            showView('starsea');
            await ensureStarsea();
            const isl = ssIslet(key);
            if (isl) {
              if (isl.region && ss.data.regions.includes(isl.region)) ss.region = isl.region;
              ss.mode = 'sector';
              renderStarsea();
              ssFocusIslet(key, true);
            }
            return;
          }
          const arr = await loadCat(cat);
          const hit = arr.find((x) => x['名称'] === key);
          if (hit) select({ ...hit, _cat: cat });
        };
      });
      return;
    }

    await Promise.all([ensureAll(), ensureStarsea()]);
    const totalAll = CATS.reduce((s, c) => s + (cache[c.key]?.length || 0), 0);
    const totalGot = colSet.size;
    const ssTotalProds = (ss.data?.islets || []).reduce((s, it) => s + it.prods.length, 0);
    const ssGotProds = (ss.data?.islets || []).reduce((s, it) => s + ssCountOf(it), 0);

    const catCards = CATS.map((c) => {
      const items = cache[c.key] || [];
      const got = items.filter((it) => colSet.has(`${c.key}:${it.id ?? it['编号'] ?? it['名称']}`)).length;
      const pct = items.length ? Math.round((got / items.length) * 100) : 0;
      return `<div class="pp-cat" role="button" tabindex="0" data-pp-cat="${c.key}" style="--c:${c.color}">
        <div class="pp-cat-top"><span>${gi(c.icon, 15)} ${c.name}</span><span>${got} / ${items.length} (${pct}%)</span></div>
        <div class="pp-cat-bar"><i style="width:${pct}%"></i></div>
      </div>`;
    }).join('');

    $('#ppContent').innerHTML = `
      <div class="pp-hero">
        <div>
          <span>博物图鉴总盖章进度</span>
          <b>${totalGot} / ${totalAll}</b>
        </div>
        <div style="text-align:right">
          <span>星屿物资探察打卡</span>
          <b>${ssGotProds} / ${ssTotalProds}</b>
        </div>
      </div>
      <div class="pp-cats">${catCards}</div>`;

    $('#ppContent').querySelectorAll('.pp-cat').forEach((cardEl) => {
      cardEl.onclick = () => {
        closePassport();
        state.cat = cardEl.dataset.ppCat;
        state.sel = null;
        state.navFocus = 'catalog';
        showView('catalog');
        syncTabs();
        renderAll();
      };
    });
  }

  async function openPassport(tab) {
    if (tab === 'collect' || tab === 'honor') contrib.ppTab = tab;
    const pk = $('#passportModal');
    await renderPassportContent();
    pk.hidden = false;
    pk.classList.remove('hp-closing');
    lockHybScroll();
    requestAnimationFrame(() => pk.classList.add('hp-in'));
    $('#ppPanel').focus({ preventScroll: true });
  }

  function closePassport() {
    const pk = $('#passportModal');
    if (pk.hidden) return;
    pk.classList.remove('hp-in');
    pk.classList.add('hp-closing');
    setTimeout(() => {
      pk.hidden = true;
      pk.classList.remove('hp-closing');
      unlockHybScroll();
    }, modalCloseMs());
  }

  // 随机寻宝补缺：定位一条尚有空白字段的图鉴档案并打开详情
  async function jumpToRandomMissingItem() {
    await ensureAll();
    const candidates = [];
    for (const c of CATS) {
      const fields = CONTRIB_FIELDS[c.key] || [];
      if (!fields.length) continue;
      for (const it of (cache[c.key] || [])) {
        const miss = fields.filter((fk) => it[fk] == null || String(it[fk]).trim() === '' || it[fk] === '—');
        if (miss.length) candidates.push({ it: { ...it, _cat: c.key }, miss });
      }
    }
    if (!candidates.length) {
      showToast('太棒了！当前全站图鉴字段均已完备', 3200, 'confetti');
      return;
    }
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    closePassport();
    state.q = '';
    $('#q').value = '';
    $('#clear').hidden = true;
    select(pick.it);
    showToast(`发现待补全档案：「${pick.it['名称']}」缺少「${pick.miss[0]}」，补全可获 +20 星辉！`, 4000, 'compass');
  }

  // ==================== 玩家共建投递抽屉 (#contribModal) ====================
  function showContribModal() {
    const pk = $('#contribModal');
    pk.hidden = false;
    pk.classList.remove('hp-closing');
    lockHybScroll();
    requestAnimationFrame(() => pk.classList.add('hp-in'));
    $('#cbPanel').focus({ preventScroll: true });
  }

  function closeContribModal() {
    const pk = $('#contribModal');
    if (pk.hidden) return;
    pk.classList.remove('hp-in');
    pk.classList.add('hp-closing');
    setTimeout(() => {
      pk.hidden = true;
      pk.classList.remove('hp-closing');
      unlockHybScroll();
    }, modalCloseMs());
  }

  async function submitContribPayload(payload, submitBtn) {
    const origHTML = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.textContent = '正在寄出小纸条…';
    try {
      if (payload.nickname && payload.nickname !== '匿名旅人') {
        contrib.nickname = payload.nickname.trim().slice(0, 18);
      }
      const r = await fetch('/api/contrib/submit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const j = await r.json();
      if (!r.ok || !j.ok) {
        showToast(j.error || '提交失败，请稍后重试', 3200, 'warning');
        submitBtn.disabled = false;
        submitBtn.innerHTML = origHTML;
        return;
      }
      if (!j.duplicated) contrib.localSubmitted += 1;
      saveContribProfile();
      closeContribModal();
      showToast(j.message || `小纸条已寄出！审核通过后获 +${j.points || 10} 星辉`, 4200, 'sparkle');
    } catch {
      showToast('网络异常，请检查连接后重试', 3200, 'warning');
      submitBtn.disabled = false;
      submitBtn.innerHTML = origHTML;
    }
  }

  // 场景1：物资详情补充 / 纠错
  function openContribItem(item) {
    const c = catOf(item._cat);
    const fields = CONTRIB_FIELDS[c.key] || [];
    if (!fields.length) return;

    const fieldInfos = fields.map((fk) => {
      const raw = item[fk];
      const val = Array.isArray(raw) ? raw.join('、') : String(raw ?? '').trim();
      const empty = !val || val === '—';
      return { fk, val: empty ? '' : val, empty };
    }).sort((a, b) => Number(b.empty) - Number(a.empty));

    let curField = fieldInfos[0];
    $('#cbModalTitle').innerHTML = `${gi('pencil', 17)}<span>档案协力 · ${esc(item['名称'])}</span>`;

    const renderForm = () => {
      const presets = FIELD_PRESETS[curField.fk] || [];
      const isNum = curField.fk === '售价' || curField.fk === '体力恢复';
      const placeholderMap = {
        '售价': '输入纯数字碎钱售价，如 1200',
        '体力恢复': '输入恢复体力数值，如 35',
        '获得途径': '如：禾夏星屿采集 / 商店购买 / 烹饪解锁',
        '喜爱': '多个礼物用顿号隔开，如：月光鱼、蓝月季',
        '好感': '多个喜好标签或物品用顿号隔开',
        '反感': '输入友邻反感的物品或类别',
        '食材配方': '如：小麦×2、牛奶×1',
        '制作材料': '如：软木×4、铁矿×2',
        '占地尺寸': '如：2×2 或 1.0×1.5',
      };
      $('#cbContent').innerHTML = `
        <div class="cb-target-head">
          <div class="cb-th-ico">${icon(item)}</div>
          <div class="cb-th-meta">
            <b>${esc(item['名称'])}</b>
            <span>${esc(c.name)}档案 · ${curField.empty ? `${gi('shooting-star', 13)} 填补空白缺项（采纳获双倍 +20 星辉）` : `${gi('pencil', 13)} 勘误现有记录（采纳获 +10 星辉）`}</span>
          </div>
        </div>

        <label class="cb-lbl">1. 选择要补充或纠错的字段</label>
        <div class="cb-field-pills" id="cbFieldPills">
          ${fieldInfos.map((f) => `
            <button type="button" class="cb-fpill${f.fk === curField.fk ? ' on' : ''}${f.empty ? ' miss' : ''}" data-fk="${esc(f.fk)}">
              ${esc(f.fk)}<i>${f.empty ? '+20' : '+10'}${gi('sparkle-fill', 10)}</i>
            </button>`).join('')}
        </div>

        <div class="cb-cur-val">
          <span>当前图鉴记录：</span>
          <b>${curField.val ? esc(curField.val) : '（暂缺，待旅人拓荒补充）'}</b>
        </div>

        <label class="cb-lbl" for="cbNewVal">2. 填写实测${esc(curField.fk)}</label>
        ${presets.length ? `<div class="cb-presets">${presets.map((p) => `<button type="button" class="cb-preset" data-pv="${esc(p)}">${esc(p)}</button>`).join('')}</div>` : ''}
        <input id="cbNewVal" class="cb-input" type="${isNum ? 'number' : 'text'}" inputmode="${isNum ? 'decimal' : 'text'}" placeholder="${esc(placeholderMap[curField.fk] || `请输入实测${curField.fk}`)}" value="${esc(curField.empty ? '' : curField.val)}">

        <div class="cb-grid-2">
          <div>
            <label class="cb-lbl" for="cbNick">旅人署名（选填，点亮词条荣誉铭牌）</label>
            <input id="cbNick" class="cb-input" type="text" maxlength="18" placeholder="如：星海垂钓喵" value="${esc(contrib.nickname)}">
          </div>
          <div>
            <label class="cb-lbl" for="cbNote">实测备注（选填）</label>
            <input id="cbNote" class="cb-input" type="text" maxlength="140" placeholder="如：沐雪季雨夜海滩实测">
          </div>
        </div>

        <div class="cb-submit-row">
          <button type="button" class="cb-cancel" id="cbCancelBtn">取消</button>
          <button type="button" class="cb-submit" id="cbSubmitBtn">${gi('sparkle-fill', 14)}<span>寄出小纸条 (${curField.empty ? '+20星辉' : '+10星辉'})</span></button>
        </div>`;

      $('#cbFieldPills').querySelectorAll('.cb-fpill').forEach((b) => {
        b.onclick = () => {
          curField = fieldInfos.find((x) => x.fk === b.dataset.fk) || fieldInfos[0];
          renderForm();
        };
      });
      $('#cbContent').querySelectorAll('.cb-preset').forEach((b) => {
        b.onclick = () => { $('#cbNewVal').value = b.dataset.pv; };
      });
      $('#cbCancelBtn').onclick = closeContribModal;
      $('#cbSubmitBtn').onclick = (e) => {
        const nv = $('#cbNewVal').value.trim();
        if (!nv) { showToast(`请先填写「${curField.fk}」的实测内容`); $('#cbNewVal').focus(); return; }
        submitContribPayload({
          kind: 'item_field',
          category: c.key,
          targetKey: item['名称'],
          targetTitle: item['名称'],
          fieldName: curField.fk,
          oldValue: curField.val,
          newValue: nv,
          nickname: $('#cbNick').value.trim(),
          note: $('#cbNote').value.trim(),
        }, e.currentTarget);
      };
    };

    renderForm();
    showContribModal();
  }

  // 场景2：花圃沙盘上报实测新杂交配方
  async function openContribHybrid() {
    await ensureHyb();
    const flowers = hyb.data?.flowers || [];
    if (!flowers.length) return;
    const defA = hyb.a || flowers[0]['名称'];
    const defB = hyb.b || flowers[0]['名称'];
    $('#cbModalTitle').innerHTML = `${gi('sprout', 17)}<span>上报花圃实测杂交配方</span>`;

    const optsHTML = flowers.map((f) => `<option value="${esc(f['名称'])}">${esc(f['名称'])}（${esc(f['分组'] || '花')}）</option>`).join('');
    $('#cbContent').innerHTML = `
      <div class="cb-banner-tip">${gi('sprout', 15)} 在游戏花圃里培育出了图鉴尚未收录的异色子代？提交实测亲本与子代即可获 <b>+20 星辉</b> 拓荒奖励！</div>
      <div class="cb-grid-2">
        <div>
          <label class="cb-lbl" for="cbHybA">亲本花朵 A</label>
          <select id="cbHybA" class="cb-input">${optsHTML}</select>
        </div>
        <div>
          <label class="cb-lbl" for="cbHybB">亲本花朵 B</label>
          <select id="cbHybB" class="cb-input">${optsHTML}</select>
        </div>
      </div>
      <label class="cb-lbl" for="cbHybChild">种出的子代花朵</label>
      <select id="cbHybChild" class="cb-input">${optsHTML}</select>

      <div class="cb-grid-2">
        <div>
          <label class="cb-lbl" for="cbNick">旅人署名（选填）</label>
          <input id="cbNick" class="cb-input" type="text" maxlength="18" placeholder="如：谷地园艺师" value="${esc(contrib.nickname)}">
        </div>
        <div>
          <label class="cb-lbl" for="cbNote">栽种备注（选填）</label>
          <input id="cbNote" class="cb-input" type="text" maxlength="140" placeholder="如：棋盘格浇水第2天长出">
        </div>
      </div>

      <div class="cb-submit-row">
        <button type="button" class="cb-cancel" id="cbCancelBtn">取消</button>
        <button type="button" class="cb-submit" id="cbSubmitBtn">${gi('sparkle-fill', 14)}<span>提交新杂交配方 (+20星辉)</span></button>
      </div>`;

    $('#cbHybA').value = defA;
    $('#cbHybB').value = defB;
    const sameSp = flowers.find((f) => f['分组'] === hyb.data.byName.get(defA)?.['分组'] && f['名称'] !== defA && f['名称'] !== defB);
    if (sameSp) $('#cbHybChild').value = sameSp['名称'];

    $('#cbCancelBtn').onclick = closeContribModal;
    $('#cbSubmitBtn').onclick = (e) => {
      const pa = $('#cbHybA').value;
      const pb = $('#cbHybB').value;
      const child = $('#cbHybChild').value;
      if (!pa || !pb || !child) return;
      submitContribPayload({
        kind: 'hybrid_combo',
        category: 'plants',
        targetKey: child,
        targetTitle: child,
        fieldName: '杂交组合',
        oldValue: '',
        newValue: `${pa}+${pb}`,
        nickname: $('#cbNick').value.trim(),
        note: $('#cbNote').value.trim(),
      }, e.currentTarget);
    };
    showContribModal();
  }

  // 场景3：星海航图补充星屿特产或栖息生物
  async function openContribStarsea(isletId) {
    await Promise.all([ensureStarsea(), loadCat('plants'), loadCat('materials'), loadCat('creatures')]);
    const isl = ssIslet(isletId) || ss.data?.islets?.[0];
    if (!isl) return;

    let subKind = 'starsea_prod'; // 'starsea_prod' | 'starsea_creature'
    $('#cbModalTitle').innerHTML = `${gi('planet', 17)}<span>星屿探察协力 · #${esc(isl.id)} ${esc(isl.name)}</span>`;

    const renderSsForm = () => {
      const pool = subKind === 'starsea_creature'
        ? (cache.creatures || []).map((x) => x['名称'])
        : [...(cache.plants || []), ...(cache.materials || [])].map((x) => x['名称']);
      const dlHTML = pool.slice(0, 500).map((nm) => `<option value="${esc(nm)}"></option>`).join('');
      const existingList = (subKind === 'starsea_creature' ? isl.creatures : isl.prods).map((x) => x.name).join('、') || '暂无记录';

      $('#cbContent').innerHTML = `
        <div class="cb-field-pills">
          <button type="button" class="cb-fpill${subKind === 'starsea_prod' ? ' on' : ''} miss" data-sk="starsea_prod">${gi('planet', 14)}<span>补充岛屿采集特产</span><i>+20${gi('sparkle-fill', 10)}</i></button>
          <button type="button" class="cb-fpill${subKind === 'starsea_creature' ? ' on' : ''} miss" data-sk="starsea_creature">${gi('butterfly', 14)}<span>补充岛屿栖息生物</span><i>+20${gi('sparkle-fill', 10)}</i></button>
        </div>
        <div class="cb-cur-val">
          <span>#${esc(isl.id)} ${esc(isl.name)} 已收录${subKind === 'starsea_creature' ? '生物' : '特产'}：</span>
          <b>${esc(existingList)}</b>
        </div>
        <label class="cb-lbl" for="cbSsVal">输入在岛上新发现的${subKind === 'starsea_creature' ? '生物' : '特产'}名称（多个用顿号隔开）</label>
        <input id="cbSsVal" class="cb-input" list="cbSsDatalist" placeholder="${subKind === 'starsea_creature' ? '如：光明女神闪蝶、月光鱼' : '如：冰凌花、星纹矿'}" autocomplete="off">
        <datalist id="cbSsDatalist">${dlHTML}</datalist>

        <div class="cb-grid-2">
          <div>
            <label class="cb-lbl" for="cbNick">旅人署名（选填）</label>
            <input id="cbNick" class="cb-input" type="text" maxlength="18" placeholder="如：星海领航员" value="${esc(contrib.nickname)}">
          </div>
          <div>
            <label class="cb-lbl" for="cbNote">出没位置/时段备注（选填）</label>
            <input id="cbNote" class="cb-input" type="text" maxlength="140" placeholder="如：岛屿北侧瀑布旁夜晚刷新">
          </div>
        </div>

        <div class="cb-submit-row">
          <button type="button" class="cb-cancel" id="cbCancelBtn">取消</button>
          <button type="button" class="cb-submit" id="cbSubmitBtn">${gi('sparkle-fill', 14)}<span>提交星屿发现 (+20星辉)</span></button>
        </div>`;

      $('#cbContent').querySelectorAll('[data-sk]').forEach((b) => {
        b.onclick = () => { subKind = b.dataset.sk; renderSsForm(); };
      });
      $('#cbCancelBtn').onclick = closeContribModal;
      $('#cbSubmitBtn').onclick = (e) => {
        const nv = $('#cbSsVal').value.trim();
        if (!nv) { showToast('请先填写新发现的物产或生物名称'); $('#cbSsVal').focus(); return; }
        submitContribPayload({
          kind: subKind,
          category: 'starsea',
          targetKey: String(isl.id),
          targetTitle: `#${isl.id} ${isl.name}`,
          fieldName: subKind === 'starsea_creature' ? '生物' : '特产',
          oldValue: existingList,
          newValue: nv,
          nickname: $('#cbNick').value.trim(),
          note: $('#cbNote').value.trim(),
        }, e.currentTarget);
      };
    };

    renderSsForm();
    showContribModal();
  }

  // ==================== 站长极简交叉印证审核台 (#adminModal) ====================
  function getAdminToken() {
    try { return localStorage.getItem(ADMIN_TOK_KEY) || ''; } catch { return ''; }
  }
  function setAdminToken(tok) {
    try {
      if (tok) localStorage.setItem(ADMIN_TOK_KEY, tok);
      else localStorage.removeItem(ADMIN_TOK_KEY);
    } catch { /* ignore */ }
  }

  async function openAdminModal() {
    const pk = $('#adminModal');
    pk.hidden = false;
    pk.classList.remove('hp-closing');
    lockHybScroll();
    requestAnimationFrame(() => pk.classList.add('hp-in'));
    $('#admPanel').focus({ preventScroll: true });
    await renderAdminConsole();
  }

  function closeAdminModal() {
    const pk = $('#adminModal');
    if (pk.hidden) return;
    pk.classList.remove('hp-in');
    pk.classList.add('hp-closing');
    if (location.hash === '#admin') history.replaceState(null, '', location.pathname + location.search);
    setTimeout(() => {
      pk.hidden = true;
      pk.classList.remove('hp-closing');
      unlockHybScroll();
    }, modalCloseMs());
  }

  async function renderAdminConsole() {
    const box = $('#admContent');
    const tok = getAdminToken();
    if (!tok) {
      box.innerHTML = `
        <div class="adm-login">
          <p>请输入站长审核口令（Cloudflare 环境变量 <code>ADMIN_TOKEN</code> 或服务器 <code>data/.admin-token</code>）：</p>
          <div class="cb-nick-box">
            <input type="password" id="admTokInput" placeholder="输入 ADMIN_TOKEN 口令">
            <button type="button" id="admTokBtn">进入审核台</button>
          </div>
        </div>`;
      $('#admTokBtn').onclick = () => {
        const v = $('#admTokInput').value.trim();
        if (!v) return;
        setAdminToken(v);
        renderAdminConsole();
      };
      $('#admTokInput').onkeydown = (e) => { if (e.key === 'Enter') $('#admTokBtn').click(); };
      return;
    }

    box.innerHTML = '<div class="cb-empty">正在同步待审队列与交叉印证簇…</div>';
    try {
      const r = await fetch('/api/contrib/admin/list', {
        headers: { authorization: `Bearer ${tok}` },
        cache: 'no-store',
      });
      if (r.status === 401) {
        setAdminToken('');
        showToast('审核口令无效，请重新输入', 3200, 'warning');
        renderAdminConsole();
        return;
      }
      const j = await r.json();
      if (!j.ok) throw new Error(j.error || '加载失败');

      const clusters = j.clusters || [];
      const allPendingIds = clusters.flatMap((c) => c.ids);
      const catLabel = (k) => (k === 'starsea' ? '星海星屿' : catOf(k)?.name || k);

      const clusterHTML = clusters.length
        ? clusters.map((c, idx) => `
            <div class="adm-card${c.consensusCount >= 2 ? ' consensus' : ''}">
              <div class="adm-c-top">
                <div class="adm-c-tags">
                  ${c.consensusCount >= 2 ? `<span class="adm-badge hot">${gi('fire', 13)}<span>${c.consensusCount} 位旅人实测一致</span></span>` : ''}
                  <span class="adm-badge">${esc(catLabel(c.category))}</span>
                  <b>${esc(c.targetTitle)}</b>
                  <span class="adm-field">· ${esc(c.fieldName)}</span>
                  <span class="adm-pts">+${c.points}${gi('sparkle-fill', 11)}</span>
                </div>
                <div class="adm-c-acts">
                  <button type="button" class="adm-act ok" data-adm-idx="${idx}" data-adm-act="approve">${gi('check', 13)}<span>采纳上线</span></button>
                  <button type="button" class="adm-act no" data-adm-idx="${idx}" data-adm-act="reject">${gi('x', 13)}<span>驳回</span></button>
                </div>
              </div>
              <div class="adm-diff">
                <span class="old">${c.oldValue ? esc(c.oldValue) : '（原为空白缺项）'}</span>
                <i aria-hidden="true">→</i>
                <span class="new">${esc(c.newValue)}</span>
              </div>
              <div class="adm-meta">
                <span>投递旅人：${c.nicknames.map((n) => `<b>@${esc(n)}</b>`).join('、')}</span>
                ${c.notes.length ? `<span>实测备注：${esc(c.notes.join(' / '))}</span>` : ''}
              </div>
            </div>`).join('')
        : `<div class="cb-empty">${gi('confetti', 18)} 当前待审队列已全部清空！</div>`;

      const histHTML = (j.history || []).slice(0, 12).map((h) => `
        <div class="adm-hist-row">
          <span class="adm-st ${esc(h.status)}">${h.status === 'approved' ? '已上线' : h.status === 'archived' ? '已归档' : '已驳回'}</span>
          <span>[${esc(catLabel(h.category))}] <b>${esc(h.target_title)}</b> · ${esc(h.field_name)} → <i>${esc(h.new_value)}</i></span>
          <small>@${esc(h.nickname)}</small>
        </div>`).join('');

      box.innerHTML = `
        <div class="adm-bar">
          <div class="adm-kpis">
            <span>待审 <b>${j.stats.pending}</b></span>
            <span>线上热补丁 <b>${j.stats.approvedLive}</b></span>
            <span>已归档 <b>${j.stats.archived}</b></span>
            <span>协力旅人 <b>${j.stats.contributors}</b></span>
          </div>
          <div class="adm-bar-btns">
            ${allPendingIds.length ? `<button type="button" class="adm-act ok" id="admApproveAll">${gi('check', 13)}<span>批量全部通过 (${allPendingIds.length})</span></button>` : ''}
            <button type="button" class="adm-btn-lite" id="admRefresh">${gi('refresh', 13)}<span>刷新</span></button>
            <button type="button" class="adm-btn-lite" id="admLogout">退出</button>
          </div>
        </div>
        <div class="adm-list">${clusterHTML}</div>
        ${histHTML ? `<div class="cb-sec-head"><h4>最近审核记录</h4></div><div class="adm-hist">${histHTML}</div>` : ''}`;

      const doReview = async (ids, action) => {
        const res = await fetch('/api/contrib/admin/review', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${tok}`,
          },
          body: JSON.stringify({ ids, action }),
        });
        const rj = await res.json();
        if (rj.ok) {
          showToast(action === 'approve' ? `已采纳 ${rj.updated} 条记录，全网热补丁与星辉榜已即时生效！` : `已驳回 ${rj.updated} 条记录`, 3400, action === 'approve' ? 'confetti' : 'check-circle');
          await refreshContribBootstrap(true);
          await renderAdminConsole();
        }
      };

      $('#admRefresh').onclick = () => renderAdminConsole();
      $('#admLogout').onclick = () => { setAdminToken(''); renderAdminConsole(); };
      if ($('#admApproveAll')) {
        $('#admApproveAll').onclick = () => doReview(allPendingIds, 'approve');
      }
      box.querySelectorAll('[data-adm-idx]').forEach((btn) => {
        btn.onclick = () => {
          const cl = clusters[Number(btn.dataset.admIdx)];
          if (cl) doReview(cl.ids, btn.dataset.admAct);
        };
      });
    } catch (err) {
      box.innerHTML = `<div class="cb-empty">加载失败：${esc(err?.message || '未知错误')}</div>`;
    }
  }

  // ==================== 视图路由与导航同步 ====================
  let catScrollY = 0;
  function parkDetail() {
    if ($('#detail2').classList.contains('open')) closeSub();
    clearTimeout(closingTimer);
    $('#detail').classList.remove('open', 'closing');
    document.body.classList.remove('sheet-open', 'sub-open');
    $('#scrim').classList.remove('on');
  }

  function syncNavUI() {
    const v = state.view;
    $('#navRadar').setAttribute('aria-current', v === 'catalog' && state.navFocus === 'radar' ? 'page' : 'false');
    $('#navCatalog').setAttribute('aria-current', v === 'catalog' && state.navFocus === 'catalog' ? 'page' : 'false');
    $('#navHybrid').setAttribute('aria-current', v === 'hybrid' ? 'page' : 'false');
    $('#navStarsea').setAttribute('aria-current', v === 'starsea' ? 'page' : 'false');
    if ($('#navProfit')) $('#navProfit').setAttribute('aria-current', v === 'profit' ? 'page' : 'false');
    if ($('#navToolkit')) $('#navToolkit').setAttribute('aria-current', v === 'toolkit' ? 'page' : 'false');

    const activeDock = v === 'hybrid' ? 'hybrid' : v === 'starsea' ? 'starsea' : v === 'profit' ? 'profit' : v === 'toolkit' ? 'toolkit' : 'radar';
    document.querySelectorAll('#mobDock button').forEach((b) => {
      b.setAttribute('aria-current', b.dataset.dock === activeDock ? 'page' : 'false');
    });
  }

  function showView(view, opts = {}) {
    $('.wrap').dataset.view = view;
    document.body.dataset.view = view;

    if (state.view === view) {
      syncNavUI();
      if (view === 'hybrid' && Object.keys(opts).length) openHyb(opts);
      if (view === 'toolkit') window.GladeToolkit?.openToolkit?.(opts);
      if (view === 'profit') window.GladeProfit?.openProfit?.(opts);
      return;
    }
    if (state.view === 'catalog') { catScrollY = window.scrollY; parkDetail(); }
    else if (hp.target) closeHybPicker();
    if (ssOpenId) ssCloseDetail({ skipHash: true });

    state.view = view;
    const hybrid = view === 'hybrid';
    const starsea = view === 'starsea';
    const toolkit = view === 'toolkit';
    const profit = view === 'profit';
    $('#hybPage').hidden = !hybrid;
    $('#starseaPage').hidden = !starsea;
    if ($('#toolkitPage')) $('#toolkitPage').hidden = !toolkit;
    if ($('#profitPage')) $('#profitPage').hidden = !profit;
    syncNavUI();

    if (hybrid) {
      if (!location.hash.startsWith('#hybrid')) location.hash = 'hybrid';
      openHyb(opts);
      window.scrollTo(0, 0);
    } else if (starsea) {
      if (location.hash !== '#starsea' && !location.hash.startsWith('#starsea/')) location.hash = 'starsea';
      ensureStarsea().then(() => { renderStarsea(); window.scrollTo(0, 0); });
    } else if (toolkit) {
      const sub = opts.tab || '';
      const targetHash = sub ? `#toolkit/${sub}` : '#toolkit';
      if (!location.hash.startsWith('#toolkit') || (sub && location.hash !== targetHash)) location.hash = targetHash.slice(1);
      window.GladeToolkit?.openToolkit?.(opts);
      window.scrollTo(0, 0);
    } else if (profit) {
      const sub = opts.tab || '';
      const qPart = opts.mat ? `?q=${encodeURIComponent(opts.mat)}` : '';
      const targetHash = sub ? `#profit/${sub}${qPart}` : '#profit';
      if (!location.hash.startsWith('#profit') || (sub && location.hash !== targetHash)) location.hash = targetHash.slice(1);
      window.GladeProfit?.openProfit?.(opts);
      window.scrollTo(0, 0);
    } else {
      if (location.hash && !opts.keepHash && !location.hash.startsWith('#item/')) {
        history.replaceState(null, '', location.pathname + location.search);
      }
      renderAll().then(() => window.scrollTo(0, opts.scrollTop ? 0 : catScrollY));
    }
  }

  const gotoHybrid = (opts) => { showView('hybrid', opts); };

  async function openItemDeepLink(catKey, itemName) {
    if (!CATS.some((c) => c.key === catKey) || !itemName) return;
    state.cat = catKey;
    state.q = '';
    state.rarity = 0;
    state.type = '';
    state.onlyCollected = false;
    state.onlyEvent = false;
    $('#q').value = '';
    $('#clear').hidden = true;
    $('#onlyCollectedBtn')?.setAttribute('aria-pressed', 'false');
    $('#onlyEventBtn')?.setAttribute('aria-pressed', 'false');
    syncTabs();
    showView('catalog', { keepHash: true });
    const items = await loadCat(catKey);
    const hit = items.find((x) => x['名称'] === itemName || String(x.id) === itemName || String(x['编号']) === itemName);
    if (!hit) {
      showToast(`未找到词条「${itemName}」`);
      return;
    }
    const sorted = sortItems(items.map((it) => ({ ...it, _cat: catKey })));
    const idx = sorted.findIndex((x) => x['名称'] === hit['名称']);
    if (idx >= state.shown) {
      state.shown = Math.min(sorted.length, idx + 24);
    }
    await renderAll();
    const fullItem = { ...hit, _cat: catKey };
    select(fullItem);
    requestAnimationFrame(() => {
      const cardEl = [...document.querySelectorAll('#list .ic')].find((n) => n.querySelector('h3')?.textContent === hit['名称']);
      if (cardEl) cardEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  const parseHash = () => {
    const h = location.hash || '';
    if (h === '#starsea' || h.startsWith('#starsea/')) {
      let id = '';
      try { id = decodeURIComponent(h.slice('#starsea/'.length)); } catch { id = ''; }
      return { view: 'starsea', id };
    }
    if (h === '#hybrid' || h.startsWith('#hybrid?')) {
      const qStr = h.includes('?') ? h.slice(h.indexOf('?') + 1) : '';
      const sp = new URLSearchParams(qStr);
      const hybOpts = {};
      if (sp.get('mode') === 'crop' || sp.get('crop')) {
        hybOpts.tab = 'crop';
        if (sp.get('crop')) hybOpts.crop = sp.get('crop');
        if (sp.get('sub')) hybOpts.sub = sp.get('sub');
        if (sp.get('mp')) hybOpts.mp = sp.get('mp');
      } else {
        if (sp.get('a')) hybOpts.a = sp.get('a');
        if (sp.get('b')) hybOpts.b = sp.get('b');
        if (sp.get('p')) hybOpts.preset = sp.get('p');
        if (sp.get('src')) { hybOpts.tab = 'src'; hybOpts.src = sp.get('src'); }
        else if (hybOpts.a || hybOpts.b) hybOpts.tab = 'pair';
      }
      return { view: 'hybrid', hybOpts };
    }
    if (h === '#toolkit' || h.startsWith('#toolkit/')) {
      let tab = '';
      try { tab = decodeURIComponent(h.slice('#toolkit/'.length)); } catch { tab = ''; }
      return { view: 'toolkit', tkOpts: tab ? { tab } : {} };
    }
    if (h === '#profit' || h.startsWith('#profit/') || h.startsWith('#profit?')) {
      const body = h.startsWith('#profit/') ? h.slice('#profit/'.length) : '';
      const qIdx = h.indexOf('?');
      const sp = qIdx >= 0 ? new URLSearchParams(h.slice(qIdx + 1)) : new URLSearchParams();
      const tabPart = body.includes('?') ? body.slice(0, body.indexOf('?')) : body;
      const pfOpts = {};
      if (tabPart) pfOpts.tab = decodeURIComponent(tabPart);
      if (sp.get('q') || sp.get('mat')) pfOpts.mat = sp.get('q') || sp.get('mat');
      return { view: 'profit', pfOpts };
    }
    if (h.startsWith('#item/')) {
      const rest = h.slice('#item/'.length);
      const slash = rest.indexOf('/');
      if (slash > 0) {
        let cat = rest.slice(0, slash);
        let name = rest.slice(slash + 1);
        try { cat = decodeURIComponent(cat); name = decodeURIComponent(name); } catch { /* ignore */ }
        return { view: 'catalog', itemCat: cat, itemName: name };
      }
    }
    return { view: 'catalog', id: '' };
  };

  window.addEventListener('hashchange', () => {
    if (location.hash === '#admin') { openAdminModal(); return; }
    const parsed = parseHash();
    if (parsed.itemCat && parsed.itemName) {
      openItemDeepLink(parsed.itemCat, parsed.itemName);
      return;
    }
    if (parsed.view === 'hybrid') {
      showView('hybrid', parsed.hybOpts || {});
      return;
    }
    if (parsed.view === 'toolkit') {
      showView('toolkit', parsed.tkOpts || {});
      return;
    }
    if (parsed.view === 'profit') {
      showView('profit', parsed.pfOpts || {});
      return;
    }
    if (parsed.view !== state.view) showView(parsed.view);
    if (parsed.view === 'starsea' && parsed.id) ensureStarsea().then(() => ssOpenDetail(parsed.id));
  });

  // ==================== 事件绑定 ====================
  colLoad();
  loadContribProfile();
  applyResolvedTheme();
  ssLoad();
  syncPassportBadge();
  syncContribRankBadge();

  $('#navRadar').onclick = () => {
    state.navFocus = 'radar';
    state.q = ''; $('#q').value = ''; $('#clear').hidden = true;
    showView('catalog', { scrollTop: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  $('#navCatalog').onclick = () => {
    state.navFocus = 'catalog';
    showView('catalog');
    setTimeout(() => $('#catCardsWrap')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40);
  };
  $('#navHybrid').onclick = () => showView('hybrid');
  $('#navStarsea').onclick = () => showView('starsea');
  if ($('#navProfit')) $('#navProfit').onclick = () => showView('profit');
  if ($('#navToolkit')) $('#navToolkit').onclick = () => showView('toolkit');

  // 移动端底部胶囊 Dock
  $('#mobDock').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-dock]');
    if (!btn) return;
    const d = btn.dataset.dock;
    if (d === 'passport') { openPassport(); return; }
    if (d === 'hybrid') { showView('hybrid'); return; }
    if (d === 'starsea') { showView('starsea'); return; }
    if (d === 'profit') { showView('profit'); return; }
    if (d === 'toolkit') { showView('toolkit'); return; }
    if (d === 'catalog') {
      state.navFocus = 'catalog';
      showView('catalog');
      setTimeout(() => $('#catCardsWrap')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40);
      return;
    }
    state.navFocus = 'radar';
    showView('catalog', { scrollTop: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // 星历环境模拟下拉
  $('#envPill').onclick = (e) => {
    e.stopPropagation();
    const m = $('#envMenu');
    m.hidden = !m.hidden;
    $('#envPill').setAttribute('aria-expanded', String(!m.hidden));
  };
  document.addEventListener('click', (e) => {
    const m = $('#envMenu');
    if (!m.hidden && !e.target.closest('.env-wrap')) {
      m.hidden = true;
      $('#envPill').setAttribute('aria-expanded', 'false');
    }
  });
  $('#envTimeChips').addEventListener('click', (e) => {
    const b = e.target.closest('[data-time]');
    if (!b) return;
    state.simTime = b.dataset.time;
    state.radarMode = 'now';
    document.querySelectorAll('#radarModes button').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.rm === 'now')));
    document.querySelectorAll('#envTimeChips button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    renderRadar();
  });
  $('#envWeatherChips').addEventListener('click', (e) => {
    const b = e.target.closest('[data-wth]');
    if (!b) return;
    state.simWeather = b.dataset.wth;
    state.radarMode = 'now';
    document.querySelectorAll('#radarModes button').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.rm === 'now')));
    document.querySelectorAll('#envWeatherChips button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    renderRadar();
  });
  $('#envThemeChips').addEventListener('click', (e) => {
    const b = e.target.closest('[data-theme-pick]');
    if (b) setTheme(b.dataset.themePick);
  });

  // 雷达快捷筛选与已收录筛选
  $('#radarModes').addEventListener('click', (e) => {
    const b = e.target.closest('[data-rm]');
    if (!b) return;
    state.radarMode = b.dataset.rm;
    document.querySelectorAll('#radarModes button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    renderRadar();
  });
  if ($('#onlyEventBtn')) {
    $('#onlyEventBtn').onclick = () => {
      state.onlyEvent = !state.onlyEvent;
      $('#onlyEventBtn').setAttribute('aria-pressed', String(state.onlyEvent));
      state.shown = window.matchMedia('(max-width:720px)').matches ? 24 : 36;
      renderAll();
    };
  }
  $('#onlyCollectedBtn').onclick = () => {
    state.onlyCollected = !state.onlyCollected;
    $('#onlyCollectedBtn').setAttribute('aria-pressed', String(state.onlyCollected));
    renderAll();
  };

  // 护照、协力投递与站长审核弹窗
  $('#passportBtn').onclick = () => openPassport();
  $('#ppClose').onclick = closePassport;
  $('#ppMask').onclick = closePassport;
  $('#ppTabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-pp-tab]');
    if (!b) return;
    contrib.ppTab = b.dataset.ppTab;
    renderPassportContent();
  });
  if ($('#footHonorBtn')) $('#footHonorBtn').onclick = () => openPassport('honor');

  $('#cbClose').onclick = closeContribModal;
  $('#cbMask').onclick = closeContribModal;
  $('#admClose').onclick = closeAdminModal;
  $('#admMask').onclick = closeAdminModal;

  // 花圃沙盘交互
  $('#hybTabPair').onclick = () => setHybTab('pair');
  $('#hybTabSrc').onclick = () => setHybTab('src');
  if ($('#hybTabCrop')) $('#hybTabCrop').onclick = () => setHybTab('crop');
  $('#hybA').onchange = (e) => { hyb.a = e.target.value; renderIsoBoard(); renderHybResult(); refreshHybTriggers(); renderHybLineage(); };
  $('#hybB').onchange = (e) => { hyb.b = e.target.value; renderIsoBoard(); renderHybResult(); refreshHybTriggers(); renderHybLineage(); };
  $('#hybSrc').onchange = () => { renderHybSrc(); refreshHybTriggers(); };
  for (const [k, t] of Object.entries(HP_TARGETS)) {
    $(t.btn).onclick = () => { if (hp.target === k && !hpClosing) closeHybPicker(); else openHybPicker(k); };
  }
  $('#isoBrushes').addEventListener('click', (e) => {
    const b = e.target.closest('[data-brush]');
    if (!b) return;
    hyb.brush = b.dataset.brush;
    document.querySelectorAll('#isoBrushes button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  });
  $('#isoPresets').addEventListener('click', (e) => {
    const b = e.target.closest('[data-preset]');
    if (b) applyIsoPreset(b.dataset.preset);
  });

  $('#hybPickerClose').onclick = closeHybPicker;
  $('#hybMask').onclick = closeHybPicker;
  $('#hybSearch').addEventListener('input', (e) => { hp.q = e.target.value; renderHybGrid(); });
  $('#hybGroups').addEventListener('click', (e) => {
    const chip = e.target.closest('.hp-chip');
    if (!chip) return;
    hp.group = chip.dataset.g === '全部' ? '' : chip.dataset.g;
    renderHybGroups(); renderHybGrid();
  });
  $('#hybGrid').addEventListener('click', (e) => {
    const cell = e.target.closest('.hp-cell');
    if (cell) pickHyb(cell.dataset.n);
  });

  // 星海航图交互
  $('#ssModes').addEventListener('click', (e) => {
    const b = e.target.closest('[data-ssm]');
    if (!b) return;
    ss.mode = b.dataset.ssm;
    if (ss.mode === 'galaxy') ss.region = '';
    else if (!ss.region) ss.region = '禾夏H83区';
    renderStarsea();
  });
  $('#ssRouteClear').onclick = () => { ss.route = []; renderSsAtlas(); };
  $('#ssRegions').addEventListener('click', (e) => {
    const chip = e.target.closest('.ss-chip');
    if (!chip) return;
    ss.region = chip.dataset.r;
    if (ss.region && ss.mode === 'galaxy') ss.mode = 'sector';
    if (!ss.region) ss.mode = 'galaxy';
    const firstInReg = ss.data.islets.find((x) => !ss.region || x.region === ss.region);
    if (firstInReg) ss.activeId = firstInReg.id;
    renderStarsea();
  });
  $('#ssQ').addEventListener('input', (e) => {
    ss.q = e.target.value;
    if (ss.q.trim() && ss.mode === 'galaxy') {
      const hit = ss.data.islets.find((it) => it._s.includes(ss.q.trim().toLowerCase()));
      if (hit && ss.data.regions.includes(hit.region)) {
        ss.region = hit.region;
        ss.mode = 'sector';
        ss.activeId = hit.id;
      }
    }
    renderStarsea();
  });
  $('#ssJournal').addEventListener('click', (e) => {
    const cb = e.target.closest('[data-ss-contrib]');
    if (cb) { openContribStarsea(cb.dataset.ssContrib); return; }
    const itemBtn = e.target.closest('.ss-j-item');
    if (itemBtn && ss.activeId) { ssToggleCollected(ss.activeId, itemBtn.dataset.jn, itemBtn); return; }
    const starBtn = e.target.closest('[data-ss-star]');
    if (starBtn) { ssToggleStar(starBtn.dataset.ssStar); return; }
    const creBtn = e.target.closest('[data-jcre]');
    if (creBtn) {
      loadCat('creatures').then((arr) => {
        const hit = arr.find((x) => x['名称'] === creBtn.dataset.jcre);
        if (hit) select({ ...hit, _cat: 'creatures' });
      });
    }
  });
  $('#ssBody').addEventListener('click', (e) => {
    if (!ssOpenId) return;
    const cb = e.target.closest('[data-ss-contrib]');
    if (cb) { openContribStarsea(cb.dataset.ssContrib); return; }
    const row = e.target.closest('.ss-prod');
    if (row) { ssToggleCollected(ssOpenId, row.dataset.n, row); return; }
    const fav = e.target.closest('[data-ss-star]');
    if (fav) { ssToggleStar(fav.dataset.ssStar); return; }
    const cre = e.target.closest('[data-mcre]');
    if (cre) {
      const nm = cre.dataset.mcre;
      ssCloseDetail();
      loadCat('creatures').then((arr) => {
        const hit = arr.find((x) => x['名称'] === nm);
        if (hit) select({ ...hit, _cat: 'creatures' });
      });
    }
  });
  $('#ssClose').onclick = () => ssCloseDetail();
  $('#ssMask').onclick = () => ssCloseDetail();

  const ssAtlasAct = (t) => {
    const gal = t.closest('[data-gal-reg]');
    if (gal) {
      ss.region = gal.dataset.galReg;
      ss.mode = 'sector';
      const first = ss.data.islets.find((x) => x.region === ss.region);
      if (first) ss.activeId = first.id;
      renderStarsea();
      return true;
    }
    const pt = t.closest('[data-ss-pt]');
    if (pt) { ssFocusIslet(pt.dataset.ssPt, true); return true; }
    const gate = t.closest('[data-ss-gate]');
    if (gate) {
      if (ss.data.regions.includes(gate.dataset.ssGate)) {
        ss.region = gate.dataset.ssGate;
        const first = ss.data.islets.find((x) => x.region === ss.region);
        if (first) ss.activeId = first.id;
        renderStarsea();
      }
      return true;
    }
    const enc = t.closest('[data-ss-enc]');
    if (enc) { ssFocusIslet(enc.dataset.ssEnc, false); return true; }
    return false;
  };
  $('#ssAtlas').addEventListener('click', (e) => { ssAtlasAct(e.target); });
  $('#ssAtlas').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { if (ssAtlasAct(e.target)) e.preventDefault(); }
  });

  // 搜索栏与快捷键 (支持 ⌘K / Ctrl+K / /)
  let searchTimer = null;
  $('#q').addEventListener('input', (e) => {
    const val = e.target.value.trim();
    $('#clear').hidden = !val;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      if (val && state.view !== 'catalog') showView('catalog');
      state.q = val;
      state.shown = window.matchMedia('(max-width:720px)').matches ? 24 : 36;
      renderAll();
    }, 130);
  });
  $('#clear').onclick = () => {
    $('#q').value = '';
    $('#clear').hidden = true;
    state.q = '';
    renderAll();
    $('#q').focus();
  };
  $('#brand').onclick = () => {
    state.q = '';
    $('#q').value = '';
    $('#clear').hidden = true;
    state.navFocus = 'radar';
    showView('catalog', { scrollTop: true });
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  document.addEventListener('keydown', (e) => {
    const isCmdK = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k';
    const isSlash = e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName || '');
    if (isCmdK || isSlash) {
      e.preventDefault();
      const targetInput = state.view === 'starsea' ? $('#ssQ') : $('#q');
      targetInput.focus();
      targetInput.select();
      return;
    }
    if (e.key === 'Escape') {
      if ($('#posterModal') && !$('#posterModal').hidden) { window.GladeToolkit?.closePosterModal?.(); return; }
      if (!$('#adminModal').hidden) { closeAdminModal(); return; }
      if (!$('#contribModal').hidden) { closeContribModal(); return; }
      if (!$('#passportModal').hidden) { closePassport(); return; }
      if (!$('#envMenu').hidden) { $('#envMenu').hidden = true; return; }
      if (ssOpenId) { ssCloseDetail(); return; }
      if (hp.target) { closeHybPicker(); return; }
      if ($('#detail2').classList.contains('open')) closeSub();
      else if ($('#detail').classList.contains('open')) closeDetail();
    }
  });

  $('#scrim').addEventListener('click', closeDetail);

  function syncTopH() {
    const h = $('.top')?.offsetHeight || 74;
    document.documentElement.style.setProperty('--top-h', h + 'px');
  }
  window.addEventListener('resize', syncTopH);

  // 断点切换时重绘自适应星图 SVG
  const mqSmall = window.matchMedia('(max-width:720px)');
  if (mqSmall.addEventListener) {
    mqSmall.addEventListener('change', () => {
      if (state.view === 'starsea' && ss.data) renderSsAtlas();
    });
  }

  // 滚动联动：在首页向下滑入分类与标本列表时，自动同步顶栏与移动端底栏高亮（此刻谷地 ↔ 博物图鉴）
  let scrollSpyTicking = false;
  window.addEventListener('scroll', () => {
    if (scrollSpyTicking || state.view !== 'catalog') return;
    scrollSpyTicking = true;
    requestAnimationFrame(() => {
      scrollSpyTicking = false;
      if (state.view !== 'catalog') return;
      const wrapEl = $('#catCardsWrap');
      if (!wrapEl) return;
      const topH = ($('.top')?.offsetHeight || 68) + 44;
      const nextFocus = (state.q || wrapEl.getBoundingClientRect().top <= topH) ? 'catalog' : 'radar';
      if (nextFocus !== state.navFocus) {
        state.navFocus = nextFocus;
        syncNavUI();
      }
    });
  }, { passive: true });

  setInterval(updateEnvPill, 30000);

  // 暴露核心桥接句柄供 toolkit.js 无缝协同调用
  window.GladeApp = {
    CATS,
    RARITY,
    state,
    cache,
    colSet,
    eco,
    hyb,
    ss,
    ssMaps,
    $,
    el,
    esc,
    num,
    catOf,
    rarOf,
    starsOf,
    icon,
    gi,
    giStars,
    giArt,
    giRank,
    itemKey,
    isCollected,
    toggleCollected,
    loadCat,
    ensureAll,
    ensureStarsea,
    ensureSsMaps,
    buildEcoIndex,
    currentTimeInfo,
    showToast,
    showView,
    select,
    renderAll,
    renderRadar,
    renderDetail,
    renderStarsea,
    openItemDeepLink,
    hybIndex,
    lockHybScroll,
    unlockHybScroll,
  };

  // ==================== 启动初始化 ====================
  (async () => {
    await Promise.all([loadIndex(), loadEvents(), refreshContribBootstrap(false)]);
    buildTabs();
    renderRadar();
    await renderAll();
    syncTopH();

    if (window.GladeToolkit?.init) {
      window.GladeToolkit.init();
    }
    if (window.GladeProfit?.init) {
      window.GladeProfit.init();
    }

    // 空闲时后台预热生态链路反向索引，确保点击任何标本即刻展示产地星屿与配方关联
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 450));
    idle(() => {
      buildEcoIndex().then(() => {
        if (state.cat === 'habitats' && state.view === 'catalog') renderAll();
        window.GladeToolkit?.onDataWarmed?.();
        window.GladeProfit?.ensureProfitIndex?.();
      });
    });

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch(() => {});
      });
    }

    if (location.hash === '#admin') {
      openAdminModal();
      return;
    }
    const parsed = parseHash();
    if (parsed.itemCat && parsed.itemName) {
      await openItemDeepLink(parsed.itemCat, parsed.itemName);
      return;
    }
    if (parsed.view === 'hybrid') {
      showView('hybrid', parsed.hybOpts || {});
      return;
    }
    if (parsed.view === 'toolkit') {
      showView('toolkit', parsed.tkOpts || {});
      return;
    }
    if (parsed.view === 'profit') {
      showView('profit', parsed.pfOpts || {});
      return;
    }
    if (parsed.view !== 'catalog') showView(parsed.view);
    if (parsed.view === 'starsea' && parsed.id) ensureStarsea().then(() => ssOpenDetail(parsed.id));
  })();
})();
