/**
 * 生成《谷地档案 · GLADE INDEX》全套绘本风游戏美术图标素材 (透明通道 WebP)
 * 替代所有徽章、头衔、空状态、泥土坑位、寿星角标与排行榜奖章处的 Emoji：
 * - web/img/art/rank-0..4.webp (5 阶星谷博物官头衔徽章, 160x160)
 * - web/img/art/medal-1..3.webp (星辉荣誉榜冠亚季军月桂奖章, 128x128)
 * - web/img/art/soil-pit.webp (花圃沙盘 & 农田变异空土坑插画, 160x160)
 * - web/img/art/bday-cake.webp (友邻寿星草莓奶油蛋糕徽章, 128x128)
 * - web/img/art/starsea-planet.webp (星海航图浮岛星盘空状态插画, 192x192)
 * - web/img/art/specimen-book.webp (博物图鉴标本手账空状态插画, 192x192)
 * - web/img/art/craft-basket.webp (谷地工坊藤编备料篮空状态插画, 192x192)
 */
import { mkdirSync, writeFileSync, unlinkSync, statSync } from 'node:fs';
import { join } from 'node:path';

const rootDir = join(import.meta.dir, '..');
const outDir = join(rootDir, 'web', 'img', 'art');
mkdirSync(outDir, { recursive: true });

type RGB = [number, number, number];

const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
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
  return lerp(
    lerp(hash2(ix, iy, seed), hash2(ix + 1, iy, seed), ux),
    lerp(hash2(ix, iy + 1, seed), hash2(ix + 1, iy + 1, seed), ux),
    uy
  );
}

function fbm(x: number, y: number, oct = 3, seed = 0): number {
  let v = 0, amp = 0.5, f = 1, n = 0;
  for (let i = 0; i < oct; i++) {
    v += amp * vnoise(x * f, y * f, seed + i * 29);
    n += amp;
    amp *= 0.5;
    f *= 2.02;
  }
  return v / n;
}

