(() => {
  const CATS = [
    { key: 'plants', name: '植物', color: '#4C7A3F', glyph: '✿', fields: [['类别','类别'],['类型','类型'],['产地','原产星系'],['成熟周期','成熟周期'],['收获茬数','收获茬数'],['售价','售价'],['体力恢复','体力恢复'],['分组','分组'],['编号','编号'],['获得途径','获得途径']] },
    { key: 'creatures', name: '生物', color: '#3A6E8E', glyph: '≈', fields: [['类别','类别'],['类型','类型'],['细分','细分'],['出没地','出没地'],['出没时间','出没时间'],['活跃天气','活跃天气'],['活跃季节','活跃季节'],['体长','体长'],['售价','售价'],['编号','编号']] },
    { key: 'foods', name: '食物', color: '#B4602C', glyph: '◍', fields: [['类别','类别'],['难度','难度'],['厨具','厨具'],['星系风味','星系风味'],['体力恢复','体力恢复'],['售价','售价'],['食材配方','食材配方'],['秘方','秘方'],['编号','编号']] },
    { key: 'furniture', name: '家具', color: '#8A6A3C', glyph: '▤', fields: [['类别','类别'],['细分','细分'],['材质','材质'],['颜色','颜色'],['占地尺寸','占地尺寸'],['所属套组','所属套组'],['获得途径','获得途径'],['售价','售价']] },
    { key: 'clothes', name: '服饰', color: '#8A4C6B', glyph: '❖', fields: [['类别','类别'],['类型','类型'],['细分','细分'],['风格','风格'],['材质','材质'],['颜色','颜色'],['获得途径','获得途径'],['相关友邻','相关友邻'],['售价','售价']] },
    { key: 'neighbors', name: '友邻', color: '#5F5391', glyph: '☉', fields: [['职业','职业'],['星系','星系'],['生日','生日'],['日语CV','日语CV']] },
  ];
  const RARITY = [ [1,'普通','#C9C6BB'], [2,'优良','#A8C0A0'], [3,'稀有','#6F9FD8'], [4,'史诗','#A084A6'], [5,'传说','#D3A63C'] ];
  const SORTS = {
    plants: [['name','名称'],['rarity','稀有度'],['price','售价'],['time','成熟周期']],
    creatures: [['name','名称'],['rarity','稀有度'],['price','售价'],['size','体长']],
    foods: [['name','名称'],['rarity','稀有度'],['price','售价'],['energy','体力恢复']],
    furniture: [['name','名称'],['rarity','稀有度'],['price','售价']],
    clothes: [['name','名称'],['rarity','稀有度'],['price','售价']],
    neighbors: [['name','名称'],['birthday','生日']],
  };

  const $ = (s, r = document) => r.querySelector(s);
  const el = (t, c, h) => { const n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const num = (v) => { const n = Number(String(v ?? '').replace(/[^\d.-]/g, '')); return Number.isFinite(n) ? n : null; };

  const state = { cat: 'plants', q: '', rarity: 0, sort: 'name', type: '', shown: 80, data: {}, meta: null, sel: null };
  const cache = {};

  async function loadIndex() {
    const r = await fetch('/data/index.json', { cache: 'no-store' });
    const j = await r.json();
    state.meta = j.meta;
    $('#updated').textContent = '更新于 ' + new Date(j.meta.updated).toLocaleString('zh-CN', { hour12: false });
  }
  let renderSeq = 0;
  async function ensureAll() {
    await Promise.all(CATS.map((c) => loadCat(c.key)));
  }
  async function loadCat(key) {
    if (cache[key]) return cache[key];
    const r = await fetch('/data/' + key + '.json', { cache: 'no-store' });
    const j = await r.json();
    cache[key] = j.items || [];
    return cache[key];
  }

  function buildTabs() {
    const box = $('#cats');
    const counts = state.meta?.counts || {};
    box.innerHTML = '';
    for (const c of CATS) {
      const b = el('button', 'cat');
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.style.setProperty('--c', c.color);
      b.innerHTML = `<span class="dot"></span>${c.name}<span class="n">${counts[c.key] ?? ''}</span>`;
      b.setAttribute('aria-selected', String(state.cat === c.key));
      b.onclick = () => { state.cat = c.key; state.q = ''; state.rarity = 0; state.type = ''; state.sort = 'name'; state.shown = 80; state.sel = null; $('#q').value = ''; $('#clear').hidden = true; syncTabs(); renderAll(); };
      box.appendChild(b);
    }
  }
  function syncTabs() {
    [...document.querySelectorAll('.cat')].forEach((b, i) => b.setAttribute('aria-selected', String(CATS[i].key === state.cat)));
  }

  function buildRarity() {
    const box = $('#rarity');
    box.innerHTML = '';
    const all = el('button', 'rbtn'); all.type = 'button'; all.textContent = '全部';
    all.setAttribute('aria-pressed', String(state.rarity === 0));
    all.onclick = () => { state.rarity = 0; state.shown = 80; renderAll(); };
    box.appendChild(all);
    for (const [v, label, color] of RARITY) {
      const b = el('button', 'rbtn');
      b.type = 'button';
      b.innerHTML = `<span class="rd" style="background:${color}"></span>${label}`;
      b.setAttribute('aria-pressed', String(state.rarity === v));
      b.onclick = () => { state.rarity = state.rarity === v ? 0 : v; state.shown = 80; renderAll(); };
      box.appendChild(b);
    }
  }

  function buildSorts() {
    const s = $('#sort');
    s.innerHTML = (SORTS[state.cat] || SORTS.plants).map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
    s.value = state.sort;
    s.onchange = () => { state.sort = s.value; state.shown = 80; renderAll(); };
  }
  function buildTypes(items) {
    const sel = $('#type');
    const set = new Map();
    for (const it of items) {
      const t = it['类别'] || it['类型'] || '';
      if (t) set.set(t, (set.get(t) || 0) + 1);
    }
    const arr = [...set.entries()].sort((a, b) => b[1] - a[1]);
    sel.innerHTML = '<option value="">全部类型</option>' + arr.map(([t, n]) => `<option value="${esc(t)}">${esc(t)}（${n}）</option>`).join('');
    sel.value = state.type;
    sel.onchange = () => { state.type = sel.value; state.shown = 80; renderAll(); };
  }

  function match(it, q) {
    if (!q) return true;
    const hay = [it['名称'], it['类别'], it['类型'], it['细分'], it['分组'], it['标签'], it['食材配方'], it['职业'], it['星系'], it['喜爱'], it['好感'], it['反感'], it['获得途径']].filter(Boolean).join(' ').toLowerCase();
    return q.toLowerCase().split(/\s+/).every((w) => hay.includes(w));
  }

  function sortItems(items) {
    const arr = [...items];
    const r = (x) => num(x['稀有度']) ?? 0;
    const p = (x) => num(x['售价']) ?? -1;
    const by = {
      rarity: (a, b) => r(b) - r(a) || String(a['名称']).localeCompare(String(b['名称']), 'zh'),
      price: (a, b) => p(b) - p(a) || String(a['名称']).localeCompare(String(b['名称']), 'zh'),
      time: (a, b) => (num(a['成熟周期']) ?? 99) - (num(b['成熟周期']) ?? 99),
      size: (a, b) => (num(a['体长']) ?? -1) - (num(b['体长']) ?? -1),
      energy: (a, b) => (num(a['体力恢复']) ?? -1) - (num(b['体力恢复']) ?? -1),
      birthday: (a, b) => String(a['生日'] || '99').localeCompare(String(b['生日'] || '99'), 'zh'),
      name: (a, b) => String(a['名称']).localeCompare(String(b['名称']), 'zh'),
    }[state.sort] || ((a, b) => String(a['名称']).localeCompare(String(b['名称']), 'zh'));
    return arr.sort(by);
  }

  function iconHtml(it, sizeClass) {
    if (it.icon) return `<img src="${esc(it.icon)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">`;
    return `<span class="ph">${esc(String(it['名称'] || '?').slice(0, 1))}</span>`;
  }

  function row(it) {
    const r = num(it['稀有度']);
    const color = (RARITY.find((x) => x[0] === r) || [0, '', '#D6D2C6'])[2];
    const catMeta = CATS.find((c) => c.key === it._cat);
    const subParts = state.q && catMeta ? [catMeta.name] : [];
    const sub = subParts.concat([it['类别'], it['类型'], it['细分']].filter(Boolean)).filter((v, i, a) => a.indexOf(v) === i).slice(0, 3).join(' · ');
    const price = it['售价'];
    const no = it['编号'];
    const n = el('div', 'row');
    n.tabIndex = 0;
    n.setAttribute('role', 'button');
    n.innerHTML = `
      <span class="ic">${iconHtml(it)}</span>
      <span class="nm-line"><span class="nm">${esc(it['名称'])}</span><span class="sub">${esc(sub || '')}</span></span>
      <span class="rt">${price ? `<span class="price">${esc(price)}<small>碎钱</small></span>` : ''}${no ? `<span class="no">#${esc(no)}</span>` : ''}</span>`;
    n.style.setProperty('--rc', color);
    const bar = el('span', 'rar'); bar.style.background = color; n.prepend(bar);
    n.onclick = () => select(it, n);
    n.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(it, n); } };
    return n;
  }

  async function renderAll() {
    const seq = ++renderSeq;
    let items;
    if (state.q) {
      await ensureAll();
      if (seq !== renderSeq) return;
      items = CATS.flatMap((c) => (cache[c.key] || []).map((it) => ({ ...it, _cat: c.key })));
    } else {
      const raw = await loadCat(state.cat);
      if (seq !== renderSeq) return;
      items = raw.map((it) => ({ ...it, _cat: state.cat }));
    }
    if (seq !== renderSeq) return;
    buildTypes(items);
    buildSorts();
    buildRarity();
    const filtered = sortItems(items.filter((it) => (state.rarity ? num(it['稀有度']) === state.rarity : true)).filter((it) => (state.type ? (it['类别'] || it['类型']) === state.type : true)).filter((it) => match(it, state.q)));

    const list = $('#list');
    list.innerHTML = '';
    const slice = filtered.slice(0, state.shown);
    if (!slice.length) {
      list.appendChild(el('div', 'empty', '没有匹配的条目，换个关键词试试'));
    }
    const frag = document.createDocumentFragment();
    for (const it of slice) frag.appendChild(row(it));
    list.appendChild(frag);
    if (filtered.length > slice.length) {
      const b = el('button', 'more', `继续加载 · 还有 ${filtered.length - slice.length} 条`);
      b.type = 'button';
      b.onclick = () => { state.shown += 100; renderAll(); };
      list.appendChild(b);
    }
    const c = CATS.find((x) => x.key === state.cat);
    $('#hint').innerHTML = state.q
      ? `全站搜索「${esc(state.q)}」· <b>${filtered.length}</b> 条`
      : `${c.name} <b>${filtered.length}</b> 条${state.rarity ? ` · ${RARITY.find((x) => x[0] === state.rarity)[1]}` : ''}`;
    if (state.sel) {
      const again = filtered.find((x) => x['名称'] === state.sel['名称']);
      if (again) select(again, null, true);
    }
  }

  function select(it, node, silent) {
    if (it._cat && it._cat !== state.cat) { state.cat = it._cat; syncTabs(); }
    state.sel = it;
    document.querySelectorAll('.row[aria-selected="true"]').forEach((n) => n.removeAttribute('aria-selected'));
    if (node) node.setAttribute('aria-selected', 'true');
    else {
      const rows = [...document.querySelectorAll('.row')];
      const hit = rows.find((r) => r.querySelector('.nm')?.textContent === it['名称']);
      if (hit) hit.setAttribute('aria-selected', 'true');
    }
    renderDetail(it);
    if (window.matchMedia('(max-width:900px)').matches) {
      $('#detail').classList.add('open');
      document.body.classList.add('sheet-open');
    }
  }

  function renderDetail(it) {
    const c = CATS.find((x) => x.key === state.cat);
    const r = num(it['稀有度']);
    const rar = RARITY.find((x) => x[0] === r);
    const stats = [];
    for (const [label, key] of c.fields) {
      const v = it[key];
      if (v == null || v === '' || v === '—') continue;
      stats.push([label, Array.isArray(v) ? v.join('、') : String(v)]);
    }
    let extra = '';
    if (state.cat === 'neighbors') {
      const chips = (v, cls) => (Array.isArray(v) ? v : String(v || '').split('、')).filter(Boolean).map((x) => `<span class="chip ${cls}">${esc(String(x).trim())}</span>`).join('');
      extra += v(it['喜爱']) ? `<div class="block"><h3>喜爱</h3><div class="chiplist">${chips(it['喜爱'], 'like')}</div></div>` : '';
      extra += v(it['好感']) ? `<div class="block"><h3>好感话题</h3><div class="chiplist">${chips(it['好感'], 'good')}</div></div>` : '';
      extra += v(it['反感']) ? `<div class="block"><h3>反感</h3><div class="chiplist">${chips(it['反感'], 'bad')}</div></div>` : '';
      if (it['介绍']) extra += `<div class="block"><h3>简介</h3><p>${esc(it['介绍'])}</p></div>`;
      if (it['亲密度']?.length) extra += `<div class="block"><h3>亲密度解锁</h3><p>${it['亲密度'].map((x, i) => `${i + 1}. ${esc(x)}`).join('\n')}</p></div>`;
    }
    const node = $('#detail');
    node.innerHTML = `
      <div class="d-head"><button class="d-close" type="button" aria-label="关闭">×</button>
        <div class="d-icon">${iconHtml(it)}</div>
        <div class="d-title">
          <h2>${esc(it['名称'])}</h2>
          <div class="meta">
            <span class="tag c" style="background:${c.color}">${c.name}</span>
            ${rar ? `<span class="tag" style="border-color:${rar[2]}">${rar[1]}</span>` : ''}
            ${it['类别'] ? `<span class="tag">${esc(it['类别'])}</span>` : ''}
            ${it['编号'] ? `<span class="tag">#${esc(it['编号'])}</span>` : ''}
          </div>
        </div>
      </div>
      ${stats.length ? `<div class="stats">${stats.map(([k, val]) => `<div class="stat"><label>${esc(k)}</label><b>${esc(val)}</b></div>`).join('')}</div>` : ''}
      ${extra}
      <div class="block src"><a href="https://wiki.biligame.com/xbgd/${encodeURIComponent(it['名称'])}" target="_blank" rel="noreferrer">在 BWIKI 查看原文 ↗</a></div>`;
  }
  const v = (x) => (Array.isArray(x) ? x.length > 0 : !!(x && String(x).trim()));

  // events
  let t = null;
  $('#q').addEventListener('input', (e) => {
    const val = e.target.value.trim();
    $('#clear').hidden = !val;
    clearTimeout(t);
    t = setTimeout(() => { state.q = val; state.shown = 80; renderAll(); }, 120);
  });
  $('#clear').onclick = () => { $('#q').value = ''; $('#clear').hidden = true; state.q = ''; renderAll(); $('#q').focus(); };
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== $('#q')) { e.preventDefault(); $('#q').focus(); }
    if (e.key === 'Escape') { $('#detail').classList.remove('open'); document.body.classList.remove('sheet-open'); }
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('.d-close')) { $('#detail').classList.remove('open'); document.body.classList.remove('sheet-open'); }
  });
  $('#detail').addEventListener('click', (e) => {
    if (e.target === $('#detail') && window.matchMedia('(max-width:900px)').matches) {
      $('#detail').classList.remove('open'); document.body.classList.remove('sheet-open');
    }
  });

  (async () => {
    await loadIndex();
    buildTabs();
    await renderAll();
  })();
})();
