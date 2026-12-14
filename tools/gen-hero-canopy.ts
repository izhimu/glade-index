/**
 * 生成《谷地档案》「此刻谷地 · 实时生态天幕」昼/夜双景绘本风高清底图
 * 纯 Bun 绘本水彩/水粉软渲染器 -> ImageMagick WebP 编码
 * 尺寸：1840x380 (4.84:1 黄金宽幅，兼顾桌面全景全高与手机竖屏中心构图)
 * 输出：web/img/hero-day.webp & web/img/hero-night.webp (~25-40KB)
 */
import { statSync, chmodSync } from 'node:fs';
import { join } from 'node:path';

const W = 1840;
const H = 380;
const rootDir = join(import.meta.dir, '..');
const imgDir = join(rootDir, 'web', 'img');

type RGB = [number, number, number];

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const hex = (s: string): RGB => [
  parseInt(s.slice(1, 3), 16) / 255,
  parseInt(s.slice(3, 5), 16) / 255,
  parseInt(s.slice(5, 7), 16) / 255,
];
const mixCol = (a: RGB, b: RGB, t: number): RGB => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

function makeRng(seedInit: number) {
  let s = seedInit >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hash2(ix: number, iy: number, seed = 0): number {
  let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function vnoise(x: number, y: number, seed = 0): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
}

function fbm(x: number, y: number, octaves = 4, seed = 0): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    val += amp * vnoise(x * freq, y * freq, seed + i * 31);
    norm += amp;
    amp *= 0.5;
    freq *= 2.03;
  }
  return val / norm;
}

class CanvasBuf {
  r = new Float32Array(W * H);
  g = new Float32Array(W * H);
  b = new Float32Array(W * H);

  blend(x: number, y: number, col: RGB, alpha: number) {
    if (alpha <= 0.001 || x < 0 || x >= W || y < 0 || y >= H) return;
    const a = alpha > 1 ? 1 : alpha;
    const idx = y * W + x;
    this.r[idx] += (col[0] - this.r[idx]) * a;
    this.g[idx] += (col[1] - this.g[idx]) * a;
    this.b[idx] += (col[2] - this.b[idx]) * a;
  }

  screen(x: number, y: number, col: RGB, alpha: number) {
    if (alpha <= 0.001 || x < 0 || x >= W || y < 0 || y >= H) return;
    const a = alpha > 1 ? 1 : alpha;
    const idx = y * W + x;
    this.r[idx] = 1 - (1 - this.r[idx]) * (1 - col[0] * a);
    this.g[idx] = 1 - (1 - this.g[idx]) * (1 - col[1] * a);
    this.b[idx] = 1 - (1 - this.b[idx]) * (1 - col[2] * a);
  }