// Premultiplied RGBA float canvas with supersampled downscaling
class ArtCanvas {
  w: number;
  h: number;
  pr: Float32Array;
  pg: Float32Array;
  pb: Float32Array;
  pa: Float32Array;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.pr = new Float32Array(w * h);
    this.pg = new Float32Array(w * h);
    this.pb = new Float32Array(w * h);
    this.pa = new Float32Array(w * h);
  }

  over(x: number, y: number, col: RGB, alpha: number) {
    if (alpha <= 0.0005 || x < 0 || x >= this.w || y < 0 || y >= this.h) return;
    const a = alpha > 1 ? 1 : alpha;
    const i = y * this.w + x;
    const inv = 1 - a;
    this.pr[i] = col[0] * a + this.pr[i] * inv;
    this.pg[i] = col[1] * a + this.pg[i] * inv;
    this.pb[i] = col[2] * a + this.pb[i] * inv;
    this.pa[i] = a + this.pa[i] * inv;
  }

  glow(x: number, y: number, col: RGB, alpha: number) {
    if (alpha <= 0.0005 || x < 0 || x >= this.w || y < 0 || y >= this.h) return;
    const a = alpha > 1 ? 1 : alpha;
    const i = y * this.w + x;
    this.pr[i] = Math.min(1, this.pr[i] + col[0] * a);
    this.pg[i] = Math.min(1, this.pg[i] + col[1] * a);
    this.pb[i] = Math.min(1, this.pb[i] + col[2] * a);
    this.pa[i] = Math.min(1, this.pa[i] + a * 0.72);
  }

  disc(cx: number, cy: number, r: number, col: RGB | ((nx: number, ny: number) => RGB), alpha = 1, feather = 1.8) {
    const x0 = Math.max(0, Math.floor(cx - r - feather));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + r + feather));
    const y0 = Math.max(0, Math.floor(cy - r - feather));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + r + feather));
    const invR = 1 / Math.max(1e-4, r);
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const d = Math.hypot(dx, dy);
        if (d > r + feather) continue;
        const cov = 1 - smoothstep(Math.max(0, r - feather), r + feather, d);
        const c = typeof col === 'function' ? col(dx * invR, dy * invR) : col;
        this.over(x, y, c, alpha * cov);
      }
    }
  }

  ring(cx: number, cy: number, r: number, thick: number, col: RGB | ((ang: number) => RGB), alpha = 1, feather = 1.6, dashFreq = 0) {
    const outer = r + thick * 0.5 + feather;
    const x0 = Math.max(0, Math.floor(cx - outer));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + outer));
    const y0 = Math.max(0, Math.floor(cy - outer));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + outer));
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const d = Math.abs(Math.hypot(dx, dy) - r);
        if (d > thick * 0.5 + feather) continue;
        const ang = Math.atan2(dy, dx);
        if (dashFreq > 0 && Math.cos(ang * dashFreq) < -0.1) continue;
        const cov = 1 - smoothstep(Math.max(0, thick * 0.5 - feather * 0.5), thick * 0.5 + feather, d);
        const c = typeof col === 'function' ? col(ang) : col;
        this.over(x, y, c, alpha * cov);
      }
    }
  }

  ellipse(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    rot: number,
    col: RGB | ((lx: number, ly: number) => RGB),
    alpha = 1,
    feather = 0.06
  ) {
    const maxR = Math.max(rx, ry) * (1 + feather) + 3;
    const x0 = Math.max(0, Math.floor(cx - maxR));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + maxR));
    const y0 = Math.max(0, Math.floor(cy - maxR));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + maxR));
    const cs = Math.cos(-rot);
    const sn = Math.sin(-rot);
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const lx = (dx * cs - dy * sn) / rx;
        const ly = (dx * sn + dy * cs) / ry;
        const nd = Math.hypot(lx, ly);
        if (nd > 1 + feather) continue;
        const cov = 1 - smoothstep(1 - feather, 1 + feather, nd);
        const c = typeof col === 'function' ? col(lx, ly) : col;
        this.over(x, y, c, alpha * cov);
      }
    }
  }

  ellipseArcRing(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    rot: number,
    thickPx: number,
    col: RGB,
    alpha: number,
    frontHalf: 'all' | 'front' | 'back' = 'all'
  ) {
    const steps = 360;
    const cs = Math.cos(rot);
    const sn = Math.sin(rot);
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const sinA = Math.sin(a);
      if (frontHalf === 'front' && sinA < -0.02) continue;
      if (frontHalf === 'back' && sinA >= 0.02) continue;
      const ex = Math.cos(a) * rx;
      const ey = sinA * ry;
      const px = cx + ex * cs - ey * sn;
      const py = cy + ex * sn + ey * cs;
      this.disc(px, py, thickPx * 0.5, col, alpha, 1.4);
    }
  }

  radialHalo(cx: number, cy: number, rad: number, col: RGB, strength: number) {
    const x0 = Math.max(0, Math.floor(cx - rad));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + rad));
    const y0 = Math.max(0, Math.floor(cy - rad));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + rad));
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      for (let x = x0; x <= x1; x++) {
        const d = Math.hypot(x - cx, dy) / rad;
        if (d >= 1) continue;
        this.glow(x, y, col, Math.pow(1 - d, 2.3) * strength);
      }
    }
  }

  strokeQuad(
    x0: number,
    y0: number,
    cx: number,
    cy: number,
    x1: number,
    y1: number,
    r0: number,
    r1: number,
    c0: RGB,
    c1: RGB,
    alpha = 1
  ) {
    const steps = Math.max(20, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.6));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const mt = 1 - t;
      const px = mt * mt * x0 + 2 * mt * t * cx + t * t * x1;
      const py = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;
      this.disc(px, py, lerp(r0, r1, t), mixCol(c0, c1, t), alpha, 1.3);
    }
  }

  polygon(pts: [number, number][], col: RGB | ((x: number, y: number) => RGB), alpha = 1, feather = 1.6) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const [x, y] of pts) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const x0 = Math.max(0, Math.floor(minX - feather - 2));
    const x1 = Math.min(this.w - 1, Math.ceil(maxX + feather + 2));
    const y0 = Math.max(0, Math.floor(minY - feather - 2));
    const y1 = Math.min(this.h - 1, Math.ceil(maxY + feather + 2));

    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        let minDist = Infinity;
        let inside = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [xi, yi] = pts[i];
          const [xj, yj] = pts[j];
          const bax = xj - xi, bay = yj - yi;
          const pax = x - xi, pay = y - yi;
          const h = clamp((pax * bax + pay * bay) / Math.max(1e-6, bax * bax + bay * bay));
          const seg = Math.hypot(pax - bax * h, pay - bay * h);
          if (seg < minDist) minDist = seg;
          if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
            inside = !inside;
          }
        }
        const sd = inside ? -minDist : minDist;
        if (sd > feather) continue;
        const cov = 1 - smoothstep(-feather, feather, sd);
        const c = typeof col === 'function' ? col(x, y) : col;
        this.over(x, y, c, alpha * cov);
      }
    }
  }

  roundBox(
    cx: number,
    cy: number,
    hw: number,
    hh: number,
    rad: number,
    rot: number,
    col: RGB | ((lx: number, ly: number) => RGB),
    alpha = 1,
    feather = 1.6
  ) {
    const bound = Math.hypot(hw, hh) + feather + 3;
    const x0 = Math.max(0, Math.floor(cx - bound));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + bound));
    const y0 = Math.max(0, Math.floor(cy - bound));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + bound));
    const cs = Math.cos(-rot);
    const sn = Math.sin(-rot);
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const lx = dx * cs - dy * sn;
        const ly = dx * sn + dy * cs;
        const qx = Math.abs(lx) - hw + rad;
        const qy = Math.abs(ly) - hh + rad;
        const sd = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rad;
        if (sd > feather) continue;
        const cov = 1 - smoothstep(-feather, feather, sd);
        const c = typeof col === 'function' ? col(lx / hw, ly / hh) : col;
        this.over(x, y, c, alpha * cov);
      }
    }
  }

  star4(cx: number, cy: number, rOuter: number, rInner: number, col: RGB | ((x: number, y: number) => RGB), alpha = 1, rot = 0) {
    const pts: [number, number][] = [];
    for (let i = 0; i < 8; i++) {
      const a = rot + (i * Math.PI) / 4 - Math.PI / 2;
      const r = i % 2 === 0 ? rOuter : rInner;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    this.polygon(pts, col, alpha, 1.5);
  }

  star5(cx: number, cy: number, rOuter: number, rInner: number, col: RGB | ((x: number, y: number) => RGB), alpha = 1, rot = 0) {
    const pts: [number, number][] = [];
    for (let i = 0; i < 10; i++) {
      const a = rot + (i * Math.PI) / 5 - Math.PI / 2;
      const r = i % 2 === 0 ? rOuter : rInner;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    this.polygon(pts, col, alpha, 1.5);
  }

  leaf(cx: number, cy: number, len: number, wid: number, rot: number, cDark: RGB, cLight: RGB, veinCol?: RGB) {
    const steps = 22;
    const pts: [number, number][] = [];
    const cs = Math.cos(rot);
    const sn = Math.sin(rot);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = (t - 0.5) * len;
      const y = Math.sin(Math.pow(t, 0.85) * Math.PI) * wid * 0.5;
      pts.push([cx + x * cs - y * sn, cy + x * sn + y * cs]);
    }
    for (let i = steps - 1; i >= 1; i--) {
      const t = i / steps;
      const x = (t - 0.5) * len;
      const y = -Math.sin(Math.pow(t, 0.85) * Math.PI) * wid * 0.5;
      pts.push([cx + x * cs - y * sn, cy + x * sn + y * cs]);
    }
    this.polygon(pts, (px, py) => {
      const lx = ((px - cx) * cs + (py - cy) * sn) / len + 0.5;
      const ly = (-(px - cx) * sn + (py - cy) * cs) / Math.max(1, wid);
      return mixCol(cDark, cLight, clamp(lx * 0.75 + (ly < 0 ? 0.22 : -0.06)));
    }, 1, 1.5);
    if (veinCol) {
      const x0 = cx - 0.42 * len * cs;
      const y0 = cy - 0.42 * len * sn;
      const x1 = cx + 0.38 * len * cs;
      const y1 = cy + 0.38 * len * sn;
      this.strokeQuad(x0, y0, (x0 + x1) * 0.5, (y0 + y1) * 0.5, x1, y1, 2.0, 0.9, veinCol, veinCol, 0.7);
    }
  }

  toDownscaledRGBA(outW: number, outH: number): Uint8Array {
    const sx = this.w / outW;
    const sy = this.h / outH;
    const out = new Uint8Array(outW * outH * 4);
    let p = 0;
    for (let oy = 0; oy < outH; oy++) {
      for (let ox = 0; ox < outW; ox++) {
        let sr = 0, sg = 0, sb = 0, sa = 0, cnt = 0;
        const yStart = Math.floor(oy * sy);
        const yEnd = Math.min(this.h, Math.ceil((oy + 1) * sy));
        const xStart = Math.floor(ox * sx);
        const xEnd = Math.min(this.w, Math.ceil((ox + 1) * sx));
        for (let y = yStart; y < yEnd; y++) {
          for (let x = xStart; x < xEnd; x++) {
            const idx = y * this.w + x;
            sr += this.pr[idx];
            sg += this.pg[idx];
            sb += this.pb[idx];
            sa += this.pa[idx];
            cnt++;
          }
        }
        sa /= cnt;
        if (sa <= 0.001) {
          out[p++] = 0;
          out[p++] = 0;
          out[p++] = 0;
          out[p++] = 0;
        } else {
          const r = clamp(sr / cnt / sa);
          const g = clamp(sg / cnt / sa);
          const b = clamp(sb / cnt / sa);
          out[p++] = Math.round(r * 255);
          out[p++] = Math.round(g * 255);
          out[p++] = Math.round(b * 255);
          out[p++] = Math.round(clamp(sa) * 255);
        }
      }
    }
    return out;
  }
}

