/**
 * 《谷地档案》静态产物通用一键打包脚本（兼容 Node.js 18+ 与 Bun）
 * 用法：node tools/build-static.mjs 或 bun run tools/build-pages.ts
 */
import { rmSync, mkdirSync, cpSync, readdirSync, writeFileSync, chmodSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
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

// 3. 生成边缘缓存规则 _headers（延长底层 JSON 边缘缓存至 24h，减少跨境回源）
const headersContent = `/img/*
  Cache-Control: public, max-age=31536000, immutable

/data/*
  Cache-Control: public, max-age=300, s-maxage=86400, stale-while-revalidate=604800

/index.html
  Cache-Control: public, max-age=0, must-revalidate

/manifest.webmanifest
  Cache-Control: public, max-age=0, must-revalidate

/sw.js
  Cache-Control: public, max-age=0, must-revalidate

/icons.js
  Cache-Control: public, max-age=0, must-revalidate

/qrcode.js
  Cache-Control: public, max-age=0, must-revalidate

/app.js
  Cache-Control: public, max-age=0, must-revalidate

/toolkit.js
  Cache-Control: public, max-age=0, must-revalidate

/profit.js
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

console.log(`✓ 静态产物构建完成 -> dist/（已合入 web/ 静态资源 + ${jsonCount} 份 data/*.json + 边缘缓存配置）`);
