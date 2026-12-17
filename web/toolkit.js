/**
 * 《谷地档案 · GLADE INDEX》随身工坊 & 绘本海报分享系统 (toolkit.js)
 * 包含：
 * - 基建 3：词条 / 花圃配种 URL 直达深链 + 2x Retina 双主题绘本手账分享海报（含原生 ISO 可扫二维码）
 * - 新功能 1：造景 / 烹饪「备料购物车」+ 星海自动采集航线规划 (glade.cart.v1)
 * - 新功能 2：谷地致富 & 料理溢价精算器（作物日均&果王榜 / 料理回体性价比&增益榜 / 高价鱼虫实时狩猎榜）
 * - 新功能 3：34 座小栖地「差几件凑齐」智能配装 & 家具主题套组收集进度画廊
 * - 新功能 4：每日待办手账（12 友邻每日送礼打卡跨日重置 + 稀有鱼虫盯盘雷达置顶联动）
 */
(() => {
  'use strict';

  const CART_KEY = 'glade.cart.v1';
  const DAILY_KEY = 'glade.daily.v1';
  const WATCH_KEY = 'glade.watch.v1';

  const gi = (name, size = 15, cls = '') => window.GladeIcons?.svg(name, size, cls) || '';
  const giStars = (filled, max = 5, size = 11) => window.GladeIcons?.starsHTML(filled, max, size) || '';
  const giArt = (name, size = 64, cls = '') => window.GladeIcons?.art(name, size, cls) || '';

  const tk = {
    inited: false,
    tab: 'daily', // 'daily' | 'cart' | 'calc' | 'habitat'
    cart: {
      items: [], // [{ cat: 'furniture'|'foods', name: string, qty: number }]
      checkedMats: {}, // { [matName]: true }
      q: '',
    },
    daily: {
      date: '',
      gifted: {}, // { [neighborName]: true }
      streak: 0,
      lastFullDate: '',
    },
    watch: new Set(), // creature names
    calc: {
      mode: 'crop', // 'crop' | 'food' | 'hunt'
      cropFruit: '普通',
      cropType: '',
      cropSort: 'daily',
      foodBuffOnly: false,
      foodTool: '',
      foodSort: 'eff',
      huntFilter: 'all', // 'all' | 'now' | 'weather' | 'night'
      huntLoc: '',
    },
    hab: {
      sub: 'habitats', // 'habitats' | 'sets'
      filter: 'all', // 'all' | 'ready' | 'near' | 'craft'
      setFilter: 'all', // 'all' | 'partial' | 'done' | 'craft'
      setQ: '',
      focusSet: '',
      openSets: new Set(),
    },
    poster: {
      skin: 'star', // 'star' | 'paper'
      payload: null, // { kind: 'item', item } | { kind: 'hybrid' }
      dataUrl: '',
      blob: null,
      title: '',
      shareUrl: '',
    },
  };

  const app = () => window.GladeApp;
  const localDateStr = (d = new Date()) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };
  const yesterdayStr = () => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return localDateStr(d);
  };

  // ==================== 本地持久化存档读写 ====================
  function loadStorage() {
    // 1. 购物车
    try {
      const raw = JSON.parse(localStorage.getItem(CART_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        if (Array.isArray(raw.items)) {
          tk.cart.items = raw.items
            .filter((x) => x && (x.cat === 'furniture' || x.cat === 'foods') && typeof x.name === 'string' && x.qty > 0)
            .map((x) => ({ cat: x.cat, name: x.name, qty: Math.min(999, Math.max(1, Math.round(x.qty))) }));
        }
        if (raw.checkedMats && typeof raw.checkedMats === 'object') {
          tk.cart.checkedMats = { ...raw.checkedMats };
        }
      }
    } catch { /* ignore */ }

    // 2. 每日打卡（跨日自动重置今日送礼状态，保留连续打卡天数）
    const today = localDateStr();
    try {
      const raw = JSON.parse(localStorage.getItem(DAILY_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        tk.daily.streak = Number(raw.streak) || 0;
        tk.daily.lastFullDate = String(raw.lastFullDate || '');
        if (raw.date === today && raw.gifted && typeof raw.gifted === 'object') {
          tk.daily.date = today;
          tk.daily.gifted = { ...raw.gifted };
        } else {
          tk.daily.date = today;
          tk.daily.gifted = {};
          if (tk.daily.lastFullDate && tk.daily.lastFullDate !== today && tk.daily.lastFullDate !== yesterdayStr()) {
            tk.daily.streak = 0;
          }
        }
      } else {
        tk.daily.date = today;
      }
    } catch {
      tk.daily.date = today;
    }

    // 3. 稀有鱼虫盯盘
    try {
      const arr = JSON.parse(localStorage.getItem(WATCH_KEY) || '[]');
      if (Array.isArray(arr)) arr.forEach((n) => { if (typeof n === 'string' && n.trim()) tk.watch.add(n.trim()); });
    } catch { /* ignore */ }
  }

  function saveCart() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify({ items: tk.cart.items, checkedMats: tk.cart.checkedMats }));
    } catch { /* ignore */ }
    syncBadges();
  }

  function saveDaily() {
    const today = localDateStr();
    tk.daily.date = today;
    try {
      localStorage.setItem(DAILY_KEY, JSON.stringify({
        date: tk.daily.date,
        gifted: tk.daily.gifted,
        streak: tk.daily.streak,
        lastFullDate: tk.daily.lastFullDate,
      }));
    } catch { /* ignore */ }
    syncBadges();
  }

  function saveWatch() {
    try {
      localStorage.setItem(WATCH_KEY, JSON.stringify([...tk.watch]));
    } catch { /* ignore */ }
    syncBadges();
  }

  // ==================== 配方拆解、所有权索引与小栖地核验核心 ====================
  function parseRecipeList(rawStr) {
    if (!rawStr) return [];
    return String(rawStr)
      .split(/[、,，;；]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((part) => {
        const m = /^(.+?)[*×x]\s*(\d+)?$/i.exec(part);
        const name = (m ? m[1] : part).trim();
        const qty = m && m[2] ? Math.max(1, parseInt(m[2], 10) || 1) : 1;
        return { name, qty };
      })
      .filter((x) => x.name);
  }

  function buildOwnedNameSet() {
    const A = app();
    const owned = new Set();
    if (!A) return owned;
    for (const key of A.colSet) {
      const idx = key.indexOf(':');
      if (idx > 0) {
        const cat = key.slice(0, idx);
        const idOrName = key.slice(idx + 1);
        owned.add(idOrName);
        const list = A.cache[cat];
        if (list) {
          const hit = list.find((x) => String(x.id ?? x['编号'] ?? x['名称']) === idOrName);
          if (hit && hit['名称']) owned.add(hit['名称']);
        }
      }
    }
    return owned;
  }

  function findItemAcrossAll(name) {
    const A = app();
    if (!A || !name) return null;
    for (const c of A.CATS) {
      const arr = A.cache[c.key] || [];
      const hit = arr.find((x) => x['名称'] === name);
      if (hit) return { ...hit, _cat: c.key };
    }
    return null;
  }

  function findCraftableMatch(matches) {
    const A = app();
    if (!A || !Array.isArray(matches)) return null;
    const furn = A.cache.furniture || [];
    const foods = A.cache.foods || [];
    for (const m of matches) {
      const fHit = furn.find((x) => x['名称'] === m.name && x['制作材料']);
      if (fHit) return { cat: 'furniture', item: fHit, qty: 1 };
      const dHit = foods.find((x) => x['名称'] === m.name && x['食材配方']);
      if (dHit) return { cat: 'foods', item: dHit, qty: 1 };
    }
    return null;
  }

  function evaluateHabitat(hab, ownedSetOpt) {
    const reqs = Array.isArray(hab?.requirements) ? hab.requirements : [];
    const owned = ownedSetOpt || buildOwnedNameSet();
    let metCount = 0;
    const details = [];
    const missingCraftables = [];

    for (const r of reqs) {
      const matches = Array.isArray(r.matches) ? r.matches : [];
      const qty = Math.max(1, Number(r.quantity) || 1);
      const ownedMatches = matches.filter((m) => owned.has(m.name));
      const met = ownedMatches.length > 0;
      if (met) metCount++;
      let craft = null;
      if (!met) {
        const found = findCraftableMatch(matches);
        if (found) {
          craft = { cat: found.cat, name: found.item['名称'], qty };
          missingCraftables.push(craft);
        }
      }
      details.push({
        label: r.label,
        qty,
        met,
        ownedMatches,
        totalCandidates: matches.length,
        craft,
        req: r,
      });
    }
    const total = reqs.length;
    const missingCount = Math.max(0, total - metCount);
    return {
      total,
      metCount,
      missingCount,
      ready: total > 0 && missingCount === 0,
      details,
      missingCraftables,
    };
  }

  function isCreatureActiveNow(c, infoOpt) {
    const A = app();
    if (!A || !c) return false;
    const info = infoOpt || A.currentTimeInfo();
    const p = info.activePeriod;
    const w = A.state.simWeather;
    const tOk = c['出没时间'] === p || c['出没时间'] === '全天';
    const wOk = w === '任意天气'
      ? c['活跃天气'] === '任意天气'
      : (c['活跃天气'] === w || c['活跃天气'] === '任意天气');
    return tOk && wOk;
  }

  // ==================== 顶栏 / 底栏 / 工坊 Tab 徽章实时同步 ====================
  function syncBadges() {
    const A = app();
    if (!A) return;
    const cartCount = tk.cart.items.reduce((s, x) => s + x.qty, 0);
    const cartTypes = tk.cart.items.length;

    const navB = A.$('#navCartBadge');
    const mobB = A.$('#mobCartBadge');
    const tabCartB = A.$('#tkCartTabBadge');
    if (navB) { navB.hidden = cartTypes === 0; navB.textContent = String(cartTypes); }
    if (mobB) { mobB.hidden = cartTypes === 0; mobB.textContent = String(cartTypes > 99 ? '99+' : cartCount); }
    if (tabCartB) { tabCartB.hidden = cartTypes === 0; tabCartB.textContent = String(cartTypes); }

    // 每日待办角标：活跃盯盘生物数 或 今日待送礼数
    const tabDailyB = A.$('#tkDailyBadge');
    if (tabDailyB) {
      const giftedCount = Object.keys(tk.daily.gifted).filter((k) => tk.daily.gifted[k]).length;
      const creatures = A.cache.creatures || [];
      const activeWatched = creatures.filter((c) => tk.watch.has(c['名称']) && isCreatureActiveNow(c)).length;
      if (activeWatched > 0) {
        tabDailyB.hidden = false;
        tabDailyB.innerHTML = `${gi('bell-ringing', 11)} ${activeWatched}`;
      } else if (giftedCount > 0 && giftedCount < 12) {
        tabDailyB.hidden = false;
        tabDailyB.textContent = `${giftedCount}/12`;
      } else {
        tabDailyB.hidden = true;
      }
    }

    // 栖地可摆数角标
    const tabHabB = A.$('#tkHabBadge');
    if (tabHabB && A.cache.habitats && A.cache.furniture) {
      const owned = buildOwnedNameSet();
      const readyN = A.cache.habitats.filter((h) => evaluateHabitat(h, owned).ready).length;
      tabHabB.hidden = readyN === 0;
      tabHabB.textContent = `齐${readyN}`;
    }
  }

  // ==================== 购物车操作 ====================
  function cartQtyOf(cat, name) {
    return tk.cart.items.find((x) => x.cat === cat && x.name === name)?.qty || 0;
  }

  function addToCart(cat, name, delta = 1, silent = false) {
    const A = app();
    if (!cat || !name) return;
    const hit = tk.cart.items.find((x) => x.cat === cat && x.name === name);
    if (hit) {
      hit.qty = Math.min(999, Math.max(0, hit.qty + delta));
      if (hit.qty <= 0) tk.cart.items = tk.cart.items.filter((x) => x !== hit);
    } else if (delta > 0) {
      tk.cart.items.push({ cat, name, qty: Math.min(999, delta) });
    }
    saveCart();
    if (!silent && A) {
      const q = cartQtyOf(cat, name);
      A.showToast(q > 0 ? `已加入备料车：${name} ×${q}` : `已从备料车移除「${name}」`, 3000, 'basket');
    }
    if (A && A.state.view === 'toolkit' && tk.tab === 'cart') renderToolkitBody();
  }

  function setCartQty(cat, name, qty) {
    const n = Math.round(Number(qty) || 0);
    if (n <= 0) {
      tk.cart.items = tk.cart.items.filter((x) => !(x.cat === cat && x.name === name));
    } else {
      const hit = tk.cart.items.find((x) => x.cat === cat && x.name === name);
      if (hit) hit.qty = Math.min(999, n);
      else tk.cart.items.push({ cat, name, qty: Math.min(999, n) });
    }
    saveCart();
  }

  // ==================== 联动详情卡与列表卡片的快捷入口 ====================
  function habitatCardBadgeHTML(hab) {
    const A = app();
    if (!A || !A.cache.furniture) return '';
    const ev = evaluateHabitat(hab);
    if (!ev.total) return '';
    if (ev.ready) return `<span class="hab-pill ok">${gi('check', 11)}<span>已齐 ${ev.metCount}/${ev.total}</span></span>`;
    if (ev.missingCount === 1) return `<span class="hab-pill near">差 1 项 (${ev.metCount}/${ev.total})</span>`;
    return `<span class="hab-pill">已齐 ${ev.metCount}/${ev.total}</span>`;
  }

  function habitatDetailBlockHTML(hab) {
    const A = app();
    if (!A) return '';
    const ev = evaluateHabitat(hab);
    if (!ev.total) return '';
    const rows = ev.details.map((d) => {
      const statusCls = d.met ? 'ok' : 'miss';
      const statusTxt = d.met
        ? `${gi('check-circle', 13)} 已收录（${A.esc(d.ownedMatches[0].name)}${d.ownedMatches.length > 1 ? ` 等${d.ownedMatches.length}款` : ''}）`
        : (d.craft ? `${gi('circle-dashed', 13)} 待凑齐 · 可手工制作` : `${gi('circle-dashed', 13)} 待收录（共${d.totalCandidates}款候选）`);
      return `<div class="hab-chk-row ${statusCls}">
        <span class="hcr-name">${A.esc(d.label)} <b>×${d.qty}</b></span>
        <span class="hcr-st">${statusTxt}</span>
      </div>`;
    }).join('');

    const addMissBtn = ev.missingCraftables.length
      ? `<button type="button" class="tk-inline-cta" data-tk-act="hab-add-missing">${gi('basket', 15)}<span>一键将 ${ev.missingCraftables.length} 项所缺可造家具加入备料车</span></button>`
      : '';

    return `<div class="block hab-eval-box ${ev.ready ? 'is-ready' : ''}">
      <div class="heb-head">
        <h3>${gi('house', 16)} 我的小栖地配装满足度</h3>
        <span class="heb-badge ${ev.ready ? 'ok' : ''}">${ev.ready ? `${gi('confetti', 13)}<span>已集齐 ${ev.metCount}/${ev.total} · 可直接布景</span>` : `已满足 ${ev.metCount}/${ev.total} · 还差 ${ev.missingCount} 项`}</span>
      </div>
      <div class="hab-chk-list">${rows}</div>
      ${addMissBtn}
    </div>`;
  }

  const watchBtnInner = (on) => `${gi(on ? 'bell-ringing' : 'bell', 14)}<span>${on ? '已盯盘出没' : '盯盘提醒'}</span>`;
  const cartBtnInner = (q) => `${gi('basket', 14)}<span>${q ? `备料车 ×${q} (+1)` : '加入备料车'}</span>`;
  const giftBtnInner = (done) => `${gi(done ? 'check-circle' : 'gift', 14)}<span>${done ? '今日已送礼' : '打卡今日送礼'}</span>`;

  function detailActionsHTML(it) {
    const A = app();
    if (!A || !it || it._ph) return '';
    const cat = it._cat;
    const name = it['名称'];
    const btns = [];

    if (cat === 'creatures') {
      const on = tk.watch.has(name);
      btns.push(`<button type="button" class="d-qbtn${on ? ' active-watch' : ''}" data-tk-act="toggle-watch">${watchBtnInner(on)}</button>`);
    }
    if ((cat === 'furniture' && it['制作材料']) || (cat === 'foods' && it['食材配方'])) {
      const q = cartQtyOf(cat, name);
      btns.push(`<button type="button" class="d-qbtn${q ? ' active-cart' : ''}" data-tk-act="add-cart">${cartBtnInner(q)}</button>`);
    }
    if (cat === 'furniture' && it['所属套组']) {
      btns.push(`<button type="button" class="d-qbtn" data-tk-act="goto-set">${gi('couch', 14)}<span>套组进度</span></button>`);
    }
    if (cat === 'neighbors') {
      if (tk.daily.date !== localDateStr()) { tk.daily.date = localDateStr(); tk.daily.gifted = {}; }
      const done = !!tk.daily.gifted[name];
      btns.push(`<button type="button" class="d-qbtn${done ? ' active-gift' : ''}" data-tk-act="toggle-gift">${giftBtnInner(done)}</button>`);
    }

    btns.push(`<button type="button" class="d-qbtn" data-tk-act="copy-link" title="复制该词条直达深链">${gi('link', 14)}<span>直达链接</span></button>`);
    btns.push(`<button type="button" class="d-qbtn gold" data-tk-act="poster" title="生成高清绘本手账分享海报">${gi('image', 14)}<span>手账海报</span></button>`);

    return `<div class="d-quick-bar">${btns.join('')}</div>`;
  }

  async function handleDetailAction(act, item, btn) {
    const A = app();
    if (!A || !item) return;
    const cat = item._cat;
    const name = item['名称'];

    if (act === 'copy-link') {
      const url = buildItemShareUrl(item);
      await copyText(url, `已复制「${name}」直达链接`);
      return;
    }
    if (act === 'poster') {
      openItemPoster(item);
      return;
    }
    if (act === 'toggle-watch') {
      toggleWatchCreature(name);
      if (btn) {
        const on = tk.watch.has(name);
        btn.classList.toggle('active-watch', on);
        btn.innerHTML = watchBtnInner(on);
      }
      return;
    }
    if (act === 'add-cart') {
      addToCart(cat, name, 1);
      if (btn) {
        const q = cartQtyOf(cat, name);
        btn.classList.add('active-cart');
        btn.innerHTML = cartBtnInner(q);
      }
      return;
    }
    if (act === 'goto-set' && item['所属套组']) {
      tk.hab.sub = 'sets';
      tk.hab.focusSet = item['所属套组'];
      tk.hab.openSets.add(item['所属套组']);
      A.showView('toolkit', { tab: 'habitat' });
      return;
    }
    if (act === 'toggle-gift') {
      await toggleNeighborGift(name);
      if (btn) {
        const done = !!tk.daily.gifted[name];
        btn.classList.toggle('active-gift', done);
        btn.innerHTML = giftBtnInner(done);
      }
      return;
    }
    if (act === 'hab-add-missing') {
      await A.ensureAll();
      const ev = evaluateHabitat(item);
      if (!ev.missingCraftables.length) {
        A.showToast('当前小栖地没有可手工制作的缺失家具', 3000, 'lightbulb');
        return;
      }
      for (const c of ev.missingCraftables) {
        addToCart(c.cat, c.name, c.qty, true);
      }
      A.showToast(`已将 ${ev.missingCraftables.length} 项所缺家具加入备料车！`, 3200, 'basket');
      A.showView('toolkit', { tab: 'cart' });
    }
  }

  function toggleWatchCreature(name) {
    const A = app();
    if (!name) return;
    if (tk.watch.has(name)) {
      tk.watch.delete(name);
      A?.showToast(`已取消盯盘「${name}」`, 2800, 'bell');
    } else {
      tk.watch.add(name);
      A?.showToast(`已盯盘「${name}」：出没时段将自动置顶至首页生态天幕！`, 3400, 'bell-ringing');
    }
    saveWatch();
    A?.renderRadar?.();
    if (A?.state.view === 'catalog' && A.state.cat === 'creatures') A.renderAll();
    if (A?.state.view === 'toolkit') renderToolkitBody();
  }

  async function toggleNeighborGift(name) {
    const A = app();
    if (!name) return;
    const today = localDateStr();
    if (tk.daily.date !== today) {
      tk.daily.date = today;
      tk.daily.gifted = {};
    }
    if (tk.daily.gifted[name]) {
      delete tk.daily.gifted[name];
    } else {
      tk.daily.gifted[name] = true;
      const neighbors = A ? await A.loadCat('neighbors') : [];
      const totalNb = neighbors.length || 12;
      const doneCount = Object.keys(tk.daily.gifted).filter((k) => tk.daily.gifted[k]).length;
      if (doneCount >= totalNb && tk.daily.lastFullDate !== today) {
        tk.daily.streak = (tk.daily.lastFullDate === yesterdayStr() ? tk.daily.streak : 0) + 1;
        tk.daily.lastFullDate = today;
        A?.showToast(`今日 ${totalNb} 位谷地友邻全部问候完毕！连续满勤 ${tk.daily.streak} 天`, 3600, 'confetti');
      } else {
        A?.showToast(`已打卡今日送礼：${name} (${doneCount}/${totalNb})`, 3000, 'gift');
      }
    }
    saveDaily();
    if (A?.state.view === 'toolkit' && tk.tab === 'daily') renderToolkitBody();
  }

  // ==================== 深链生成与剪贴板 ====================
  function buildItemShareUrl(it) {
    const base = `${location.origin}${location.pathname}`;
    return `${base}#item/${encodeURIComponent(it._cat || 'plants')}/${encodeURIComponent(it['名称'] || '')}`;
  }

  function buildHybridShareUrl() {
    const A = app();
    const base = `${location.origin}${location.pathname}`;
    if (!A) return `${base}#hybrid`;
    if (A.hyb.tab === 'crop' && window.GladeMutation?.getShareState) {
      const ms = window.GladeMutation.getShareState();
      const sp = new URLSearchParams();
      sp.set('mode', 'crop');
      if (ms.cropA) sp.set('crop', ms.cropA);
      if (ms.cropB) sp.set('sub', ms.cropB);
      if (ms.preset) sp.set('mp', ms.preset);
      return `${base}#hybrid?${sp.toString()}`;
    }
    if (A.hyb.tab === 'src' && A.hyb.src) {
      return `${base}#hybrid?src=${encodeURIComponent(A.hyb.src)}`;
    }
    const sp = new URLSearchParams();
    if (A.hyb.a) sp.set('a', A.hyb.a);
    if (A.hyb.b) sp.set('b', A.hyb.b);
    if (A.hyb.preset) sp.set('p', A.hyb.preset);
    return `${base}#hybrid?${sp.toString()}`;
  }

  async function copyText(text, toastMsg) {
    const A = app();
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      A?.showToast(toastMsg || '已复制到剪贴板', 3000, 'link');
    } catch {
      A?.showToast('复制失败，请手动复制地址栏链接', 3200, 'warning');
    }
  }

  // ==================== 基建 3：2x Retina 绘本手账分享海报渲染器 ====================
  function loadImageSafe(src) {
    return new Promise((resolve) => {
      if (!src) { resolve(null); return; }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(x, y, w, h, r);
    } else {
      const rr = Math.min(r, w / 2, h / 2);
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }
  }

  function drawTruncText(ctx, text, x, y, maxW) {
    const str = String(text || '');
    if (ctx.measureText(str).width <= maxW) {
      ctx.fillText(str, x, y);
      return;
    }
    let lo = 0, hi = str.length;
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      if (ctx.measureText(str.slice(0, mid) + '…').width <= maxW) lo = mid;
      else hi = mid - 1;
    }
    ctx.fillText(str.slice(0, Math.max(1, lo)) + '…', x, y);
  }

  async function drawPosterFrame(ctx, W, H, isStar, accentColor) {
    // 1. 基底渐变
    const bg = ctx.createLinearGradient(0, 0, W * 0.4, H);
    if (isStar) {
      bg.addColorStop(0, '#131D38');
      bg.addColorStop(0.52, '#182546');
      bg.addColorStop(1, '#0F172C');
    } else {
      bg.addColorStop(0, '#FBF5E8');
      bg.addColorStop(0.55, '#F5EBDA');
      bg.addColorStop(1, '#EDE0C7');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 2. 顶部分类星云柔光晕染
    const aura = ctx.createRadialGradient(W * 0.5, 250, 24, W * 0.5, 250, 390);
    aura.addColorStop(0, isStar ? `${accentColor}44` : `${accentColor}26`);
    aura.addColorStop(0.6, isStar ? 'rgba(223,182,104,0.10)' : 'rgba(223,182,104,0.12)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, W, 700);

    // 星尘点缀
    ctx.save();
    const seeds = [[92, 118, 2.2], [748, 146, 2.5], [126, 412, 1.8], [716, 386, 2.0], [680, 92, 1.6], [156, 220, 1.5]];
    ctx.fillStyle = isStar ? 'rgba(248, 223, 161, 0.55)' : 'rgba(182, 140, 68, 0.32)';
    for (const [sx, sy, sr] of seeds) {
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 3. 双细线博物手账压边与四角星芒
    ctx.strokeStyle = isStar ? 'rgba(235, 198, 126, 0.48)' : 'rgba(168, 132, 74, 0.45)';
    ctx.lineWidth = 2;
    roundRectPath(ctx, 26, 26, W - 52, H - 52, 28);
    ctx.stroke();

    ctx.strokeStyle = isStar ? 'rgba(235, 198, 126, 0.20)' : 'rgba(168, 132, 74, 0.22)';
    ctx.lineWidth = 1.2;
    roundRectPath(ctx, 38, 38, W - 76, H - 76, 22);
    ctx.stroke();

    // 4. 顶部品牌铭牌
    const brandCol = isStar ? '#F4D799' : '#8C6527';
    if (window.GladeIcons?.drawToCanvas) {
      await window.GladeIcons.drawToCanvas(ctx, 'sparkle-fill', 60, 58, 22, brandCol);
    }
    ctx.fillStyle = brandCol;
    ctx.font = '700 22px "PingFang SC", "Noto Sans CJK SC", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('谷地档案 · GLADE INDEX', 88, 78);

    ctx.fillStyle = isStar ? 'rgba(188, 200, 226, 0.78)' : 'rgba(118, 106, 86, 0.85)';
    ctx.font = '500 18px "PingFang SC", "Noto Sans CJK SC", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('星布谷地随身博物手账', W - 62, 78);

    ctx.strokeStyle = isStar ? 'rgba(235, 198, 126, 0.18)' : 'rgba(168, 132, 74, 0.2)';
    ctx.beginPath();
    ctx.moveTo(62, 98);
    ctx.lineTo(W - 62, 98);
    ctx.stroke();
  }

  function drawPosterFooterQR(ctx, W, H, isStar, shareUrl, subPrompt) {
    const footY = H - 236;
    roundRectPath(ctx, 58, footY, W - 116, 174, 22);
    ctx.fillStyle = isStar ? 'rgba(14, 21, 40, 0.72)' : 'rgba(255, 252, 244, 0.84)';
    ctx.fill();
    ctx.strokeStyle = isStar ? 'rgba(235, 198, 126, 0.34)' : 'rgba(176, 144, 88, 0.34)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 左侧文案
    ctx.textAlign = 'left';
    ctx.fillStyle = isStar ? '#F6DFA4' : '#7D5920';
    ctx.font = '700 24px "Songti SC", "Noto Serif SC", serif';
    ctx.fillText('扫码直达《谷地档案》交互图鉴', 86, footY + 54);

    ctx.fillStyle = isStar ? '#D5DDF0' : '#4E4435';
    ctx.font = '500 19px "PingFang SC", "Noto Sans CJK SC", sans-serif';
    drawTruncText(ctx, subPrompt || '查看产地星屿航线、配方拆解与实时活跃时段', 86, footY + 92, W - 340);

    ctx.fillStyle = isStar ? 'rgba(169, 178, 200, 0.82)' : 'rgba(118, 106, 86, 0.85)';
    ctx.font = '500 16px -apple-system, BlinkMacSystemFont, monospace';
    drawTruncText(ctx, location.host + '/#…', 86, footY + 132, W - 340);

    // 右侧高清二维码（自带 5 模块充足静区，保证微信/相机秒扫）
    if (window.GladeQR) {
      window.GladeQR.drawToCanvas(ctx, shareUrl, W - 216, footY + 15, 144, {
        quiet: 5,
        bg: '#FFFDF8',
        fg: '#172036',
        radius: 14,
      });
    }
  }

  async function renderPosterCanvas() {
    const A = app();
    const payload = tk.poster.payload;
    if (!A || !payload) return;

    const canvas = A.$('#posterCanvas');
    const ctx = canvas.getContext('2d');
    const W = 840, H = 1180;
    canvas.width = W;
    canvas.height = H;
    const isStar = tk.poster.skin === 'star';

    if (payload.kind === 'item') {
      await A.buildEcoIndex();
      const it = payload.item;
      const c = A.catOf(it._cat);
      const rar = A.rarOf(it['稀有度']);
      const shareUrl = buildItemShareUrl(it);
      tk.poster.shareUrl = shareUrl;
      tk.poster.title = `谷地档案-${it['名称']}`;

      await drawPosterFrame(ctx, W, H, isStar, c.color);

      // 舞台圆环与插画
      const cx = W / 2, cy = 266;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 122, 0, Math.PI * 2);
      ctx.fillStyle = isStar ? 'rgba(28, 40, 72, 0.82)' : 'rgba(255, 252, 245, 0.92)';
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = rar ? rar[2] : (isStar ? '#DFB668' : '#C5A262');
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, 134, 0, Math.PI * 2);
      ctx.setLineDash([5, 7]);
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = isStar ? 'rgba(242, 212, 148, 0.36)' : 'rgba(164, 132, 76, 0.36)';
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      const img = await loadImageSafe(it.icon);
      if (img) {
        ctx.save();
        if (c.key === 'habitats') {
          ctx.beginPath();
          ctx.arc(cx, cy, 118, 0, Math.PI * 2);
          ctx.clip();
          const scale = Math.max(236 / img.width, 236 / img.height);
          const dw = img.width * scale, dh = img.height * scale;
          ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
        } else {
          const maxD = 176;
          const scale = Math.min(maxD / img.width, maxD / img.height);
          const dw = img.width * scale, dh = img.height * scale;
          ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
        }
        ctx.restore();
      } else {
        ctx.fillStyle = isStar ? '#F5DCA0' : '#7D5B24';
        ctx.font = '700 84px "Songti SC", serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(it['名称'] || '?').slice(0, 1), cx, cy + 28);
      }

      // 若玩家已盖章收录，盖一枚朱砂金漆印章
      if (A.isCollected(it)) {
        ctx.save();
        ctx.translate(cx + 122, cy - 86);
        ctx.rotate(0.18);
        roundRectPath(ctx, -56, -24, 112, 48, 10);
        ctx.fillStyle = 'rgba(182, 58, 44, 0.92)';
        ctx.fill();
        ctx.strokeStyle = '#FAD99B';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.fillStyle = '#FFF7E4';
        ctx.font = '700 20px "Songti SC", serif';
        ctx.textAlign = 'center';
        ctx.fillText('印 已收录', 0, 7);
        ctx.restore();
      }

      // 分类胶囊 + 星级 + 名称
      const starsN = c.key === 'habitats' ? (A.num(it['星级']) || 1) : (A.num(it['稀有度']) || 3);
      const starsMax = c.key === 'habitats' ? 3 : 5;
      const starCol = rar ? rar[2] : '#DFB668';
      const starDim = isStar ? 'rgba(223, 182, 104, 0.30)' : 'rgba(148, 120, 72, 0.30)';
      if (window.GladeIcons?.drawStarsToCanvas) {
        await window.GladeIcons.drawStarsToCanvas(ctx, cx, 426, Math.min(starsMax, starsN), starsMax, 24, starCol, starDim);
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = isStar ? '#FFF8E8' : '#241D14';
      ctx.font = '700 44px "Songti SC", "Noto Serif SC", serif';
      drawTruncText(ctx, it['名称'], cx, 488, W - 140);

      const subTags = [c.name, rar ? rar[1] : '', it['类别'] || it['类型'] || '', it['所属套组'] ? `套组·${it['所属套组']}` : ''].filter(Boolean);
      ctx.fillStyle = isStar ? '#B7C2DA' : '#6F634F';
      ctx.font = '500 21px "PingFang SC", "Noto Sans CJK SC", sans-serif';
      drawTruncText(ctx, subTags.join('  ·  '), cx, 526, W - 140);

      // 核心属性 2x3 网格卡
      const statPairs = [];
      for (const [lbl, fk] of c.fields) {
        if (fk === '食材配方' || fk === '编号') continue;
        const v = it[fk];
        if (v == null || v === '' || v === '—') continue;
        statPairs.push([lbl, Array.isArray(v) ? v.join('、') : String(v)]);
        if (statPairs.length >= 6) break;
      }
      if (c.key === 'habitats' && it['布景要求'] && statPairs.length < 6) {
        statPairs.push(['布景要求', String(it['布景要求'])]);
      }

      const gridTop = 560;
      const cols = 2;
      const cardW = (W - 136) / 2;
      const cardH = 74;
      statPairs.slice(0, 6).forEach(([k, v], idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const gx = 58 + col * (cardW + 20);
        const gy = gridTop + row * (cardH + 14);
        roundRectPath(ctx, gx, gy, cardW, cardH, 14);
        ctx.fillStyle = isStar ? 'rgba(26, 37, 66, 0.78)' : 'rgba(255, 252, 245, 0.82)';
        ctx.fill();
        ctx.strokeStyle = isStar ? 'rgba(224, 193, 132, 0.22)' : 'rgba(182, 152, 104, 0.28)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.fillStyle = isStar ? '#9AA7C4' : '#7D705B';
        ctx.font = '500 17px "PingFang SC", sans-serif';
        ctx.fillText(k, gx + 18, gy + 27);

        ctx.fillStyle = isStar ? '#F5EFE0' : '#282117';
        ctx.font = '700 21px "PingFang SC", sans-serif';
        drawTruncText(ctx, k === '售价' ? `${v} 碎钱` : v, gx + 18, gy + 56, cardW - 36);
      });

      // 生态关联摘要横幅（星屿产地 / 配方 / 喜爱友邻）
      const ecoLines = [];
      const islets = A.eco.isletsByItem.get(it['名称']) || [];
      if (islets.length) ecoLines.push({ ico: 'planet', txt: `产地星屿：${islets.slice(0, 4).map((x) => x.name).join('、')}${islets.length > 4 ? ` 等${islets.length}岛` : ''}` });
      if (it['食材配方']) ecoLines.push({ ico: 'cooking-pot', txt: `食材配方：${it['食材配方']}` });
      if (it['制作材料']) ecoLines.push({ ico: 'hammer', txt: `制作材料：${it['制作材料']}` });
      if (c.key === 'neighbors' && it['喜爱']) ecoLines.push({ ico: 'gift', txt: `最爱礼物：${it['喜爱']}` });
      const nbs = A.eco.neighborsByLike.get(it['名称']) || [];
      if (nbs.length && ecoLines.length < 2) ecoLines.push({ ico: 'heart-fill', txt: `喜爱友邻：${nbs.slice(0, 4).map((x) => `${x.neighbor['名称']}(${x.kind})`).join('、')}` });

      if (ecoLines.length) {
        const ey = 834;
        roundRectPath(ctx, 58, ey, W - 116, 92, 16);
        ctx.fillStyle = isStar ? 'rgba(34, 49, 84, 0.65)' : 'rgba(239, 228, 206, 0.72)';
        ctx.fill();
        ctx.strokeStyle = isStar ? 'rgba(142, 224, 210, 0.28)' : 'rgba(140, 112, 62, 0.28)';
        ctx.stroke();

        ctx.textAlign = 'left';
        const col1 = isStar ? '#E9D29C' : '#6A4E1D';
        if (window.GladeIcons?.drawToCanvas) {
          await window.GladeIcons.drawToCanvas(ctx, ecoLines[0].ico, 78, ey + 20, 20, col1);
        }
        ctx.fillStyle = col1;
        ctx.font = '600 19px "PingFang SC", sans-serif';
        drawTruncText(ctx, ecoLines[0].txt, 105, ey + 38, W - 185);
        if (ecoLines[1]) {
          const col2 = isStar ? '#C8D3EA' : '#5C503E';
          if (window.GladeIcons?.drawToCanvas) {
            await window.GladeIcons.drawToCanvas(ctx, ecoLines[1].ico, 78, ey + 53, 19, col2);
          }
          ctx.fillStyle = col2;
          ctx.font = '500 18px "PingFang SC", sans-serif';
          drawTruncText(ctx, ecoLines[1].txt, 105, ey + 70, W - 185);
        }
      }

      drawPosterFooterQR(ctx, W, H, isStar, shareUrl, `扫码直达「${it['名称']}」生态链路与产地地图`);
    } else if (payload.kind === 'hybrid' && A.hyb.tab === 'crop' && window.GladeMutation?.getShareState) {
      // 作物变异与梦幻果王布阵分享海报
      await window.GladeMutation.ensureCropData();
      const ms = window.GladeMutation.getShareState();
      const gA = ms.groupA;
      const gB = ms.groupB;
      const shareUrl = buildHybridShareUrl();
      tk.poster.shareUrl = shareUrl;
      tk.poster.title = `谷地果王培育阵-${ms.cropA}`;

      await drawPosterFrame(ctx, W, H, isStar, '#8E6B2E');

      const cropHdrCol = isStar ? '#F6D98E' : '#7C581D';
      ctx.font = '700 21px "PingFang SC", sans-serif';
      if (window.GladeIcons?.drawCenteredTitleWithIcon) {
        await window.GladeIcons.drawCenteredTitleWithIcon(ctx, 'crown', '农田变异实验室 · 梦幻与焕彩果王培育手账', W / 2, 148, 22, 8, cropHdrCol);
      } else {
        ctx.textAlign = 'center';
        ctx.fillStyle = cropHdrCol;
        ctx.fillText('农田变异实验室 · 梦幻与焕彩果王培育手账', W / 2, 148);
      }
      ctx.textAlign = 'center';

      ctx.fillStyle = isStar ? '#FFF8E8' : '#241D14';
      ctx.font = '700 40px "Songti SC", "Noto Serif SC", serif';
      drawTruncText(ctx, `${ms.cropA} · 变异与果王催化阵`, W / 2, 202, W - 120);

      const [imgPlump, imgStrange, imgKing, imgNormA, imgNormB] = await Promise.all([
        loadImageSafe(gA?.plump?.icon),
        loadImageSafe(gA?.strange?.icon),
        loadImageSafe((gA?.radiants?.[gA.radiants.length - 1] || gA?.dreamcrown)?.icon),
        loadImageSafe(gA?.normal?.icon),
        loadImageSafe(gB?.normal?.icon),
      ]);

      const drawMutOrb = (img, label, tag, cx, cy, ringCol) => {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, 74, 0, Math.PI * 2);
        ctx.fillStyle = isStar ? 'rgba(27, 40, 72, 0.88)' : 'rgba(255, 252, 245, 0.94)';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = ringCol;
        ctx.stroke();
        if (img) ctx.drawImage(img, cx - 52, cy - 52, 104, 104);
        ctx.textAlign = 'center';
        ctx.fillStyle = isStar ? '#F7EFE0' : '#261F16';
        ctx.font = '700 21px "PingFang SC", sans-serif';
        drawTruncText(ctx, label, cx, cy + 106, 195);
        ctx.fillStyle = isStar ? '#A9B6D2' : '#756853';
        ctx.font = '500 16.5px "PingFang SC", sans-serif';
        ctx.fillText(tag, cx, cy + 132);
        ctx.restore();
      };

      drawMutOrb(imgPlump, gA?.plump?.['名称'] || `丰硕${ms.cropA}`, '母株勿摘 (同种连片)', 182, 326, '#67C587');
      ctx.fillStyle = '#DFB668';
      ctx.font = '700 36px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('+', 310, 336);
      drawMutOrb(imgStrange, gA?.strange?.['名称'] || `奇异${ms.cropA}`, '母株勿摘 (异种混种)', 438, 326, '#C49BFF');
      ctx.fillText('→', 556, 336);
      drawMutOrb(imgKing, gA?.dreamcrown?.['名称'] || `梦幻果王${ms.cropA}`, `Lv.6 果王 / Lv.12 焕彩`, 674, 326, '#F7D37C');

      const boardY = 508;
      roundRectPath(ctx, 58, boardY, W - 116, 398, 22);
      ctx.fillStyle = isStar ? 'rgba(22, 33, 58, 0.76)' : 'rgba(247, 239, 223, 0.85)';
      ctx.fill();
      ctx.strokeStyle = isStar ? 'rgba(224, 193, 132, 0.25)' : 'rgba(170, 138, 84, 0.28)';
      ctx.stroke();

      const mpLabels = {
        plump2x3: '2×3 同种连片刷丰硕阵',
        strange3x3: '3×3 异种交替刷奇异阵',
        dc2x2: '2×2 省地四格果王阵',
        dc2x3: '2×3 双翼倍增果王主力阵 (×2判定)',
        dc3x3: '3×3 核心环绕果王冲刺阵 (×4判定)',
      };
      ctx.textAlign = 'center';
      ctx.fillStyle = isStar ? '#F4D799' : '#7A5820';
      ctx.font = '700 22px "PingFang SC", sans-serif';
      ctx.fillText(mpLabels[ms.preset] || `${ms.rows}×${ms.cols} 变异布阵`, W / 2, boardY + 42);

      const cellS = ms.rows === 3 ? 90 : 112;
      const gap = 14;
      const startX = (W - (cellS * ms.cols + gap * (ms.cols - 1))) / 2;
      const startY = boardY + (ms.rows === 3 ? 66 : 92);

      (ms.board || []).forEach((cell, idx) => {
        const r = Math.floor(idx / ms.cols), cIdx = idx % ms.cols;
        const bx = startX + cIdx * (cellS + gap);
        const by = startY + r * (cellS + gap);
        roundRectPath(ctx, bx, by, cellS, cellS, 16);
        const isCat = cell.kind === 'plumpA' || cell.kind === 'strangeA';
        ctx.fillStyle = isCat
          ? (isStar ? 'rgba(116, 86, 168, 0.36)' : 'rgba(198, 174, 236, 0.34)')
          : (isStar ? 'rgba(238, 192, 92, 0.18)' : 'rgba(246, 224, 168, 0.45)');
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = cell.kind === 'plumpA' ? '#67C587' : cell.kind === 'strangeA' ? '#C49BFF' : '#DFB668';
        ctx.stroke();

        const tImg = cell.kind === 'plumpA' ? imgPlump : cell.kind === 'strangeA' ? imgStrange : cell.kind === 'seedB' ? imgNormB : imgNormA;
        const icS = ms.rows === 3 ? 54 : 66;
        if (tImg) ctx.drawImage(tImg, bx + (cellS - icS) / 2, by + 8, icS, icS);
        ctx.fillStyle = isStar ? '#FFF5E2' : '#261F16';
        ctx.font = '700 14px "PingFang SC", sans-serif';
        const txt = cell.kind === 'plumpA' ? '丰硕(勿摘)' : cell.kind === 'strangeA' ? '奇异(勿摘)' : cell.kind === 'seedB' ? `${ms.cropB}苗` : `${ms.cropA}苗+优品肥`;
        drawTruncText(ctx, txt, bx + cellS / 2, by + cellS - 12, cellS - 8);
      });

      drawPosterFooterQR(ctx, W, H, isStar, shareUrl, `扫码在《谷地档案》花圃沙盘中打开「${ms.cropA}」变异与果王模拟阵`);
    } else if (payload.kind === 'hybrid') {
      // 花圃杂交配方专属分享海报
      const hData = await A.hybIndex();
      const aName = A.hyb.a || '蓝月季';
      const bName = A.hyb.b || '粉月季';
      const fA = hData.byName.get(aName);
      const fB = hData.byName.get(bName);
      const pKey = [aName, bName].sort().join('\u0001');
      const kids = hData.byPair.get(pKey) || [];
      const shareUrl = buildHybridShareUrl();
      tk.poster.shareUrl = shareUrl;
      tk.poster.title = `谷地花圃配方-${aName}x${bName}`;

      await drawPosterFrame(ctx, W, H, isStar, '#4C7A3F');

      const flwHdrCol = isStar ? '#9BE8D8' : '#437347';
      ctx.font = '700 21px "PingFang SC", sans-serif';
      if (window.GladeIcons?.drawCenteredTitleWithIcon) {
        await window.GladeIcons.drawCenteredTitleWithIcon(ctx, 'sprout', '温室育种实验室 · 花圃杂交手账', W / 2, 148, 22, 8, flwHdrCol);
      } else {
        ctx.textAlign = 'center';
        ctx.fillStyle = flwHdrCol;
        ctx.fillText('温室育种实验室 · 花圃杂交手账', W / 2, 148);
      }
      ctx.textAlign = 'center';

      ctx.fillStyle = isStar ? '#FFF8E8' : '#241D14';
      ctx.font = '700 40px "Songti SC", "Noto Serif SC", serif';
      drawTruncText(ctx, `${aName}  ×  ${bName}`, W / 2, 202, W - 120);

      // 亲本 A × 亲本 B -> 子代 视觉公式卡
      const [imgA, imgB, imgK] = await Promise.all([
        loadImageSafe(fA?.icon),
        loadImageSafe(fB?.icon),
        loadImageSafe(kids[0] ? hData.byName.get(kids[0])?.icon : ''),
      ]);

      const drawFlowerOrb = (img, label, tag, cx, cy, ringCol) => {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, 74, 0, Math.PI * 2);
        ctx.fillStyle = isStar ? 'rgba(27, 40, 72, 0.88)' : 'rgba(255, 252, 245, 0.94)';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = ringCol;
        ctx.stroke();
        if (img) ctx.drawImage(img, cx - 52, cy - 52, 104, 104);
        ctx.textAlign = 'center';
        ctx.fillStyle = isStar ? '#F7EFE0' : '#261F16';
        ctx.font = '700 22px "PingFang SC", sans-serif';
        drawTruncText(ctx, label, cx, cy + 106, 190);
        ctx.fillStyle = isStar ? '#A9B6D2' : '#756853';
        ctx.font = '500 17px "PingFang SC", sans-serif';
        ctx.fillText(tag, cx, cy + 132);
        ctx.restore();
      };

      drawFlowerOrb(imgA, aName, '亲本 A', 182, 326, '#7FC8A9');
      ctx.fillStyle = '#DFB668';
      ctx.font = '700 36px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('×', 310, 336);
      drawFlowerOrb(imgB, bName, '亲本 B', 438, 326, '#E8B86D');
      ctx.fillText('→', 556, 336);
      drawFlowerOrb(
        imgK,
        kids.length ? kids.join(' / ') : '待探索配方',
        kids.length ? (aName === bName ? '同色自交子代' : '异色杂交子代') : '自由沙盘布阵',
        674,
        326,
        '#E298C2'
      );

      // 绘制 3x3 推荐花田布阵图
      const boardY = 508;
      roundRectPath(ctx, 58, boardY, W - 116, 398, 22);
      ctx.fillStyle = isStar ? 'rgba(22, 33, 58, 0.76)' : 'rgba(247, 239, 223, 0.85)';
      ctx.fill();
      ctx.strokeStyle = isStar ? 'rgba(224, 193, 132, 0.25)' : 'rgba(170, 138, 84, 0.28)';
      ctx.stroke();

      const presetNames = { corners: '四角+中心高产阵', checker: '棋盘混种满铺阵', self: '九格环绕自交阵' };
      ctx.textAlign = 'center';
      ctx.fillStyle = isStar ? '#F4D799' : '#7A5820';
      ctx.font = '700 22px "PingFang SC", sans-serif';
      ctx.fillText(`3×3 推荐栽种阵型 · ${presetNames[A.hyb.preset] || '自定义沙盘阵型'}`, W / 2, boardY + 42);

      const cellS = 92;
      const gap = 14;
      const startX = (W - (cellS * 3 + gap * 2)) / 2;
      const startY = boardY + 66;
      const board = A.hyb.board || ['A', '', 'A', '', 'B', '', 'A', '', 'A'];
      const sproutIco = await window.GladeIcons?.loadCanvasIcon?.('sparkle-fill', isStar ? '#F6D98E' : '#9B7026', 48);

      board.forEach((slot, idx) => {
        const r = Math.floor(idx / 3), cIdx = idx % 3;
        const bx = startX + cIdx * (cellS + gap);
        const by = startY + r * (cellS + gap);
        roundRectPath(ctx, bx, by, cellS, cellS, 16);
        if (slot === 'A') ctx.fillStyle = isStar ? 'rgba(76, 132, 104, 0.42)' : 'rgba(130, 188, 144, 0.34)';
        else if (slot === 'B') ctx.fillStyle = isStar ? 'rgba(182, 134, 66, 0.42)' : 'rgba(228, 184, 110, 0.36)';
        else ctx.fillStyle = isStar ? 'rgba(255, 244, 210, 0.08)' : 'rgba(255, 253, 248, 0.72)';
        ctx.fill();
        ctx.lineWidth = slot ? 1.8 : 1.4;
        ctx.strokeStyle = slot === 'A' ? '#7FC8A9' : slot === 'B' ? '#E8B86D' : 'rgba(223, 182, 104, 0.55)';
        ctx.stroke();

        const bImg = slot === 'A' ? imgA : slot === 'B' ? imgB : null;
        if (bImg) {
          ctx.drawImage(bImg, bx + 16, by + 10, 60, 60);
          ctx.fillStyle = isStar ? '#F3ECE0' : '#2B2318';
          ctx.font = '600 14px "PingFang SC", sans-serif';
          drawTruncText(ctx, slot === 'A' ? aName : bName, bx + cellS / 2, by + 84, cellS - 10);
        } else {
          if (sproutIco) ctx.drawImage(sproutIco, bx + cellS / 2 - 11, by + 24, 22, 22);
          ctx.fillStyle = isStar ? '#F6D98E' : '#9B7026';
          ctx.font = '600 14px "PingFang SC", sans-serif';
          ctx.fillText('出花位', bx + cellS / 2, by + 72);
        }
      });

      drawPosterFooterQR(ctx, W, H, isStar, shareUrl, '扫码自动在 3×3 花圃沙盘中还原此配种阵型');
    } else if (payload.kind === 'profit' && window.GladeProfit) {
      await window.GladeProfit.ensureProfitIndex();
      const ps = window.GladeProfit.getPosterSummary();
      const shareUrl = ps.shareUrl;
      tk.poster.shareUrl = shareUrl;
      tk.poster.title = ps.tab === 'material' && ps.selectedMat
        ? `谷地变现账单-${ps.selectedMat.name}`
        : '谷地致富赚钱手账';

      await drawPosterFrame(ctx, W, H, isStar, '#C98E32');

      const hdrCol = isStar ? '#F6D98E' : '#7C581D';
      ctx.font = '700 21px "PingFang SC", sans-serif';
      if (window.GladeIcons?.drawCenteredTitleWithIcon) {
        await window.GladeIcons.drawCenteredTitleWithIcon(ctx, 'coins', '谷地致富账本 · 原材变现与加工暴利指南', W / 2, 148, 22, 8, hdrCol);
      } else {
        ctx.textAlign = 'center';
        ctx.fillStyle = hdrCol;
        ctx.fillText('谷地致富账本 · 原材变现与加工暴利指南', W / 2, 148);
      }

      if (ps.tab === 'material' && ps.selectedMat) {
        const sm = ps.selectedMat;
        const bp = sm.bestPositive;
        ctx.textAlign = 'center';
        ctx.fillStyle = isStar ? '#FFF8E8' : '#241D14';
        ctx.font = '700 42px "Songti SC", "Noto Serif SC", serif';
        drawTruncText(ctx, `${sm.name} · 最佳赚钱变现账单`, W / 2, 204, W - 120);

        const [imgRaw, imgBest] = await Promise.all([
          loadImageSafe(sm.item?.icon),
          loadImageSafe(bp?.targetItem?.icon),
        ]);

        const drawOrb = (img, title, sub, cx, cy, ring) => {
          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, cy, 78, 0, Math.PI * 2);
          ctx.fillStyle = isStar ? 'rgba(27, 40, 72, 0.88)' : 'rgba(255, 252, 245, 0.94)';
          ctx.fill();
          ctx.lineWidth = 2.6;
          ctx.strokeStyle = ring;
          ctx.stroke();
          if (img) ctx.drawImage(img, cx - 54, cy - 54, 108, 108);
          ctx.textAlign = 'center';
          ctx.fillStyle = isStar ? '#F7EFE0' : '#261F16';
          ctx.font = '700 22px "PingFang SC", sans-serif';
          drawTruncText(ctx, title, cx, cy + 110, 240);
          ctx.fillStyle = isStar ? '#F6D98E' : '#8C6527';
          ctx.font = '700 18px "PingFang SC", sans-serif';
          drawTruncText(ctx, sub, cx, cy + 138, 260);
          ctx.restore();
        };

        drawOrb(imgRaw, `原材：${sm.name}`, `直接卖商店 ${sm.rawPrice} 碎钱/个`, 236, 330, '#88A6D6');
        ctx.fillStyle = '#DFB668';
        ctx.font = '700 40px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('→', W / 2, 342);
        drawOrb(
          imgBest || imgRaw,
          bp ? `加工：${bp.targetName}` : '推荐直接出售原材',
          bp ? `售 ${bp.price} · 净赚 +${bp.profit} (${bp.ratio}×)` : `无需加工 · 直卖 ${sm.rawPrice} 最赚`,
          604,
          330,
          bp ? '#67C587' : '#DFB668'
        );

        const boxY = 516;
        roundRectPath(ctx, 58, boxY, W - 116, 386, 22);
        ctx.fillStyle = isStar ? 'rgba(22, 33, 58, 0.78)' : 'rgba(247, 239, 223, 0.86)';
        ctx.fill();
        ctx.strokeStyle = isStar ? 'rgba(224, 193, 132, 0.25)' : 'rgba(170, 138, 84, 0.28)';
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.fillStyle = isStar ? '#F4D799' : '#7A5820';
        ctx.font = '700 22px "PingFang SC", sans-serif';
        ctx.fillText(`「${sm.name}」加工收益排行与避坑对比`, 86, boxY + 44);

        const list = sm.usages.slice(0, 5);
        if (!list.length) {
          ctx.fillStyle = isStar ? '#D5DDF0' : '#4E4435';
          ctx.font = '500 20px "PingFang SC", sans-serif';
          ctx.fillText('该物产不参与手工家具或菜谱消耗，直接出售变现即为最高收益。', 86, boxY + 110);
        } else {
          list.forEach((u, i) => {
            const ry = boxY + 72 + i * 60;
            roundRectPath(ctx, 82, ry, W - 164, 48, 12);
            ctx.fillStyle = isStar ? 'rgba(13, 21, 40, 0.58)' : 'rgba(255, 253, 248, 0.82)';
            ctx.fill();
            ctx.textAlign = 'left';
            ctx.fillStyle = isStar ? '#FFF6E4' : '#261F16';
            ctx.font = '700 19px "PingFang SC", sans-serif';
            drawTruncText(ctx, `${i + 1}. ${u.targetName} (成本${u.totalCost} → 售${u.price})`, 98, ry + 31, 450);
            ctx.textAlign = 'right';
            ctx.fillStyle = u.profit > 0 ? (isStar ? '#82E8A4' : '#26783E') : (isStar ? '#FF9D90' : '#B84A39');
            ctx.font = '700 19px "PingFang SC", sans-serif';
            ctx.fillText(u.profit > 0 ? `净赚 +${u.profit} (${u.ratio}×)` : `卖店亏 ${u.profit}`, W - 98, ry + 31);
          });
        }
        drawPosterFooterQR(ctx, W, H, isStar, shareUrl, `扫码在《谷地档案》查看「${sm.name}」全部变现配方与清仓计算`);
      } else {
        ctx.textAlign = 'center';
        ctx.fillStyle = isStar ? '#FFF8E8' : '#241D14';
        ctx.font = '700 40px "Songti SC", "Noto Serif SC", serif';
        ctx.fillText('星布谷地 · 暴利加工与致富速查榜', W / 2, 202);

        const drawSectionBox = (y, h, title, rows) => {
          roundRectPath(ctx, 58, y, W - 116, h, 20);
          ctx.fillStyle = isStar ? 'rgba(22, 33, 58, 0.78)' : 'rgba(247, 239, 223, 0.86)';
          ctx.fill();
          ctx.strokeStyle = isStar ? 'rgba(224, 193, 132, 0.25)' : 'rgba(170, 138, 84, 0.28)';
          ctx.stroke();

          ctx.textAlign = 'left';
          ctx.fillStyle = isStar ? '#F4D799' : '#7A5820';
          ctx.font = '700 21px "PingFang SC", sans-serif';
          ctx.fillText(title, 82, y + 38);

          rows.forEach((r, idxNo) => {
            const ry = y + 54 + idxNo * 52;
            roundRectPath(ctx, 80, ry, W - 160, 42, 10);
            ctx.fillStyle = isStar ? 'rgba(13, 21, 40, 0.56)' : 'rgba(255, 253, 248, 0.84)';
            ctx.fill();
            ctx.textAlign = 'left';
            ctx.fillStyle = isStar ? '#FFF6E4' : '#261F16';
            ctx.font = '700 18px "PingFang SC", sans-serif';
            drawTruncText(ctx, r.left, 96, ry + 27, 465);
            ctx.textAlign = 'right';
            ctx.fillStyle = isStar ? '#82E8A4' : '#26783E';
            ctx.font = '700 18px "PingFang SC", sans-serif';
            ctx.fillText(r.right, W - 96, ry + 27);
          });
        };

        drawSectionBox(234, 274, '零门槛手工图桌翻倍王 (切勿直卖竹子/寒松木/野花)', ps.topFurn.map((f, i) => ({
          left: `${i + 1}. ${f.name} · ${f.parts.map((p) => `${p.token}×${p.qty}`).join('+')} (本${f.cost})`,
          right: `售 ${f.price} (+${f.profit} · ${f.ratio}×)`,
        })));

        drawSectionBox(526, 220, '矿石与杂交花大宗印钞图纸 (高净利批量变现)', ps.topBigFurn.map((f, i) => ({
          left: `${i + 1}. ${f.name} · 原材成本 ${f.cost} 碎钱`,
          right: `售 ${f.price} (单件净赚 +${f.profit})`,
        })));

        drawSectionBox(764, 152, '致富黄金铁律 (实测防亏指南)', [
          { left: '树果/野花/平菇(2碎钱)煮花果茶/蒸蛋/鲜蔬 → 卖 10 碎钱', right: '净赚 2.5× 兼回体' },
          { left: '2天3茬作物(日均36)、果王(300~540)、龙虾(277)严禁做菜卖店', right: '全部直卖最赚' },
        ]);

        drawPosterFooterQR(ctx, W, H, isStar, shareUrl, '扫码打开《谷地档案》原材变现反查与背包清仓计算器');
      }
    }

    // 同步至 <img> 供手机端直接长按保存，并准备 Blob 供系统分享/下载
    const dataUrl = canvas.toDataURL('image/png');
    tk.poster.dataUrl = dataUrl;
    const pImg = A.$('#posterImg');
    if (pImg) pImg.src = dataUrl;

    canvas.toBlob((blob) => {
      tk.poster.blob = blob;
      const shareBtn = A.$('#pstNativeShareBtn');
      if (shareBtn && blob && navigator.canShare) {
        try {
          const f = new File([blob], `${tk.poster.title || 'glade-poster'}.png`, { type: 'image/png' });
          shareBtn.hidden = !navigator.canShare({ files: [f] });
        } catch {
          shareBtn.hidden = true;
        }
      }
    }, 'image/png');
  }

  function openPosterModal(payload) {
    const A = app();
    if (!A) return;
    tk.poster.payload = payload;
    tk.poster.skin = document.body.dataset.theme === 'paper' ? 'paper' : 'star';
    document.querySelectorAll('#pstSkins button').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.pstSkin === tk.poster.skin));
    });
    const modal = A.$('#posterModal');
    modal.hidden = false;
    modal.classList.remove('hp-closing');
    A.lockHybScroll();
    requestAnimationFrame(() => modal.classList.add('hp-in'));
    renderPosterCanvas();
  }

  function closePosterModal() {
    const A = app();
    const modal = A?.$('#posterModal');
    if (!modal || modal.hidden) return;
    modal.classList.remove('hp-in');
    modal.classList.add('hp-closing');
    setTimeout(() => {
      modal.hidden = true;
      modal.classList.remove('hp-closing');
      A.unlockHybScroll();
    }, 180);
  }

  const openItemPoster = (item) => openPosterModal({ kind: 'item', item });
  const openHybridPoster = () => openPosterModal({ kind: 'hybrid' });
  const openProfitPoster = () => openPosterModal({ kind: 'profit' });

  // ==================== 视图 4：谷地工坊四大工作台渲染 ====================
  async function openToolkit(opts = {}) {
    const A = app();
    if (!A) return;
    if (opts.tab && ['daily', 'cart', 'calc', 'habitat'].includes(opts.tab)) {
      tk.tab = opts.tab;
    }
    syncTkTabsUI();
    const box = A.$('#tkBody');
    if (box && !A.eco.built) {
      box.innerHTML = `<div class="tk-loading">${gi('sparkle', 16)} 正在装载谷地工坊全物产索引与星屿航线数据…</div>`;
    }
    await A.buildEcoIndex();
    syncBadges();
    renderToolkitBody();
  }

  function syncTkTabsUI() {
    document.querySelectorAll('#tkTabs .tk-tab').forEach((b) => {
      b.setAttribute('aria-selected', String(b.dataset.tkTab === tk.tab));
    });
  }

  function renderToolkitBody() {
    const A = app();
    const box = A?.$('#tkBody');
    if (!A || !box) return;
    if (tk.tab === 'daily') renderDailyTab(box);
    else if (tk.tab === 'cart') renderCartTab(box);
    else if (tk.tab === 'calc') renderCalcTab(box);
    else if (tk.tab === 'habitat') renderHabitatTab(box);
  }

  // -------------------- Tab 1: 每日待办手账（友邻送礼打卡 + 稀有鱼虫盯盘雷达） --------------------
  function recommendEasyGifts(nb) {
    const A = app();
    const likes = String(nb['喜爱'] || '').split(/[、,，]/).map((s) => s.trim()).filter(Boolean);
    return likes.map((gName) => {
      const hit = findItemAcrossAll(gName);
      const price = hit ? (A.num(hit['售价']) || 999) : 500;
      const cat = hit?._cat || '';
      // 原料/作物成本最低最易得，其次是可烹饪料理
      const easeScore = cat === 'materials' ? 1 : cat === 'plants' ? 2 : cat === 'foods' ? 3 : 4;
      return { name: gName, item: hit, price, easeScore };
    }).sort((a, b) => a.easeScore - b.easeScore || a.price - b.price);
  }

  function renderDailyTab(box) {
    const A = app();
    const today = localDateStr();
    if (tk.daily.date !== today) {
      tk.daily.date = today;
      tk.daily.gifted = {};
    }
    const neighbors = A.cache.neighbors || [];
    const creatures = A.cache.creatures || [];
    const info = A.currentTimeInfo();

    const giftedCount = neighbors.filter((n) => tk.daily.gifted[n['名称']]).length;
    const pct = neighbors.length ? Math.round((giftedCount / neighbors.length) * 100) : 0;

    const watchedList = [...tk.watch]
      .map((nm) => creatures.find((c) => c['名称'] === nm))
      .filter(Boolean);
    const activeWatched = watchedList.filter((c) => isCreatureActiveNow(c, info));
    const waitingWatched = watchedList.filter((c) => !isCreatureActiveNow(c, info));

    // 推荐一键盯盘的 5星 限时/雨雪稀有生物（方便新玩家一键体验）
    const suggestedRares = creatures
      .filter((c) => !tk.watch.has(c['名称']) && (A.num(c['稀有度']) || 0) >= 4 && (c['出没时间'] !== '全天' || c['活跃天气'] !== '任意天气'))
      .sort((a, b) => (A.num(b['售价']) || 0) - (A.num(a['售价']) || 0))
      .slice(0, 6);

    const renderWatchCard = (c, isNow) => {
      const cond = [c['出没时间'] || '全天', c['活跃天气'] || '任意天气', c['出没地'] || ''].filter(Boolean).join(' · ');
      return `<div class="tk-watch-card ${isNow ? 'live' : ''}">
        <div class="twc-ic" data-jump-item="creatures:${A.esc(c['名称'])}">${A.icon(c)}</div>
        <div class="twc-main" data-jump-item="creatures:${A.esc(c['名称'])}">
          <div class="twc-top">
            <b>${A.esc(c['名称'])}</b>
            <span class="twc-st ${isNow ? 'on' : ''}">${isNow ? `${gi('live-dot', 11)}<span>此刻出没中 · 已置顶首页</span>` : `${gi('hourglass', 12)}<span>等待出没窗口</span>`}</span>
          </div>
          <div class="twc-sub">${A.esc(cond)}${c['售价'] ? ` · ${gi('coins', 13)} ${A.esc(c['售价'])} 碎钱` : ''}</div>
        </div>
        <button type="button" class="twc-rm" data-unwatch="${A.esc(c['名称'])}" title="取消盯盘">取消</button>
      </div>`;
    };

    box.innerHTML = `
      <div class="tk-summary-strip">
        <div class="tk-kpi">
          <span>${gi('calendar', 14)} 今日星历手账 (${A.esc(today)})</span>
          <b>已问候 ${giftedCount} / ${neighbors.length} 位友邻</b>
          <div class="tk-prog"><i style="width:${pct}%"></i></div>
        </div>
        <div class="tk-kpi">
          <span>${gi('fire', 14)} 满勤问候连击</span>
          <b>${tk.daily.streak} <small>天连续满勤</small></b>
          <small class="tk-muted">每日 00:00 自动刷新送礼打卡</small>
        </div>
        <div class="tk-kpi">
          <span>${gi('bell-ringing', 14)} 稀有鱼虫盯盘雷达</span>
          <b>${activeWatched.length} <small>只此刻出没</small> / 共 ${watchedList.length} 只</b>
          <small class="tk-muted">当前环境：${A.esc(info.activePeriod)} · ${A.esc(A.state.simWeather)}</small>
        </div>
      </div>

      <section class="tk-panel">
        <div class="tk-panel-head">
          <div>
            <h2>${gi('bell-ringing', 18)} 稀有鱼虫盯盘雷达 <small>出没时自动置顶至首页「此刻谷地」天幕</small></h2>
            <p>在任意生物详情卡或下方高价狩猎榜点击「${gi('bell', 13)} 盯盘」，一旦当前时段或天气满足条件即刻置顶提醒。</p>
          </div>
          <button type="button" class="tk-link-btn" data-goto-hunt="1">${gi('butterfly', 15)}<span>去高价鱼虫榜挑目标 →</span></button>
        </div>
        ${watchedList.length ? `
          <div class="tk-watch-grid">
            ${activeWatched.map((c) => renderWatchCard(c, true)).join('')}
            ${waitingWatched.map((c) => renderWatchCard(c, false)).join('')}
          </div>
        ` : `
          <div class="tk-empty-box">
            <p>还没有添加盯盘物种。点选下方传说 / 限定稀有生物即可一键开启实时出没盯盘：</p>
            <div class="tk-sug-chips">
              ${suggestedRares.map((c) => `<button type="button" class="tk-sug-chip" data-add-watch="${A.esc(c['名称'])}">${gi('bell', 13)}<span>+ ${A.esc(c['名称'])}</span><small>(${A.esc(c['出没时间'] !== '全天' ? c['出没时间'] : c['活跃天气'])}${c['售价'] ? ` · ${A.esc(c['售价'])}碎钱` : ''})</small></button>`).join('')}
            </div>
          </div>
        `}
      </section>

      <section class="tk-panel">
        <div class="tk-panel-head">
          <div>
            <h2>${gi('gift', 18)} 12 友邻每日送礼打卡 <small>自动置顶最易获取的高好感最爱礼</small></h2>
            <p>点礼物标签可直接查看菜谱配方或采集产地；满 12 人自动累计满勤天数。</p>
          </div>
          <div class="tk-head-acts">
            ${giftedCount < neighbors.length ? `<button type="button" class="tk-btn-lite" id="tkMarkAllGift">${gi('check', 13)}<span>一键全部打卡</span></button>` : ''}
            ${giftedCount > 0 ? `<button type="button" class="tk-btn-lite" id="tkResetGift">${gi('undo', 13)}<span>重置今日</span></button>` : ''}
          </div>
        </div>

        <div class="tk-nb-grid">
          ${neighbors.map((nb) => {
            const nm = nb['名称'];
            const done = !!tk.daily.gifted[nm];
            const gifts = recommendEasyGifts(nb);
            const rewards = Array.isArray(nb['亲密度']) ? nb['亲密度'] : [];
            const rewardHint = rewards.length ? `亲密度解锁：${rewards.slice(-2).join(' / ')}` : '';
            return `<article class="tk-nb-card ${done ? 'done' : ''}">
              <div class="tnb-top">
                <div class="tnb-ava" data-jump-item="neighbors:${A.esc(nm)}">${A.icon(nb)}</div>
                <div class="tnb-info" data-jump-item="neighbors:${A.esc(nm)}">
                  <div class="tnb-name-row">
                    <b>${A.esc(nm)}</b>
                    ${nb['生日'] ? `<span class="tnb-bday">${gi('cake', 12)}<span>${A.esc(nb['生日'])}</span></span>` : ''}
                  </div>
                  <span class="tnb-meta">${A.esc([nb['星系'], nb['职业']].filter(Boolean).join(' · ') || '谷地友邻')}</span>
                </div>
                <button type="button" class="tnb-check ${done ? 'on' : ''}" data-gift-nb="${A.esc(nm)}" aria-pressed="${done}">
                  ${done ? `${gi('check', 12)}<span>已送礼</span>` : `${gi('gift', 13)}<span>打卡</span>`}
                </button>
              </div>
              <div class="tnb-gifts">
                <span class="tnb-glbl">${gi('star-fill', 11)} 最爱速递：</span>
                ${gifts.length ? gifts.map((g, gi) => {
                  const craftFood = g.item && g.item._cat === 'foods' && g.item['食材配方'];
                  return `<span class="tnb-gchip ${gi === 0 ? 'best' : ''}" role="button" tabindex="0" data-gift-tok="${A.esc(g.name)}" title="${craftFood ? '点击查看菜谱，可加入备料车' : '点击查看获取途径'}">${gi === 0 ? '荐·' : ''}${A.esc(g.name)}</span>`;
                }).join('') : '<small class="tk-muted">待旅人协力补充喜好</small>'}
              </div>
              ${rewardHint ? `<div class="tnb-rew">${A.esc(rewardHint)}</div>` : ''}
            </article>`;
          }).join('')}
        </div>
      </section>
    `;

    // 事件绑定
    box.querySelectorAll('[data-jump-item]').forEach((el) => {
      el.onclick = () => {
        const [cat, nm] = el.dataset.jumpItem.split(':');
        A.openItemDeepLink(cat, nm);
      };
    });
    box.querySelectorAll('[data-unwatch]').forEach((btn) => {
      btn.onclick = () => toggleWatchCreature(btn.dataset.unwatch);
    });
    box.querySelectorAll('[data-add-watch]').forEach((btn) => {
      btn.onclick = () => toggleWatchCreature(btn.dataset.addWatch);
    });
    const gotoHunt = box.querySelector('[data-goto-hunt]');
    if (gotoHunt) {
      gotoHunt.onclick = () => {
        tk.tab = 'calc';
        tk.calc.mode = 'hunt';
        syncTkTabsUI();
        renderToolkitBody();
      };
    }
    box.querySelectorAll('[data-gift-nb]').forEach((btn) => {
      btn.onclick = () => toggleNeighborGift(btn.dataset.giftNb);
    });
    box.querySelectorAll('[data-gift-tok]').forEach((chip) => {
      chip.onclick = () => {
        const hit = findItemAcrossAll(chip.dataset.giftTok);
        if (hit) A.openItemDeepLink(hit._cat, hit['名称']);
      };
    });
    const markAll = box.querySelector('#tkMarkAllGift');
    if (markAll) {
      markAll.onclick = () => {
        neighbors.forEach((n) => { tk.daily.gifted[n['名称']] = true; });
        if (tk.daily.lastFullDate !== today) {
          tk.daily.streak = (tk.daily.lastFullDate === yesterdayStr() ? tk.daily.streak : 0) + 1;
          tk.daily.lastFullDate = today;
        }
        saveDaily();
        A.showToast(`今日 ${neighbors.length} 位友邻已全部打卡！`, 3400, 'confetti');
        renderToolkitBody();
      };
    }
    const resetBtn = box.querySelector('#tkResetGift');
    if (resetBtn) {
      resetBtn.onclick = () => {
        tk.daily.gifted = {};
        saveDaily();
        renderToolkitBody();
      };
    }
  }

  // -------------------- Tab 2: 造景 / 烹饪「备料购物车」+ 星海自动采集航线 --------------------
  function aggregateCartMaterials() {
    const A = app();
    const furn = A.cache.furniture || [];
    const foods = A.cache.foods || [];
    const matMap = new Map();
    const validEntries = [];

    for (const entry of tk.cart.items) {
      const pool = entry.cat === 'furniture' ? furn : foods;
      const item = pool.find((x) => x['名称'] === entry.name);
      if (!item) continue;
      const recipeField = entry.cat === 'furniture' ? item['制作材料'] : item['食材配方'];
      const parts = parseRecipeList(recipeField);
      validEntries.push({ ...entry, item, parts });

      for (const p of parts) {
        const need = p.qty * entry.qty;
        if (!matMap.has(p.name)) {
          const matItem = findItemAcrossAll(p.name);
          // 查找星屿产地（精确命中 + 前缀模糊如 寒松木 -> 寒松）
          let islets = A.eco.isletsByItem.get(p.name) || [];
          if (!islets.length && A.ss.data?.islets) {
            const stem = p.name.replace(/(木|矿|石|果|花|草|叶)$/, '');
            if (stem.length >= 2) {
              islets = A.ss.data.islets
                .filter((isl) => isl.prods.some((pr) => pr.name.includes(p.name) || p.name.includes(pr.name) || pr.name.includes(stem)))
                .map((isl) => ({ id: isl.id, name: isl.name, region: isl.region }));
            }
          }
          matMap.set(p.name, {
            name: p.name,
            totalQty: 0,
            sources: [],
            matItem,
            islets,
            hint: matItem?.['获得途径'] || matItem?.['产地'] || (islets.length ? '星海浮岛采集' : '谷地采集 / 种植 / 商店'),
          });
        }
        const rec = matMap.get(p.name);
        rec.totalQty += need;
        rec.sources.push(`${entry.name}×${entry.qty} (需${need})`);
      }
    }

    const materials = [...matMap.values()].sort((a, b) => {
      const ca = tk.cart.checkedMats[a.name] ? 1 : 0;
      const cb = tk.cart.checkedMats[b.name] ? 1 : 0;
      return ca - cb || b.islets.length - a.islets.length || b.totalQty - a.totalQty;
    });
    return { validEntries, materials };
  }

  async function launchStarseaAutoRoute(materials) {
    const A = app();
    if (!A) return;
    await Promise.all([A.ensureStarsea(), A.ensureSsMaps()]);

    // 仅针对尚未勾选“已备齐”且有星屿产出的原料做贪心集合覆盖
    const pending = materials.filter((m) => !tk.cart.checkedMats[m.name] && m.islets.length > 0);
    if (!pending.length) {
      A.showToast('当前待采原料均可在谷地本岛获取，或已全部勾选备齐');
      return;
    }

    const mappedRegionById = new Map();
    const coordsById = new Map();
    for (const reg of A.ssMaps.data?.regions || []) {
      for (const [id, pt] of Object.entries(reg.points || {})) {
        mappedRegionById.set(String(id), reg);
        coordsById.set(String(id), pt);
      }
    }

    const uncovered = new Set(pending.map((m) => m.name));
    const chosenIds = [];
    const coveredByIslet = new Map();

    while (uncovered.size > 0) {
      let bestId = '';
      let bestGain = [];
      let bestMapped = false;

      for (const isl of A.ss.data?.islets || []) {
        if (chosenIds.includes(isl.id)) continue;
        const gain = pending
          .filter((m) => uncovered.has(m.name) && m.islets.some((x) => String(x.id) === String(isl.id)))
          .map((m) => m.name);
        if (!gain.length) continue;
        const isMapped = mappedRegionById.has(String(isl.id));
        if (
          gain.length > bestGain.length ||
          (gain.length === bestGain.length && isMapped && !bestMapped)
        ) {
          bestId = String(isl.id);
          bestGain = gain;
          bestMapped = isMapped;
        }
      }
      if (!bestId) break;
      chosenIds.push(bestId);
      coveredByIslet.set(bestId, bestGain);
      bestGain.forEach((nm) => uncovered.delete(nm));
    }

    if (!chosenIds.length) {
      A.showToast('未匹配到可串联的星海浮岛节点');
      return;
    }

    // 按星区分组，并在每个星区内从航站出发按最近邻排序，挑选站点数最多的主星区首先打开
    const byRegion = new Map();
    for (const id of chosenIds) {
      const regName = mappedRegionById.get(id)?.['名称'] || A.ss.byId.get(id)?.region || '禾夏H83区';
      if (!byRegion.has(regName)) byRegion.set(regName, []);
      byRegion.get(regName).push(id);
    }

    const orderedAll = [];
    let primaryRegion = '';
    let maxStops = -1;

    for (const [regName, ids] of byRegion.entries()) {
      const regObj = (A.ssMaps.data?.regions || []).find((r) => r['名称'] === regName);
      const pool = [...ids];
      const sortedRegIds = [];
      let curPt = regObj?.station || (coordsById.get(pool[0]) || [0, 0]);
      while (pool.length) {
        let bestIdx = 0, bestDist = Infinity;
        pool.forEach((cid, idx) => {
          const pt = coordsById.get(cid);
          const d = pt ? Math.hypot(pt[0] - curPt[0], pt[1] - curPt[1]) : 99999;
          if (d < bestDist) { bestDist = d; bestIdx = idx; }
        });
        const nextId = pool.splice(bestIdx, 1)[0];
        sortedRegIds.push(nextId);
        if (coordsById.get(nextId)) curPt = coordsById.get(nextId);
      }
      orderedAll.push(...sortedRegIds);
      if (regObj && sortedRegIds.length > maxStops) {
        maxStops = sortedRegIds.length;
        primaryRegion = regName;
      }
    }

    if (!primaryRegion) primaryRegion = '禾夏H83区';
    const firstInPrimary = orderedAll.find((id) => (mappedRegionById.get(id)?.['名称'] || A.ss.byId.get(id)?.region) === primaryRegion) || orderedAll[0];

    A.ss.route = orderedAll;
    A.ss.mode = 'route';
    A.ss.region = primaryRegion;
    A.ss.q = '';
    if (firstInPrimary) A.ss.activeId = firstInPrimary;

    A.showView('starsea');
    A.renderStarsea();
    const coveredTotal = pending.length - uncovered.size;
    const regionNote = byRegion.size > 1 ? `（跨 ${byRegion.size} 个星区，切换星区标签可看其余航段）` : '';
    A.showToast(`已自动串联 ${orderedAll.length} 座采集星屿，覆盖 ${coveredTotal} 种待采原料${regionNote}`, 4500, 'planet');
  }

  function renderCartTab(box) {
    const A = app();
    const { validEntries, materials } = aggregateCartMaterials();
    const checkedCount = materials.filter((m) => tk.cart.checkedMats[m.name]).length;
    const starseaMatCount = materials.filter((m) => !tk.cart.checkedMats[m.name] && m.islets.length > 0).length;

    // 快速搜索候选（全部可制作家具 302 + 有配方的料理 153）
    const q = tk.cart.q.trim().toLowerCase();
    let searchHits = [];
    if (q) {
      const furnHits = (A.cache.furniture || [])
        .filter((x) => x['制作材料'] && (String(x['名称']).toLowerCase().includes(q) || String(x['所属套组'] || '').toLowerCase().includes(q) || String(x['制作材料']).toLowerCase().includes(q)))
        .slice(0, 8)
        .map((x) => ({ cat: 'furniture', item: x, sub: `家具 · ${x['制作材料']}` }));
      const foodHits = (A.cache.foods || [])
        .filter((x) => x['食材配方'] && (String(x['名称']).toLowerCase().includes(q) || String(x['食材配方']).toLowerCase().includes(q)))
        .slice(0, 8)
        .map((x) => ({ cat: 'foods', item: x, sub: `料理 · ${x['食材配方']}` }));
      searchHits = [...furnHits, ...foodHits].slice(0, 10);
    }

    // 推荐一键体验预设（空车时展示）
    const sampleCrafts = [
      ...(A.cache.furniture || []).filter((x) => x['制作材料']).slice(0, 3).map((x) => ({ cat: 'furniture', name: x['名称'], tag: '造景家具' })),
      ...(A.cache.foods || []).filter((x) => x['食材配方'] && (A.num(x['体力恢复']) || 0) >= 60).slice(0, 3).map((x) => ({ cat: 'foods', name: x['名称'], tag: '高回体料理' })),
    ];

    box.innerHTML = `
      <div class="tk-cart-search-bar">
        <div class="tk-search-input-wrap">
          <span>${gi('search', 16)}</span>
          <input type="search" id="tkCartSearch" value="${A.esc(tk.cart.q)}" placeholder="快速搜可制作家具、套组名或菜谱加入备料车（如：篝火、寒梅、外婆菜饭）…" autocomplete="off">
          ${tk.cart.q ? '<button type="button" id="tkCartSearchClear" class="tk-s-clr">×</button>' : ''}
        </div>
        ${q ? `
          <div class="tk-search-results">
            ${searchHits.length ? searchHits.map((h) => `
              <div class="tk-sr-row">
                <div class="tk-sr-ic">${A.icon(h.item)}</div>
                <div class="tk-sr-info">
                  <b>${A.esc(h.item['名称'])}</b>
                  <small>${A.esc(h.sub)}</small>
                </div>
                <button type="button" class="tk-sr-add" data-cart-add="${h.cat}:${A.esc(h.item['名称'])}">+ 加备料 (已加 ${cartQtyOf(h.cat, h.item['名称'])})</button>
              </div>
            `).join('') : '<div class="tk-sr-empty">没有找到含制作材料/食材配方的对应图纸或菜谱</div>'}
          </div>
        ` : ''}
      </div>

      ${!validEntries.length ? `
        <div class="tk-panel tk-empty-box">
          <div class="tk-empty-art" aria-hidden="true">${giArt('craft-basket', 72)}</div>
          <h3>备料购物车还是空的</h3>
          <p>在图鉴中浏览<b>可制作家具</b>、<b>料理菜谱</b>或<b>小栖地缺件</b>时点「${gi('basket', 14)} 加入备料车」，或在上方直接搜索名称，即可自动汇总全部底层木材、矿石与食材，并一键生成星海跳岛采集航线！</p>
          <div class="tk-sug-chips">
            ${sampleCrafts.map((s) => `<button type="button" class="tk-sug-chip" data-cart-add="${s.cat}:${A.esc(s.name)}">${gi('basket', 13)}<span>+ ${A.esc(s.name)}</span><small>(${s.tag})</small></button>`).join('')}
          </div>
        </div>
      ` : `
        <div class="tk-cart-workbench">
          <!-- 左栏：已选造景家具与烹饪菜谱 -->
          <section class="tk-panel">
            <div class="tk-panel-head">
              <div>
                <h2>${gi('clipboard', 18)} 待制作清单 (${validEntries.length} 款 · 共 ${validEntries.reduce((s, x) => s + x.qty, 0)} 件)</h2>
                <p>自由增减制作份数，右侧原材料总表实时重算</p>
              </div>
              <button type="button" class="tk-btn-lite danger" id="tkCartClearBtn">清空清单</button>
            </div>
            <div class="tk-cart-items">
              ${validEntries.map((e) => `
                <div class="tk-ci-row">
                  <div class="tk-ci-ic" data-jump-item="${e.cat}:${A.esc(e.name)}">${A.icon(e.item)}</div>
                  <div class="tk-ci-body" data-jump-item="${e.cat}:${A.esc(e.name)}">
                    <b>${A.esc(e.name)}</b>
                    <small>${A.esc(e.parts.map((p) => `${p.name}×${p.qty * e.qty}`).join('、'))}</small>
                  </div>
                  <div class="tk-stepper">
                    <button type="button" data-step="${e.cat}:${A.esc(e.name)}:-1" aria-label="减少">−</button>
                    <span>${e.qty}</span>
                    <button type="button" data-step="${e.cat}:${A.esc(e.name)}:1" aria-label="增加">+</button>
                  </div>
                </div>
              `).join('')}
            </div>
          </section>

          <!-- 右栏：自动合并底层原料总表 + 一键星海航线 -->
          <section class="tk-panel tk-mat-panel">
            <div class="tk-panel-head">
              <div>
                <h2>${gi('ore', 18)} 底层原料汇总 (${checkedCount} / ${materials.length} 已备齐)</h2>
                <p>点选原料右侧勾选框可划掉背包已有存货</p>
              </div>
              ${checkedCount > 0 ? `<button type="button" class="tk-btn-lite" id="tkUncheckMats">重置勾选</button>` : ''}
            </div>

            <div class="tk-route-banner">
              <div class="trb-txt">
                <b>${gi('planet', 16)} 星海浮岛自动配货航线</b>
                <span>${starseaMatCount > 0 ? `检测到 ${starseaMatCount} 种待采原料产自星海浮岛，可自动计算最少跳岛站数` : '当前未备齐原料均可在谷地本岛种植/采集，或已全部备齐'}</span>
              </div>
              <button type="button" class="tk-cta-gold" id="tkPlanRouteBtn" ${starseaMatCount === 0 ? 'disabled' : ''}>
                ${gi('planet', 16)}<span>一键生成星海采集航线</span>
              </button>
            </div>

            <div class="tk-mat-list">
              ${materials.map((m) => {
                const done = !!tk.cart.checkedMats[m.name];
                return `<div class="tk-mat-row ${done ? 'done' : ''}">
                  <button type="button" class="tk-mat-chk ${done ? 'on' : ''}" data-mat-chk="${A.esc(m.name)}" aria-pressed="${done}" title="标记已备齐">
                    ${done ? gi('check', 12) : ''}
                  </button>
                  <div class="tk-mat-ic" ${m.matItem ? `data-jump-item="${m.matItem._cat}:${A.esc(m.matItem['名称'])}"` : ''}>
                    ${A.icon(m.matItem || { 名称: m.name })}
                  </div>
                  <div class="tk-mat-main">
                    <div class="tk-mat-top">
                      <b>${A.esc(m.name)}</b>
                      <span class="tk-mat-qty">共需 ×${m.totalQty}</span>
                    </div>
                    <div class="tk-mat-src">用于：${A.esc(m.sources.join('；'))}</div>
                    <div class="tk-mat-where">
                      ${m.islets.length
                        ? m.islets.slice(0, 4).map((isl) => `<button type="button" class="tk-isl-chip" data-goto-isl="${A.esc(isl.id)}">${gi('planet', 12)}<span>${A.esc(isl.name)}</span></button>`).join('') + (m.islets.length > 4 ? `<small>+${m.islets.length - 4}岛</small>` : '')
                        : `<small class="tk-muted">${gi('map-pin', 12)} ${A.esc(m.hint)}</small>`}
                    </div>
                  </div>
                </div>`;
              }).join('')}
            </div>
          </section>
        </div>
      `}
    `;

    const sInput = box.querySelector('#tkCartSearch');
    if (sInput) {
      sInput.oninput = (e) => {
        tk.cart.q = e.target.value;
        const pos = e.target.selectionStart;
        renderCartTab(box);
        const again = box.querySelector('#tkCartSearch');
        if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch {} }
      };
    }
    const sClr = box.querySelector('#tkCartSearchClear');
    if (sClr) sClr.onclick = () => { tk.cart.q = ''; renderCartTab(box); };

    box.querySelectorAll('[data-cart-add]').forEach((btn) => {
      btn.onclick = () => {
        const [cat, nm] = btn.dataset.cartAdd.split(':');
        addToCart(cat, nm, 1);
      };
    });
    box.querySelectorAll('[data-step]').forEach((btn) => {
      btn.onclick = () => {
        const parts = btn.dataset.step.split(':');
        const cat = parts[0];
        const delta = Number(parts.pop());
        const nm = parts.slice(1).join(':');
        addToCart(cat, nm, delta, true);
        renderCartTab(box);
      };
    });
    box.querySelectorAll('[data-mat-chk]').forEach((btn) => {
      btn.onclick = () => {
        const nm = btn.dataset.matChk;
        if (tk.cart.checkedMats[nm]) delete tk.cart.checkedMats[nm];
        else tk.cart.checkedMats[nm] = true;
        saveCart();
        renderCartTab(box);
      };
    });
    box.querySelectorAll('[data-jump-item]').forEach((el) => {
      el.onclick = () => {
        const [cat, nm] = el.dataset.jumpItem.split(':');
        A.openItemDeepLink(cat, nm);
      };
    });
    box.querySelectorAll('[data-goto-isl]').forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.gotoIsl;
        A.showView('starsea');
        A.ensureStarsea().then(() => {
          const isl = A.ss.byId.get(id);
          if (isl && A.ss.data.regions.includes(isl.region)) A.ss.region = isl.region;
          A.ss.mode = 'sector';
          A.ss.activeId = id;
          A.renderStarsea();
        });
      };
    });
    const clrBtn = box.querySelector('#tkCartClearBtn');
    if (clrBtn) {
      clrBtn.onclick = () => {
        tk.cart.items = [];
        tk.cart.checkedMats = {};
        saveCart();
        renderCartTab(box);
      };
    }
    const unchkBtn = box.querySelector('#tkUncheckMats');
    if (unchkBtn) {
      unchkBtn.onclick = () => {
        tk.cart.checkedMats = {};
        saveCart();
        renderCartTab(box);
      };
    }
    const routeBtn = box.querySelector('#tkPlanRouteBtn');
    if (routeBtn) {
      routeBtn.onclick = () => launchStarseaAutoRoute(materials);
    }
  }

  // -------------------- Tab 3: 谷地致富 & 料理溢价精算器 --------------------
  function renderCalcTab(box) {
    const A = app();
    const mode = tk.calc.mode;

    let bodyHTML = '';
    if (mode === 'crop') {
      const allCrops = (A.cache.plants || []).filter((p) => p['类别'] === '作物' && A.num(p['售价']) != null);
      // 建立分组 -> 梦幻果王售价对照表
      const kingPriceByGroup = new Map();
      for (const c of allCrops) {
        if (c['果实类型'] === '梦幻果王' && c['分组']) {
          kingPriceByGroup.set(c['分组'], A.num(c['售价']) || 0);
        }
      }
      const cropTypes = [...new Set(allCrops.map((c) => c['类型']).filter(Boolean))];
      const fruitModes = ['普通', '丰硕', '奇异', '梦幻果王', '焕彩果王'];

      let rows = allCrops
        .filter((c) => (c['果实类型'] || '普通') === tk.calc.cropFruit)
        .filter((c) => (!tk.calc.cropType || c['类型'] === tk.calc.cropType))
        .map((c) => {
          const daysMatch = /([\d.]+)\s*天/.exec(String(c['成熟周期'] || ''));
          const days = daysMatch ? Math.max(0.5, parseFloat(daysMatch[1])) : 1;
          const harvests = Math.max(1, A.num(c['收获茬数']) || 1);
          const price = A.num(c['售价']) || 0;
          const total = price * harvests;
          const daily = +(total / days).toFixed(1);
          const king = kingPriceByGroup.get(c['分组']) || 0;
          return { item: c, days, harvests, price, total, daily, king };
        });

      const sorters = {
        daily: (a, b) => b.daily - a.daily || b.total - a.total,
        total: (a, b) => b.total - a.total || b.daily - a.daily,
        price: (a, b) => b.price - a.price || b.daily - a.daily,
        fast: (a, b) => a.days - b.days || b.daily - a.daily,
      };
      rows.sort(sorters[tk.calc.cropSort] || sorters.daily);
      const maxDaily = Math.max(1, ...rows.map((r) => r.daily));
      const top1 = rows[0];

      bodyHTML = `
        <div class="tk-calc-controls">
          <div class="tk-pill-group">
            ${fruitModes.map((fm) => `<button type="button" class="tk-f-pill" data-crop-fruit="${fm}" aria-pressed="${tk.calc.cropFruit === fm}">${fm === '普通' ? `${gi('sprout', 14)}<span>普通基准</span>` : fm === '梦幻果王' ? `${gi('crown', 14)}<span>梦幻果王</span>` : fm === '焕彩果王' ? `${gi('shooting-star', 14)}<span>焕彩果王</span>` : `${gi('sparkle', 14)}<span>${fm}果实</span>`}</button>`).join('')}
          </div>
          <div class="tk-sel-group">
            <select id="tkCropTypeSel">
              <option value="">全部作物类型</option>
              ${cropTypes.map((t) => `<option value="${A.esc(t)}" ${tk.calc.cropType === t ? 'selected' : ''}>${A.esc(t)}</option>`).join('')}
            </select>
            <select id="tkCropSortSel">
              <option value="daily" ${tk.calc.cropSort === 'daily' ? 'selected' : ''}>按日均碎钱排序</option>
              <option value="total" ${tk.calc.cropSort === 'total' ? 'selected' : ''}>按单株总产排序</option>
              <option value="price" ${tk.calc.cropSort === 'price' ? 'selected' : ''}>按单果售价排序</option>
              <option value="fast" ${tk.calc.cropSort === 'fast' ? 'selected' : ''}>按成熟最快排序</option>
            </select>
          </div>
        </div>
        ${top1 ? `<div class="tk-highlight-tip">${gi('lightbulb', 15)} 当前筛选收益榜首：<b>${A.esc(top1.item['名称'])}</b>（周期 ${top1.days} 天 · 可收 ${top1.harvests} 茬 · 单株总产 <b>${top1.total}</b> 碎钱 · 日均 <b>${top1.daily} 碎钱/天</b>${top1.king ? ` · 变异梦幻果王单颗可达 <b>${top1.king}</b> 碎钱` : ''}）</div>` : ''}
        <div class="tk-rank-table">
          ${rows.map((r, idx) => `
            <div class="tk-rank-row" data-jump-item="plants:${A.esc(r.item['名称'])}">
              <span class="tk-rk-no ${idx < 3 ? 'top' : ''}">${idx + 1}</span>
              <div class="tk-rk-ic">${A.icon(r.item)}</div>
              <div class="tk-rk-main">
                <div class="tk-rk-title">
                  <b>${A.esc(r.item['名称'])}</b>
                  <span class="tk-tag-lite">${A.esc(r.item['类型'] || '作物')}</span>
                  ${r.item['产地'] ? `<span class="tk-tag-lite">${A.esc(r.item['产地'])}</span>` : ''}
                </div>
                <div class="tk-bar-wrap">
                  <div class="tk-bar"><i style="width:${Math.max(6, Math.round((r.daily / maxDaily) * 100))}%"></i></div>
                  <small>${r.days}天成熟 · ${r.harvests}茬 × ${r.price}碎钱 = 总产 ${r.total}${r.king && tk.calc.cropFruit !== '梦幻果王' ? ` · ${gi('crown', 12)} 果王 ${r.king}` : ''}</small>
                </div>
              </div>
              <div class="tk-rk-metric">
                <b>${r.daily}</b>
                <small>碎钱 / 天</small>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    } else if (mode === 'food') {
      const allFoods = (A.cache.foods || []).filter((f) => A.num(f['体力恢复']) != null || A.num(f['售价']) != null);
      const tools = [...new Set(allFoods.map((f) => f['厨具']).filter(Boolean))];

      let rows = allFoods
        .filter((f) => (!tk.calc.foodBuffOnly || (f['食用效果'] && String(f['食用效果']).trim())))
        .filter((f) => (!tk.calc.foodTool || f['厨具'] === tk.calc.foodTool))
        .map((f) => {
          const energy = A.num(f['体力恢复']) || 0;
          const price = A.num(f['售价']) || 0;
          const parts = parseRecipeList(f['食材配方']);
          const ingCount = parts.reduce((s, p) => s + p.qty, 0);
          const eff = ingCount > 0 ? +(energy / ingCount).toFixed(1) : energy;
          // 估算精确具名原料成本（泛类词如“蔬菜/水果”按常见基础作物 10 碎钱估算并标注）
          let rawCost = 0;
          let approx = false;
          for (const p of parts) {
            const hit = findItemAcrossAll(p.name);
            if (hit && A.num(hit['售价']) != null) rawCost += (A.num(hit['售价']) || 0) * p.qty;
            else { rawCost += 10 * p.qty; approx = true; }
          }
          const margin = parts.length ? price - rawCost : 0;
          return { item: f, energy, price, parts, ingCount, eff, rawCost, approx, margin };
        });

      const sorters = {
        eff: (a, b) => b.eff - a.eff || b.energy - a.energy,
        energy: (a, b) => b.energy - a.energy || b.eff - a.eff,
        price: (a, b) => b.price - a.price || b.energy - a.energy,
        margin: (a, b) => b.margin - a.margin || b.price - a.price,
      };
      rows.sort(sorters[tk.calc.foodSort] || sorters.eff);
      const maxEff = Math.max(1, ...rows.map((r) => r.eff));

      bodyHTML = `
        <div class="tk-calc-controls">
          <div class="tk-pill-group">
            <button type="button" class="tk-f-pill" data-food-buff="0" aria-pressed="${!tk.calc.foodBuffOnly}">${gi('cooking-pot', 14)}<span>全部料理 (${allFoods.length})</span></button>
            <button type="button" class="tk-f-pill" data-food-buff="1" aria-pressed="${tk.calc.foodBuffOnly}">${gi('lightning', 14)}<span>含特殊增益 Buff</span></button>
          </div>
          <div class="tk-sel-group">
            <span class="tk-sel-wrap">
              ${gi('cooking-pot', 14)}
              <select id="tkFoodToolSel">
                <option value="">全部厨具</option>
                ${tools.map((t) => `<option value="${A.esc(t)}" ${tk.calc.foodTool === t ? 'selected' : ''}>${A.esc(t)}</option>`).join('')}
              </select>
            </span>
            <select id="tkFoodSortSel">
              <option value="eff" ${tk.calc.foodSort === 'eff' ? 'selected' : ''}>每份食材回体性价比</option>
              <option value="energy" ${tk.calc.foodSort === 'energy' ? 'selected' : ''}>单道总回体最高</option>
              <option value="price" ${tk.calc.foodSort === 'price' ? 'selected' : ''}>成菜售价最高</option>
              <option value="margin" ${tk.calc.foodSort === 'margin' ? 'selected' : ''}>相比原料溢价最高</option>
            </select>
          </div>
        </div>
        <div class="tk-rank-table">
          ${rows.slice(0, 80).map((r, idx) => {
            const inCart = cartQtyOf('foods', r.item['名称']);
            return `<div class="tk-rank-row">
              <span class="tk-rk-no ${idx < 3 ? 'top' : ''}">${idx + 1}</span>
              <div class="tk-rk-ic" data-jump-item="foods:${A.esc(r.item['名称'])}">${A.icon(r.item)}</div>
              <div class="tk-rk-main" data-jump-item="foods:${A.esc(r.item['名称'])}">
                <div class="tk-rk-title">
                  <b>${A.esc(r.item['名称'])}</b>
                  ${r.item['厨具'] ? `<span class="tk-tag-lite">${gi('cooking-pot', 12)}<span>${A.esc(r.item['厨具'])}</span></span>` : ''}
                  ${r.item['食用效果'] ? `<span class="tk-tag-buff">${gi('lightning', 12)}<span>${A.esc(r.item['食用效果'])}</span></span>` : ''}
                </div>
                <div class="tk-bar-wrap">
                  <div class="tk-bar amber"><i style="width:${Math.max(6, Math.round((r.eff / maxEff) * 100))}%"></i></div>
                  <small>回体 <b>+${r.energy}</b> · 耗材 ${r.ingCount || '?'} 份 (${A.esc(r.item['食材配方'] || '秘方')}) · 售价 ${r.price} 碎钱</small>
                </div>
              </div>
              <div class="tk-rk-metric">
                <b>+${r.eff}</b>
                <small>体力/食材</small>
              </div>
              ${r.item['食材配方'] ? `<button type="button" class="tk-mini-cart ${inCart ? 'on' : ''}" data-quick-cart="foods:${A.esc(r.item['名称'])}" title="加入烹饪备料车">${inCart ? `${gi('basket', 12)}×${inCart}` : '+备料'}</button>` : ''}
            </div>`;
          }).join('')}
        </div>
      `;
    } else {
      // 高价鱼虫狩猎榜
      const info = A.currentTimeInfo();
      const allCre = (A.cache.creatures || []).filter((c) => A.num(c['售价']) != null);
      const locs = [...new Set(allCre.map((c) => c['出没地']).filter(Boolean))];

      let rows = allCre
        .filter((c) => {
          if (tk.calc.huntFilter === 'now') return isCreatureActiveNow(c, info);
          if (tk.calc.huntFilter === 'weather') return c['活跃天气'] === '雨天' || c['活跃天气'] === '雪天';
          if (tk.calc.huntFilter === 'night') return c['出没时间'] === '夜晚';
          return true;
        })
        .filter((c) => (!tk.calc.huntLoc || c['出没地'] === tk.calc.huntLoc))
        .sort((a, b) => (A.num(b['售价']) || 0) - (A.num(a['售价']) || 0) || (A.num(b['稀有度']) || 0) - (A.num(a['稀有度']) || 0));

      const maxPrice = Math.max(1, ...rows.map((c) => A.num(c['售价']) || 0));

      bodyHTML = `
        <div class="tk-calc-controls">
          <div class="tk-pill-group">
            <button type="button" class="tk-f-pill" data-hunt-f="all" aria-pressed="${tk.calc.huntFilter === 'all'}">${gi('butterfly', 14)}<span>全部高价榜</span></button>
            <button type="button" class="tk-f-pill" data-hunt-f="now" aria-pressed="${tk.calc.huntFilter === 'now'}">${gi('live-dot', 11)}<span>此刻可抓 (${A.esc(info.activePeriod)})</span></button>
            <button type="button" class="tk-f-pill" data-hunt-f="weather" aria-pressed="${tk.calc.huntFilter === 'weather'}">${gi('cloud-rain', 14)}<span>雨雪稀有</span></button>
            <button type="button" class="tk-f-pill" data-hunt-f="night" aria-pressed="${tk.calc.huntFilter === 'night'}">${gi('moon', 14)}<span>夜晚限定</span></button>
          </div>
          <div class="tk-sel-group">
            <span class="tk-sel-wrap">
              ${gi('map-pin', 14)}
              <select id="tkHuntLocSel">
                <option value="">全部出没地</option>
                ${locs.map((l) => `<option value="${A.esc(l)}" ${tk.calc.huntLoc === l ? 'selected' : ''}>${A.esc(l)}</option>`).join('')}
              </select>
            </span>
          </div>
        </div>
        <div class="tk-rank-table">
          ${rows.slice(0, 80).map((c, idx) => {
            const p = A.num(c['售价']) || 0;
            const watched = tk.watch.has(c['名称']);
            const active = isCreatureActiveNow(c, info);
            return `<div class="tk-rank-row">
              <span class="tk-rk-no ${idx < 3 ? 'top' : ''}">${idx + 1}</span>
              <div class="tk-rk-ic" data-jump-item="creatures:${A.esc(c['名称'])}">${A.icon(c)}</div>
              <div class="tk-rk-main" data-jump-item="creatures:${A.esc(c['名称'])}">
                <div class="tk-rk-title">
                  <b>${A.esc(c['名称'])}</b>
                  ${active ? `<span class="tk-tag-live">${gi('live-dot', 10)}<span>此刻活跃</span></span>` : ''}
                  <span class="tk-tag-lite">${A.esc(c['出没地'] || c['细分'] || '谷地')}</span>
                </div>
                <div class="tk-bar-wrap">
                  <div class="tk-bar cyan"><i style="width:${Math.max(6, Math.round((p / maxPrice) * 100))}%"></i></div>
                  <small>${A.esc(c['出没时间'] || '全天')} · ${A.esc(c['活跃天气'] || '任意天气')}${c['产地'] ? ` · ${A.esc(c['产地'])}` : ''}</small>
                </div>
              </div>
              <div class="tk-rk-metric">
                <b>${p}</b>
                <small>碎钱</small>
              </div>
              <button type="button" class="tk-mini-cart ${watched ? 'watch-on' : ''}" data-quick-watch="${A.esc(c['名称'])}" title="开启出没盯盘">${gi(watched ? 'bell-ringing' : 'bell', 12)}${watched ? '盯盘中' : '盯盘'}</button>
            </div>`;
          }).join('')}
        </div>
      `;
    }

    box.innerHTML = `
      <div class="tk-route-banner">
        <div class="trb-txt">
          <b>${gi('coins', 16)} 全新「赚钱账本」已上线：原材变现反查 · 300款家具暴利榜 · 背包清仓计算器</b>
          <span>想知道竹子、铁矿、野果、农作物直接卖还是做成家具/料理卖更赚？一键查清溢价倍率与亏本避坑清单！</span>
        </div>
        <button type="button" class="tk-cta-gold" id="tkGotoProfitHubBtn">
          ${gi('trend-up', 16)}<span>打开赚钱账本 →</span>
        </button>
      </div>
      <section class="tk-panel">
        <div class="tk-subtabs" role="tablist">
          <button type="button" class="tk-subtab" data-calc-m="crop" aria-selected="${mode === 'crop'}">${gi('grains', 15)}<span>作物日均致富榜</span></button>
          <button type="button" class="tk-subtab" data-calc-m="food" aria-selected="${mode === 'food'}">${gi('cooking-pot', 15)}<span>料理回体 &amp; 增益榜</span></button>
          <button type="button" class="tk-subtab" data-calc-m="hunt" aria-selected="${mode === 'hunt'}">${gi('butterfly', 15)}<span>高价鱼虫狩猎榜</span></button>
        </div>
        ${bodyHTML}
      </section>
    `;

    const gotoPfBtn = box.querySelector('#tkGotoProfitHubBtn');
    if (gotoPfBtn) {
      gotoPfBtn.onclick = () => A.showView('profit', { tab: mode === 'food' ? 'cooking' : mode === 'crop' ? 'farmhunt' : 'guide' });
    }

    box.querySelectorAll('[data-calc-m]').forEach((b) => {
      b.onclick = () => { tk.calc.mode = b.dataset.calcM; renderCalcTab(box); };
    });
    box.querySelectorAll('[data-crop-fruit]').forEach((b) => {
      b.onclick = () => { tk.calc.cropFruit = b.dataset.cropFruit; renderCalcTab(box); };
    });
    const ctSel = box.querySelector('#tkCropTypeSel');
    if (ctSel) ctSel.onchange = () => { tk.calc.cropType = ctSel.value; renderCalcTab(box); };
    const csSel = box.querySelector('#tkCropSortSel');
    if (csSel) csSel.onchange = () => { tk.calc.cropSort = csSel.value; renderCalcTab(box); };

    box.querySelectorAll('[data-food-buff]').forEach((b) => {
      b.onclick = () => { tk.calc.foodBuffOnly = b.dataset.foodBuff === '1'; renderCalcTab(box); };
    });
    const ftSel = box.querySelector('#tkFoodToolSel');
    if (ftSel) ftSel.onchange = () => { tk.calc.foodTool = ftSel.value; renderCalcTab(box); };
    const fsSel = box.querySelector('#tkFoodSortSel');
    if (fsSel) fsSel.onchange = () => { tk.calc.foodSort = fsSel.value; renderCalcTab(box); };

    box.querySelectorAll('[data-hunt-f]').forEach((b) => {
      b.onclick = () => { tk.calc.huntFilter = b.dataset.huntF; renderCalcTab(box); };
    });
    const hlSel = box.querySelector('#tkHuntLocSel');
    if (hlSel) hlSel.onchange = () => { tk.calc.huntLoc = hlSel.value; renderCalcTab(box); };

    box.querySelectorAll('[data-jump-item]').forEach((el) => {
      el.onclick = () => {
        const [cat, nm] = el.dataset.jumpItem.split(':');
        A.openItemDeepLink(cat, nm);
      };
    });
    box.querySelectorAll('[data-quick-cart]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const [cat, nm] = btn.dataset.quickCart.split(':');
        addToCart(cat, nm, 1);
        renderCalcTab(box);
      };
    });
    box.querySelectorAll('[data-quick-watch]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        toggleWatchCreature(btn.dataset.quickWatch);
      };
    });
  }

  // -------------------- Tab 4: 34 座小栖地「差几件凑齐」智能配装 & 家具套组进度 --------------------
  function renderHabitatTab(box) {
    const A = app();
    const owned = buildOwnedNameSet();
    const habitats = A.cache.habitats || [];
    const furniture = A.cache.furniture || [];

    // 统计全部小栖地满足度
    const evals = habitats.map((h) => ({ hab: h, ev: evaluateHabitat(h, owned) }));
    const readyCount = evals.filter((x) => x.ev.ready).length;
    const nearCount = evals.filter((x) => x.ev.missingCount === 1).length;

    // 统计全部家具主题套组
    const setMap = new Map();
    for (const f of furniture) {
      const sName = f['所属套组'];
      if (!sName) continue;
      if (!setMap.has(sName)) setMap.set(sName, []);
      setMap.get(sName).push(f);
    }
    const sets = [...setMap.entries()].map(([name, items]) => {
      const got = items.filter((it) => A.isCollected({ ...it, _cat: 'furniture' })).length;
      const missingCrafts = items.filter((it) => !A.isCollected({ ...it, _cat: 'furniture' }) && it['制作材料']);
      return {
        name,
        items,
        got,
        total: items.length,
        pct: Math.round((got / items.length) * 100),
        done: got === items.length,
        missingCrafts,
      };
    }).sort((a, b) => (b.pct - a.pct) || (b.total - a.total) || a.name.localeCompare(b.name, 'zh'));

    const doneSets = sets.filter((s) => s.done).length;

    let innerHTML = '';
    if (tk.hab.sub === 'habitats') {
      const filtered = evals
        .filter(({ ev }) => {
          if (tk.hab.filter === 'ready') return ev.ready;
          if (tk.hab.filter === 'near') return ev.missingCount === 1;
          if (tk.hab.filter === 'craft') return !ev.ready && ev.missingCraftables.length > 0;
          return true;
        })
        .sort((a, b) => {
          const ra = a.ev.ready ? 2 : (a.ev.metCount / Math.max(1, a.ev.total));
          const rb = b.ev.ready ? 2 : (b.ev.metCount / Math.max(1, b.ev.total));
          return rb - ra || a.ev.missingCount - b.ev.missingCount;
        });

      innerHTML = `
        <div class="tk-calc-controls">
          <div class="tk-pill-group">
            <button type="button" class="tk-f-pill" data-hab-f="all" aria-pressed="${tk.hab.filter === 'all'}">全部栖地 (${habitats.length})</button>
            <button type="button" class="tk-f-pill" data-hab-f="ready" aria-pressed="${tk.hab.filter === 'ready'}">${gi('confetti', 14)}<span>已集齐可摆 (${readyCount})</span></button>
            <button type="button" class="tk-f-pill" data-hab-f="near" aria-pressed="${tk.hab.filter === 'near'}">${gi('fire', 14)}<span>仅差 1 项 (${nearCount})</span></button>
            <button type="button" class="tk-f-pill" data-hab-f="craft" aria-pressed="${tk.hab.filter === 'craft'}">${gi('wrench', 14)}<span>缺件可手工制作</span></button>
          </div>
          <small class="tk-muted">提示：在图鉴卡片右下角盖章「印 已收录」后，此处会自动核验所有小栖地满足度</small>
        </div>

        ${filtered.length ? `
          <div class="tk-hab-grid">
            ${filtered.map(({ hab, ev }) => `
              <article class="tk-hab-card ${ev.ready ? 'ready' : ''}">
                <div class="thc-head" data-jump-item="habitats:${A.esc(hab['名称'])}">
                  <img class="thc-cover" src="${A.esc(hab.icon || '')}" alt="" loading="lazy">
                  <div class="thc-title">
                    <div class="thc-top-line">
                      <b>${A.esc(hab['名称'])}</b>
                      <span class="thc-stars">${giStars(A.num(hab['星级']) || 1, A.num(hab['星级']) || 1, 11)}</span>
                    </div>
                    <span class="thc-meta">${A.esc([hab['布景位置'], hab['布景范围'], hab['吸引生物'] ? `吸引·${hab['吸引生物']}` : ''].filter(Boolean).join(' · '))}</span>
                    <span class="thc-status ${ev.ready ? 'ok' : ev.missingCount === 1 ? 'near' : ''}">
                      ${ev.ready ? `${gi('confetti', 13)} 已集齐 ${ev.metCount}/${ev.total}` : `已满足 ${ev.metCount}/${ev.total} · 差 ${ev.missingCount} 项`}
                    </span>
                  </div>
                </div>
                <div class="thc-reqs">
                  ${ev.details.map((d) => `
                    <span class="thc-req ${d.met ? 'ok' : 'miss'}" data-jump-hab="habitats:${A.esc(hab['名称'])}" title="${d.met ? `已拥有：${d.ownedMatches.map((m) => m.name).join('、')}` : '点击打开栖地详情查看全部候选家具'}">
                      ${d.met ? gi('check', 11) : gi('circle-dashed', 11)} ${A.esc(d.label)} ×${d.qty}
                    </span>
                  `).join('')}
                </div>
                ${ev.missingCraftables.length ? `
                  <button type="button" class="thc-cart-btn" data-hab-cart="${A.esc(hab['名称'])}">
                    ${gi('basket', 14)}<span>将 ${ev.missingCraftables.length} 项所缺可造家具加入备料车</span>
                  </button>
                ` : ''}
              </article>
            `).join('')}
          </div>
        ` : '<div class="tk-empty-box"><p>当前筛选下暂无对应小栖地，快去家具/植物图鉴里给已拥有的物品盖章收录吧！</p></div>'}
      `;
    } else {
      const q = tk.hab.setQ.trim().toLowerCase();
      const filteredSets = sets.filter((s) => {
        if (q && !s.name.toLowerCase().includes(q) && !s.items.some((x) => String(x['名称']).toLowerCase().includes(q))) return false;
        if (tk.hab.setFilter === 'done') return s.done;
        if (tk.hab.setFilter === 'partial') return s.got > 0 && !s.done;
        if (tk.hab.setFilter === 'craft') return s.missingCrafts.length > 0;
        return true;
      });

      innerHTML = `
        <div class="tk-calc-controls">
          <div class="tk-pill-group">
            <button type="button" class="tk-f-pill" data-set-f="all" aria-pressed="${tk.hab.setFilter === 'all'}">全部套组 (${sets.length})</button>
            <button type="button" class="tk-f-pill" data-set-f="partial" aria-pressed="${tk.hab.setFilter === 'partial'}">${gi('fire', 14)}<span>收集中</span></button>
            <button type="button" class="tk-f-pill" data-set-f="done" aria-pressed="${tk.hab.setFilter === 'done'}">${gi('confetti', 14)}<span>已集齐 (${doneSets})</span></button>
            <button type="button" class="tk-f-pill" data-set-f="craft" aria-pressed="${tk.hab.setFilter === 'craft'}">${gi('wrench', 14)}<span>含未收可制作件</span></button>
          </div>
          <input type="search" id="tkSetSearch" class="tk-inline-search" value="${A.esc(tk.hab.setQ)}" placeholder="搜套组名或家具名（如：寒梅、暖家）…">
        </div>

        <div class="tk-set-list">
          ${filteredSets.map((s) => {
            const open = tk.hab.openSets.has(s.name);
            return `<article class="tk-set-card ${s.done ? 'done' : ''}" data-set-card="${A.esc(s.name)}">
              <div class="tsc-head" role="button" tabindex="0" data-toggle-set="${A.esc(s.name)}">
                <div class="tsc-thumbs">
                  ${s.items.slice(0, 4).map((it) => `<span class="tsc-th">${A.icon(it)}</span>`).join('')}
                </div>
                <div class="tsc-info">
                  <div class="tsc-title-row">
                    <b>${A.esc(s.name)}</b>
                    <span class="tsc-cnt">${s.done ? `${gi('confetti', 13)} 已集齐` : `已收录 ${s.got} / ${s.total}`} (${s.pct}%)</span>
                  </div>
                  <div class="tk-prog"><i style="width:${s.pct}%"></i></div>
                </div>
                <span class="tsc-arrow">${gi(open ? 'caret-up' : 'caret-down', 12)} ${open ? '收起' : '展开'}</span>
              </div>
              ${open ? `
                <div class="tsc-body">
                  ${s.missingCrafts.length ? `
                    <div class="tsc-actions">
                      <button type="button" class="tk-inline-cta" data-set-cart="${A.esc(s.name)}">${gi('basket', 14)}<span>将本套 ${s.missingCrafts.length} 件未收录可造家具加入备料车</span></button>
                    </div>
                  ` : ''}
                  <div class="tsc-grid">
                    ${s.items.map((it) => {
                      const full = { ...it, _cat: 'furniture' };
                      const stamped = A.isCollected(full);
                      return `<div class="tsc-piece ${stamped ? 'stamped' : ''}">
                        <div class="tsp-ic" data-jump-item="furniture:${A.esc(it['名称'])}">${A.icon(it)}</div>
                        <div class="tsp-nm" data-jump-item="furniture:${A.esc(it['名称'])}">
                          <b>${A.esc(it['名称'])}</b>
                          <small>${it['制作材料'] ? `${gi('hammer', 11)} ${A.esc(it['制作材料'])}` : A.esc(it['获得途径'] || '商店/活动')}</small>
                        </div>
                        <button type="button" class="tsp-stamp ${stamped ? 'on' : ''}" data-stamp-piece="${A.esc(it['名称'])}" title="快速切换已收录印章">
                          ${stamped ? '印 已收' : `${gi('circle-dashed', 11)} 盖章`}
                        </button>
                      </div>`;
                    }).join('')}
                  </div>
                </div>
              ` : ''}
            </article>`;
          }).join('')}
        </div>
      `;
    }

    box.innerHTML = `
      <section class="tk-panel">
        <div class="tk-subtabs" role="tablist">
          <button type="button" class="tk-subtab" data-hab-sub="habitats" aria-selected="${tk.hab.sub === 'habitats'}">${gi('house', 15)}<span>34 座小栖地智能配装 (已齐 ${readyCount}/${habitats.length})</span></button>
          <button type="button" class="tk-subtab" data-hab-sub="sets" aria-selected="${tk.hab.sub === 'sets'}">${gi('couch', 15)}<span>家具主题套组画廊 (已齐 ${doneSets}/${sets.length})</span></button>
        </div>
        ${innerHTML}
      </section>
    `;

    if (tk.hab.focusSet) {
      const targetName = tk.hab.focusSet;
      tk.hab.focusSet = '';
      requestAnimationFrame(() => {
        const el = box.querySelector(`[data-set-card="${CSS.escape(targetName)}"]`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }

    box.querySelectorAll('[data-hab-sub]').forEach((b) => {
      b.onclick = () => { tk.hab.sub = b.dataset.habSub; renderHabitatTab(box); };
    });
    box.querySelectorAll('[data-hab-f]').forEach((b) => {
      b.onclick = () => { tk.hab.filter = b.dataset.habF; renderHabitatTab(box); };
    });
    box.querySelectorAll('[data-set-f]').forEach((b) => {
      b.onclick = () => { tk.hab.setFilter = b.dataset.setF; renderHabitatTab(box); };
    });
    const setSearch = box.querySelector('#tkSetSearch');
    if (setSearch) {
      setSearch.oninput = (e) => {
        tk.hab.setQ = e.target.value;
        const pos = e.target.selectionStart;
        renderHabitatTab(box);
        const again = box.querySelector('#tkSetSearch');
        if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch {} }
      };
    }
    box.querySelectorAll('[data-toggle-set]').forEach((hd) => {
      const toggle = () => {
        const nm = hd.dataset.toggleSet;
        if (tk.hab.openSets.has(nm)) tk.hab.openSets.delete(nm);
        else tk.hab.openSets.add(nm);
        renderHabitatTab(box);
      };
      hd.onclick = toggle;
      hd.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } };
    });
    box.querySelectorAll('[data-stamp-piece]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const hit = furniture.find((x) => x['名称'] === btn.dataset.stampPiece);
        if (hit) A.toggleCollected({ ...hit, _cat: 'furniture' });
      };
    });
    box.querySelectorAll('[data-set-cart]').forEach((btn) => {
      btn.onclick = () => {
        const s = sets.find((x) => x.name === btn.dataset.setCart);
        if (!s || !s.missingCrafts.length) return;
        s.missingCrafts.forEach((it) => addToCart('furniture', it['名称'], 1, true));
        A.showToast(`已将「${s.name}」套组 ${s.missingCrafts.length} 件未收可造家具加入备料车！`, 3400, 'basket');
        tk.tab = 'cart';
        syncTkTabsUI();
        renderToolkitBody();
      };
    });
    box.querySelectorAll('[data-hab-cart]').forEach((btn) => {
      btn.onclick = () => {
        const found = evals.find((x) => x.hab['名称'] === btn.dataset.habCart);
        if (!found || !found.ev.missingCraftables.length) return;
        found.ev.missingCraftables.forEach((c) => addToCart(c.cat, c.name, c.qty, true));
        A.showToast(`已将「${found.hab['名称']}」所缺可造家具加入备料车！`, 3400, 'basket');
        tk.tab = 'cart';
        syncTkTabsUI();
        renderToolkitBody();
      };
    });
    box.querySelectorAll('[data-jump-item], [data-jump-hab]').forEach((el) => {
      el.onclick = () => {
        const raw = el.dataset.jumpItem || el.dataset.jumpHab;
        const [cat, nm] = raw.split(':');
        A.openItemDeepLink(cat, nm);
      };
    });
  }

  // ==================== 初始化绑定 ====================
  function init() {
    if (tk.inited) return;
    tk.inited = true;
    loadStorage();
    syncBadges();

    const A = app();
    if (!A) return;

    // 工坊 4 大主 Tab 切换
    const tabsEl = A.$('#tkTabs');
    if (tabsEl) {
      tabsEl.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-tk-tab]');
        if (!btn) return;
        tk.tab = btn.dataset.tkTab;
        syncTkTabsUI();
        const targetHash = `#toolkit/${tk.tab}`;
        if (location.hash !== targetHash) history.replaceState(null, '', targetHash);
        renderToolkitBody();
      });
    }

    // 花圃沙盘顶部深链与配方海报按钮
    const hybLinkBtn = A.$('#hybShareLinkBtn');
    if (hybLinkBtn) {
      hybLinkBtn.onclick = () => copyText(buildHybridShareUrl(), '已复制当前花圃配种沙盘直达链接');
    }
    const hybPosterBtn = A.$('#hybSharePosterBtn');
    if (hybPosterBtn) {
      hybPosterBtn.onclick = () => openHybridPoster();
    }

    // 海报弹窗交互绑定
    const pstClose = A.$('#pstClose');
    const pstMask = A.$('#pstMask');
    if (pstClose) pstClose.onclick = closePosterModal;
    if (pstMask) pstMask.onclick = closePosterModal;

    const pstSkins = A.$('#pstSkins');
    if (pstSkins) {
      pstSkins.addEventListener('click', (e) => {
        const b = e.target.closest('[data-pst-skin]');
        if (!b) return;
        tk.poster.skin = b.dataset.pstSkin;
        document.querySelectorAll('#pstSkins button').forEach((x) => {
          x.setAttribute('aria-pressed', String(x === b));
        });
        renderPosterCanvas();
      });
    }

    const dlBtn = A.$('#pstDownloadBtn');
    if (dlBtn) {
      dlBtn.onclick = () => {
        if (!tk.poster.dataUrl) return;
        const a = document.createElement('a');
        a.href = tk.poster.dataUrl;
        a.download = `${tk.poster.title || '谷地档案手账卡'}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        A.showToast('高清 PNG 手账海报已开始保存', 3000, 'download');
      };
    }

    const cpBtn = A.$('#pstCopyLinkBtn');
    if (cpBtn) {
      cpBtn.onclick = () => {
        if (tk.poster.shareUrl) copyText(tk.poster.shareUrl, '已复制海报对应直达链接');
      };
    }

    const shBtn = A.$('#pstNativeShareBtn');
    if (shBtn) {
      shBtn.onclick = async () => {
        if (!tk.poster.blob || !navigator.share) return;
        try {
          const f = new File([tk.poster.blob], `${tk.poster.title || 'glade-poster'}.png`, { type: 'image/png' });
          await navigator.share({
            title: tk.poster.title || '谷地档案',
            text: '分享自《谷地档案 · GLADE INDEX》随身星航手账',
            files: [f],
          });
        } catch { /* user cancelled */ }
      };
    }
  }

  function onCollectionChanged() {
    const A = app();
    syncBadges();
    if (!A) return;
    if (A.state.view === 'toolkit' && tk.tab === 'habitat') renderToolkitBody();
    if (A.state.sel && A.state.sel._cat === 'habitats') A.renderDetail(A.state.sel);
  }

  function onDataWarmed() {
    syncBadges();
    const A = app();
    if (A && A.state.view === 'toolkit') renderToolkitBody();
  }

  window.GladeToolkit = {
    init,
    openToolkit,
    onCollectionChanged,
    onDataWarmed,
    getWatchedNames: () => tk.watch,
    isWatched: (name) => tk.watch.has(name),
    toggleWatchCreature,
    addToCart,
    cartQtyOf,
    copyText,
    habitatCardBadgeHTML,
    habitatDetailBlockHTML,
    detailActionsHTML,
    handleDetailAction,
    openItemPoster,
    openHybridPoster,
    openProfitPoster,
    closePosterModal,
    // 导出纯函数便于自动化测试套件直接调用校验
    _test: {
      parseRecipeList,
      evaluateHabitat,
      aggregateCartMaterials,
      addToCart,
      setCartQty,
      tk,
    },
  };

  if (window.GladeApp) init();
})();