async function saveWebp(name: string, outW: number, outH: number, draw: (c: ArtCanvas, S: number) => void) {
  const SS = 3; // 3x supersampled anti-aliasing
  const S = outW * SS;
  const H = outH * SS;
  const c = new ArtCanvas(S, H);
  draw(c, S);
  const rgba = c.toDownscaledRGBA(outW, outH);
  const rawTmp = `/tmp/glade-art-${name}.rgba`;
  const outPath = join(outDir, `${name}.webp`);
  writeFileSync(rawTmp, rgba);
  const proc = Bun.spawn(
    ['convert', '-size', `${outW}x${outH}`, '-depth', '8', `rgba:${rawTmp}`, '-quality', '94', outPath],
    { stdout: 'inherit', stderr: 'inherit' }
  );
  const code = await proc.exited;
  try { unlinkSync(rawTmp); } catch {}
  if (code !== 0) throw new Error(`convert failed for ${name}`);
  const kb = (statSync(outPath).size / 1024).toFixed(1);
  console.log(`Generated web/img/art/${name}.webp (${outW}x${outH}, ${kb} KB)`);
}

function drawMedallionBase(c: ArtCanvas, S: number, bgTop: RGB, bgBot: RGB, rimLight: RGB, rimDark: RGB) {
  const cx = S * 0.5, cy = S * 0.5;
  // Soft drop shadow
  c.disc(cx, cy + S * 0.03, S * 0.42, hex('#0A0E1C'), 0.34, S * 0.045);
  // Metallic outer rim
  c.disc(cx, cy, S * 0.42, (nx, ny) => mixCol(rimLight, rimDark, clamp((nx * 0.5 + ny * 0.8 + 1) * 0.5)), 1, 2.2);
  // Inner recessed enamel disc
  c.disc(cx, cy, S * 0.365, (nx, ny) => {
    const n = fbm(nx * 3.2 + 4, ny * 3.2 + 4, 3, 17) * 0.08;
    return mixCol(bgTop, bgBot, clamp((ny + 1) * 0.5 + n));
  }, 1, 2.0);
  // Subtle inner gold filigree ring
  c.ring(cx, cy, S * 0.325, S * 0.011, rimLight, 0.42, 1.4, 20);
  // Top specular crescent sheen
  c.ellipse(cx - S * 0.06, cy - S * 0.21, S * 0.22, S * 0.08, -0.25, hex('#FFFFFF'), 0.14, 0.35);
}

