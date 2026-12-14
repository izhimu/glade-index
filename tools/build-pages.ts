/**
 * 《谷地档案》Cloudflare Pages 静态产物一键打包脚本
 * 用法：bun run tools/build-pages.ts
 * 作用：将 web/* 与 data/*.json 合并输出到 dist/，并写入小黄云边缘缓存规则 _headers
 */
import { rmSync, mkdirSync, cpSync, readdirSync, writeFileSync, chmodSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dir, '..');
const webDir = join(root, 'web');
const dataDir = join(root, 'data');
const distDir = join(root, 'dist');
const distDataDir = join(distDir, 'data');

rmSync(distDir, { recursive: true, force: true });
mkdirSync(distDataDir, { recursive: true });

// 1. 复制前端静态资源 web/* -> dist/
cpSync(webDir, distDir, { recursive: true });

// 2. 仅复制公开 JSON 图鉴数据 data/*.json -> dist/data/（自动排除隐藏的 .contrib.sqlite 与 .admin-token）
let jsonCount = 0;
for (const name of readdirSync(dataDir)) {
  if (!name.endsWith('.json') || name.startsWith('.')) continue;
  cpSync(join(dataDir, name), join(distDataDir, name));
  jsonCount++;
}

// 3. 生成 Cloudflare Pages _headers 缓存与安全头
const headersContent = `/img/*
  Cache-Control: public, max-age=31536000, immutable

/data/*
  Cache-Control: public, max-age=60, stale-while-revalidate=300

/index.html
  Cache-Control: public, max-age=0, must-revalidate

/manifest.webmanifest
  Cache-Control: public, max-age=0, must-revalidate

/sw.js
  Cache-Control: public, max-age=0, must-revalidate

/qrcode.js
  Cache-Control: public, max-age=0, must-revalidate

/app.js
  Cache-Control: public, max-age=0, must-revalidate

/toolkit.js
  Cache-Control: public, max-age=0, must-revalidate

/mutation.js
  Cache-Control: public, max-age=0, must-revalidate

/style.css
  Cache-Control: public, max-age=0, must-revalidate
`;
writeFileSync(join(distDir, '_headers'), headersContent, 'utf8');
chmodSync(distDir, 0o755);
chmodSync(distDataDir, 0o755);
chmodSync(join(distDir, '_headers'), 0o644);

console.log(`✓ Cloudflare Pages 构建完成 -> dist/（已合入 web/ 静态资源 + ${jsonCount} 份 data/*.json + _headers）`);
