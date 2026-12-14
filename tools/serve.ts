import { stat, readFile, writeFile, chmod } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Database } from 'bun:sqlite';
import { handleContribRequest, type SqlAdapter } from '../functions/_shared/contrib-core';

const root = `${import.meta.dir}/../`;
const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

// ==================== 本地 / 223-bot SQLite 共建数据库初始化（与 Cloudflare D1 完全同构） ====================
const dbPath = join(root, 'data', '.contrib.sqlite');
const sqlite = new Database(dbPath, { create: true });
sqlite.exec('PRAGMA journal_mode = WAL;');
sqlite.exec('PRAGMA busy_timeout = 3000;');
const migrationSql = readFileSync(join(root, 'migrations', '0001_contrib.sql'), 'utf8');
sqlite.exec(migrationSql);

const sqliteAdapter: SqlAdapter = {
  async all<T>(sql: string, params: unknown[] = []): Promise<T[]> {
    return sqlite.query(sql).all(...(params as any[])) as T[];
  },
  async first<T>(sql: string, params: unknown[] = []): Promise<T | null> {
    return (sqlite.query(sql).get(...(params as any[])) as T | null) ?? null;
  },
  async run(sql: string, params: unknown[] = []): Promise<void> {
    sqlite.query(sql).run(...(params as any[]));
  },
};

async function ensureAdminToken(): Promise<string> {
  if (process.env.ADMIN_TOKEN) return process.env.ADMIN_TOKEN;
  const tokFile = join(root, 'data', '.admin-token');
  if (existsSync(tokFile)) {
    const t = (await readFile(tokFile, 'utf8')).trim();
    if (t) return t;
  }
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  const generated = 'glade_' + Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
  await writeFile(tokFile, generated + '\n', 'utf8');
  try { await chmod(tokFile, 0o600); } catch { /* ignore */ }
  return generated;
}

const adminToken = await ensureAdminToken();

// gzip 缓存：key = 文件路径 + mtimeMs
const gzipCache = new Map<string, { mtimeMs: number; bytes: Uint8Array }>();

async function gzipped(filePath: string, mtimeMs: number): Promise<Uint8Array> {
  const hit = gzipCache.get(filePath);
  if (hit && hit.mtimeMs === mtimeMs) return hit.bytes;
  const raw = await Bun.file(filePath).arrayBuffer();
  const bytes = Bun.gzipSync(new Uint8Array(raw));
  gzipCache.set(filePath, { mtimeMs, bytes });
  return bytes;
}

const server = Bun.serve({
  port: 8899,
  hostname: '0.0.0.0',
  async fetch(req, srv) {
    const url = new URL(req.url);
    const reqPath = url.pathname;

    // 玩家共建与星辉荣誉激励 API
    if (reqPath.startsWith('/api/contrib/')) {
      const sockIp = srv.requestIP(req)?.address || '127.0.0.1';
      return handleContribRequest(
        req,
        {
          db: sqliteAdapter,
          adminToken,
          ipSalt: process.env.IP_SALT || 'glade-index-local-v1',
          turnstileSiteKey: process.env.TURNSTILE_SITE_KEY || '',
          turnstileSecret: process.env.TURNSTILE_SECRET || '',
          notifyWebhookUrl: process.env.NOTIFY_WEBHOOK_URL || '',
        },
        sockIp
      );
    }

    // 禁止直接下载隐藏数据库与口令文件
    if (reqPath.includes('/.')) return new Response('not found', { status: 404 });

    const p = reqPath === '/' ? '/web/index.html' : reqPath.startsWith('/data/') ? reqPath : `/web${reqPath}`;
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
console.log(`http://127.0.0.1:${server.port}`);