// 1. Lv.0 星谷旅人 — 星盘四芒星徽章
await saveWebp('rank-0', 160, 160, (c, S) => {
  const cx = S * 0.5, cy = S * 0.5;
  drawMedallionBase(c, S, hex('#263B6E'), hex('#121B36'), hex('#F8E2A6'), hex('#AE7D32'));
  c.radialHalo(cx, cy, S * 0.30, hex('#7FE7D6'), 0.38);
  c.ring(cx, cy, S * 0.22, S * 0.013, hex('#9BE8DB'), 0.55, 1.5);
  c.star4(cx, cy, S * 0.17, S * 0.065, hex('#7CCEC2'), 0.65, Math.PI / 4);
  c.star4(cx, cy, S * 0.27, S * 0.078, (px, py) => {
    const t = clamp(((py - cy) / (S * 0.27) + 1) * 0.5);
    return mixCol(hex('#FFF8DC'), hex('#DF9D3E'), t);
  }, 1, 0);
  c.disc(cx, cy, S * 0.052, hex('#FFFDF4'), 0.96, 1.8);
  c.disc(cx + S * 0.17, cy - S * 0.16, S * 0.02, hex('#9EF0E2'), 0.9, 1.4);
  c.disc(cx - S * 0.18, cy + S * 0.15, S * 0.017, hex('#FFE298'), 0.88, 1.4);
});

// 2. Lv.1 见习拾穗者 — 晨露双叶嫩芽徽章
await saveWebp('rank-1', 160, 160, (c, S) => {
  const cx = S * 0.5, cy = S * 0.5;
  drawMedallionBase(c, S, hex('#2B5644'), hex('#163026'), hex('#F5DF9E'), hex('#9E7530'));
  c.radialHalo(cx, cy - S * 0.04, S * 0.28, hex('#A7E97C'), 0.35);
  // Warm soil mound at bottom
  c.ellipse(cx, cy + S * 0.22, S * 0.19, S * 0.075, 0, (lx, ly) => mixCol(hex('#8D623F'), hex('#4F341F'), clamp((ly + 1) * 0.5)), 0.95, 0.08);
  // Stem
  c.strokeQuad(cx, cy + S * 0.20, cx - S * 0.02, cy + S * 0.04, cx, cy - S * 0.08, S * 0.024, S * 0.015, hex('#5CA048'), hex('#B5EA7E'));
  // Left & Right lush leaves
  c.leaf(cx - S * 0.115, cy - S * 0.03, S * 0.23, S * 0.125, -2.45, hex('#4B9440'), hex('#BBEFA0'), hex('#E7FFD0'));
  c.leaf(cx + S * 0.115, cy - S * 0.06, S * 0.24, S * 0.13, -0.65, hex('#458C3B'), hex('#C5F59C'), hex('#ECFFD6'));
  // Golden starlight dewdrop above sprout
  c.star4(cx + S * 0.01, cy - S * 0.21, S * 0.075, S * 0.024, hex('#FFF2B2'), 0.96);
  c.disc(cx - S * 0.13, cy - S * 0.16, S * 0.016, hex('#C8F8B4'), 0.85);
});

// 3. Lv.2 谷地观测员 — 黄铜博物放大镜与标本叶徽章
await saveWebp('rank-2', 160, 160, (c, S) => {
  const cx = S * 0.5, cy = S * 0.5;
  drawMedallionBase(c, S, hex('#274E6B'), hex('#14293C'), hex('#F6DFA4'), hex('#9E7432'));
  c.radialHalo(cx - S * 0.03, cy - S * 0.03, S * 0.28, hex('#87D8F8'), 0.34);
  const lx = cx - S * 0.045, ly = cy - S * 0.045;
  // Wooden handle
  c.strokeQuad(lx + S * 0.11, ly + S * 0.11, lx + S * 0.18, ly + S * 0.18, lx + S * 0.25, ly + S * 0.25, S * 0.036, S * 0.044, hex('#B07640'), hex('#6D411D'));
  c.disc(lx + S * 0.115, ly + S * 0.115, S * 0.036, hex('#E8C06E'), 1, 1.4);
  // Glass lens interior + magnified leaf specimen
  c.disc(lx, ly, S * 0.165, (nx, ny) => mixCol(hex('#D7F4FF'), hex('#4F8BAE'), clamp((nx + ny + 2) * 0.25)), 0.88, 1.6);
  c.leaf(lx, ly + S * 0.01, S * 0.21, S * 0.11, -0.72, hex('#3F8D54'), hex('#AEEB94'), hex('#E8FFD8'));
  // Brass lens rim & glass highlight
  c.ring(lx, ly, S * 0.168, S * 0.034, (ang) => mixCol(hex('#FFF0B8'), hex('#A8762A'), (Math.sin(ang) + 1) * 0.5), 1, 1.5);
  c.ellipse(lx - S * 0.055, ly - S * 0.065, S * 0.065, S * 0.026, -0.65, hex('#FFFFFF'), 0.62, 0.25);
  c.star4(cx + S * 0.18, cy - S * 0.17, S * 0.055, S * 0.018, hex('#FFF2B8'), 0.92);
});

