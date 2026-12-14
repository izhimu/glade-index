<div align="center">

<img src="web/favicon.svg" width="84" height="84" alt="谷地档案 GLADE INDEX Logo">

# 谷地档案 · GLADE INDEX

**《星布谷地 / Petit Planet》零框架随身星航仪、博物手账与农耕造景中枢**

[![Zero Framework](https://img.shields.io/badge/Architecture-Vanilla_HTML%2FCSS%2FJS-DFB668?style=flat-square)](#项目架构与目录)
[![Runtime](https://img.shields.io/badge/Runtime-Bun_%2B_SQLite-17213A?style=flat-square&logo=bun)](#本地快速运行)
[![Cloudflare Ready](https://img.shields.io/badge/Deploy-Cloudflare_Pages_%2B_D1-F38020?style=flat-square&logo=cloudflare)](#cloudflare-pages--d1-免费部署)
[![PWA Offline](https://img.shields.io/badge/PWA-Standalone_%26_Offline-4C7A3F?style=flat-square)](#移动端-pwa-与绘本分享海报)
[![Omnidex](https://img.shields.io/badge/档案规模-2%2C931_词条_%C2%B7_45_星屿-5F5391?style=flat-square)](#核心功能矩阵)

<p align="center">
  <b>实时生态天幕</b> · <b>八大类全生态图鉴</b> · <b>平面花卉杂交 &amp; 果王变异沙盘</b> · <b>星海跳岛航图</b> · <b>谷地工坊</b> · <b>玩家共建热补丁</b>
</p>

<img src="docs/screenshots/01-star-night-overview.webp" width="100%" alt="谷地档案 星夜琉璃主题总览">

</div>

## ✨ 设计理念与亮点

**《谷地档案 · GLADE INDEX》** 是一套专为米哈游生活模拟游戏 **《星布谷地》（Petit Planet）** 打造的轻量级随身伴侣工具。全站坚持 **零前端框架、零打包依赖** 的原生 Web 架构，融合 **「掌上星航仪 (Star-OS) × 植物博物手账 (Botanical Field Journal)」** 双重视觉语言，既能在自建服务器通过 `Bun + SQLite` 单进程极速运行，也可零成本一键发布至 **Cloudflare Pages + D1**。

### 🌓 昼夜双生主题 ×「此刻谷地」实时生态天幕

摒弃冰冷割裂的硬核雷达线条，顶部横幅采用 **本地手绘绘本双景底图（晴昼花谷 / 星夜潮汐）+ 纯 CSS/SVG 动态气候微景粒子**，随星历时辰与天气模拟（晴 / 雨 / 雪）实时切换蒲公英绒毛、呼吸萤火、微雨与落雪，并支持 **`🌗 自动跟随昼夜` / `🌌 星夜琉璃匣` / `📜 晨雾羊皮纸`** 三态天色切换。

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/01-star-night-overview.webp" alt="星夜琉璃主题">
      <br><sub><b>🌌 星夜琉璃标本匣（夜间态 18:00–06:00）</b><br>4★ 紫晶 / 5★ 流金顶缘微光、分类荧光底晕与朱砂金漆印章</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/02-paper-day-overview.webp" alt="晨雾羊皮纸主题">
      <br><sub><b>📜 晨雾暖棉纸手账（日间态 06:00–18:00）</b><br>温润羊皮纸肌理、晴昼花谷天幕与跨分类流金生态详情卡</sub>
    </td>
  </tr>
</table>

### 🌱 花圃沙盘：平面花卉杂交 + 17×9 作物变异与梦幻/焕彩果王实验室

将温室花卉配种与农田变异精算收纳进统一的平面俯视泥土沙盘，触控清晰无遮挡：

- **👑 作物变异培育工坊**：完整覆盖游戏内 **17 种农作物 × 9 种真实形态（普通 / 瘦小 / 丰硕 / 奇异 / 梦幻果王 / 4 色焕彩果王，共 153 条图鉴档案）**。内置 `2×3 丰硕连片`、`3×3 奇异混种`、`2×3 双翼倍增果王主力阵` 等 5 大实战预设，支持农耕技能 `Lv.1 ~ Lv.12` 解锁校验、误施速生肥/母株施肥避坑预警、`06:00` 跨日成熟模拟循环、**堆肥箱 50 份材料发酵模拟器**（含神秘料理/枯萎作物权重与大力播洒料理推荐）以及 **90+9 格四区块十字交界防负载超限规划器**。
- **🌸 平面 3×3 花卉杂交沙盘**：实时推演八格邻接出花位与预期子代预览，右侧联动多阶基因谱系树与「反查花源」检索。

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/03-crop-mutation-lab.webp" alt="作物变异与梦幻果王培育工坊">
      <br><sub><b>👑 作物变异与梦幻/焕彩果王培育工坊</b><br>2×3 双翼催化阵模拟、9 形态全谱系盖章与堆肥箱配比台</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/04-flower-hybrid-sandbox.webp" alt="平面3×3花卉杂交沙盘">
      <br><sub><b>🌸 平面 3×3 花卉杂交沙盘与基因谱系</b><br>直观标注亲本 A/B 与金色出花位子代预览，点谱系一键布阵</sub>
    </td>
  </tr>
</table>

### 🪐 星海航图 × 🛠 谷地工坊（备料车自动配货 · 精算榜 · 栖地配装 · 每日待办）

- **星海航图 (`#starsea`)**：收录 **3 大星区 + 奇遇邂逅共 45 座星屿**，支持全域浮岛总览、星区极坐标星轨、多站金色飞艇航线串联与常驻毛玻璃「登岛采集打卡手账」。
- **谷地工坊 (`#toolkit`) 四合一经营中枢**：
  1. **🧺 造景/烹饪备料购物车 + 星海自动采集航线**：将任意可造家具、菜谱或小栖地缺件加入备料车，自动拆解合并全部底层木材、矿石与食材；点击 **「🪐 一键生成星海采集航线」** 自动运行贪心集合覆盖 + 最近邻排序，跳转星海航图串联最少跳岛站点。
  2. **💰 谷地致富 & 料理溢价精算器**：涵盖作物日均碎钱与果王/焕彩果王收益榜、料理每份食材回体性价比 & 食用增益 Buff 榜、317 种鱼虫高价狩猎榜（支持一键过滤「此刻可抓 / 雨雪稀有 / 夜晚限定」）。
  3. **🏡 34 座小栖地智能差件核验 & 家具套组画廊**：实时联动本地「印 已收录」存档显示每座小栖地 `✓ 已齐 4/4` 或 `差 1 项`，一键将所缺可造家具按需份数加入备料车；聚合 **511 件套组家具** 展示收集进度画廊。
  4. **📅 每日待办手账**：**12 友邻每日送礼打卡**（跨日自动重置、满勤连击统计、自动置顶最低成本最爱礼）+ **🔔 稀有鱼虫盯盘雷达**（出没窗口开启时自动带金色徽章置顶至首页生态天幕前排）。

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/05-starsea-route-atlas.webp" alt="星海航图与跳岛航线规划">
      <br><sub><b>🪐 星海航图 · 飞艇多站采集航线与登岛手账</b></sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/06-glade-toolkit-cart.webp" alt="谷地工坊备料购物车">
      <br><sub><b>🛠 谷地工坊 · 造景烹饪备料车与星海自动配货</b></sub>
    </td>
  </tr>
</table>

### 📱 移动端 PWA 离线全屏体验 & 2x Retina 可扫码绘本分享海报

- **原生级移动单手交互**：窄屏自适应双列标本网格、底部五槽悬浮毛玻璃胶囊导航（`星图 · 花圃 · 图鉴 · 工坊 · 我的`）、抽屉式流金详情面板。
- **PWA 独立全屏与离线包**：内置 `manifest.webmanifest` 与分层缓存 Service Worker (`sw.js`)，添加到手机主屏幕后无地址栏全屏运行，断网或弱网环境下依然可流畅查阅全站图鉴。
- **零依赖二维码直达深链海报**：任意词条详情卡、花卉配种方案与果王变异布阵均可一键生成 `840×1180` 双卡面（晨雾羊皮纸 / 星夜琉璃匣）高清 PNG 手账海报，底部内嵌纯 JS 零依赖 ISO 标准二维码 (`web/qrcode.js`)，微信或相机扫码直达对应词条或沙盘阵型。

<div align="center">
  <img src="docs/screenshots/07-mobile-pwa-poster.webp" width="100%" alt="移动端五槽胶囊导航、每日送礼打卡与2x高清可扫码手账分享海报">
  <br><sub><b>📱 手机竖屏全断点适配：首页实时生态天幕 · 12 友邻每日送礼手账 · 2x Retina 双卡面扫码分享海报</b></sub>
</div>

## 📊 核心功能矩阵与档案规模

| 档案分类 / 模块 | 收录规模 | 关键能力与生态联动 |
| :--- | :---: | :--- |
| **植物 (`plants`)** | **272** | 含 13 大花种杂交谱系 + 17 种农作物 × 9 变异形态（普通/瘦小/丰硕/奇异/梦幻果王/4 色焕彩果王） |
| **生物 (`creatures`)** | **317** | 鱼类、昆虫、海岸生物全时段/天气活跃检索、体长标尺、`🔔 盯盘` 首页天幕实时置顶 |
| **食物 (`foods`)** | **169** | 153 道完整食材配方反查、回体性价比排行、`大力播洒` 等特殊食用增益筛选、一键加备料车 |
| **家具 (`furniture`)** | **1,136** | 302 款手工制作图纸材料拆解、占地尺寸网格标注、511 件主题套组收集进度画廊 |
| **服饰 (`clothes`)** | **954** | 风格、材质、色彩、关联友邻与获取途径速查 |
| **材料 (`materials`)** | **37** | 木材、矿石、贝壳与堆肥原料星屿产地及下游图纸双向追溯 |
| **友邻 (`neighbors`)** | **12** | 最爱/好感/反感礼物标签直跳、近期寿星相框提醒、8 阶亲密度奖励、每日送礼满勤打卡 |
| **小栖地 (`habitats`)** | **34** | 110 项布景条件候选物品穿透核验、联动已收录印章计算 `差几件凑齐` 并一键补齐可造缺件 |
| **星海浮岛 (`starsea`)** | **45** | 3 大坐标星区 + 邂逅奇遇岛物产与栖息生物打卡、备料车贪心算法自动规划跳岛航线 |
| **玩家共建 (`/api/contrib`)** | **实时热补丁** | 词条悬赏补缺 (+20✦) / 勘误 (+10✦)、四阶博物官衔、词条永久署名铭牌、`#admin` 共识聚类审核台 |

## 🚀 本地快速运行

项目仅依赖 [Bun](https://bun.sh)（内置 `bun:sqlite` 驱动玩家共建与星辉荣誉激励接口，无需额外安装数据库或 `npm install` 前端包）：

```bash
# 1. 克隆仓库
git clone git@github.com:izhimu/glade-index.git
cd glade-index

# 2. 启动本地服务（默认监听 http://0.0.0.0:8899，自动初始化 data/.contrib.sqlite 与管理口令）
bun run tools/serve.ts
```

- 访问前台手账：`http://127.0.0.1:8899`
- 访问站长审核台：`http://127.0.0.1:8899/#admin`（本地首次启动会自动在 `data/.admin-token` 生成随机口令，亦可通过环境变量 `ADMIN_TOKEN` 指定）。
- 将已审核通过的玩家共建热补丁归档合入静态 `data/*.json`（永久保留贡献者署名与星辉积分）：
  ```bash
  bun run tools/archive-patches.ts
  ```

## ☁️ Cloudflare Pages + D1 免费部署

本项目前后端采用 **同构 SQL 适配层 (`functions/_shared/contrib-core.ts`)**，全站静态资源约 25 MB（约 2,820 个文件），完全处于 Cloudflare Pages + D1 免费额度之内：

```bash
# 1. 创建 Cloudflare D1 数据库并将返回的 database_id 填入 wrangler.toml
bunx wrangler d1 create glade-index-db

# 2. 初始化远端 D1 共建数据表
bunx wrangler d1 migrations apply glade-index-db --remote

# 3. 打包前端静态产物与公开 JSON 数据至 dist/（自动注入 _headers 边缘缓存规则并排除本地敏感文件）
bun run tools/build-pages.ts

# 4. 部署至 Cloudflare Pages
bunx wrangler pages deploy dist --project-name=glade-index
```

在 Cloudflare Pages 控制台 **Settings → Environment variables** 中可按需配置：

- `ADMIN_TOKEN`（必填）：`#admin` 博物协力审核台口令
- `IP_SALT`（可选）：提交限流匿名哈希盐值
- `TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET`（可选）：开启 Cloudflare Turnstile 无感防刷校验
- `NOTIFY_WEBHOOK_URL`（可选）：收到玩家新勘误投递时自动推送飞书 / 企业微信 / Bark 通知

## 🗂 项目架构与目录

```text
glade-index/
├── data/                        # 8 大分类与星海航图结构化 JSON 图鉴数据
├── docs/screenshots/            # README 多视图与移动端高清实机截图
├── functions/                   # Cloudflare Pages Functions 无服务器后端
│   ├── _shared/contrib-core.ts  # Bun SQLite 与 Cloudflare D1 同构共建/积分核心逻辑
│   └── api/contrib/[[route]].ts # /api/contrib/* 边缘路由入口
├── migrations/
│   └── 0001_contrib.sql         # 玩家共建提交、在线热补丁与星辉积分榜表结构
├── tools/
│   ├── serve.ts                 # 本地 / 自建服务器 Bun HTTP + Gzip + SQLite 一体化服务
│   ├── build-pages.ts           # Cloudflare Pages 静态产物 (dist/) 一键构建脚本
│   ├── archive-patches.ts       # 将已采纳玩家热补丁持久化归档至 data/*.json
│   ├── gen-hero-canopy.ts       # 晴昼/星夜手绘风格生态天幕 WebP 底图生成器
│   ├── gen-pwa-icons.ts         # 2x 超采样抗锯齿 PWA 多尺寸图标生成器
│   └── fetch*.ts                # Wiki 与星图原始数据抓取清洗工具集
├── web/
│   ├── index.html               # 单页多视图语义化骨架与 PWA 声明
│   ├── style.css                # 星夜琉璃 / 晨雾羊皮纸双主题与移动全断点样式体系
│   ├── app.js                   # 图鉴检索、实时生态天幕、平面花卉沙盘、星海航图与玩家共建
│   ├── toolkit.js               # 谷地工坊（每日打卡/盯盘/备料车/精算器/栖地配装）与高清海报渲染
│   ├── mutation.js              # 花圃作物变异与梦幻/焕彩果王培育实验室 & 堆肥配比器
│   ├── qrcode.js                # 零依赖纯 JS ISO/IEC 18004 二维码编码器
│   ├── sw.js                    # PWA 离线缓存 Service Worker
│   └── manifest.webmanifest     # PWA 桌面安装清单与快捷入口
└── wrangler.toml                # Cloudflare Pages + D1 部署配置
```

## 📜 数据来源与声明

- 图鉴基础数据整理自 [Bilibili 星布谷地 Wiki](https://wiki.biligame.com/xbgd) 及社区实测；小栖地结构化配装数据参考自 [loomix.fun](https://loomix.fun)（遵循 `CC BY-NC-SA 4.0` 协议署名）。
- **非官方声明**：本项目为《星布谷地》（*Petit Planet*）玩家社区非营利开源辅助工具，游戏内相关美术图标、世界观与名称版权均归属 **米哈游（miHoYo / HoYoverse）** 所有。
