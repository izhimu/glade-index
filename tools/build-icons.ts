/**
 * 从 Phosphor Icons (@iconify-json/ph) 提取《谷地档案 · GLADE INDEX》全站语义化矢量图标库
 * 输出零外部 CDN 依赖、支持离线 PWA 与 Canvas 海报渲染的本地模块 web/icons.js
 */
import { existsSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const rootDir = join(import.meta.dir, '..');
const outFile = join(rootDir, 'web', 'icons.js');
const cacheJson = '/tmp/ph-icons.json';

if (!existsSync(cacheJson)) {
  console.log('Downloading @iconify-json/ph icons.json...');
  const res = await fetch('https://unpkg.com/@iconify-json/ph@1.2.2/icons.json');
  if (!res.ok) throw new Error(`Failed to fetch @iconify-json/ph: ${res.status}`);
  writeFileSync(cacheJson, await res.text(), 'utf8');
}

const ph = JSON.parse(readFileSync(cacheJson, 'utf8')) as {
  icons: Record<string, { body: string }>;
};

const ICON_MAP: Record<string, string> = {
  // 8 大档案分类
  'cat-plants': 'flower-lotus-duotone',
  'cat-creatures': 'butterfly-duotone',
  'cat-foods': 'cooking-pot-duotone',
  'cat-furniture': 'armchair-duotone',
  'cat-clothes': 't-shirt-duotone',
  'cat-materials': 'diamond-duotone',
  'cat-neighbors': 'users-three-duotone',
  'cat-habitats': 'tent-duotone',

  // 星历时段 / 天气 / 主题切换
  sun: 'sun-duotone',
  moon: 'moon-stars-duotone',
  'cloud-sun': 'cloud-sun-duotone',
  'cloud-rain': 'cloud-rain-duotone',
  snowflake: 'snowflake-duotone',
  'theme-auto': 'circle-half-duotone',
  'theme-star': 'shooting-star-duotone',
  'theme-paper': 'scroll-duotone',
  scroll: 'scroll-duotone',

  // 星级 / 星芒 / 收录印章 / 状态符号
  sparkle: 'sparkle-duotone',
  'sparkle-fill': 'sparkle-fill',
  star: 'star-duotone',
  'star-fill': 'star-fill',
  'seal-check': 'seal-check-duotone',
  check: 'check-bold',
  'check-circle': 'check-circle-duotone',
  'circle-dashed': 'circle-dashed-duotone',
  x: 'x-bold',
  'caret-down': 'caret-down-bold',
  'caret-up': 'caret-up-bold',

  // 通用交互动作与反馈
  refresh: 'arrows-clockwise-duotone',
  undo: 'arrow-counter-clockwise-duotone',
  download: 'download-simple-duotone',
  share: 'export-duotone',
  link: 'link-simple-duotone',
  image: 'image-duotone',
  search: 'magnifying-glass-duotone',
  gear: 'gear-six-duotone',
  pencil: 'pencil-line-duotone',
  compass: 'compass-duotone',
  trophy: 'trophy-duotone',
  'book-open': 'book-open-text-duotone',
  broadcast: 'broadcast-duotone',
  warning: 'warning-duotone',
  lightbulb: 'lightbulb-filament-duotone',
  confetti: 'confetti-duotone',
  timer: 'timer-duotone',
  hourglass: 'hourglass-medium-duotone',
  'live-dot': 'record-fill',
  bell: 'bell-duotone',
  'bell-ringing': 'bell-ringing-duotone',
  fire: 'fire-duotone',

  // 花圃育种 / 农田变异 / 星海航图 / 谷地工坊业务图标
  sprout: 'plant-duotone',
  flower: 'flower-tulip-duotone',
  'flower-wilt': 'flower-duotone',
  leaf: 'leaf-duotone',
  grains: 'grains-duotone',
  crown: 'crown-duotone',
  'shooting-star': 'shooting-star-duotone',
  crystal: 'magic-wand-duotone',
  flask: 'flask-duotone',
  dna: 'dna-duotone',
  ruler: 'ruler-duotone',
  shovel: 'shovel-duotone',
  broom: 'broom-duotone',
  dice: 'dice-five-duotone',
  planet: 'planet-duotone',
  tag: 'tag-duotone',
  'map-pin': 'map-pin-duotone',
  heart: 'heart-duotone',
  'heart-fill': 'heart-fill',
  gift: 'gift-duotone',
  cake: 'cake-duotone',
  'cooking-pot': 'cooking-pot-duotone',
  skillet: 'oven-duotone',
  'chef-hat': 'chef-hat-duotone',
  carrot: 'carrot-duotone',
  orange: 'orange-duotone',
  log: 'log-duotone',
  fish: 'fish-simple-duotone',
  butterfly: 'butterfly-duotone',
  shell: 'spiral-duotone',
  ore: 'cube-duotone',
  basket: 'basket-duotone',
  coins: 'coins-duotone',
  wallet: 'wallet-duotone',
  'hand-coins': 'hand-coins-duotone',
  backpack: 'backpack-duotone',
  'shield-warning': 'shield-warning-duotone',
  'arrow-right': 'arrow-right-bold',
  scales: 'scales-duotone',
  'trend-up': 'trend-up-duotone',
  'trend-down': 'trend-down-duotone',
  calculator: 'calculator-duotone',
  'chart-bar': 'chart-bar-duotone',
  'arrows-lr': 'arrows-left-right-duotone',
  calendar: 'calendar-check-duotone',
  clipboard: 'clipboard-text-duotone',
  toolbox: 'toolbox-duotone',
  wrench: 'wrench-duotone',
  hammer: 'hammer-duotone',
  house: 'house-line-duotone',
  couch: 'couch-duotone',
  'grid-four': 'bounding-box-duotone',
  lightning: 'lightning-duotone',
};

const pathsObj: Record<string, string> = {};
for (const [semKey, phKey] of Object.entries(ICON_MAP)) {
  const hit = ph.icons[phKey];
  if (!hit) throw new Error(`Missing Phosphor icon: ${phKey} (for ${semKey})`);
  pathsObj[semKey] = hit.body;
}

const jsOutput = `/**
 * 《谷地档案 · GLADE INDEX》统一矢量图标库与绘本美术徽章引擎 (icons.js)
 * - 矢量图标集基于 Phosphor Icons Duotone (MIT License) 本地离线内联打包，零外部请求、全平台一致渲染
 * - 游戏美术插画徽章位于 /img/art/*.webp，全面替代全站所有 Emoji 字符
 */
(() => {
  'use strict';

  const PATHS = ${JSON.stringify(pathsObj, null, 2)};

  const canvasImgCache = new Map();

  function svg(name, size = 16, cls = '') {
    const body = PATHS[name] || PATHS.sparkle;
    const extra = cls ? ' ' + cls : '';
    return \`<svg class="gi gi-\${name}\${extra}" width="\${size}" height="\${size}" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">\${body}</svg>\`;
  }

  function starsHTML(filled, max = 5, size = 12, cls = '') {
    const n = Math.max(0, Math.min(max, Number(filled) || 0));
    let out = \`<span class="gi-stars\${cls ? ' ' + cls : ''}" aria-hidden="true">\`;
    for (let i = 0; i < max; i++) {
      out += svg(i < n ? 'star-fill' : 'star', size, i < n ? 'on' : 'dim');
    }
    out += '</span>';
    return out;
  }

  function art(name, size = 48, cls = '') {
    const extra = cls ? ' ' + cls : '';
    return \`<img class="gi-art gi-art-\${name}\${extra}" src="/img/art/\${name}.webp" alt="" width="\${size}" height="\${size}" decoding="async">\`;
  }

  function rankArt(level, size = 22, cls = '') {
    const lv = Math.max(0, Math.min(4, Number(level) || 0));
    return art(\`rank-\${lv}\`, size, \`gi-rank-art lv-\${lv}\${cls ? ' ' + cls : ''}\`);
  }

  function medalArt(place, size = 24) {
    const p = Number(place);
    if (p >= 1 && p <= 3) return art(\`medal-\${p}\`, size, 'gi-medal-art');
    return \`<span>\${p}</span>\`;
  }

  function hydrate(root = document) {
    root.querySelectorAll('[data-gi]').forEach((el) => {
      const name = el.getAttribute('data-gi');
      if (!name) return;
      const size = Number(el.getAttribute('data-gi-size')) || 16;
      const cls = el.getAttribute('data-gi-cls') || '';
      el.innerHTML = svg(name, size, cls);
    });
    root.querySelectorAll('[data-gi-art]').forEach((el) => {
      const name = el.getAttribute('data-gi-art');
      if (!name) return;
      const size = Number(el.getAttribute('data-gi-size')) || 48;
      const cls = el.getAttribute('data-gi-cls') || '';
      el.innerHTML = art(name, size, cls);
    });
  }

  function loadCanvasIcon(name, color = '#DFB668', pixelSize = 48) {
    const key = \`\${name}|\${color}|\${pixelSize}\`;
    if (canvasImgCache.has(key)) return canvasImgCache.get(key);
    const p = new Promise((resolve) => {
      const raw = (PATHS[name] || PATHS.sparkle).replace(/currentColor/g, color);
      const xml = \`<svg xmlns="http://www.w3.org/2000/svg" width="\${pixelSize}" height="\${pixelSize}" viewBox="0 0 256 256">\${raw}</svg>\`;
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
    });
    canvasImgCache.set(key, p);
    return p;
  }

  async function drawToCanvas(ctx, name, x, y, size, color = '#DFB668') {
    const img = await loadCanvasIcon(name, color, Math.max(48, Math.round(size * 2)));
    if (img) ctx.drawImage(img, x, y, size, size);
  }

  async function drawCenteredTitleWithIcon(ctx, iconName, text, centerX, baselineY, iconSize, gap, color) {
    const textW = ctx.measureText(text).width;
    const totalW = iconSize + gap + textW;
    const startX = centerX - totalW / 2;
    await drawToCanvas(ctx, iconName, startX, baselineY - iconSize * 0.84, iconSize, color);
    const prevAlign = ctx.textAlign;
    ctx.textAlign = 'left';
    ctx.fillStyle = color;
    ctx.fillText(text, startX + iconSize + gap, baselineY);
    ctx.textAlign = prevAlign;
  }

  async function drawStarsToCanvas(ctx, centerX, centerY, filled, max, size, color, dimColor) {
    const gap = Math.round(size * 0.18);
    const totalW = max * size + (max - 1) * gap;
    const startX = centerX - totalW / 2;
    const [imgOn, imgOff] = await Promise.all([
      loadCanvasIcon('star-fill', color, size * 2),
      loadCanvasIcon('star', dimColor, size * 2),
    ]);
    for (let i = 0; i < max; i++) {
      const img = i < filled ? imgOn : imgOff;
      if (img) ctx.drawImage(img, startX + i * (size + gap), centerY - size * 0.5, size, size);
    }
  }

  window.GladeIcons = {
    PATHS,
    svg,
    starsHTML,
    art,
    rankArt,
    medalArt,
    hydrate,
    loadCanvasIcon,
    drawToCanvas,
    drawCenteredTitleWithIcon,
    drawStarsToCanvas,
  };

  hydrate(document);
})();
`;

writeFileSync(outFile, jsOutput, 'utf8');
const kb = (statSync(outFile).size / 1024).toFixed(1);
console.log(`Built web/icons.js with ${Object.keys(pathsObj).length} Phosphor Duotone icons (${kb} KB)`);