// 4. Lv.3 星屿博物官 — 羊皮卷轴与朱砂火漆羽笔徽章
await saveWebp('rank-3', 160, 160, (c, S) => {
  const cx = S * 0.5, cy = S * 0.5;
  drawMedallionBase(c, S, hex('#4B336E'), hex('#23163A'), hex('#F8E2A8'), hex('#A57630'));
  c.radialHalo(cx, cy, S * 0.29, hex('#D6B2FF'), 0.34);
  // Parchment scroll body
  c.roundBox(cx - S * 0.01, cy, S * 0.165, S * 0.19, S * 0.025, -0.08, (lx, ly) =>
    mixCol(hex('#FFF8E6'), hex('#DFC697'), clamp((lx * 0.4 + ly * 0.6 + 1) * 0.5)), 1, 1.6);
  // Top & bottom wooden scroll rollers
  c.roundBox(cx - S * 0.025, cy - S * 0.185, S * 0.195, S * 0.03, S * 0.022, -0.08, hex('#C8924C'), 1, 1.5);
  c.roundBox(cx + S * 0.005, cy + S * 0.185, S * 0.195, S * 0.03, S * 0.022, -0.08, hex('#B07B39'), 1, 1.5);
  // Delicate ink lines on parchment
  for (let i = -1; i <= 1; i++) {
    const yy = cy + i * S * 0.055 - S * 0.02;
    c.roundBox(cx - S * 0.02, yy, S * 0.10, S * 0.009, S * 0.005, -0.08, hex('#8B6F47'), 0.65, 1.0);
  }
  // Cinnabar red wax seal
  c.disc(cx + S * 0.065, cy + S * 0.105, S * 0.062, (nx, ny) => mixCol(hex('#E05344'), hex('#92241B'), clamp((nx + ny + 2) * 0.25)), 1, 1.5);
  c.star4(cx + S * 0.065, cy + S * 0.105, S * 0.036, S * 0.013, hex('#FFE6AD'), 0.92);
  // Golden feather quill
  c.leaf(cx + S * 0.13, cy - S * 0.05, S * 0.24, S * 0.082, -1.05, hex('#D99838'), hex('#FFF2BA'), hex('#FFFDF0'));
});

// 5. Lv.4 万象星航学者 — 星轨流金皇冠徽章
await saveWebp('rank-4', 160, 160, (c, S) => {
  const cx = S * 0.5, cy = S * 0.5;
  drawMedallionBase(c, S, hex('#583A1A'), hex('#25170B'), hex('#FFF0B8'), hex('#B57E28'));
  c.radialHalo(cx, cy - S * 0.02, S * 0.32, hex('#FFD978'), 0.48);
  // Back planetary orbit arc
  c.ellipseArcRing(cx, cy + S * 0.02, S * 0.29, S * 0.10, -0.32, S * 0.016, hex('#9EE8DC'), 0.72, 'back');
  // Royal 3-peak golden crown
  const crownPts: [number, number][] = [
    [cx - S * 0.19, cy + S * 0.13],
    [cx - S * 0.22, cy - S * 0.07],
    [cx - S * 0.10, cy + S * 0.02],
    [cx, cy - S * 0.16],
    [cx + S * 0.10, cy + S * 0.02],
    [cx + S * 0.22, cy - S * 0.07],
    [cx + S * 0.19, cy + S * 0.13],
  ];
  c.polygon(crownPts, (px, py) => {
    const t = clamp(((py - (cy - S * 0.16)) / (S * 0.30)));
    return mixCol(hex('#FFF6C8'), hex('#D48D2A'), t);
  }, 1, 1.6);
  c.roundBox(cx, cy + S * 0.14, S * 0.195, S * 0.032, S * 0.018, 0, hex('#F8DC92'), 1, 1.5);
  // Crown spire pearls & inlaid gems
  c.disc(cx, cy - S * 0.175, S * 0.028, hex('#FFF8DC'), 1);
  c.disc(cx - S * 0.22, cy - S * 0.085, S * 0.022, hex('#FFF4C8'), 1);
  c.disc(cx + S * 0.22, cy - S * 0.085, S * 0.022, hex('#FFF4C8'), 1);
  c.disc(cx, cy + S * 0.065, S * 0.028, hex('#7EE6D4'), 1);
  c.disc(cx - S * 0.11, cy + S * 0.075, S * 0.02, hex('#D99BFF'), 1);
  c.disc(cx + S * 0.11, cy + S * 0.075, S * 0.02, hex('#D99BFF'), 1);
  // Front planetary orbit arc
  c.ellipseArcRing(cx, cy + S * 0.02, S * 0.29, S * 0.10, -0.32, S * 0.018, hex('#FFF0B8'), 0.9, 'front');
  c.star4(cx + S * 0.16, cy - S * 0.20, S * 0.055, S * 0.018, hex('#FFF8DC'), 0.95);
});

