/**
 * 生成《谷地档案 · GLADE INDEX》PWA 多尺寸高清图标：
 * - web/img/pwa-512.png (512x512)
 * - web/img/pwa-192.png (192x192)
 * - web/img/apple-touch-icon.png (180x180)
 * 采用 2x 超采样抗锯齿 PPM 渲染 -> ImageMagick PNG 输出（规避 IM6 MSVG 渐变黑屏问题）
 */
import { join } from 'node:path';

const root = join(import.meta.dir, '..');
const imgDir = join(root, 'web', 'img');

const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function sdRoundBox(px: number, py: number, bx: number, by: number, r: number): number {
  const qx = Math.abs(px) - bx + r;
  const qy = Math.abs(py) - by + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

// 4-point astrolabe star signed distance approximation via superellipse / polygon segments
function sdSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const pax = px - ax, pay = py - ay;
  const bax = bx - ax, bay = by - ay;
  const h = clamp((pax * bax + pay * bay) / (bax * bax + bay * bay));
  return Math.hypot(pax - bax * h, pay - bay * h);
}

function sdPolygon(px: number, py: number, pts: [number, number][]): number {
  let d = Infinity;
  let s = 1;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    const seg = sdSegment(px, py, xi, yi, xj, yj);
    if (seg < d) d = seg;
    const c1 = yi > py, c2 = yj > py;
    const c3 = (xj - xi) * (py - yi) > (yj - yi) * (px - xi);
    if ((c1 && !c2 && !c3) || (!c1 && c2 && c3)) s = -s;
  }
  return s * d;
}

function samplePixel(nx: number, ny: number): [number, number, number] {
  // Normalized coordinates [-1, 1] centered at (0, 0)
  // 1. Deep starry-indigo radial + diagonal background (full-bleed safe for maskable & iOS)
  const diag = clamp((nx + ny + 2) * 0.25);
  const rad = Math.hypot(nx * 0.95, (ny + 0.08) * 0.95);
  let r = mix(32, 13, diag);
  let g = mix(49, 21, diag);
  let b = mix(88, 42, diag);

  // Subtle nebula aura behind star center
  const aura = Math.exp(-rad * rad * 2.4);
  r += aura * 34;
  g += aura * 44;
  b += aura * 62;

  // Warm dusk amber glow near bottom
  const bottomGlow = Math.exp(-((nx * nx) * 1.8 + Math.pow(ny - 0.65, 2) * 3.8));
  r += bottomGlow * 52;
  g += bottomGlow * 34;
  b += bottomGlow * 14;

  // 2. Inner golden astrolabe border frame + dashed celestial orbit ring
  const dFrame = Math.abs(sdRoundBox(nx, ny, 0.86, 0.86, 0.22));
  const frameMask = 1 - smoothstep(0.012, 0.024, dFrame);
  r = mix(r, 232, frameMask * 0.72);
  g = mix(g, 194, frameMask * 0.72);
  b = mix(b, 118, frameMask * 0.72);

  const cDist = Math.hypot(nx, ny + 0.05);
  const ang = Math.atan2(ny + 0.05, nx);
  const dash = Math.cos(ang * 24) > -0.15 ? 1 : 0.25;
  const ringMask = (1 - smoothstep(0.008, 0.02, Math.abs(cDist - 0.62))) * dash;
  r = mix(r, 230, ringMask * 0.36);
  g = mix(g, 192, ringMask * 0.36);
  b = mix(b, 120, ringMask * 0.36);

  // Secondary inner fine ring
  const ring2Mask = 1 - smoothstep(0.006, 0.016, Math.abs(cDist - 0.44));
  r = mix(r, 154, ring2Mask * 0.22);
  g = mix(g, 226, ring2Mask * 0.22);
  b = mix(b, 214, ring2Mask * 0.22);

  // 3. Twin emerald-sage botanical sprout leaves cradling the lower arc
  const leafCy = 0.56;
  for (const dir of [-1, 1]) {
    const lx = (nx - dir * 0.2) * dir;
    const ly = ny - leafCy;
    // Rotated almond leaf SDF via intersection of two offset circles
    const rot = -0.45;
    const rx = lx * Math.cos(rot) - ly * Math.sin(rot);
    const ry = lx * Math.sin(rot) + ly * Math.cos(rot);
    const d1 = Math.hypot(rx, ry - 0.19) - 0.26;
    const d2 = Math.hypot(rx, ry + 0.19) - 0.26;
    const dLeaf = Math.max(d1, d2);
    const lFill = 1 - smoothstep(-0.006, 0.012, dLeaf);
    if (lFill > 0) {
      const lt = clamp((rx + 0.2) / 0.4);
      const lr = mix(168, 76, lt);
      const lg = mix(222, 144, lt);
      const lb = mix(118, 76, lt);
      r = mix(r, lr, lFill);
      g = mix(g, lg, lFill);
      b = mix(b, lb, lFill);
      const lRim = 1 - smoothstep(0.0, 0.014, Math.abs(dLeaf));
      r = mix(r, 236, lRim * 0.45);
      g = mix(g, 246, lRim * 0.45);
      b = mix(b, 192, lRim * 0.45);
    }
  }

  // 4. Main 4-point Glade Index Star Emblem centered at (0, -0.06)
  const sy = ny + 0.06;
  const starPts: [number, number][] = [
    [0, -0.58],
    [0.155, -0.155],
    [0.58, 0],
    [0.155, 0.155],
    [0, 0.58],
    [-0.155, 0.155],
    [-0.58, 0],
    [-0.155, -0.155],
  ];
  const dStar = sdPolygon(nx, sy, starPts);

  // Soft outer golden-cyan starlight halo
  if (dStar > 0) {
    const halo = Math.exp(-dStar * 10.5);
    r += halo * 66;
    g += halo * 54;
    b += halo * 26;
  }

  const starFill = 1 - smoothstep(-0.006, 0.012, dStar);
  if (starFill > 0) {
    const gt = clamp((nx * 0.7 + sy * 0.9 + 0.75) / 1.5);
    let sr: number, sg: number, sb: number;
    if (gt < 0.5) {
      const u = gt * 2;
      sr = mix(148, 245, u);
      sg = mix(233, 208, u);
      sb = mix(218, 130, u);
    } else {
      const u = (gt - 0.5) * 2;
      sr = mix(245, 222, u);
      sg = mix(208, 144, u);
      sb = mix(130, 106, u);
    }
    // Faceted 3D highlight along top-left ridges
    const facet = clamp((-nx * 0.5 - sy * 0.5 + 0.1) * 0.8);
    sr = clamp(sr + facet * 34, 0, 255);
    sg = clamp(sg + facet * 30, 0, 255);
    sb = clamp(sb + facet * 24, 0, 255);

    r = mix(r, sr, starFill);
    g = mix(g, sg, starFill);
    b = mix(b, sb, starFill);

    // Cream-gold rim stroke
    const sRim = 1 - smoothstep(0.0, 0.016, Math.abs(dStar));
    r = mix(r, 255, sRim * 0.82);
    g = mix(g, 246, sRim * 0.82);
    b = mix(b, 214, sRim * 0.82);
  }

  // 5. Luminous pearl core + two orbiting starlight motes
  const dCore = Math.hypot(nx, sy) - 0.125;
  const coreFill = 1 - smoothstep(-0.008, 0.012, dCore);
  r = mix(r, 255, coreFill);
  g = mix(g, 252, coreFill);
  b = mix(b, 240, coreFill);

  const motes: [number, number, number, [number, number, number]][] = [
    [0.47, -0.44, 0.052, [158, 236, 220]],
    [-0.47, 0.34, 0.044, [246, 206, 126]],
    [-0.44, -0.41, 0.030, [255, 244, 210]],
  ];
  for (const [mx, my, mr, mc] of motes) {
    const dm = Math.hypot(nx - mx, ny - my) - mr;
    const mf = 1 - smoothstep(-0.008, 0.014, dm);
    const mg = Math.exp(-Math.max(dm, 0) * 18) * 0.35;
    r = mix(r + mc[0] * mg * 0.4, mc[0], mf);
    g = mix(g + mc[1] * mg * 0.4, mc[1], mf);
    b = mix(b + mc[2] * mg * 0.4, mc[2], mf);
  }

  return [
    Math.round(clamp(r, 0, 255)),
    Math.round(clamp(g, 0, 255)),
    Math.round(clamp(b, 0, 255)),
  ];
}

