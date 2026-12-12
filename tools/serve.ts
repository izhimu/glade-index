const root = `${import.meta.dir}/../`;
const types: Record<string,string> = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8', '.png':'image/png', '.svg':'image/svg+xml', '.webp':'image/webp' };
Bun.serve({
  port: 8899,
  hostname: '0.0.0.0',
  async fetch(req) {
    const url = new URL(req.url);
    let p = url.pathname === '/' ? '/web/index.html' : url.pathname.startsWith('/data/') ? url.pathname : `/web${url.pathname}`;
    const f = Bun.file(root + p.replace(/^\//, ''));
    if (!(await f.exists())) return new Response('not found', { status: 404 });
    const ext = p.slice(p.lastIndexOf('.'));
    return new Response(f, { headers: { 'content-type': types[ext] || 'application/octet-stream', 'cache-control': 'no-store' } });
  },
});
console.log('http://127.0.0.1:8899');