// 6-8. 星辉荣誉榜冠亚季军月桂奖章 (medal-1, medal-2, medal-3)
async function buildMedal(
  name: string,
  ribbonA: string,
  ribbonB: string,
  metalLight: string,
  metalMid: string,
  metalDark: string,
  starLight: string
) {
  await saveWebp(name, 128, 128, (c, S) => {
    const cx = S * 0.5, cy = S * 0.56;
    // Top V-ribbons
    c.polygon(
      [
        [cx - S * 0.24, S * 0.08],
        [cx - S * 0.07, S * 0.08],
        [cx - S * 0.01, S * 0.42],
        [cx - S * 0.15, S * 0.42],
      ],
      hex(ribbonA),
      1
    );
    c.polygon(
      [
        [cx + S * 0.07, S * 0.08],
        [cx + S * 0.24, S * 0.08],
        [cx + S * 0.15, S * 0.42],
        [cx + S * 0.01, S * 0.42],
      ],
      hex(ribbonB),
      1
    );
    // Drop shadow
    c.disc(cx, cy + S * 0.03, S * 0.31, hex('#0A0E1B'), 0.28, S * 0.035);
    // Side laurel leaves
    for (const dir of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const ang = (0.35 + i * 0.42) * dir;
        const lx = cx + Math.sin(ang) * S * 0.335;
        const ly = cy + Math.cos(ang) * S * 0.18 - i * S * 0.07;
        c.leaf(lx, ly, S * 0.12, S * 0.055, dir * (-1.1 + i * 0.25), hex(metalDark), hex(metalLight));
      }
    }
    // Outer & inner medal disc
    c.disc(cx, cy, S * 0.29, (nx, ny) => mixCol(hex(metalLight), hex(metalDark), clamp((nx * 0.5 + ny * 0.75 + 1) * 0.5)), 1, 2.0);
    c.disc(cx, cy, S * 0.23, (nx, ny) => mixCol(hex(metalMid), hex(metalDark), clamp((ny + 1) * 0.5)), 1, 1.8);
    c.ring(cx, cy, S * 0.23, S * 0.012, hex(metalLight), 0.7, 1.2);
    // Embossed 5-point star
    c.star5(cx, cy + S * 0.005, S * 0.145, S * 0.064, hex(starLight), 0.98);
  });
}

await buildMedal('medal-1', '#D6453A', '#AE2E25', '#FFF3B4', '#E6AD3E', '#9C6818', '#FFFBE4');
await buildMedal('medal-2', '#4B7FD1', '#365FA6', '#F4F8FF', '#B8C6DC', '#6F7F99', '#FFFFFF');
await buildMedal('medal-3', '#3E8E6E', '#2A6B51', '#FAD6B8', '#CD8759', '#7E4926', '#FFF0E2');

// 9. 开垦空土坑插画 (soil-pit.webp) — 替代花圃与农田沙盘的空坑图标
await saveWebp('soil-pit', 160, 160, (c, S) => {
  const cx = S * 0.5, cy = S * 0.54;
  // Soft ground shadow
  c.ellipse(cx, cy + S * 0.05, S * 0.42, S * 0.27, 0, hex('#24170D'), 0.26, 0.14);
  // Raised tilled earth rim with organic noise
  c.ellipse(cx, cy, S * 0.40, S * 0.25, 0, (lx, ly) => {
    const n = fbm(lx * 4.5 + 3, ly * 4.5 + 7, 3, 41) * 0.16;
    return mixCol(hex('#B48356'), hex('#7A5230'), clamp((ly + 1) * 0.5 + n));
  }, 0.98, 0.08);
  // Inner scooped dark fertile loam hollow
  c.ellipse(cx, cy + S * 0.02, S * 0.285, S * 0.165, 0, (lx, ly) => {
    const n = fbm(lx * 5 + 9, ly * 5 + 2, 3, 99) * 0.14;
    return mixCol(hex('#3E2615'), hex('#634126'), clamp((ly + 1) * 0.55 + n));
  }, 1, 0.10);
  // Inner top shadow crescent for realistic pit depth
  c.ellipse(cx, cy - S * 0.03, S * 0.24, S * 0.09, 0, hex('#27160B'), 0.46, 0.22);
  // Tiny warm pebbles & moss sprout flecks on rim
  c.disc(cx - S * 0.24, cy - S * 0.11, S * 0.028, hex('#CBB08E'), 0.85);
  c.disc(cx + S * 0.26, cy + S * 0.08, S * 0.024, hex('#C4A582'), 0.82);
  c.disc(cx + S * 0.16, cy - S * 0.16, S * 0.02, hex('#84B458'), 0.85);
  c.disc(cx - S * 0.28, cy + S * 0.07, S * 0.018, hex('#7AA850'), 0.8);
});

