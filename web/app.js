(() => {
  const CATS = [
    { key: 'plants', name: '植物', color: '#4C7A3F', glyph: '✿', fields: [['类别','类别'],['类型','类型'],['原产星系','产地'],['成熟周期','成熟周期'],['收获茬数','收获茬数'],['售价','售价'],['体力恢复','体力恢复'],['分组','分组'],['编号','编号'],['获得途径','获得途径']] },
    { key: 'creatures', name: '生物', color: '#3A6E8E', glyph: '≈', fields: [['类别','类别'],['类型','类型'],['细分','细分'],['出没地','出没地'],['出没时间','出没时间'],['活跃天气','活跃天气'],['活跃季节','活跃季节'],['体长','体长'],['售价','售价'],['编号','编号']] },
    { key: 'foods', name: '食物', color: '#B4602C', glyph: '◍', fields: [['类别','类别'],['难度','难度'],['厨具','厨具'],['星系风味','星系风味'],['体力恢复','体力恢复'],['售价','售价'],['食材配方','食材配方'],['秘方','秘方'],['编号','编号']] },
    { key: 'furniture', name: '家具', color: '#8A6A3C', glyph: '▤', fields: [['类别','类别'],['细分','细分'],['材质','材质'],['颜色','颜色'],['占地尺寸','占地尺寸'],['所属套组','所属套组'],['获得途径','获得途径'],['售价','售价']] },
    { key: 'clothes', name: '服饰', color: '#8A4C6B', glyph: '❖', fields: [['类别','类别'],['类型','类型'],['细分','细分'],['风格','风格'],['材质','材质'],['颜色','颜色'],['获得途径','获得途径'],['相关友邻','相关友邻'],['售价','售价']] },
    { key: 'materials', name: '材料', color: '#6B6152', glyph: '◆', fields: [['类型','类型'],['细分','细分'],['获得途径','获得途径'],['售价','售价']] },
    { key: 'neighbors', name: '友邻', color: '#5F5391', glyph: '☉', fields: [['职业','职业'],['星系','星系'],['生日','生日'],['日语CV','日语CV']] },
    { key: 'habitats', name: '小栖地', color: '#2E7D6B', glyph: '⌂', fields: [['类型','类型'],['星级','星级'],['布景范围','布景范围'],['布景位置','布景位置']] },
  ];
  const RARITY = [ [1,'普通','#C9C6BB'], [2,'优良','#9FBE93'], [3,'稀有','#6F9FD8'], [4,'史诗','#A084A6'], [5,'传说','#D3A63C'] ];
  const SORTS = {
    plants: [['name','名称'],['rarity','稀有度'],['price','售价'],['time','成熟周期']],
    creatures: [['name','名称'],['rarity','稀有度'],['price','售价'],['size','体长']],
    foods: [['name','名称'],['rarity','稀有度'],['price','售价'],['energy','体力恢复']],
    furniture: [['name','名称'],['rarity','稀有度'],['price','售价']],
    clothes: [['name','名称'],['rarity','稀有度'],['price','售价']],
    materials: [['name','名称'],['price','售价']],
    neighbors: [['name','名称'],['birthday','生日']],
    habitats: [['name','名称'],['star','星级']],
  };
  const $ = (s, r = document) => r.querySelector(s);
  const el = (t, c, h) => { const n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const num = (v) => { const n = Number(String(v ?? '').replace(/[^\d.-]/g, '')); return Number.isFinite(n) ? n : null; };
  const catOf = (k) => CATS.find((c) => c.key === k) || CATS[0];
  const rarOf = (v) => RARITY.find((x) => x[0] === num(v)) || null;
  const starsOf = (v) => { const n = num(v); return n && n >= 1 && n <= 3 ? '★'.repeat(n) : ''; };
  const icon = (it, cls) => it.icon
    ? `<img class="${cls || ''}" src="${esc(it.icon)}" alt="" width="78" height="78" loading="lazy" decoding="async" fetchpriority="low" referrerpolicy="no-referrer">`
    : `<span class="ph">${esc(String(it['名称'] || '?').slice(0, 1))}</span>`;

  const state = { cat: 'plants', q: '', rarity: 0, sort: 'name', type: '', shown: window.matchMedia('(max-width:640px)').matches ? 24 : 40, sel: null, view: 'catalog', _builtFor: '', _builtCount: -1 };
  const cache = {};
  let meta = null;
  let renderSeq = 0;

  async function loadIndex() {
    const j = await (await fetch('/data/index.json', { cache: 'no-store' })).json();
    meta = j.meta;
    $('#updated').textContent = '更新于 ' + new Date(meta.updated).toLocaleString('zh-CN', { hour12: false });
  }
  async function loadCat(key) {
    if (!cache[key]) {
      const j = await (await fetch('/data/' + key + '.json', { cache: 'no-store' })).json();
      cache[key] = (j.items || []).map((it) => ({ ...it, _s: haystack(it) }));
    }
    return cache[key];
  }
  const ensureAll = () => Promise.all(CATS.map((c) => loadCat(c.key)));

  function buildTabs() {
    const box = $('#cats');
    box.innerHTML = '';
    for (const c of CATS) {
      const b = el('button', 'cat');
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.style.setProperty('--c', c.color);
      b.innerHTML = `${c.name}<span class="n">${meta?.counts?.[c.key] ?? ''}</span>`;
      b.setAttribute('aria-selected', String(state.cat === c.key));
      b.onclick = () => {
        state.cat = c.key; state.q = ''; state.rarity = 0; state.type = ''; state.sort = 'name'; state.shown = window.matchMedia('(max-width:640px)').matches ? 24 : 40; state.sel = null;
        $('#q').value = ''; $('#clear').hidden = true;
        syncTabs(); renderAll();
      };
      box.appendChild(b);
    }
  }
  const syncTabs = () => [...document.querySelectorAll('.cat')].forEach((b, i) => b.setAttribute('aria-selected', String(CATS[i].key === state.cat)));

  function buildHero() {
    const counts = meta?.counts || {};
    $('#catCards').innerHTML = CATS.map((c) => `
      <div class="cat-card" data-cat="${c.key}" style="--c:${c.color}" role="button" tabindex="0">
        <div class="cc-top"><span class="cc-glyph">${c.glyph}</span>${c.name}</div>
        <div class="cc-num">${counts[c.key] ?? '—'}</div>
        <div class="cc-sub">${({plants:'作物 · 鲜花 · 材料',creatures:'鱼 · 虫 · 海岸生物',foods:'菜肴 · 饮品 · 甜点',furniture:'起居 · 装饰 · 户外',clothes:'上装 · 下装 · 饰品',materials:'木材 · 矿石 · 采集物',neighbors:'性格 · 喜好 · 生日',habitats:'布景 · 吸引生物 · 友邻'})[c.key]}</div>
        <div class="cc-peek" data-peek="${c.key}"></div>
      </div>`).join('');
    document.querySelectorAll('.cat-card').forEach((n) => {
      n.onclick = () => { state.cat = n.dataset.cat; state.q = ''; $('#q').value = ''; $('#clear').hidden = true; syncTabs(); renderAll(); document.querySelector('.filters').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
      n.onkeydown = (e) => { if (e.key === 'Enter') n.click(); };
    });
    if (window.matchMedia('(max-width:640px)').matches) return;
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 300));
    idle(() => {
      for (const c of CATS) {
        loadCat(c.key).then((items) => {
          const box = document.querySelector(`[data-peek="${c.key}"]`);
          if (!box) return;
          box.innerHTML = items.filter((x) => x.icon).slice(0, 4).map((x) => `<img src="${esc(x.icon)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">`).join('');
        });
      }
    });
  }

  function buildRarity() {
    const box = $('#rarity');
    box.innerHTML = '';
    const all = el('button', 'rbtn'); all.type = 'button'; all.textContent = '全部';
    all.setAttribute('aria-pressed', String(state.rarity === 0));
    all.onclick = () => { state.rarity = 0; state.shown = window.matchMedia('(max-width:640px)').matches ? 24 : 40; renderAll(); };
    box.appendChild(all);
    if (state.cat === 'habitats') {
      for (const v of [1, 2, 3]) {
        const b = el('button', 'rbtn');
        b.type = 'button';
        b.className = 'rbtn star';
        b.innerHTML = `${'★'.repeat(v)}`;
        b.setAttribute('aria-label', `星级 ${v}`);
        b.setAttribute('aria-pressed', String(state.rarity === v));
        b.onclick = () => { state.rarity = state.rarity === v ? 0 : v; state.shown = window.matchMedia('(max-width:640px)').matches ? 24 : 40; renderAll(); };
        box.appendChild(b);
      }
      return;
    }
    for (const [v, label, color] of RARITY) {
      const b = el('button', 'rbtn');
      b.type = 'button';
      b.innerHTML = `<span class="rd" style="background:${color}"></span>${label}`;
      b.setAttribute('aria-pressed', String(state.rarity === v));
      b.onclick = () => { state.rarity = state.rarity === v ? 0 : v; state.shown = window.matchMedia('(max-width:640px)').matches ? 24 : 40; renderAll(); };
      box.appendChild(b);
    }
  }
  function buildSorts() {
    const s = $('#sort');
    s.innerHTML = (SORTS[state.cat] || SORTS.plants).map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
    s.value = state.sort;
    s.onchange = () => { state.sort = s.value; state.shown = window.matchMedia('(max-width:640px)').matches ? 24 : 40; renderAll(); };
  }
  function buildTypes(items) {
    const sel = $('#type');
    const set = new Map();
    for (const it of items) { const t = it['类别'] || it['类型'] || ''; if (t) set.set(t, (set.get(t) || 0) + 1); }
    const arr = [...set.entries()].sort((a, b) => b[1] - a[1]);
    sel.innerHTML = '<option value="">全部类型</option>' + arr.map(([t, n]) => `<option value="${esc(t)}">${esc(t)}（${n}）</option>`).join('');
    sel.value = state.type;
    sel.onchange = () => { state.type = sel.value; state.shown = window.matchMedia('(max-width:640px)').matches ? 24 : 40; renderAll(); };
  }

  const haystack = (it) => [it['名称'], it['类别'], it['类型'], it['细分'], it['分组'], it['标签'], it['食材配方'], it['职业'], it['星系'], it['喜爱'], it['好感'], it['反感'], it['获得途径'], it['所属套组'], it['材质'], it['风格'], it['吸引生物'], it['布景要求'], it['布景位置'], it['布景范围'], it['相关友邻']].filter(Boolean).join(' ').toLowerCase();
  const match = (it, q) => !q || (it._s || (it._s = haystack(it))).includes(q.toLowerCase());

  function sortItems(items) {
    const r = (x) => num(x['稀有度']) ?? 0, p = (x) => num(x['售价']) ?? -1;
    const by = {
      rarity: (a, b) => r(b) - r(a) || String(a['名称']).localeCompare(String(b['名称']), 'zh'),
      price: (a, b) => p(b) - p(a) || String(a['名称']).localeCompare(String(b['名称']), 'zh'),
      time: (a, b) => (num(a['成熟周期']) ?? 99) - (num(b['成熟周期']) ?? 99),
      size: (a, b) => (num(a['体长']) ?? -1) - (num(b['体长']) ?? -1),
      energy: (a, b) => (num(a['体力恢复']) ?? -1) - (num(b['体力恢复']) ?? -1),
      birthday: (a, b) => String(a['生日'] || '99').localeCompare(String(b['生日'] || '99'), 'zh'),
      star: (a, b) => (num(a['星级']) ?? 0) - (num(b['星级']) ?? 0) || String(a['名称']).localeCompare(String(b['名称']), 'zh'),
      unlock: (a, b) => (num(a['解锁等级']) ?? 99) - (num(b['解锁等级']) ?? 99) || String(a['名称']).localeCompare(String(b['名称']), 'zh'),
      name: (a, b) => String(a['名称']).localeCompare(String(b['名称']), 'zh'),
    }[state.sort] || ((a, b) => String(a['名称']).localeCompare(String(b['名称']), 'zh'));
    return [...items].sort(by);
  }

  function card(it) {
    const c = catOf(it._cat);
    const rar = rarOf(it['稀有度']);
    const sub = c.key === 'habitats'
      ? [it['类型'], starsOf(it['星级'])].filter(Boolean).join(' · ')
      : [state.q ? c.name : null, it['类别'], it['类型'] || it['细分']].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).slice(0, 2).join(' · ');
    const n = el('article', 'ic');
    n.tabIndex = 0;
    n.setAttribute('role', 'button');
    n.style.setProperty('--c', c.color);
    n.style.setProperty('--rc', rar ? rar[2] : '#DCD6C5');
    n.innerHTML = `
      <div class="thumb">${icon(it, c.key === 'habitats' ? 'cover' : '')}</div>
      <h3>${esc(it['名称'])}</h3>
      <div class="sub">${esc(sub || c.name)}</div>
      <div class="c-foot">${it['售价'] ? `<span class="price">${esc(it['售价'])}<small>碎钱</small></span>` : '<span></span>'}${it['编号'] ? `<span class="no">#${esc(it['编号'])}</span>` : ''}</div>`;
    n.onclick = () => select(it, n);
    n.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(it, n); } };
    return n;
  }

  async function renderAll() {
    const seq = ++renderSeq;
    let items;
    if (state.q) {
      await ensureAll(); if (seq !== renderSeq) return;
      items = CATS.flatMap((c) => (cache[c.key] || []).map((it) => ({ ...it, _cat: c.key })));
    } else {
      const raw = await loadCat(state.cat); if (seq !== renderSeq) return;
      items = raw.map((it) => ({ ...it, _cat: state.cat }));
    }
    if (seq !== renderSeq) return;
    const searching = !!state.q;
    $('#hero').hidden = searching && state.shown > 0;
    $('#catCards').hidden = searching && state.shown > 0;
    $('#hero').style.display = searching ? 'none' : '';
    $('#catCards').style.display = searching ? 'none' : '';
    buildTypes(items); buildSorts(); buildRarity();

    const filtered = sortItems(items
      .filter((it) => (state.rarity ? (it._cat === 'habitats' ? num(it['星级']) === state.rarity : num(it['稀有度']) === state.rarity) : true))
      .filter((it) => (state.type ? (it['类别'] || it['类型']) === state.type : true))
      .filter((it) => match(it, state.q)));

    const list = $('#list');
    list.innerHTML = '';
    const slice = filtered.slice(0, state.shown);
    if (!slice.length) list.appendChild(el('div', 'empty', '没有匹配的条目，换个关键词试试'));
    const frag = document.createDocumentFragment();
    slice.forEach((it, i) => { const n = card(it); if (i < 12) n.style.animationDelay = i * 12 + 'ms'; else n.style.animation = 'none'; frag.appendChild(n); });
    list.appendChild(frag);
    if (filtered.length > slice.length) {
      const b = el('button', 'more', `继续加载 · 还有 ${filtered.length - slice.length} 条`);
      b.type = 'button';
      b.onclick = () => { state.shown += 48; renderAll(); };
      list.appendChild(b);
    }
    const c = catOf(state.cat);
    $('#hint').innerHTML = searching
      ? `全站搜索「${esc(state.q)}」· <b>${filtered.length}</b> 条`
      : `${c.name} <b>${filtered.length}</b> 条${state.rarity ? ` · ${(state.cat === 'habitats' ? `★×${state.rarity}` : rarOf(state.rarity)?.[1] ?? '')}` : ''}`;
    if (state.sel) {
      const again = filtered.find((x) => x['名称'] === state.sel['名称'] && x._cat === state.sel._cat);
      if (again) { state.sel = again; markSelected(); renderDetail(again); }
    }
  }

  function markSelected() {
    document.querySelectorAll('.ic[aria-selected="true"]').forEach((n) => n.removeAttribute('aria-selected'));
    if (!state.sel) return;
    const hit = [...document.querySelectorAll('.ic')].find((n) => n.querySelector('h3')?.textContent === state.sel['名称'] && n.style.getPropertyValue('--c') === catOf(state.sel._cat).color);
    if (hit) hit.setAttribute('aria-selected', 'true');
  }

  function select(it, node) {
    if (it._cat && it._cat !== state.cat) { state.cat = it._cat; syncTabs(); }
    state.sel = it;
    document.querySelectorAll('.ic[aria-selected="true"]').forEach((n) => n.removeAttribute('aria-selected'));
    if (node) node.setAttribute('aria-selected', 'true');
    else markSelected();
    renderDetail(it);
    if (window.matchMedia('(max-width:1080px)').matches) {
      clearTimeout(closingTimer);
      $('#detail').classList.remove('closing');
      $('#detail').classList.add('open');
      document.body.classList.add('sheet-open');
      $('#scrim').classList.add('on');
    }
  }

  let closingTimer = null;
  function resetDetail() {
    const d = $('#detail');
    state.sel = null;
    document.querySelectorAll('.ic[aria-selected="true"]').forEach((n) => n.removeAttribute('aria-selected'));
    d.innerHTML = '<div class="d-empty"><span class="d-glyph" aria-hidden="true">✿</span><p>点任意条目查看详情</p></div>';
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
      resetDetail();
    }, 320);
  }
  function buildDetailHTML(it) {
    const c = catOf(it._cat);
    const rar = rarOf(it['稀有度']);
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
      extra += `<div class="block"><h3>配方 · 点材料查看</h3><div class="chiplist">${mats.map((m) => `<span class="chip mat" role="button" tabindex="0" data-tok="${esc(m.name)}">${esc(m.name)}${m.qty ? `<b style="opacity:.6;font-weight:600"> ×${esc(m.qty)}</b>` : ''}</span>`).join('')}</div></div>`;
    }
    if (c.key === 'furniture' && it['材质']) {
      const mats = Array.isArray(it['材质']) ? it['材质'] : [it['材质']];
      extra += `<div class="block"><h3>材质 · 点开看同材质</h3><div class="chiplist">${mats.filter(Boolean).map((m) => `<span class="chip mat" role="button" tabindex="0" data-tok="${esc(String(m))}">${esc(String(m))}</span>`).join('')}</div></div>`;
    }
    if (c.key === 'furniture' && it['制作材料']) {
      const mats = String(it['制作材料']).split(/[、,，]/).map((s) => s.trim()).filter(Boolean).map((part) => {
        const m = /^(.+?)[*×x]\s*(\d+)?$/i.exec(part);
        return { name: (m ? m[1] : part).trim(), qty: m && m[2] ? m[2] : '' };
      }).filter((x) => x.name);
      if (mats.length) {
        extra += `<div class="block"><h3>制作材料 · 点材料查看</h3><div class="chiplist">${mats.map((m) => `<span class="chip mat" role="button" tabindex="0" data-tok="${esc(m.name)}" data-craft="1">${esc(m.name)}${m.qty ? `<b style="opacity:.6;font-weight:600"> ×${esc(m.qty)}</b>` : ''}</span>`).join('')}</div></div>`;
      }
    }
    if (c.key === 'habitats') {
      const reqs = Array.isArray(it.requirements) ? it.requirements : [];
      if (reqs.length) {
        const list = reqs.map((r, i) => `<span class="chip req" role="button" tabindex="0" data-req="${i}">${esc(r.label)}<b> ×${esc(String(r.quantity))}</b></span>`).join('');
        const notes = reqs.map((r) => {
          const ins = Array.isArray(r.instructions) ? r.instructions : (r.instructions ? [r.instructions] : []);
          const text = ins.map((x) => String(x).trim()).filter(Boolean);
          return text.length ? `<small class="req-note">${esc(r.label)}：${esc(text.join('；'))}</small>` : '';
        }).join('');
        extra += `<div class="block"><h3>布景要求 · 点条件看材料</h3><div class="chiplist">${list}</div>${notes}</div>`;
      }
      for (const key of ['吸引生物', '相关友邻']) {
        const v = it[key];
        if (!v) continue;
        const vals = Array.isArray(v) ? v : String(v).split(/[、,，;；\n]/);
        const list = vals.map((x) => String(x).trim()).filter(Boolean).map((x) => `<span class="chip mat" role="button" tabindex="0" data-tok="${esc(x)}">${esc(x)}</span>`).join('');
        if (list) extra += `<div class="block"><h3>${key} · 点名称查看</h3><div class="chiplist">${list}</div></div>`;
      }
    }
    if (c.key === 'plants' && it['类别'] === '花' && parseCombos(it['杂交组合']).length) {
      const rows = parseCombos(it['杂交组合']).map(([a, b]) => `<div class="hyb-row"><span class="chip hyb-chip" role="button" tabindex="0" data-hyb="${esc(a)}">${esc(a)}</span><i aria-hidden="true">+</i><span class="chip hyb-chip" role="button" tabindex="0" data-hyb="${esc(b)}">${esc(b)}</span></div>`).join('');
      extra += `<div class="block"><h3>杂交组合 · 点亲本试算</h3><div class="hyb-rows">${rows}</div><button class="hyb-src-btn" type="button" data-src="${esc(it['名称'])}">查这朵花的来源</button></div>`;
    }
    if (c.key === 'neighbors') {
      if (it['喜爱'] && String(it['喜爱']).trim()) extra += `<div class="block"><h3>喜爱</h3><div class="chiplist">${chips(it['喜爱'], 'like')}</div></div>`;
      if (it['好感'] && String(it['好感']).trim()) extra += `<div class="block"><h3>好感话题</h3><div class="chiplist">${chips(it['好感'], 'good')}</div></div>`;
      if (it['反感'] && String(it['反感']).trim()) extra += `<div class="block"><h3>反感</h3><div class="chiplist">${chips(it['反感'], 'bad')}</div></div>`;
      if (it['介绍']) extra += `<div class="block"><h3>简介</h3><p>${esc(it['介绍'])}</p></div>`;
      if (it['亲密度']?.length) extra += `<div class="block"><h3>亲密度解锁</h3><p>${it['亲密度'].map((x, i) => `${i + 1}. ${esc(x)}`).join('\n')}</p></div>`;
    }
    const relKey = it['所属套组'] || it['分组'];
    const relItems = relKey ? (cache[it._cat] || []).filter((x) => x['名称'] !== it['名称'] && (x['所属套组'] === relKey || x['分组'] === relKey)).slice(0, 10) : [];
    const related = relItems.length ? `<div class="block"><h3>同套组 · ${esc(relKey)}</h3><div class="related" id="rel"></div></div>` : '';
    return `
      <div class="d-band" style="--c:${c.color}">
        <button class="d-close" type="button" aria-label="关闭">×</button>
        <div class="d-head">
          <div class="d-icon">${icon(it, c.key === 'habitats' ? 'cover' : '')}</div>
          <div class="d-title">
            <h2>${esc(it['名称'])}</h2>
            <div class="meta">
              <span class="tag c">${it._ph ? '材料' : c.name}</span>
              ${rar ? `<span class="tag" style="border-color:${rar[2]}">${rar[1]}</span>` : ''}
              ${it['类别'] && !it._ph ? `<span class="tag">${esc(it['类别'])}</span>` : ''}
              ${it['编号'] ? `<span class="tag">#${esc(it['编号'])}</span>` : ''}
            </div>
          </div>
        </div>
      </div>
      <div class="d-body">
        ${stats.length ? `<div class="stats">${stats.map(([k, val]) => `<div class="stat"><label>${esc(k)}</label><b>${esc(val)}</b></div>`).join('')}</div>` : ''}
        ${extra}
        ${related}
        ${c.key === 'habitats' ? '<div class="block src"><small class="lic">小栖地数据来自 loomix.fun，CC BY-NC-SA 4.0</small></div>' : ''}
      </div>`;
  }

  function bindHybDetail(node) {
    node.querySelectorAll('.chip.hyb-chip').forEach((chip) => {
      const go = (e) => { e.stopPropagation(); gotoHybrid({ tab: 'pair', a: chip.dataset.hyb }); };
      chip.onclick = go;
      chip.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(e); } };
    });
    const srcBtn = node.querySelector('.hyb-src-btn');
    if (srcBtn) srcBtn.onclick = (e) => { e.stopPropagation(); gotoHybrid({ tab: 'src', src: srcBtn.dataset.src }); };
  }

  function bindTagChips(node) {
    node.querySelectorAll('.chip.like, .chip.good, .chip.bad').forEach((chip) => {
      chip.onclick = (e) => { e.stopPropagation(); openSubByTag(chip.dataset.tok); };
      chip.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); openSubByTag(chip.dataset.tok); } };
    });
  }

  function bindDetail(node, html, onClose, item) {
    node.innerHTML = html;
    const close = node.querySelector('.d-close');
    if (close) close.onclick = (e) => { e.stopPropagation(); onClose(); };
    const rel = node.querySelector('#rel');
    if (rel && state.sel) {
      const relKey = state.sel['所属套组'] || state.sel['分组'];
      const relItems = relKey ? (cache[state.sel._cat] || []).filter((x) => x['名称'] !== state.sel['名称'] && (x['所属套组'] === relKey || x['分组'] === relKey)).slice(0, 10) : [];
      rel.innerHTML = relItems.map((x) => `<div class="rel" data-n="${esc(x['名称'])}"><div class="rimg">${icon(x)}</div><span>${esc(x['名称'])}</span></div>`).join('');
      rel.querySelectorAll('.rel').forEach((n) => { n.onclick = () => { const tt = relItems.find((x) => x['名称'] === n.dataset.n); if (tt) { const item = { ...tt, _cat: state.sel._cat }; state.sel = item; bindDetail(node, buildDetailHTML(item), onClose, item); } }; });
    }
    node.querySelectorAll('.chip.mat').forEach((chip) => {
      chip.onclick = (e) => { e.stopPropagation(); openSubByName(chip.dataset.tok, undefined, chip.dataset.craft === '1'); };
    });
    bindTagChips(node);
    bindHybDetail(node);
    node.querySelectorAll('.chip.req').forEach((chip) => {
      chip.onclick = (e) => {
        e.stopPropagation();
        const r = Array.isArray(item?.requirements) ? item.requirements[Number(chip.dataset.req)] : null;
        if (r) openSubByName(r.label, r.matches);
      };
    });
  }

  function renderDetail(it) {
    bindDetail($('#detail'), buildDetailHTML(it), closeDetail, it);
    const band = $('#detail').querySelector('.d-band');
    if (band) band.addEventListener('click', (e) => {
      if (e.target.closest('a,button')) return;
      const blank = e.target === band || e.target.classList.contains('d-head');
      if (blank && window.matchMedia('(max-width:1080px)').matches) closeDetail();
    });
  }

  // ---- 二级抽屉 ----
  const subState = { mode: 'item', list: null, title: '', item: null };
  let closeSubTimer = 0;
  let subWanted = false;
  const MAT_SKIP = new Set(['菜肴', '饮品']);
  const MAT_COLORS = '紫绿红黄金蓝白粉橙'.split('');
  // 名词归一：类型/类别里的正式叫法（采集物等宽泛类别需要名称也命中，避免「肉」返回水果）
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
    const d2 = $('#detail2');
    subState.list = null;
    ensureAll().then(() => {
      const all = CATS.flatMap((c) => (cache[c.key] || []).map((it) => ({ ...it, _cat: c.key })));
      const token = String(tok || '').trim();
      const q = token.toLowerCase();
      const flat = (v) => (Array.isArray(v) ? v.join(' ') : v == null ? '' : String(v)).toLowerCase();
      const nameOf = (x) => flat(x['名称']);
      const typesOf = (x) => [flat(x['类型']), flat(x['类别'])].filter(Boolean);
      // 布景条件的候选材料：直接给出来源列表，不再做模糊搜索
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
      // 材料解析只看身份字段，绝不看「食材配方」；菜肴/饮品只是用到该材料的成品，一律排除
      const pool0 = all.filter((x) => !MAT_SKIP.has(String(x['类别'] || '').trim()));

      // 1. 精确同名直接进详情
      const exact = pool0.find((x) => nameOf(x) === q);
      if (exact) return { mode: 'item', item: exact };

      // 2. 拆颜色前缀（紫/绿/红/黄/金/蓝/白/粉/橙 + 可选「色」）
      const c0 = MAT_COLORS.find((c) => token.startsWith(c));
      const color = c0 && token !== c0 ? c0 : '';
      const noun = color ? token.slice(c0.length).replace(/^色/, '') : token;

      // 3. 名词归一：先类型/类别，其余按名称包含
      const base = noun.trim();
      const targets = MAT_NOUN[base];
      const byName = (n) => { const k = n.toLowerCase(); return k ? pool0.filter((x) => nameOf(x).includes(k)) : []; };
      let cands;
      if (targets) {
        cands = pool0.filter((x) => typesOf(x).some((t) => targets.includes(t)));
        if (MAT_NARROW.has(base)) cands = cands.filter((x) => nameOf(x).includes(base));
      } else {
        cands = byName(base);
      }

      // 4. 颜色子集，空则回退整个名词候选集并标注
      let fallback = false;
      if (color) {
        const sub = cands.filter((x) => nameOf(x).includes(color));
        if (sub.length) cands = sub;
        else if (cands.length) fallback = true;
      }
      // 兜底：名词没命中时，再按整个 token 做名称包含
      if (!cands.length && noun !== token) {
        const named = byName(token);
        if (named.length) cands = named;
      }

      // 5 已在 pool0 排除菜肴/饮品；6. 排序：名称精确 > 名称包含 > 颜色命中 > 类型命中，同分按类别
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
      // 兜底：本地无此材料（如「碎木」属分类:杂物，未被抓取）时给出占位材料页，带 BWIKI 原文链接
      if (!list.length && allowUnknown) {
        return { mode: 'item', item: { 名称: token, 类别: '材料', icon: null, _cat: 'plants', _ph: true } };
      }
      return { mode: 'list', title: token + (fallback ? '（按类别）' : ''), list };
    }).then((payload) => { openSubPayload(payload); });
  }
  function openSubPayload(payload) {
    const d2 = $('#detail2');
    subWanted = true;
    clearTimeout(closeSubTimer);
    closeSubTimer = 0;
    d2.classList.remove('closing');
    if (payload.mode === 'item') { subState.mode = 'item'; subState.item = payload.item; subState.emptyMsg = ''; }
    else { subState.mode = 'list'; subState.title = payload.title; subState.list = payload.list; subState.emptyMsg = payload.emptyMsg || ''; }
    d2.classList.remove('closing');
    d2.classList.add('open');
    d2.setAttribute('aria-hidden', 'false');
    $('#detail').classList.add('behind');
    renderSub();
  }
  // 标签检索：友邻的喜爱/好感话题/反感标签 → 相关条目列表
  // 参与标签检索的字段；「百科关键词」在数据里对应「分类」（如 分类:食物）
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
      // 1. 名称完全相同 → 直接进该条目详情
      const exact = all.find((x) => String(x['名称'] || '').trim() === token);
      if (exact) return { mode: 'item', item: exact };
      // 2. 标签检索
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
      return { mode: 'list', title: `标签：${token}`, list, emptyMsg: '没有匹配的条目' };
    }).then((payload) => { openSubPayload(payload); });
  }
  function renderSub() {
    const d2 = $('#detail2');
    subWanted = true;
    d2.classList.remove('closing');
    const title = subState.mode === 'list' ? subState.title : (subState.item?.['名称'] || '材料详情');
    const bar = `<div class="sub-bar"><button class="sub-back" type="button">← 返回</button><span class="sub-title">${esc(title)}</span><button class="sub-close" type="button" aria-label="关闭">×</button></div>`;
    if (subState.mode === 'list') {
      const rows = subState.list.map((x, i) => `<div class="sub-row" data-i="${i}" data-n="${esc(x['名称'])}"><div>${icon(x)}</div><div><div class="n">${esc(x['名称'])}</div><div class="s">${x._ph ? '材料' : esc([catOf(x._cat).name, x['类别']].filter(Boolean).join(' · '))}${x._orig ? ` · ${esc(x._orig)}` : ''}</div></div><div class="c">${x['售价'] ? esc(x['售价']) + ' 碎钱' : ''}</div></div>`).join('');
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
      d2.innerHTML = bar + buildDetailHTML(subState.item);
      const close = d2.querySelector('.d-close'); if (close) close.remove();
      bindHybDetail(d2);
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
      d2.innerHTML = '';
      subState.list = null;
      $('#detail').classList.remove('behind');
    }, 280);
  }

  // ---- 花卉杂交计算器 ----
  // 「杂交组合」：多条用「、」分隔，每条 `亲本A+亲本B`
  const parseCombos = (v) => String(v || '').split('、').map((s) => s.split('+').map((x) => x.trim()).filter(Boolean)).filter((p) => p.length === 2);
  const hyb = { data: null, idx: null, tab: 'pair', a: '蓝月季', b: '粉月季', src: '' };
  const pairKey = (a, b) => [a, b].sort().join('\u0001');
  // 子代→组合[]、无序亲本对→子代[]；ensureAll 后构建一次并缓存
  const hybIndex = () => hyb.idx || (hyb.idx = ensureAll().then(() => {
    const flowers = (cache.plants || []).filter((it) => it['类别'] === '花');
    const byName = new Map(flowers.map((f) => [f['名称'], f]));
    const byChild = new Map();
    const byPair = new Map();
    // 配对索引：花名→能与它配对的花名集合（含自交 a↔a），选择器据此过滤
    const pairs = new Map();
    const link = (x, y) => { if (!pairs.has(x)) pairs.set(x, new Set()); pairs.get(x).add(y); };
    for (const f of flowers) {
      for (const [a, b] of parseCombos(f['杂交组合'])) {
        if (!byChild.has(f['名称'])) byChild.set(f['名称'], []);
        byChild.get(f['名称']).push([a, b]);
        const k = pairKey(a, b);
        if (!byPair.has(k)) byPair.set(k, []);
        byPair.get(k).push(f['名称']);
        link(a, b); link(b, a);
      }
    }
    const sorted = [...flowers].sort((x, y) => String(x['分组'] || '').localeCompare(String(y['分组'] || ''), 'zh') || String(x['名称']).localeCompare(String(y['名称']), 'zh'));
    return { flowers: sorted, byName, byChild, byPair, pairs, withCombo: sorted.filter((f) => byChild.has(f['名称'])) };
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
  const hybSlot = (name, label) => (name
    ? hybMini(name)
    : `<div class="hyb-fl hyb-fl-empty"><span class="ph">?</span><div class="hyb-fl-t"><b>请选择亲本 ${label}</b></div></div>`);
  function renderHybParents() {
    $('#hybParents').innerHTML = hybSlot(hyb.a, 'A') + hybSlot(hyb.b, 'B');
  }
  function renderHybResult() {
    const box = $('#hybResult');
    if (!hyb.a || !hyb.b) { box.innerHTML = `<div class="hyb-none"><p>请选择亲本 ${hyb.a ? 'B' : 'A'}</p></div>`; return; }
    // 稀有度只作展示：已知组合一律按无序亲本对直出，稀有度不同照样出结果
    const qa = qualOf(hyb.data.byName.get(hyb.a)), qb = qualOf(hyb.data.byName.get(hyb.b));
    const kids = hyb.data.byPair.get(pairKey(hyb.a, hyb.b)) || [];
    if (!kids.length) {
      const routes = [...new Set([hyb.a, hyb.b])].filter((n) => hyb.data.byChild.has(n));
      const tips = [];
      if (qa && qb && qa.n !== qb.n) tips.push('游戏内一般需要同种、同品质的花相邻，并浇水触发；这对组合可能暂未收录');
      tips.push('去「查来源」看该花是否有其他路线');
      box.innerHTML = `<div class="hyb-none"><p>这对亲本没有已知杂交结果</p>${tips.map((t) => `<p class="hyb-tip">${esc(t)}</p>`).join('')}${routes.length ? `<div class="hyb-links">${routes.map((n) => `<button class="hyb-link" type="button" data-src="${esc(n)}">查「${esc(n)}」的来源</button>`).join('')}</div>` : ''}</div>`;
      box.querySelectorAll('.hyb-link').forEach((b) => { b.onclick = () => { hyb.src = b.dataset.src; syncHybSrc(); setHybTab('src'); }; });
      return;
    }
    const kind = hyb.a === hyb.b ? '自交' : '杂交';
    box.innerHTML = `<div class="hyb-kids">${kids.map((k) => {
      const f = hyb.data.byName.get(k);
      const q = qualOf(f);
      return `<div class="hyb-kid">${icon(f || { 名称: k })}<div class="hyb-fl-t"><b>${esc(k)}</b><span class="hyb-q" style="--q:${q ? q.color : '#DCD6C5'}">${q ? esc(q.label) : '—'}</span><span class="hyb-kind">${kind}</span></div></div>`;
    }).join('')}</div>`;
  }
  function renderHybSrc() {
    const name = $('#hybSrc').value;
    hyb.src = name;
    const combos = hyb.data.byChild.get(name) || [];
    const box = $('#hybSrcList');
    if (!combos.length) { box.innerHTML = '<div class="hyb-none"><p>暂无记录</p></div>'; return; }
    box.innerHTML = combos.map(([a, b], i) => `<div class="hyb-combo">${hybMini(a)}<span class="hyb-plus" aria-hidden="true">+</span>${hybMini(b)}<button class="hyb-use hyb-use-main" type="button" data-i="${i}">用这组</button></div>`).join('');
    box.querySelectorAll('.hyb-use').forEach((btn) => {
      btn.onclick = () => {
        const [a, b] = combos[Number(btn.dataset.i)];
        hyb.a = a; hyb.b = b;
        $('#hybA').value = a; $('#hybB').value = b;
        renderHybParents(); renderHybResult(); refreshHybTriggers();
        setHybTab('pair');
        $('#hybABtn').focus();
      };
    });
  }
  const syncHybSrc = () => { $('#hybSrc').value = hyb.src; renderHybSrc(); };

  // ---- 花朵选择面板：图标方格矩阵 + 搜索 + 花种筛选 ----
  const HP_Q = { 1: '#C9C6BB', 3: '#6F9FD8', 4: '#A084A6', 5: '#D3A63C' };
  const HP_TARGETS = {
    a: { sel: '#hybA', btn: '#hybABtn', icon: '#hybAIcon', name: '#hybAName', title: '选择亲本 A', empty: '请选择亲本 A' },
    b: { sel: '#hybB', btn: '#hybBBtn', icon: '#hybBIcon', name: '#hybBName', title: '选择亲本 B', empty: '请选择亲本 B' },
    src: { sel: '#hybSrc', btn: '#hybSrcBtn', icon: '#hybSrcIcon', name: '#hybSrcName', title: '选择目标花', empty: '选择花' },
  };
  const hp = { target: '', q: '', group: '' };
  // 亲本 B 只列能与 A 配对的花；A 未选或 A 没有任何配对时任选全部。
  // 亲本 A 不按 B 过滤：两边互相过滤会把可选范围锁死在当前这一对上，换不了 A。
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
    return hpPairSet() ? `${t.title} · 可与 ${hyb.a} 配对（${count}）` : `${t.title} · 任选（${count}）`;
  };
  // 面板内图标一次全出，不走懒加载：滚动容器里的 lazy 图标会整片空白
  const hpIcon = (f) => (f.icon
    ? `<img src="${esc(f.icon)}" alt="" width="44" height="44" referrerpolicy="no-referrer">`
    : `<span class="ph">${esc(String(f['名称'] || '?').slice(0, 1))}</span>`);
  // 三个触发按钮的图标/名称始终跟随隐藏 select 的当前值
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
      return `<button class="hp-cell" type="button" role="option" aria-selected="${String(on)}" data-n="${esc(name)}" title="${esc(name)}"><span class="hp-ic">${hpIcon(f)}</span><span class="hp-nm">${esc(name)}</span><i class="hp-dot" style="background:${HP_Q[num(f['稀有度'])] || '#DCD6C5'}"></i>${on ? '<i class="hp-ok" aria-hidden="true">✓</i>' : ''}</button>`;
    }).join('');
  }
  // 锁滚动并补偿滚动条宽度，避免页面内容横向位移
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
  // 面板开合动画：开启用 hp-in 触发进场，关闭用 hp-closing 触发退场
  let hpCloseTimer = null;
  let hpClosing = false;
  // 退场时长与 CSS 过渡对齐（减弱动效时几乎瞬时）
  const hpCloseMs = () => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 10 : 210);
  function openHybPicker(target) {
    if (!hyb.data) return;
    const pk = $('#hybPicker');
    const wasHidden = pk.hidden;           // 从完全关闭状态进场
    const wasClosing = hpClosing;          // 关闭动画中再次打开：平滑反向，不闪断
    clearTimeout(hpCloseTimer); hpCloseTimer = null;
    hpClosing = false;
    hp.target = target; hp.q = ''; hp.group = '';
    $('#hybSearch').value = '';
    pk.hidden = false;
    pk.classList.remove('hp-closing');
    for (const [k, t] of Object.entries(HP_TARGETS)) $(t.btn).setAttribute('aria-expanded', String(k === target));
    lockHybScroll();
    renderHybGroups(); renderHybGrid();
    if (wasClosing) {
      pk.classList.add('hp-in');
    } else if (wasHidden) {
      pk.classList.remove('hp-in');
      void pk.offsetWidth;                 // 提交初始态，保证进场有过渡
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
    }, hpCloseMs());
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
    // 换 A 后：当前 B 配不上就清空，再自动弹出只含可配种的 B 选择器
    if (hyb.b && !hyb.data.pairs.get(name)?.has(hyb.b)) {
      hyb.b = '';
      $('#hybB').value = '';
      renderHybParents(); renderHybResult(); refreshHybTriggers();
    }
    openHybPicker('b');
  }
  function setHybTab(tab) {
    hyb.tab = tab;
    if (hp.target) closeHybPicker();
    $('#hybTabPair').setAttribute('aria-selected', String(tab === 'pair'));
    $('#hybTabSrc').setAttribute('aria-selected', String(tab === 'src'));
    $('#hybPanePair').hidden = tab !== 'pair';
    $('#hybPaneSrc').hidden = tab !== 'src';
  }
  function openHyb(opts = {}) {
    if (opts.tab) hyb.tab = opts.tab;
    if (opts.a) hyb.a = opts.a;
    if (opts.b) hyb.b = opts.b;
    if (opts.src) hyb.src = opts.src;
    setHybTab(hyb.tab);
    const ready = (data) => {
      hyb.data = data;
      if (hyb.a && !data.byName.has(hyb.a)) hyb.a = '蓝月季';
      if (hyb.b && !data.byName.has(hyb.b)) hyb.b = '粉月季';
      $('#hybA').innerHTML = hybOptions(data.flowers);
      $('#hybB').innerHTML = hybOptions(data.flowers);
      $('#hybSrc').innerHTML = hybOptions(data.withCombo);
      $('#hybA').value = hyb.a; $('#hybB').value = hyb.b;
      if (!data.byChild.has(hyb.src)) hyb.src = data.withCombo[0]?.['名称'] || '';
      renderHybParents(); renderHybResult(); syncHybSrc(); refreshHybTriggers();
      if (state.view === 'hybrid') (hyb.tab === 'src' ? $('#hybSrcBtn') : $('#hybABtn')).focus();
    };
    if (hyb.data) ready(hyb.data);
    else {
      $('#hybParents').innerHTML = '';
      $('#hybResult').innerHTML = '<div class="hyb-none"><p>加载中…</p></div>';
      $('#hybSrcList').innerHTML = '<div class="hyb-none"><p>加载中…</p></div>';
      hybIndex().then(ready);
    }
  }

  // ---- 星屿地图 ----
  // 存档：{starred:{id:true}, collected:{id:[物产名,…]}}；读写都要容错，坏数据一律重置
  const SS_KEY = 'glade.starsea.v1';
  const ssSave = { starred: {}, collected: {} };
  const ss = { data: null, byId: new Map(), region: '', q: '', promise: null };
  let ssOpenId = null;
  let ssClosing = false;
  let ssCloseTimer = null;

  function ssPersist() {
    try { localStorage.setItem(SS_KEY, JSON.stringify(ssSave)); } catch { /* 隐私模式/配额满：只丢这次写入 */ }
  }
  function ssLoad() {
    let raw = null;
    let j = null;
    try { raw = localStorage.getItem(SS_KEY); j = raw == null ? null : JSON.parse(raw); } catch { j = null; }
    const obj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
    if (obj(j) && obj(j.starred) && obj(j.collected)) {
      for (const [k, v] of Object.entries(j.starred)) if (v === true) ssSave.starred[k] = true;
      for (const [k, v] of Object.entries(j.collected)) if (Array.isArray(v)) ssSave.collected[k] = v.filter((x) => typeof x === 'string');
      return;
    }
    // 没存档就不动；存档存在但结构坏了则清空并写回，避免坏数据反复被读到
    ssSave.starred = {}; ssSave.collected = {};
    if (raw != null) ssPersist();
  }
  const ssIslet = (id) => ss.byId.get(String(id)) || null;
  const ssHas = (id, name) => (ssSave.collected[id] || []).includes(name);
  const ssCountOf = (it) => { let n = 0; for (const p of it.prods) if (ssHas(it.id, p.name)) n++; return n; };
  const ssCardCount = (it) => `已标记 ${ssCountOf(it)}/${it.prods.length} 种物资`;
  const ssDetailCount = (it) => `本屿已标记 ${ssCountOf(it)}/${it.prods.length}`;

  // 星图坐标：只取坐标数值，缺文件时隐藏星图、卡片照常
  const SS_TYPE_COLOR = { crop: '#7BC67E', ore: '#B8B2A6', fish: '#6FB6E8', riverFish: '#6FB6E8', seaFish: '#4E97C9', shore: '#66C7C7', insect: '#B48CD9', specialty: '#E0B45C', play: '#E08FB0', encounter: '#78C7B0' };
  const SS_LEGEND = [['作物', '#7BC67E'], ['矿石', '#B8B2A6'], ['鱼', '#6FB6E8'], ['虫', '#B48CD9'], ['特产', '#E0B45C'], ['游乐', '#E08FB0'], ['邂逅', '#78C7B0'], ['岸线', '#66C7C7']];
  const SS_ATLAS_FALLBACK = '禾夏H83区';
  const ssMaps = { data: null, promise: null };
  const ssHover = new Set();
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
          // 搜索命中：星屿名 + 特产名 + 生物名
          it._s = [it.name, ...it.prods.map((p) => p.name), ...it.creatures.map((c) => c.name)].join(' ').toLowerCase();
          ss.byId.set(it.id, it);
        }
        ss.data = { regions: (j.regions || []).map((r) => String(r.name || '')), islets };
        return ss.data;
      });
    }
    return ss.promise;
  }

  function renderSsRegions() {
    const counts = new Map();
    for (const it of ss.data.islets) counts.set(it.region, (counts.get(it.region) || 0) + 1);
    const chips = [['', '全部', ss.data.islets.length], ...ss.data.regions.map((r) => [r, r, counts.get(r) || 0])];
    $('#ssRegions').innerHTML = chips.map(([v, label, n]) => `<button class="ss-chip" type="button" data-r="${esc(v)}" aria-pressed="${String(ss.region === v)}">${esc(label)}<span class="n">${n}</span></button>`).join('');
  }
  function ssCardHTML(it) {
    const on = !!ssSave.starred[it.id];
    const icons = it.prods.slice(0, 5).map((p) => `<img src="${esc(p.icon)}" alt="" width="22" height="22" loading="lazy" decoding="async">`).join('');
    const more = it.prods.length > 5 ? `<span class="ss-more">+${it.prods.length - 5}</span>` : '';
    return `<article class="ss-card" data-id="${esc(it.id)}" role="button" tabindex="0" aria-label="${esc(it.name)}">
      <div class="ss-cover">
        <img src="${esc(it.cover)}" alt="" width="800" height="450" loading="lazy" decoding="async">
        <span class="ss-region">${esc(it.region)}</span>
        <button class="ss-star" type="button" data-ss-star="${esc(it.id)}" aria-pressed="${on}" aria-label="收藏 ${esc(it.name)}">${on ? '★' : '☆'}</button>
        <div class="ss-name">${esc(it.name)}</div>
      </div>
      <div class="ss-meta">
        <div class="ss-prods">${icons}${more}</div>
        <div class="ss-count" data-ss-count="${esc(it.id)}">${ssCardCount(it)}</div>
      </div>
    </article>`;
  }
  // ---- 星图 ----
  const ssClamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
  // 移动端 SVG 被缩到约 0.6 倍，内部尺寸要放大，保证名字仍 ≥9px 渲染
  const ssSmall = window.matchMedia("(max-width:640px)").matches;
  const SS_FS = ssSmall ? 15 : 9.5;        // 星点名 / gate 标签字号
  const SS_SW = ssSmall ? 3.5 : 2.5;       // 名字描边
  const SS_DOT = ssSmall ? 7 : 5.5;        // 星点半径
  const SS_HIT = ssSmall ? 22 : 14;        // 星点热区半径
  // 中文按整字宽估算，英文数字按半字宽，够画标签底框
  const ssTextW = (s, fs) => { let w = 0; for (const ch of String(s)) { const c = ch.codePointAt(0); w += c > 0x2e7f ? fs : c === 32 ? fs * 0.3 : fs * 0.56; } return w; };
  const ssSeed = (s) => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0; return h || 1; };
  // 静态星空：同区域每次都是同一批 80 颗星
  function ssSkySVG(W, H, seed) {
    let s = seed >>> 0;
    const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
    let out = '';
    for (let i = 0; i < 80; i++) {
      const x = (rnd() * W).toFixed(1), y = (rnd() * H).toFixed(1);
      const r = (0.35 + rnd() * 0.85).toFixed(2), o = (0.22 + rnd() * 0.6).toFixed(2);
      const tint = rnd() < 0.3 ? '#BFD8FF' : '#FFFFFF';
      out += `<circle cx="${x}" cy="${y}" r="${r}" fill="${tint}" opacity="${o}"/>`;
    }
    return out;
  }
  // 航道口：虚线指向最近的一条边，标签朝图内侧摆，避免出血
  function ssGateSVG(reg, g) {
    const [x0, y0, W, H] = reg.crop;
    const gx = g.at[0] - x0, gy = g.at[1] - y0;
    const m = Math.min(gx, W - gx, gy, H - gy);
    const fs = SS_FS, bw = ssTextW(g['名称'], fs) + (ssSmall ? 18 : 12), bh = fs + (ssSmall ? 10 : 7);
    let ex = gx, ey = gy, lx, ly;
    if (m === gy) { ey = 0; lx = gx - bw / 2; ly = gy + 7; }
    else if (m === H - gy) { ey = H; lx = gx - bw / 2; ly = gy - 7 - bh; }
    else if (m === gx) { ex = 0; lx = gx + 7; ly = gy - bh / 2; }
    else { ex = W; lx = gx - 7 - bw; ly = gy - bh / 2; }
    lx = ssClamp(lx, 3, W - bw - 3); ly = ssClamp(ly, 3, H - bh - 3);
    const cx = (lx + bw / 2).toFixed(1), cy = (ly + bh / 2).toFixed(1);
    // 整块热区：虚线与标签之间也算点击范围
    const hx = Math.min(gx, ex, lx) - 4, hy = Math.min(gy, ey, ly) - 4;
    const hw = Math.max(gx, ex, lx + bw) + 4 - hx, hh = Math.max(gy, ey, ly + bh) + 4 - hy;
    return `<g class="ss-gate" role="button" tabindex="0" data-ss-gate="${esc(g['名称'])}" aria-label="前往 ${esc(g['名称'])}">
      <rect class="hit" x="${hx.toFixed(1)}" y="${hy.toFixed(1)}" width="${hw.toFixed(1)}" height="${hh.toFixed(1)}" fill="transparent"/>
      <line x1="${gx}" y1="${gy}" x2="${ex}" y2="${ey}" stroke="#8FD6E6" stroke-width="1.2" stroke-dasharray="4 3"/>
      <circle cx="${gx}" cy="${gy}" r="3" fill="#8FD6E6"/>
      <rect x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh}" rx="6" fill="rgba(18,40,54,.92)" stroke="rgba(143,214,230,.55)"/>
      <text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="central" font-size="${fs}" fill="#D8F2F8">${esc(g['名称'])}</text>
    </g>`;
  }
  function ssStationSVG(reg) {
    if (!reg.station) return '';
    const [x0, y0] = reg.crop;
    const sx = reg.station[0] - x0, sy = reg.station[1] - y0;
    return `<g class="ss-station" aria-hidden="true"><title>${esc(reg['名称'])} 站点</title>
      <path d="M${sx - 6} ${sy - 1}L${sx} ${sy - 8}L${sx + 6} ${sy - 1}Z" fill="#FFFFFF"/>
      <rect x="${sx - 4.5}" y="${sy - 1.5}" width="9" height="7" rx="1" fill="#FFFFFF"/>
      <rect x="${sx - 1.5}" y="${sy + 1.5}" width="3" height="4" fill="#101A33"/>
    </g>`;
  }
  // 返回 [星点, 名字标签]；名字常驻显示在星点右上，lx/ly 是算好的文字位置
  function ssPointSVG(reg, id, lx, ly) {
    const [x0, y0] = reg.crop;
    const p = reg.points[id];
    const cx = p[0] - x0, cy = p[1] - y0;
    const name = (reg.names && reg.names[id]) || ssIslet(id)?.name || '#' + id;
    const color = SS_TYPE_COLOR[(reg.types || {})[id]] || '#9AA5B1';
    const fav = !!ssSave.starred[id];
    const dot = `<g class="ss-pt${fav ? ' fav' : ''}" role="button" tabindex="0" data-ss-pt="${esc(id)}" aria-label="${esc(name)}">
      <circle class="hit" cx="${cx}" cy="${cy}" r="${SS_HIT}" fill="transparent"/>
      <circle class="ring" cx="${cx}" cy="${cy}" r="${(SS_DOT + 2.5).toFixed(1)}"/>
      <circle class="dot" cx="${cx}" cy="${cy}" r="${SS_DOT}" fill="${color}"/>
    </g>`;
    const label = `<g class="ss-lb" data-ss-lb="${esc(id)}" aria-hidden="true">
      <text class="ss-nm" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" font-size="${SS_FS}" fill="#E9E4D4" opacity=".92" paint-order="stroke" stroke="#0A1119" stroke-width="${SS_SW}" data-ss-pt="${esc(id)}">${esc(name)}</text>
    </g>`;
    return [dot, label];
  }
  const ssAtlasRegion = () => {
    const regions = ssMaps.data?.regions || [];
    return ssMapRegion(ss.region) || ssMapRegion(SS_ATLAS_FALLBACK) || regions[0] || null;
  };
  function renderSsEnc() {
    const mapped = ssMappedIds();
    const enc = ss.data.islets.filter((it) => (mapped.size ? !mapped.has(it.id) : it.name.startsWith('邂逅')));
    $('#ssEnc').innerHTML = `<span class="ss-enc-t">邂逅星屿</span>` + enc.map((it) => `<button class="ss-enc-chip" type="button" data-ss-enc="${esc(it.id)}"><i style="background:${SS_TYPE_COLOR.encounter}"></i>${esc(it.name)}</button>`).join('');
  }
  function renderSsAtlas() {
    const box = $('#ssAtlas');
    const reg = ssAtlasRegion();
    if (!reg) { box.hidden = true; return; }
    box.hidden = false;
    const [x0, y0, W, H] = reg.crop;
    const ids = Object.keys(reg.points || {});
    $('#ssAtlasHint').textContent = ss.region ? `${reg['名称']} · ${ids.length} 座` : `全部 · 显示 ${reg['名称']}`;
    $('#ssLegend').innerHTML = SS_LEGEND.map(([n, c]) => `<li><i style="background:${c}"></i>${n}</li>`).join('');
    const dots = [], labels = [], placed = [];
    for (const id of ids) {
      const p = reg.points[id];
      const name = (reg.names && reg.names[id]) || ssIslet(id)?.name || '#' + id;
      const w = ssTextW(name, SS_FS);
      const lx = p[0] - x0 + (ssSmall ? 14 : 9);
      const ly0 = p[1] - y0 - (ssSmall ? 9 : 6);
      // 标签挨太近就把后一个往下挪 10px，星点热区不动
      let dy = 0;
      while (dy <= 30 && placed.some((q) => lx < q.x + q.w + 2 && lx + w + 2 > q.x && ly0 + dy < q.y + 3 && ly0 + dy > q.y - SS_FS)) dy += 10;
      const box = { x: lx, y: ly0 + dy, w };
      placed.push(box);
      const [d, l] = ssPointSVG(reg, id, box.x, box.y); dots.push(d); labels.push(l);
    }
    const gates = (reg.gates || []).map((g) => ssGateSVG(reg, g)).join('');
    $('#ssAtlasSvg').innerHTML = `<svg class="ss-atlas-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" style="--ar:${(W / H).toFixed(4)}" role="group" aria-label="${esc(reg['名称'])} 星图">
      <defs><radialGradient id="ssSkyGrad" cx="50%" cy="40%" r="78%"><stop offset="0" stop-color="#1D2D52"/><stop offset=".55" stop-color="#111B36"/><stop offset="1" stop-color="#080D1D"/></radialGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#ssSkyGrad)"/>
      <g class="ss-sky" aria-hidden="true">${ssSkySVG(W, H, ssSeed(reg.key))}</g>
      ${gates}${ssStationSVG(reg)}
      <g class="ss-dots">${dots.join('')}</g>
      <g class="ss-labels">${labels.join('')}</g>
    </svg>`;
    ssHover.clear();
    renderSsEnc();
    ssSyncSel();
  }
  // hover/focus 与弹层打开都算「显示名字」，只改 class 不重画
  function ssSyncSel() {
    document.querySelectorAll('#ssAtlasSvg [data-ss-pt]').forEach((n) => n.classList.toggle('on', n.dataset.ssPt === ssOpenId));
    document.querySelectorAll('#ssAtlasSvg [data-ss-lb]').forEach((n) => n.classList.toggle('show', n.dataset.ssLb === ssOpenId || ssHover.has(n.dataset.ssLb)));
  }
  function ssHoverPt(id, on) { if (on) ssHover.add(id); else ssHover.delete(id); ssSyncSel(); }
  function ssGoRegion(name) {
    if (!ss.data.regions.includes(name)) return;
    ss.region = name;
    renderStarsea();
  }

  function renderStarsea() {
    if (!ss.data) return;
    $('#ssSub').textContent = `${ss.data.islets.length} 座星屿 · ${ss.data.regions.length} 个区域 · 点开标记物资`;
    renderSsRegions();
    renderSsAtlas();
    const q = ss.q.trim().toLowerCase();
    const list = ss.data.islets.filter((it) => (!ss.region || it.region === ss.region) && (!q || it._s.includes(q)));
    const grid = $('#ssGrid');
    grid.innerHTML = list.length ? list.map(ssCardHTML).join('') : '<div class="ss-empty">没有匹配的星屿，换个关键词试试</div>';
    grid.querySelectorAll('.ss-card').forEach((card) => {
      const star = card.querySelector('[data-ss-star]');
      star.onclick = (e) => { e.stopPropagation(); ssToggleStar(star.dataset.ssStar); };
      card.onclick = () => ssOpenDetail(card.dataset.id);
      card.onkeydown = (e) => { if (e.target !== card) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ssOpenDetail(card.dataset.id); } };
    });
  }

  // 只改受影响的节点：勾选/收藏不重新渲染整页
  function ssSync(id) {
    const it = ssIslet(id);
    if (!it) return;
    const on = !!ssSave.starred[id];
    document.querySelectorAll(`[data-ss-count="${id}"]`).forEach((n) => { n.textContent = ssCardCount(it); });
    document.querySelectorAll(`[data-ss-dcount="${id}"]`).forEach((n) => { n.textContent = ssDetailCount(it); });
    document.querySelectorAll(`[data-ss-star="${id}"]`).forEach((n) => {
      n.setAttribute('aria-pressed', String(on));
      n.textContent = n.classList.contains('ss-fav') ? (on ? '★ 已收藏' : '☆ 收藏') : (on ? '★' : '☆');
    });
    document.querySelectorAll(`#ssAtlasSvg [data-ss-pt="${id}"]`).forEach((n) => n.classList.toggle('fav', on));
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
    const creatures = it.creatures.slice(0, 24).map((c) => `<span class="ss-cre"><img src="${esc(c.icon)}" alt="" width="20" height="20" loading="lazy" decoding="async">${esc(c.name)}</span>`).join('');
    return `<div class="ss-d-cover"><img src="${esc(it.cover)}" alt="" width="800" height="450" decoding="async"></div>
      <div class="ss-d-head">
        <div class="ss-d-title"><h2 id="ssTitle">${esc(it.name)}</h2><span class="ss-tag">${esc(it.region)}</span></div>
        <button class="ss-fav" type="button" data-ss-star="${esc(it.id)}" aria-pressed="${on}">${on ? '★ 已收藏' : '☆ 收藏'}</button>
      </div>
      <section class="ss-block"><h3>特产 · 点一下标记已采集</h3><div class="ss-prod-list">${rows}</div></section>
      <section class="ss-block"><h3>生物</h3><div class="ss-cre-list">${creatures}</div></section>
      <div class="ss-d-foot" data-ss-dcount="${esc(it.id)}">${ssDetailCount(it)}</div>`;
  }

  // 面板开合与杂交选择器同一套：hp-in 进场、hp-closing 退场，结束后置 hidden
  const ssCloseMs = () => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 10 : 210);
  function ssShowModal() {
    const pk = $('#ssPicker');
    const wasHidden = pk.hidden;
    const wasClosing = ssClosing;
    clearTimeout(ssCloseTimer); ssCloseTimer = null;
    ssClosing = false;
    pk.hidden = false;
    pk.classList.remove('hp-closing');
    lockHybScroll();
    if (wasClosing) {
      pk.classList.add('hp-in');
    } else if (wasHidden) {
      pk.classList.remove('hp-in');
      void pk.offsetWidth;
      requestAnimationFrame(() => pk.classList.add('hp-in'));
    }
    const panel = $('#ssPanel');
    panel.scrollTop = 0;
    panel.focus({ preventScroll: true });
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
    }, ssCloseMs());
  }
  function ssOpenDetail(id) {
    const it = ssIslet(id);
    if (!it) return;
    if (ssOpenId !== it.id) { ssOpenId = it.id; $('#ssBody').innerHTML = ssDetailHTML(it); }
    ssShowModal();
    ssSyncSel();
    if (location.hash !== '#starsea/' + it.id) location.hash = 'starsea/' + it.id;
  }
  function ssCloseDetail(opts = {}) {
    if (!ssOpenId) return;
    ssOpenId = null;
    ssHideModal();
    ssSyncSel();
    if (!opts.skipHash && location.hash.startsWith('#starsea/')) history.replaceState(null, '', '#starsea');
  }
  ssLoad();

  $('#navStarsea').onclick = () => showView('starsea');
  $('#ssRegions').addEventListener('click', (e) => {
    const chip = e.target.closest('.ss-chip');
    if (!chip) return;
    ss.region = chip.dataset.r;
    renderStarsea();
  });
  $('#ssQ').addEventListener('input', (e) => { ss.q = e.target.value; renderStarsea(); });
  $('#ssBody').addEventListener('click', (e) => {
    if (!ssOpenId) return;
    const row = e.target.closest('.ss-prod');
    if (row) { ssToggleCollected(ssOpenId, row.dataset.n, row); return; }
    const fav = e.target.closest('[data-ss-star]');
    if (fav) ssToggleStar(fav.dataset.ssStar);
  });
  $('#ssClose').onclick = () => ssCloseDetail();
  $('#ssMask').onclick = () => ssCloseDetail();
  // 星图：点星点/邂逅 chip 开详情，点航道口切区域
  const ssAtlasAct = (t) => {
    const pt = t.closest('[data-ss-pt]');
    if (pt) { ssOpenDetail(pt.dataset.ssPt); return true; }
    const gate = t.closest('[data-ss-gate]');
    if (gate) { ssGoRegion(gate.dataset.ssGate); return true; }
    const enc = t.closest('[data-ss-enc]');
    if (enc) { ssOpenDetail(enc.dataset.ssEnc); return true; }
    return false;
  };
  $('#ssAtlas').addEventListener('click', (e) => { ssAtlasAct(e.target); });
  $('#ssAtlas').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (ssAtlasAct(e.target)) e.preventDefault();
  });
  for (const [type, on] of [['mouseover', true], ['mouseout', false], ['focusin', true], ['focusout', false]]) {
    $('#ssAtlas').addEventListener(type, (e) => {
      const pt = e.target.closest('[data-ss-pt]');
      if (pt) ssHoverPt(pt.dataset.ssPt, on);
    });
  }

  // ---- 视图切换：图鉴 / 杂交独立页 / 星屿地图 ----
  let catScrollY = 0;
  // 离开图鉴前收起移动端详情抽屉/二级抽屉，保留已选条目
  function parkDetail() {
    if ($('#detail2').classList.contains('open')) closeSub();
    clearTimeout(closingTimer);
    $('#detail').classList.remove('open', 'closing');
    document.body.classList.remove('sheet-open');
    $('#scrim').classList.remove('on');
  }
  function showView(view, opts = {}) {
    document.querySelector('.wrap').dataset.view = view;
    document.body.dataset.view = view;
    if (state.view === view) return;
    if (state.view === 'catalog') { catScrollY = window.scrollY; parkDetail(); }
    else if (hp.target) closeHybPicker();
    if (ssOpenId) ssCloseDetail({ skipHash: true });
    state.view = view;
    const hybrid = view === 'hybrid';
    const starsea = view === 'starsea';
    $('#hybPage').hidden = !hybrid;
    $('#starseaPage').hidden = !starsea;
    $('#navCatalog').setAttribute('aria-current', view === 'catalog' ? 'page' : 'false');
    $('#navHybrid').setAttribute('aria-current', hybrid ? 'page' : 'false');
    $('#navStarsea').setAttribute('aria-current', starsea ? 'page' : 'false');
    if (hybrid) {
      if (location.hash !== '#hybrid') location.hash = 'hybrid';
      openHyb(opts);
      window.scrollTo(0, 0);
    } else if (starsea) {
      if (location.hash !== '#starsea' && !location.hash.startsWith('#starsea/')) location.hash = 'starsea';
      ensureStarsea().then(() => { renderStarsea(); window.scrollTo(0, 0); });
    } else {
      if (location.hash) history.replaceState(null, '', location.pathname + location.search);
      renderAll().then(() => window.scrollTo(0, catScrollY));
    }
  }
  const gotoHybrid = (opts) => { if (state.view === 'hybrid') openHyb(opts); else showView('hybrid', opts); };
  // #starsea/<id> 直达对应星屿详情；其余一律图鉴
  const parseHash = () => {
    const h = location.hash;
    if (h === '#starsea' || h.startsWith('#starsea/')) {
      let id = '';
      try { id = decodeURIComponent(h.slice('#starsea/'.length)); } catch { id = ''; }
      return { view: 'starsea', id };
    }
    return { view: h === '#hybrid' ? 'hybrid' : 'catalog', id: '' };
  };
  window.addEventListener('hashchange', () => {
    const { view, id } = parseHash();
    if (view !== state.view) showView(view);
    if (view !== 'starsea') return;
    if (id) ensureStarsea().then(() => ssOpenDetail(id));
    else ssCloseDetail();
  });

  $('#navCatalog').onclick = () => showView('catalog');
  $('#navHybrid').onclick = () => showView('hybrid');
  $('#hybTabPair').onclick = () => setHybTab('pair');
  $('#hybTabSrc').onclick = () => setHybTab('src');
  $('#hybA').onchange = (e) => { hyb.a = e.target.value; renderHybParents(); renderHybResult(); refreshHybTriggers(); };
  $('#hybB').onchange = (e) => { hyb.b = e.target.value; renderHybParents(); renderHybResult(); refreshHybTriggers(); };
  $('#hybSrc').onchange = () => { renderHybSrc(); refreshHybTriggers(); };
  for (const [k, t] of Object.entries(HP_TARGETS)) $(t.btn).onclick = () => { if (hp.target === k && !hpClosing) closeHybPicker(); else openHybPicker(k); };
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

  let t = null;
  $('#q').addEventListener('input', (e) => {
    const val = e.target.value.trim();
    $('#clear').hidden = !val;
    clearTimeout(t);
    t = setTimeout(() => { state.q = val; state.shown = window.matchMedia('(max-width:640px)').matches ? 24 : 40; renderAll(); }, 130);
  });
  $('#clear').onclick = () => { $('#q').value = ''; $('#clear').hidden = true; state.q = ''; renderAll(); $('#q').focus(); };
  $('#brand').onclick = () => { state.q = ''; $('#q').value = ''; $('#clear').hidden = true; state.shown = window.matchMedia('(max-width:640px)').matches ? 24 : 40; renderAll(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== $('#q') && document.activeElement !== $('#hybSearch') && document.activeElement !== $('#ssQ')) { e.preventDefault(); (state.view === 'starsea' ? $('#ssQ') : $('#q')).focus(); }
    if (e.key === 'Escape') {
      if (ssOpenId) { ssCloseDetail(); return; }
      if (state.view !== 'catalog') { if (hp.target) closeHybPicker(); return; }
      if (hp.target) { closeHybPicker(); return; }
      if ($('#detail2').classList.contains('open')) closeSub(); else closeDetail();
    }
  });
  $('#scrim').addEventListener('click', closeDetail);
  $('#detail').addEventListener('click', (e) => {
    if (e.target === $('#detail') && window.matchMedia('(max-width:1080px)').matches) closeDetail();
  });

  function onScroll() {
    const f = document.querySelector('.filters');
    if (!f) return;
    const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top-h')) || 72;
    const r = f.getBoundingClientRect();
    f.classList.toggle('stuck', r.top <= top + 1 && window.scrollY > 8);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  function syncTopH() {
    const h = document.querySelector('.top')?.offsetHeight || 72;
    document.documentElement.style.setProperty('--top-h', h + 'px');
    onScroll();
  }
  window.addEventListener('resize', syncTopH);
  window.addEventListener('orientationchange', syncTopH);

  (async () => {
    await loadIndex(); buildTabs(); buildHero(); resetDetail(); await renderAll(); syncTopH(); onScroll();
    const { view, id } = parseHash();
    if (view !== 'catalog') showView(view);
    if (view === 'starsea' && id) ensureStarsea().then(() => ssOpenDetail(id));
  })();
})();
