// 《谷地档案 · GLADE INDEX》PWA 离线缓存 Service Worker
const SHELL_CACHE = 'glade-shell-v11';
const IMG_CACHE = 'glade-img-v2';

const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/style.css',
  '/icons.js',
  '/qrcode.js',
  '/app.js',
  '/toolkit.js',
  '/profit.js',
  '/mutation.js',
  '/favicon.svg',
  '/manifest.webmanifest',
  '/img/hero-day.webp',
  '/img/hero-night.webp',
  '/img/pwa-192.png',
  '/img/art/rank-0.webp',
  '/img/art/rank-1.webp',
  '/img/art/rank-2.webp',
  '/img/art/rank-3.webp',
  '/img/art/rank-4.webp',
  '/img/art/medal-1.webp',
  '/img/art/medal-2.webp',
  '/img/art/medal-3.webp',
  '/img/art/soil-pit.webp',
  '/img/art/bday-cake.webp',
  '/img/art/starsea-planet.webp',
  '/img/art/specimen-book.webp',
  '/img/art/craft-basket.webp',
  '/data/index.json',
  '/data/events.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(PRECACHE_URLS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((k) => {
          if (k !== SHELL_CACHE && k !== IMG_CACHE) return caches.delete(k);
          return Promise.resolve();
        })
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 1. 玩家共建动态接口：仅对公开 bootstrap 做网络优先+离线空兜底，跳过审核与写操作
  if (url.pathname.startsWith('/api/')) {
    if (url.pathname === '/api/contrib/bootstrap') {
      event.respondWith(
        fetch(req)
          .then((res) => {
            if (res && res.ok) {
              const copy = res.clone();
              caches.open(SHELL_CACHE).then((c) => c.put(req, copy)).catch(() => {});
            }
            return res;
          })
          .catch(async () => {
            const hit = await caches.match(req);
            if (hit) return hit;
            return new Response(
              JSON.stringify({ ok: true, patches: [], credits: {}, leaderboard: [], turnstileSiteKey: '' }),
              { headers: { 'content-type': 'application/json; charset=utf-8' } }
            );
          })
      );
    }
    return;
  }

  // 2. 图鉴插画与图标 (/img/*)：Cache-First 极速命中 + 后台写入离线包
  if (url.pathname.startsWith('/img/')) {
    event.respondWith(
      caches.open(IMG_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        try {
          const res = await fetch(req);
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        } catch {
          return new Response('', { status: 504 });
        }
      })
    );
    return;
  }

  // 3. 页面骨架、JS/CSS 与 /data/*.json：Network-First（保证在线永远最新，断网/地铁无缝回退缓存）
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(SHELL_CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(async () => {
        const hit = await caches.match(req);
        if (hit) return hit;
        if (req.mode === 'navigate') {
          const shell = (await caches.match('/')) || (await caches.match('/index.html'));
          if (shell) return shell;
        }
        return new Response('Offline', { status: 503 });
      })
  );
});