// 10. 友邻寿星草莓奶油蛋糕徽章 (bday-cake.webp) — 替代寿星蛋糕图标
await saveWebp('bday-cake', 128, 128, (c, S) => {
  const cx = S * 0.5, cy = S * 0.58;
  // Warm candle glow
  c.radialHalo(cx, S * 0.22, S * 0.24, hex('#FFE07D'), 0.52);
  // Gold dessert plate
  c.ellipse(cx, cy + S * 0.25, S * 0.39, S * 0.11, 0, hex('#E5B869'), 0.95, 0.08);
  // Sponge cake body
  c.roundBox(cx, cy + S * 0.07, S * 0.30, S * 0.18, S * 0.05, 0, (lx, ly) =>
    mixCol(hex('#F6C987'), hex('#D5954F'), clamp((lx * 0.3 + ly * 0.7 + 1) * 0.5)), 1, 1.6);
  // Strawberry jam middle stripe
  c.roundBox(cx, cy + S * 0.10, S * 0.295, S * 0.028, S * 0.012, 0, hex('#E04F5F'), 0.92, 1.2);
  // Whipped cream frosting top & scalloped drips
  c.ellipse(cx, cy - S * 0.09, S * 0.305, S * 0.095, 0, hex('#FFFDF7'), 1, 0.06);
  for (let i = -2; i <= 2; i++) {
    c.disc(cx + i * S * 0.11, cy - S * 0.03, S * 0.058, hex('#FFF9EE'), 1, 1.5);
  }
  // Strawberries on top
  c.disc(cx - S * 0.16, cy - S * 0.11, S * 0.048, hex('#E53E51'), 1, 1.4);
  c.disc(cx + S * 0.16, cy - S * 0.11, S * 0.048, hex('#E53E51'), 1, 1.4);
  // Candle stick & glowing flame
  c.roundBox(cx, S * 0.35, S * 0.034, S * 0.095, S * 0.014, 0, hex('#8AD8CC'), 1, 1.3);
  c.ellipse(cx, S * 0.20, S * 0.042, S * 0.068, 0, (lx, ly) => mixCol(hex('#FFFBE0'), hex('#F3982E'), clamp((ly + 1) * 0.5)), 1, 0.12);
});

// 11. 星海航图浮岛星盘插画 (starsea-planet.webp) — 替代星海手账空状态星球图标
await saveWebp('starsea-planet', 192, 192, (c, S) => {
  const cx = S * 0.5, cy = S * 0.52;
  c.radialHalo(cx, cy, S * 0.42, hex('#6CD4C8'), 0.34);
  // Back astrolabe rings
  c.ellipseArcRing(cx, cy, S * 0.43, S * 0.145, -0.36, S * 0.022, hex('#E8C274'), 0.65, 'back');
  c.ellipseArcRing(cx, cy, S * 0.37, S * 0.115, -0.36, S * 0.012, hex('#9BE8DC'), 0.5, 'back');
  // Planet ocean sphere
  c.disc(cx, cy, S * 0.245, (nx, ny) => {
    const shade = clamp((nx * 0.45 + ny * 0.65 + 1) * 0.5);
    const land = fbm(nx * 2.4 + 5.2, ny * 2.4 + 1.8, 4, 73);
    const ocean = mixCol(hex('#7AE6DA'), hex('#1F5678'), shade);
    if (land > 0.52) {
      const grass = mixCol(hex('#A8E276'), hex('#46854B'), shade);
      return mixCol(ocean, grass, smoothstep(0.52, 0.58, land));
    }
    return ocean;
  }, 1, 2.0);
  // Atmosphere rim highlight
  c.ring(cx, cy, S * 0.242, S * 0.014, hex('#D6FFF8'), 0.45, 1.8);
  // Front astrolabe rings
  c.ellipseArcRing(cx, cy, S * 0.43, S * 0.145, -0.36, S * 0.024, hex('#FFE5A3'), 0.94, 'front');
  c.ellipseArcRing(cx, cy, S * 0.37, S * 0.115, -0.36, S * 0.013, hex('#A8F2E6'), 0.78, 'front');
  // Orbiting mini moon & sparkles
  c.disc(cx + S * 0.34, cy - S * 0.18, S * 0.036, (nx, ny) => mixCol(hex('#FFF4C8'), hex('#D49B45'), clamp((nx + ny + 2) * 0.25)), 1, 1.5);
  c.star4(cx - S * 0.30, cy - S * 0.22, S * 0.055, S * 0.018, hex('#FFF4C4'), 0.92);
  c.star4(cx + S * 0.26, cy + S * 0.24, S * 0.042, S * 0.014, hex('#A6F2E4'), 0.88);
});