async function renderIconPNG(size: number, outFile: string) {
  const header = Buffer.from(`P6\n${size} ${size}\n255\n`, 'ascii');
  const pixels = Buffer.allocUnsafe(size * size * 3);
  // 2x2 rotated grid supersampling for razor-sharp edges
  const offsets: [number, number][] = [
    [-0.25, -0.25],
    [0.25, -0.25],
    [-0.25, 0.25],
    [0.25, 0.25],
  ];
  let idx = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let ar = 0, ag = 0, ab = 0;
      for (const [ox, oy] of offsets) {
        const nx = ((x + 0.5 + ox) / size) * 2 - 1;
        const ny = ((y + 0.5 + oy) / size) * 2 - 1;
        const [cr, cg, cb] = samplePixel(nx, ny);
        ar += cr; ag += cg; ab += cb;
      }
      pixels[idx++] = ar >> 2;
      pixels[idx++] = ag >> 2;
      pixels[idx++] = ab >> 2;
    }
  }
  const ppm = Buffer.concat([header, pixels]);
  const proc = Bun.spawn(['/usr/bin/convert', 'ppm:-', '-strip', `png:${outFile}`], {
    stdin: ppm,
    stdout: 'inherit',
    stderr: 'inherit',
  });
  const code = await proc.exited;
  if (code !== 0) throw new Error(`convert exited with ${code} for ${outFile}`);
  console.log(`✓ Generated ${outFile} (${size}x${size})`);
}

await renderIconPNG(512, join(imgDir, 'pwa-512.png'));
await renderIconPNG(192, join(imgDir, 'pwa-192.png'));
await renderIconPNG(180, join(imgDir, 'apple-touch-icon.png'));