  fillDisc(cx: number, cy: number, rad: number, col: RGB, alpha = 1, feather = 1.6, additive = false) {
    const x0 = Math.max(0, Math.floor(cx - rad - feather));
    const x1 = Math.min(W - 1, Math.ceil(cx + rad + feather));
    const y0 = Math.max(0, Math.floor(cy - rad - feather));
    const y1 = Math.min(H - 1, Math.ceil(cy + rad + feather));
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const d = Math.hypot(dx, dy);
        if (d > rad + feather) continue;
        const cov = 1 - smoothstep(Math.max(0, rad - feather), rad + feather, d);
        if (additive) this.screen(x, y, col, alpha * cov);
        else this.blend(x, y, col, alpha * cov);
      }
    }
  }

  fillEllipse(cx: number, cy: number, rx: number, ry: number, rotRad: number, col: RGB, alpha = 1, feather = 0.22, additive = false) {
    const maxR = Math.max(rx, ry) * (1 + feather) + 2;
    const x0 = Math.max(0, Math.floor(cx - maxR));
    const x1 = Math.min(W - 1, Math.ceil(cx + maxR));
    const y0 = Math.max(0, Math.floor(cy - maxR));
    const y1 = Math.min(H - 1, Math.ceil(cy + maxR));
    const cs = Math.cos(-rotRad);
    const sn = Math.sin(-rotRad);
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const lx = (dx * cs - dy * sn) / rx;
        const ly = (dx * sn + dy * cs) / ry;
        const nd = Math.hypot(lx, ly);
        if (nd > 1 + feather) continue;
        const cov = 1 - smoothstep(1 - feather, 1 + feather, nd);
        if (additive) this.screen(x, y, col, alpha * cov);
        else this.blend(x, y, col, alpha * cov);
      }
    }
  }

  radialGlow(cx: number, cy: number, rad: number, col: RGB, strength: number) {
    const x0 = Math.max(0, Math.floor(cx - rad));
    const x1 = Math.min(W - 1, Math.ceil(cx + rad));
    const y0 = Math.max(0, Math.floor(cy - rad));
    const y1 = Math.min(H - 1, Math.ceil(cy + rad));
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      for (let x = x0; x <= x1; x++) {
        const d = Math.hypot(x - cx, dy) / rad;
        if (d >= 1) continue;
        const falloff = Math.pow(1 - d, 2.2) * strength;
        this.screen(x, y, col, falloff);
      }
    }
  }

  strokeBlade(x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, wBase: number, colBase: RGB, colTip: RGB, alpha = 0.75, taper = 0.85) {
    const steps = Math.max(10, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.15));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const mt = 1 - t;
      const px = mt * mt * x0 + 2 * mt * t * cx + t * t * x1;
      const py = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;
      const rad = Math.max(0.48, wBase * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.5 + 0.35) * (1 - t * taper));
      this.fillDisc(px, py, rad, mixCol(colBase, colTip, t), alpha, 0.85);
    }
  }

  toPpm(): Uint8Array {
    const header = Buffer.from(`P6\n${W} ${H}\n255\n`, 'ascii');
    const out = new Uint8Array(header.length + W * H * 3);
    out.set(header, 0);
    let p = header.length;
    for (let i = 0; i < W * H; i++) {
      out[p++] = Math.round(clamp01(this.r[i]) * 255);
      out[p++] = Math.round(clamp01(this.g[i]) * 255);
      out[p++] = Math.round(clamp01(this.b[i]) * 255);
    }
    return out;
  }
}