// 12. 博物图鉴标本手账插画 (specimen-book.webp) — 替代详情空状态手账图标
await saveWebp('specimen-book', 192, 192, (c, S) => {
  const cx = S * 0.5, cy = S * 0.56;
  c.radialHalo(cx, cy - S * 0.08, S * 0.38, hex('#F5D27E'), 0.36);
  // Soft shadow
  c.ellipse(cx, cy + S * 0.22, S * 0.38, S * 0.09, 0, hex('#0E1324'), 0.28, 0.2);
  // Leather cover back
  c.roundBox(cx, cy + S * 0.02, S * 0.37, S * 0.23, S * 0.035, 0, (lx, ly) =>
    mixCol(hex('#7B5233'), hex('#4A2E1A'), clamp((ly + 1) * 0.5)), 1, 1.8);
  // Left & Right open cream parchment pages
  c.roundBox(cx - S * 0.165, cy, S * 0.165, S * 0.20, S * 0.022, -0.04, (lx) =>
    mixCol(hex('#FFFBF0'), hex('#E5D2AE'), clamp((lx + 1) * 0.5)), 1, 1.5);
  c.roundBox(cx + S * 0.165, cy, S * 0.165, S * 0.20, S * 0.022, 0.04, (lx) =>
    mixCol(hex('#E5D2AE'), hex('#FFFBF0'), clamp((lx + 1) * 0.5)), 1, 1.5);
  // Red bookmark ribbon
  c.polygon(
    [
      [cx - S * 0.02, cy + S * 0.16],
      [cx + S * 0.02, cy + S * 0.16],
      [cx + S * 0.03, cy + S * 0.30],
      [cx, cy + S * 0.265],
      [cx - S * 0.03, cy + S * 0.30],
    ],
    hex('#CE4338'),
    0.96
  );
  // Left page botanical ink lines
  for (let i = -2; i <= 2; i++) {
    c.roundBox(cx - S * 0.17, cy + i * S * 0.05, S * 0.095, S * 0.008, S * 0.004, -0.04, hex('#947952'), 0.58, 1.0);
  }
  // Right page pressed botanical leaf & golden flower specimen
  c.leaf(cx + S * 0.16, cy + S * 0.04, S * 0.17, S * 0.085, -0.85, hex('#4B8E4B'), hex('#A8DF82'));
  c.star5(cx + S * 0.18, cy - S * 0.05, S * 0.068, S * 0.032, hex('#E8A638'), 0.96);
  c.disc(cx + S * 0.18, cy - S * 0.05, S * 0.02, hex('#FFF8DC'), 1);
  // Floating starlight sparkles rising from book
  c.star4(cx - S * 0.04, cy - S * 0.28, S * 0.065, S * 0.022, hex('#FFF2B6'), 0.95);
  c.star4(cx + S * 0.14, cy - S * 0.33, S * 0.042, S * 0.014, hex('#9EECE0'), 0.9);
});

// 13. 谷地工坊藤编备料篮插画 (craft-basket.webp) — 替代购物车空状态备料篮图标
await saveWebp('craft-basket', 192, 192, (c, S) => {
  const cx = S * 0.5, cy = S * 0.58;
  c.ellipse(cx, cy + S * 0.24, S * 0.34, S * 0.08, 0, hex('#121624'), 0.26, 0.2);
  // Back rattan arch handle
  c.ring(cx, cy - S * 0.08, S * 0.24, S * 0.038, hex('#A6713C'), 0.95, 1.5);
  // Items inside basket: timber log, crystal ore shard, green herbs
  c.roundBox(cx - S * 0.12, cy - S * 0.08, S * 0.08, S * 0.14, S * 0.025, -0.32, hex('#8B5A2B'), 1, 1.5);
  c.disc(cx - S * 0.165, cy - S * 0.20, S * 0.068, hex('#DEB47E'), 1, 1.4);
  // Violet-teal crystal ore shard
  c.polygon(
    [
      [cx + S * 0.02, cy - S * 0.02],
      [cx + S * 0.07, cy - S * 0.24],
      [cx + S * 0.15, cy - S * 0.20],
      [cx + S * 0.16, cy - S * 0.01],
    ],
    (px, py) => mixCol(hex('#B796FF'), hex('#63C7DA'), clamp((py - (cy - S * 0.24)) / (S * 0.24))),
    0.98
  );
  // Fresh green herb leaves
  c.leaf(cx + S * 0.19, cy - S * 0.09, S * 0.18, S * 0.09, -0.45, hex('#3F8A49'), hex('#A8E686'), hex('#E6FFD2'));
  c.leaf(cx - S * 0.02, cy - S * 0.12, S * 0.16, S * 0.08, -1.2, hex('#4B9645'), hex('#B6EE8C'));
  // Woven rattan basket trapezoid body
  c.polygon(
    [
      [cx - S * 0.32, cy - S * 0.03],
      [cx + S * 0.32, cy - S * 0.03],
      [cx + S * 0.23, cy + S * 0.23],
      [cx - S * 0.23, cy + S * 0.23],
    ],
    (px, py) => {
      const u = (px - cx) / (S * 0.06);
      const v = (py - cy) / (S * 0.045);
      const weave = (Math.sin(u * Math.PI) * Math.sin(v * Math.PI)) * 0.08;
      const shade = clamp(((py - (cy - S * 0.03)) / (S * 0.26)) * 0.6 + weave);
      return mixCol(hex('#DFA664'), hex('#99622F'), shade);
    },
    1,
    1.8
  );
  // Braided top rim
  c.roundBox(cx, cy - S * 0.03, S * 0.345, S * 0.036, S * 0.022, 0, (lx, ly) =>
    mixCol(hex('#F2C282'), hex('#B57B40'), clamp((ly + 1) * 0.5)), 1, 1.5);
});
