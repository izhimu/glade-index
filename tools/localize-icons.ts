// 把 data/*.json 里的远程 icon（patchwiki PNG）本地化为 web/img/icons/<sha1>.webp
// 用法: bun run tools/localize-icons.ts [--force]
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile, rename, stat, mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const root = `${join(import.meta.dir, '..')}/`;
const dataDir = join(root, 'data');
const iconDir = join(root, 'web/img/icons');
const force = process.argv.includes('--force');
const CONCURRENCY = 5;
const BACKOFF = [300, 900, 2000];
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';

type Item = { icon?: unknown } & Record<string, unknown>;
type Json = { meta?: unknown; items?: Item[] } & Record<string, unknown>;

const sha1 = (s: string) => createHash('sha1').update(s).digest('hex');

async function exists(p: string): Promise<boolean> {
  try { await stat(p); return true; } catch { return false; }
}

/** 下载单个 URL 的字节，失败时按 300/900/2000ms 退避重试 */
async function download(url: string): Promise<Uint8Array | null> {
  for (let attempt = 0; attempt <= BACKOFF.length; attempt++) {
    if (attempt > 0) await Bun.sleep(BACKOFF[attempt - 1]!);
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 30_000);
      const res = await fetch(url, { headers: { 'User-Agent': UA, Referer: 'https://wiki.biligame.com/xbgd/' }, signal: ctrl.signal });
      clearTimeout(t);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = new Uint8Array(await res.arrayBuffer());
      if (buf.length === 0) throw new Error('empty body');
      return buf;
    } catch (e: unknown) {
      if (attempt === BACKOFF.length) {
        console.error(`  ! 下载失败 ${url} :: ${e instanceof Error ? e.message : String(e)}`);
        return null;
      }
    }
  }
  return null;
}

/** stdin -> stdout 的 ImageMagick 转换 */
async function toWebp(png: Uint8Array): Promise<Uint8Array | null> {
  const proc = Bun.spawn(['convert', '-', '-resize', '160x160', '-strip', '-quality', '80', 'webp:-'], {
    stdin: 'pipe', stdout: 'pipe', stderr: 'pipe',
  });
  try {
    proc.stdin.write(png);
    await proc.stdin.end();
    const out = new Uint8Array(await new Response(proc.stdout).arrayBuffer());
    const code = await proc.exited;
    if (code !== 0 || out.length === 0) {
      const err = await new Response(proc.stderr).text();
      console.error(`  ! convert 失败 (exit ${code}) :: ${err.trim().slice(0, 200)}`);
      return null;
    }
    return out;
  } catch (e: unknown) {
    console.error(`  ! convert 异常 :: ${e instanceof Error ? e.message : String(e)}`);
    try { proc.kill(); } catch {}
    return null;
  }
}

async function main() {
  await mkdir(iconDir, { recursive: true });

  const files = (await readdir(dataDir)).filter((f) => f.endsWith('.json') && f !== 'index.json').sort();
  const docs = new Map<string, Json>();
  const urls = new Set<string>();

  for (const f of files) {
    const parsed: unknown = JSON.parse(await readFile(join(dataDir, f), 'utf8'));
    if (!parsed || typeof parsed !== 'object') throw new Error(`${f} 不是对象 JSON`);
    const doc = parsed as Json;
    docs.set(f, doc);
    for (const it of doc.items ?? []) {
      const u = it?.icon;
      if (typeof u === 'string' && /^https?:\/\//i.test(u)) urls.add(u);
    }
  }

  const total = urls.size;
  console.log(`扫描到 ${files.length} 个数据文件，${total} 个远程 icon URL`);

  // url -> 本地路径
  const mapping = new Map<string, string>();
  let existing = 0, downloaded = 0, failed = 0, fallbackPng = 0;
  const failures: string[] = [];
  const queue = [...urls];

  async function process(url: string) {
    const name = sha1(url);
    const webpPath = join(iconDir, `${name}.webp`);
    const pngPath = join(iconDir, `${name}.png`);

    if (!force && (await exists(webpPath))) {
      existing++; mapping.set(url, `/img/icons/${name}.webp`); return;
    }
    if (!force && (await exists(pngPath))) {
      existing++; fallbackPng++; mapping.set(url, `/img/icons/${name}.png`); return;
    }

    const png = await download(url);
    if (!png) { failed++; failures.push(url); return; }

    const webp = await toWebp(png);
    let finalRel: string;
    if (webp) {
      const tmp = join(iconDir, `.${name}.tmp`);
      await writeFile(tmp, webp);
      await rename(tmp, webpPath);
      if (await exists(pngPath)) { try { await Bun.file(pngPath).unlink(); } catch {} }
      finalRel = `/img/icons/${name}.webp`;
    } else {
      // 退回保存原图
      const tmp = join(iconDir, `.${name}.tmp`);
      await writeFile(tmp, png);
      await rename(tmp, pngPath);
      fallbackPng++;
      finalRel = `/img/icons/${name}.png`;
    }
    downloaded++;
    mapping.set(url, finalRel);
  }

  const workers = Array.from({ length: CONCURRENCY }, async () => {
    while (queue.length) {
      const url = queue.shift()!;
      await process(url);
    }
  });
  await Promise.all(workers);

  if (failed > 0) {
    console.error(`\n有 ${failed} 个 icon 下载失败，未改写 JSON（已下载的图片保留）：`);
    for (const u of failures.slice(0, 20)) console.error(`  ${u}`);
    if (failures.length > 20) console.error(`  ... 其余 ${failures.length - 20} 个`);
    process.exit(1);
  }

  // 原子重写各 JSON
  for (const [f, doc] of docs) {
    let changed = false;
    for (const it of doc.items ?? []) {
      const u = it?.icon;
      if (typeof u !== 'string' || !/^https?:\/\//i.test(u)) continue;
      const local = mapping.get(u);
      if (local) { it.icon = local; changed = true; }
    }
    if (!changed) continue;
    const p = join(dataDir, f);
    const tmp = join(dataDir, `.${f}.tmp`);
    await writeFile(tmp, JSON.stringify(doc));
    await rename(tmp, p);
  }

  let bytes = 0, files2 = 0;
  for (const name of await readdir(iconDir)) {
    if (!/\.(webp|png)$/.test(name)) continue;
    files2++;
    bytes += (await stat(join(iconDir, name))).size;
  }

  console.log(`总数 ${total}`);
  console.log(`已存在 ${existing}`);
  console.log(`新下载 ${downloaded}`);
  console.log(`失败 ${failed}`);
  console.log(`退回原图(png) ${fallbackPng}`);
  console.log(`本地图片 ${files2} 个，共 ${(bytes / 1024 / 1024).toFixed(2)} MB (${bytes} bytes)`);
}

await main();