function evalRidge(pts: [number, number][]): Float32Array {
  const ys = new Float32Array(W);
  let seg = 0;
  for (let x = 0; x < W; x++) {
    while (seg < pts.length - 2 && x > pts[seg + 1][0]) seg++;
    const p0 = pts[Math.max(0, seg - 1)];
    const p1 = pts[seg];
    const p2 = pts[Math.min(pts.length - 1, seg + 1)];
    const p3 = pts[Math.min(pts.length - 1, seg + 2)];
    const span = Math.max(1e-5, p2[0] - p1[0]);
    const t = clamp01((x - p1[0]) / span);
    const t2 = t * t;
    const t3 = t2 * t;
    ys[x] =
      0.5 *
      (2 * p1[1] +
        (-p0[1] + p2[1]) * t +
        (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
        (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
  }
  return ys;
}

function paintHillLayer(
  buf: CanvasBuf,
  pts: [number, number][],
  cTop: RGB,
  cBot: RGB,
  rimCol: RGB | null,
  rimAlpha: number,
  noiseSeed: number,
  texStrength = 0.08
) {
  const ridge = evalRidge(pts);
  let minY = H;
  for (let x = 0; x < W; x++) if (ridge[x] < minY) minY = ridge[x];

  for (let x = 0; x < W; x++) {
    const ry = ridge[x] + (fbm(x * 0.018, noiseSeed, 3, noiseSeed) - 0.5) * 4.5;
    const yStart = Math.max(0, Math.floor(ry - 2.2));
    for (let y = yStart; y < H; y++) {
      const edgeCov = smoothstep(ry - 1.5, ry + 1.3, y);
      if (edgeCov <= 0) continue;
      const vt = clamp01((y - minY) / Math.max(1, H - minY));
      const n = fbm(x * 0.009, y * 0.022, 3, noiseSeed + 7) - 0.5;
      let col = mixCol(cTop, cBot, clamp01(vt + n * texStrength));
      if (rimCol && y - ry < 9 && y >= ry - 1.5) {
        const rimT = Math.pow(1 - clamp01((y - ry) / 9), 1.8) * rimAlpha;
        col = mixCol(col, rimCol, rimT);
      }
      buf.blend(x, y, col, edgeCov);
    }
  }
}

function paintOrganicWoodland(
  buf: CanvasBuf,
  xStart: number,
  xEnd: number,
  baseRidge: Float32Array,
  heightScale: number,
  cShadow: RGB,
  cMid: RGB,
  cSun: RGB,
  seed: number
) {
  const yMin = Math.max(0, Math.floor(Math.min(...baseRidge.slice(xStart, xEnd)) - 55 * heightScale));
  const yMax = Math.min(H - 1, Math.ceil(Math.max(...baseRidge.slice(xStart, xEnd)) + 22));
  for (let x = Math.max(0, xStart); x <= Math.min(W - 1, xEnd); x++) {
    const tSpan = (x - xStart) / Math.max(1, xEnd - xStart);
    const env = Math.sin(tSpan * Math.PI);
    if (env <= 0.02) continue;
    const crownWave =
      fbm(x * 0.024, seed, 4, seed) * 0.68 +
      Math.abs(Math.sin(x * 0.042 + seed)) * 0.32;
    const canopyTop = baseRidge[x] - (9 + crownWave * 28) * heightScale * Math.pow(env, 0.55);
    const canopyBot = baseRidge[x] + 20;
    for (let y = yMin; y <= yMax; y++) {
      if (y < canopyTop - 2.5 || y > canopyBot) continue;
      const cov = smoothstep(canopyTop - 2.0, canopyTop + 1.8, y);
      if (cov <= 0) continue;
      const depth = clamp01((y - canopyTop) / Math.max(6, canopyBot - canopyTop));
      const leafTex = fbm(x * 0.05, y * 0.05, 3, seed + 19);
      const col = depth < 0.38
        ? mixCol(cSun, cMid, clamp01(depth / 0.38 - (leafTex - 0.5) * 0.45))
        : mixCol(cMid, cShadow, clamp01((depth - 0.38) / 0.62 + (0.5 - leafTex) * 0.3));
      buf.blend(x, y, col, cov * 0.92);
    }
  }
}

function renderDayScene(): CanvasBuf {
  const buf = new CanvasBuf();
  const rand = makeRng(20261213);
  const range = (a: number, b: number) => a + (b - a) * rand();

  const cSkyWarm = hex('#FFF5D4');
  const cSkyMid = hex('#D8EEF6');
  const cSkyBlue = hex('#95C9F0');
  const cHorizon = hex('#F1F7E4');

  // 1. Sky wash
  for (let y = 0; y < H; y++) {
    const vy = y / H;
    for (let x = 0; x < W; x++) {
      const vx = x / W;
      const diag = clamp01(vx * 0.78 + (1 - vy) * 0.12);
      let col = diag < 0.44
        ? mixCol(cSkyWarm, cSkyMid, diag / 0.44)
        : mixCol(cSkyMid, cSkyBlue, (diag - 0.44) / 0.56);
      col = mixCol(col, cHorizon, smoothstep(0.30, 0.72, vy) * 0.58);
      const grain = (vnoise(x * 0.09, y * 0.09, 11) - 0.5) * 0.015;
      const idx = y * W + x;
      buf.r[idx] = clamp01(col[0] + grain);
      buf.g[idx] = clamp01(col[1] + grain);
      buf.b[idx] = clamp01(col[2] + grain);
    }
  }

  // Morning golden sun bloom
  buf.radialGlow(310, 74, 520, hex('#FFF1B4'), 0.64);
  buf.radialGlow(200, 48, 260, hex('#FFFCE2'), 0.50);

  // Soft diagonal sunbeams
  const cBeam = hex('#FFF9D6');
  for (let y = 0; y < Math.floor(H * 0.78); y++) {
    const vy = y / (H * 0.78);
    const fade = (1 - vy) * 0.17;
    for (let x = 0; x < W; x++) {
      const u = x - y * 0.85;
      const wave =
        Math.pow(Math.max(0, Math.sin(u * 0.012 + 0.6)), 6) * 0.7 +
        Math.pow(Math.max(0, Math.sin(u * 0.020 + 2.1)), 8) * 0.5;
      const mask = smoothstep(40, 260, u) * (1 - smoothstep(760, 1220, u));
      if (wave * mask > 0.01) buf.screen(x, y, cBeam, wave * mask * fade);
    }
  }

  // Gouache cumulus clouds
  function paintGouacheCloud(cx: number, cy: number, width: number, height: number, alpha: number, cSeed: number) {
    const x0 = Math.max(0, Math.floor(cx - width * 0.65));
    const x1 = Math.min(W - 1, Math.ceil(cx + width * 0.65));
    const y0 = Math.max(0, Math.floor(cy - height * 0.85));
    const y1 = Math.min(H - 1, Math.ceil(cy + height * 0.55));
    const cTop = hex('#FFFDF7');
    const cWarm = hex('#FFF7E2');
    const cShade = hex('#C2DDF0');
    for (let y = y0; y <= y1; y++) {
      const ny = (y - cy) / (height * 0.5);
      for (let x = x0; x <= x1; x++) {
        const nx = (x - cx) / (width * 0.5);
        const dome =
          Math.exp(-nx * nx * 2.1) * 0.95 +
          Math.exp(-Math.pow(nx + 0.46, 2) * 5.2) * 0.58 +
          Math.exp(-Math.pow(nx - 0.48, 2) * 4.8) * 0.62;
        const nBillow = (fbm(x * 0.022, y * 0.024, 4, cSeed) - 0.45) * 0.42;
        const topEdge = -(dome + nBillow);
        const botEdge = 0.44 + (fbm(x * 0.016, cSeed + 5, 2, cSeed) - 0.5) * 0.18;
        if (ny < topEdge - 0.18 || ny > botEdge + 0.25) continue;
        const covTop = smoothstep(topEdge - 0.15, topEdge + 0.13, ny);
        const covBot = 1 - smoothstep(botEdge - 0.16, botEdge + 0.24, ny);
        const covSide = 1 - smoothstep(0.82, 1.18, Math.abs(nx));
        const cov = covTop * covBot * covSide;
        if (cov <= 0.004) continue;

        const shadeT = smoothstep(topEdge + 0.15, botEdge + 0.08, ny);
        const sunRim = (1 - smoothstep(topEdge, topEdge + 0.34, ny)) * (nx < 0.2 ? 0.8 : 0.45);
        let col = mixCol(cTop, cShade, shadeT * 0.68);
        col = mixCol(col, cWarm, sunRim);
        buf.blend(x, y, col, cov * alpha);
      }
    }
  }

  paintGouacheCloud(1110, 74, 330, 92, 0.95, 31);
  paintGouacheCloud(1570, 98, 390, 108, 0.93, 47);
  paintGouacheCloud(790, 112, 235, 68, 0.76, 63);
  paintGouacheCloud(155, 52, 250, 70, 0.62, 79);
  paintGouacheCloud(1360, 138, 215, 62, 0.68, 95);

  // Rolling hills scaled for 1840x380
  const ptsH1: [number, number][] = [[0, 206], [260, 174], [560, 202], [890, 162], [1230, 192], [1560, 148], [1840, 174]];
  paintHillLayer(buf, ptsH1, hex('#C4DFCA'), hex('#E2F0DC'), hex('#FAF8E4'), 0.42, 101, 0.06);

  const ptsH2: [number, number][] = [[0, 238], [220, 216], [510, 242], [855, 198], [1185, 226], [1510, 184], [1840, 208]];
  const ridgeH2 = evalRidge(ptsH2);
  paintOrganicWoodland(buf, 95, 360, ridgeH2, 0.85, hex('#7FA982'), hex('#9CC497'), hex('#C9E3B3'), 211);
  paintOrganicWoodland(buf, 1380, 1780, ridgeH2, 1.05, hex('#6E9B74'), hex('#8DBA8A'), hex('#BFE0AA'), 223);
  paintHillLayer(buf, ptsH2, hex('#ADD2A6'), hex('#D2E6BF'), hex('#F7F5DC'), 0.38, 202, 0.07);

  const ptsH3: [number, number][] = [[0, 268], [300, 248], [670, 278], [1060, 254], [1450, 232], [1840, 258]];
  const ridgeH3 = evalRidge(ptsH3);
  paintOrganicWoodland(buf, 1520, 1835, ridgeH3, 0.92, hex('#5E8F5B'), hex('#7EB26F'), hex('#B4DA92'), 317);
  paintHillLayer(buf, ptsH3, hex('#9EC984'), hex('#7BB06A'), hex('#EEF4CB'), 0.34, 303, 0.09);

  const ptsH4: [number, number][] = [[0, 300], [360, 284], [760, 306], [1130, 294], [1520, 280], [1840, 298]];
  paintHillLayer(buf, ptsH4, hex('#96C76E'), hex('#5D954C'), hex('#E7F2BE'), 0.3, 404, 0.11);

  // Graceful S-curve sunlit sandy meadow path (y: 300..380) centered around x=940 -> 820
  const cPathTop = hex('#EFE2BA');
  const cPathBot = hex('#E6C78C');
  const cPathRim = hex('#FBF2D2');
  for (let y = 300; y < H; y++) {
    const t = (y - 300) / (H - 300);
    const center = 945 - t * 118 + Math.sin(t * Math.PI * 1.2) * 26;
    const halfW = lerp(16, 76, Math.pow(t, 1.1));
    const x0 = Math.max(0, Math.floor(center - halfW - 18));
    const x1 = Math.min(W - 1, Math.ceil(center + halfW + 18));
    for (let x = x0; x <= x1; x++) {
      const grassBite = (fbm(x * 0.08, y * 0.09, 3, 555) - 0.46) * 16;
      const d = Math.abs(x - center) + grassBite;
      const cov = 1 - smoothstep(halfW - 10, halfW + 10, d);
      if (cov <= 0) continue;
      const grain = (fbm(x * 0.09, y * 0.14, 3, 577) - 0.5) * 0.08;
      let col = mixCol(cPathTop, cPathBot, clamp01(t + grain));
      col = mixCol(col, cPathRim, (1 - clamp01(d / Math.max(1, halfW))) * 0.26);
      buf.blend(x, y, col, cov * smoothstep(0, 0.16, t) * 0.92);
    }
  }

  // Gouache sunlit grass dabs
  const dabCols = [hex('#BADE79'), hex('#8CC55F'), hex('#5E984B'), hex('#D7EE96'), hex('#78B357')];
  for (let i = 0; i < 210; i++) {
    const gx = range(0, W);
    const gy = range(292, 378);
    const t = clamp01((gy - 300) / 80);
    const pathC = 945 - t * 118 + Math.sin(t * Math.PI * 1.2) * 26;
    if (gy > 304 && Math.abs(gx - pathC) < lerp(16, 62, t)) continue;
    const col = dabCols[Math.floor(rand() * dabCols.length)];
    buf.fillEllipse(gx, gy, range(16, 46), range(4, 10), range(-0.24, 0.24), col, range(0.2, 0.36), 0.35);
  }

  // Swaying botanical grass blades along bottom 64px
  const cBladeDark = hex('#4B843B');
  const cBladeLight = hex('#A7D86E');
  for (let i = 0; i < 460; i++) {
    const bx = range(0, W);
    const by = range(322, 382);
    const t = clamp01((by - 300) / 80);
    const pathC = 945 - t * 118 + Math.sin(t * Math.PI * 1.2) * 26;
    if (Math.abs(bx - pathC) < lerp(14, 52, t)) continue;
    const bh = range(11, 26);
    const lean = range(-9, 10);
    const isLight = rand() > 0.45;
    buf.strokeBlade(
      bx, by,
      bx + lean * 0.4, by - bh * 0.55,
      bx + lean, by - bh,
      range(1.1, 2.0),
      isLight ? hex('#6FA850') : cBladeDark,
      isLight ? hex('#C7EA88') : cBladeLight,
      range(0.46, 0.78)
    );
  }

  // Storybook wildflowers clustered along bottom meadow border (y: 326..376)
  const flowerPals: [RGB, RGB, number][] = [
    [hex('#FFFDF7'), hex('#E8B042'), 7],
    [hex('#FFF7E0'), hex('#E29D35'), 6],
    [hex('#F5958C'), hex('#FCE17E'), 5],
    [hex('#F9B3AA'), hex('#FFF0A6'), 6],
    [hex('#FCE078'), hex('#D88728'), 5],
    [hex('#C2E0FA'), hex('#FFF2AE'), 5],
  ];
  const cLeaf = hex('#498139');
  for (let i = 0; i < 118; i++) {
    let fx = range(16, W - 16);
    const fy = range(326, 376);
    const t = clamp01((fy - 300) / 80);
    const pathC = 945 - t * 118 + Math.sin(t * Math.PI * 1.2) * 26;
    if (Math.abs(fx - pathC) < lerp(20, 68, t)) fx += fx >= pathC ? 76 : -76;
    const [pCol, cCol, nPetals] = flowerPals[Math.floor(rand() * flowerPals.length)];
    const r = range(5.2, 11.8) * (0.78 + ((fy - 324) / 56) * 0.48);
    const rot0 = range(0, Math.PI * 2);
    buf.fillEllipse(fx - r * 0.5, fy + r * 0.55, r * 0.55, r * 0.25, -0.45, cLeaf, 0.65, 0.28);
    for (let k = 0; k < nPetals; k++) {
      const ang = rot0 + (k / nPetals) * Math.PI * 2;
      const px = fx + Math.sin(ang) * r * 0.6;
      const py = fy - Math.cos(ang) * r * 0.6;
      buf.fillEllipse(px, py, r * 0.36, r * 0.56, ang, pCol, 0.95, 0.24);
    }
    buf.fillDisc(fx, fy, r * 0.31, cCol, 0.98, 1.0);
  }

  // Calm mid-band mist so UI cards pop cleanly
  const cMist = hex('#FAFDF4');
  for (let y = Math.floor(H * 0.24); y < Math.floor(H * 0.82); y++) {
    const t = (y - H * 0.24) / (H * 0.58);
    const a = Math.sin(t * Math.PI) * 0.13;
    for (let x = 0; x < W; x++) buf.blend(x, y, cMist, a);
  }

  // Warm golden morning pollen motes
  const cPollen = hex('#FFF8D4');
  for (let i = 0; i < 34; i++) {
    buf.radialGlow(range(60, W - 60), range(35, 295), range(5, 12), cPollen, range(0.28, 0.62));
  }

  return buf;
}

function renderNightScene(): CanvasBuf {
  const buf = new CanvasBuf();
  const rand = makeRng(20261299);
  const range = (a: number, b: number) => a + (b - a) * rand();

  const cTop = hex('#0C172E');
  const cMid = hex('#15294C');
  const cLow = hex('#1F4169');
  const cHor = hex('#29587C');

  for (let y = 0; y < H; y++) {
    const vy = clamp01(y / (H * 0.78));
    const col = vy < 0.45
      ? mixCol(cTop, cMid, vy / 0.45)
      : vy < 0.8
        ? mixCol(cMid, cLow, (vy - 0.45) / 0.35)
        : mixCol(cLow, cHor, (vy - 0.8) / 0.2);
    for (let x = 0; x < W; x++) {
      const aur = Math.pow(fbm(x * 0.0032, y * 0.009, 3, 811), 2.2);
      const aurMask = (1 - smoothstep(0.08, 0.64, y / H)) * 0.28;
      const cAur = mixCol(hex('#3A7AB8'), hex('#5EC4D8'), fbm(x * 0.004 + 3, y * 0.006, 2, 823));
      const grain = (vnoise(x * 0.09, y * 0.09, 19) - 0.5) * 0.012;
      const mixed = mixCol(col, cAur, aur * aurMask);
      const idx = y * W + x;
      buf.r[idx] = clamp01(mixed[0] + grain);
      buf.g[idx] = clamp01(mixed[1] + grain);
      buf.b[idx] = clamp01(mixed[2] + grain);
    }
  }

  // Soft night mist clouds
  buf.fillEllipse(540, 92, 290, 44, -0.03, hex('#335E92'), 0.24, 0.65, true);
  buf.fillEllipse(1420, 84, 320, 48, 0.02, hex('#2E5788'), 0.22, 0.65, true);
  buf.fillEllipse(980, 124, 260, 40, 0.0, hex('#2C5482'), 0.18, 0.65, true);

  // Starfield
  const cStarWarm = hex('#FFF5DB');
  const cStarCool = hex('#BCE4FF');
  for (let i = 0; i < 140; i++) {
    const sx = range(20, W - 20);
    const sy = range(10, 195);
    const big = rand() > 0.88;
    const sr = big ? range(1.4, 2.3) : range(0.6, 1.25);
    const op = range(0.3, 0.94);
    const col = rand() > 0.32 ? cStarWarm : cStarCool;
    buf.fillDisc(sx, sy, sr, col, op, 0.85, true);
    if (big) {
      buf.radialGlow(sx, sy, sr * 4.8, col, op * 0.42);
      const arm = Math.round(sr * 3.8);
      for (let k = -arm; k <= arm; k++) {
        const fall = (1 - Math.abs(k) / (arm + 1)) * op * 0.62;
        buf.screen(Math.round(sx + k), Math.round(sy), cStarWarm, fall);
        buf.screen(Math.round(sx), Math.round(sy + k), cStarWarm, fall);
      }
    }
  }

  // Glowing crescent moon at (1105, 72) — visible on both full desktop AND mobile 55% center slice!
  const mx = 1105, my = 72, mr = 27;
  buf.radialGlow(mx, my, 115, hex('#FFEEC0'), 0.42);
  buf.radialGlow(mx, my, 52, hex('#FFF6D8'), 0.38);
  const cMoon = hex('#FFF6D9');
  for (let y = Math.floor(my - mr - 3); y <= Math.ceil(my + mr + 3); y++) {
    for (let x = Math.floor(mx - mr - 3); x <= Math.ceil(mx + mr + 3); x++) {
      const dOuter = Math.hypot(x - mx, y - my);
      const dInner = Math.hypot(x - (mx - 11), y - (my - 8));
      const covOuter = 1 - smoothstep(mr - 1.2, mr + 1.2, dOuter);
      const covCut = smoothstep(mr * 0.86 - 1.3, mr * 0.86 + 1.3, dInner);
      const cov = covOuter * covCut;
      if (cov > 0.002) buf.blend(x, y, cMoon, cov);
    }
  }

  // Layered twilight valley hills
  paintHillLayer(
    buf,
    [[0, 204], [280, 172], [610, 200], [955, 166], [1300, 192], [1620, 154], [1840, 178]],
    hex('#1D3960'), hex('#152B4A'), hex('#88BCE8'), 0.24, 601, 0.05
  );
  const ptsNH2: [number, number][] = [[0, 238], [240, 218], [585, 242], [945, 208], [1310, 232], [1600, 198], [1840, 218]];
  paintOrganicWoodland(buf, 1360, 1770, evalRidge(ptsNH2), 0.92, hex('#10253E'), hex('#193758'), hex('#2C5980'), 615);
  paintHillLayer(buf, ptsNH2, hex('#1A3C5D'), hex('#122A44'), hex('#7AC2E0'), 0.22, 602, 0.06);

  paintHillLayer(
    buf,
    [[0, 276], [345, 256], [735, 282], [1130, 264], [1505, 246], [1840, 268]],
    hex('#153952'), hex('#0E263A'), hex('#6AC8D6'), 0.20, 603, 0.07
  );
  paintHillLayer(
    buf,
    [[0, 306], [320, 294], [700, 314], [1105, 306], [1485, 292], [1840, 304]],
    hex('#113246'), hex('#091D2C'), hex('#58B8C8'), 0.14, 604, 0.08
  );

  // Meandering S-curve bioluminescent tidal creek (y: 304..380)
  const cWaterDeep = hex('#155973');
  const cWaterMid = hex('#34B0C2');
  const cWaterGlow = hex('#AEFFF7');
  for (let y = 304; y < H; y++) {
    const t = (y - 304) / (H - 304);
    const center = 680 + Math.sin(t * Math.PI * 0.92) * 275 + t * 90;
    const halfW = lerp(34, 510, Math.pow(t, 0.84));
    const x0 = Math.max(0, Math.floor(center - halfW - 24));
    const x1 = Math.min(W - 1, Math.ceil(center + halfW + 24));
    for (let x = x0; x <= x1; x++) {
      const bankWobble =
        (fbm(x * 0.022, y * 0.08, 3, 701) - 0.5) * 32 +
        Math.sin(y * 0.16 + x * 0.01) * 8;
      const dist = Math.abs(x - center) + bankWobble;
      const cov = 1 - smoothstep(halfW - 12, halfW + 12, dist);
      if (cov <= 0) continue;

      const caustic = fbm(x * 0.016 + Math.sin(y * 0.12) * 0.9, y * 0.16, 3, 733);
      const bankD1 = Math.abs(dist - (halfW - 7));
      const bankD2 = Math.abs(dist - (halfW - 30));
      const shoreGlow =
        Math.exp(-(bankD1 * bankD1) / 32) * 0.68 +
        Math.exp(-(bankD2 * bankD2) / 48) * 0.34;
      const rippleRibbon = Math.pow(caustic, 2.5) * 0.76;

      let col = mixCol(cWaterDeep, cWaterMid, clamp01(0.26 + caustic * 0.78));
      col = mixCol(col, cWaterGlow, clamp01(shoreGlow + rippleRibbon * 0.52));
      buf.blend(x, y, col, cov * smoothstep(0, 0.12, t) * lerp(0.62, 0.94, t));
    }
  }

  // Shimmering tidal wavelets
  for (let i = 0; i < 46; i++) {
    const t = i / 45;
    const cy = 310 + t * 66;
    const center = 680 + Math.sin(t * Math.PI * 0.92) * 275 + t * 90;
    const spread = 38 + t * 440;
    const cx = center + range(-spread * 0.68, spread * 0.68);
    buf.fillEllipse(cx, cy, range(22, 86) * (0.42 + t * 0.78), range(1.3, 3.2), 0, cWaterGlow, range(0.15, 0.38), 0.55, true);
  }

  // Left & right riverbank reeds
  function paintReeds(baseX: number, dir: number, sc: number) {
    const specs: [number, number, number, number][] = [
      [-20, -54, -38, -26], [-6, -66, -14, -33], [9, -56, 20, -28],
      [22, -44, 40, -21], [-28, -36, -48, -17], [32, -32, 50, -14],
    ];
    for (const [tx, ty, cx, cy] of specs) {
      buf.strokeBlade(
        baseX, 382,
        baseX + cx * dir * sc, 382 + cy * sc,
        baseX + tx * dir * sc, 382 + ty * sc,
        4.6 * sc,
        hex('#081A28'),
        hex('#246578'),
        0.92
      );
    }
  }
  paintReeds(72, 1, 1.25);
  paintReeds(210, 1, 1.0);
  paintReeds(350, 1, 0.8);
  paintReeds(1760, -1, 1.28);
  paintReeds(1620, -1, 1.0);

  for (let i = 0; i < 180; i++) {
    const bx = range(0, W);
    if (bx > 430 && bx < 1460) continue;
    const by = range(330, 381);
    const bh = range(12, 30);
    const lean = range(-10, 10);
    const teal = rand() > 0.42;
    buf.strokeBlade(
      bx, by,
      bx + lean * 0.5, by - bh * 0.5,
      bx + lean, by - bh,
      range(1.1, 2.0),
      hex('#0A2030'),
      teal ? hex('#2B7586') : hex('#18465C'),
      range(0.5, 0.85)
    );
  }

  // Warm golden valley fireflies & cyan bioluminescent motes
  const cFireflyHalo = hex('#F6BC54');
  const cFireflyCore = hex('#FFF8DC');
  const cCyanHalo = hex('#4CD8E4');
  const cCyanCore = hex('#D2FFF9');
  for (let i = 0; i < 36; i++) {
    const fx = range(42, W - 42);
    const fy = range(128, 370);
    const isGold = rand() > 0.26;
    const r = range(1.8, 3.8);
    if (isGold) {
      buf.radialGlow(fx, fy, r * 5.8, cFireflyHalo, range(0.32, 0.62));
      buf.fillDisc(fx, fy, r * 0.82, cFireflyCore, 0.95, 0.9, true);
    } else {
      buf.radialGlow(fx, fy, r * 5.0, cCyanHalo, range(0.28, 0.52));
      buf.fillDisc(fx, fy, r * 0.78, cCyanCore, 0.9, 0.9, true);
    }
  }

  return buf;
}

function encodeWebp(name: string, buf: CanvasBuf, quality = 84) {
  const webpPath = join(imgDir, `${name}.webp`);
  const ppm = buf.toPpm();
  const proc = Bun.spawnSync(
    [
      'convert',
      'ppm:-',
      '-blur', '0x0.38',
      '-quality', String(quality),
      '-define', 'webp:method=6',
      webpPath,
    ],
    { stdin: ppm }
  );
  if (proc.exitCode !== 0) {
    throw new Error(`convert failed for ${name}: ${proc.stderr.toString()}`);
  }
  chmodSync(webpPath, 0o644);
  const kb = (statSync(webpPath).size / 1024).toFixed(1);
  console.log(`${name}.webp -> ${kb} KB`);
}

const t0 = performance.now();
encodeWebp('hero-day', renderDayScene(), 84);
encodeWebp('hero-night', renderNightScene(), 85);
console.log(`Done in ${((performance.now() - t0) / 1000).toFixed(2)}s`);
