import { stat } from 'node:fs/promises';

const root = `${import.meta.dir}/../`;
const types: Record<string,string> = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8', '.png':'image/png', '.svg':'image/svg+xml', '.webp':'image/webp' };

// gzip 缓存：key = 文件路径 + mtimeMs
const gzipCache = new Map<string, { mtimeMs: number; bytes: Uint8Array }>();

async function gzipped(filePath: string, mtimeMs: number): Promise<Uint8Array> {
  const key = filePath;
  const hit = gzipCache.get(key);
  if (hit && hit.mtimeMs === mtimeMs) return hit.bytes;
  const raw = await Bun.file(filePath).arrayBuffer();
  const bytes = Bun.gzipSync(new Uint8Array(raw));
  gzipCache.set(key, { mtimeMs, bytes });
  return bytes;
}

Bun.serve({
  port: 8899,
  hostname: '0.0.0.0',
  async fetch(req) {
    const url = new URL(req.url);
    const reqPath = url.pathname;
    let p = reqPath === '/' ? '/web/index.html' : reqPath.startsWith('/data/') ? reqPath : `/web${reqPath}`;
    const filePath = root + p.replace(/^\//, '');
    const f = Bun.file(filePath);
    if (!(await f.exists())) return new Response('not found', { status: 404 });
    const ext = p.slice(p.lastIndexOf('.'));

    const headers: Record<string, string> = {
      'content-type': types[ext] || 'application/octet-stream',
      'cache-control': reqPath.startsWith('/img/')
        ? 'public, max-age=31536000, immutable'
        : reqPath.startsWith('/data/')
          ? 'public, max-age=60'
          : 'no-store',
    };

    if (ext === '.json' && /\bgzip\b/.test(req.headers.get('accept-encoding') || '')) {
      const st = await stat(filePath);
      const bytes = await gzipped(filePath, st.mtimeMs);
      headers['content-encoding'] = 'gzip';
      headers['vary'] = 'Accept-Encoding';
      return new Response(bytes, { headers });
    }
    return new Response(f, { headers });
  },
});
console.log('http://127.0.0.1:8899');
