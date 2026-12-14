/**
 * 《谷地档案》玩家共建 & 星辉荣誉激励核心引擎（Cloudflare Pages Functions D1 与 Bun SQLite 100% 同构共享）
 */

export interface SqlAdapter {
  all<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  first<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | null>;
  run(sql: string, params?: unknown[]): Promise<void>;
}

export interface ContribEnv {
  db: SqlAdapter;
  adminToken: string;
  ipSalt?: string;
  turnstileSiteKey?: string;
  turnstileSecret?: string;
  notifyWebhookUrl?: string;
}

export interface SubmissionRow {
  id: number;
  kind: string;
  category: string;
  target_key: string;
  target_title: string;
  field_name: string;
  old_value: string;
  new_value: string;
  is_missing_fill: number;
  nickname: string;
  note: string;
  ip_hash: string;
  status: string;
  points: number;
  created_at: string;
  reviewed_at: string | null;
}

// 各分类允许玩家共建维护的安全字段白名单
export const ALLOWED_FIELDS: Record<string, string[]> = {
  plants: ['售价', '成熟周期', '收获茬数', '体力恢复', '获得途径', '产地', '分组', '杂交组合'],
  creatures: ['售价', '出没地', '出没时间', '活跃天气', '活跃季节', '体长', '产地', '细分'],
  foods: ['售价', '体力恢复', '食用效果', '厨具', '难度', '食材配方', '秘方', '获得途径'],
  furniture: ['售价', '占地尺寸', '材质', '颜色', '风格', '所属套组', '制作材料', '获得途径'],
  clothes: ['售价', '风格', '材质', '颜色', '相关友邻', '获得途径', '细分'],
  materials: ['售价', '获得途径', '类型', '细分'],
  neighbors: ['喜爱', '好感', '反感', '生日', '职业', '星系', '介绍'],
  habitats: ['吸引生物', '相关友邻', '布景位置', '布景范围', '类型'],
  starsea: ['特产', '生物'],
};

const NUMERIC_FIELDS = new Set(['售价', '体力恢复']);
const VALID_KINDS = new Set(['item_field', 'hybrid_combo', 'starsea_prod', 'starsea_creature']);

// 4 阶星谷博物官头衔体系（统一使用绘本美术徽章 ID，严禁使用 Emoji）
export function computeRank(points: number) {
  if (points >= 360) return { level: 4, title: '万象星航学者', icon: 'rank-4', iconUrl: '/img/art/rank-4.webp', nextAt: null };
  if (points >= 150) return { level: 3, title: '星屿博物官', icon: 'rank-3', iconUrl: '/img/art/rank-3.webp', nextAt: 360 };
  if (points >= 50) return { level: 2, title: '谷地观测员', icon: 'rank-2', iconUrl: '/img/art/rank-2.webp', nextAt: 150 };
  if (points >= 10) return { level: 1, title: '见习拾穗者', icon: 'rank-1', iconUrl: '/img/art/rank-1.webp', nextAt: 50 };
  return { level: 0, title: '星谷旅人', icon: 'rank-0', iconUrl: '/img/art/rank-0.webp', nextAt: 10 };
}

function cleanText(v: unknown, maxLen: number): string {
  return String(v ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function cleanNickname(v: unknown): string {
  const s = cleanText(v, 18).replace(/[<>"'`]/g, '');
  return s || '匿名旅人';
}

async function hashIp(ip: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}::${ip || '0.0.0.0'}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest).slice(0, 8))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function getClientIp(req: Request, fallbackIp?: string): string {
  const vercelFwd = (req.headers.get('x-vercel-forwarded-for') || '').split(',')[0].trim();
  if (vercelFwd) return vercelFwd;
  return (
    req.headers.get('cf-connecting-ip') ||
    req.headers.get('x-real-ip') ||
    (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() ||
    fallbackIp ||
    '127.0.0.1'
  );
}

function jsonResp(data: unknown, status = 200, cacheControl = 'no-store'): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': cacheControl,
    },
  });
}

function checkAdminAuth(req: Request, expectedToken: string): boolean {
  if (!expectedToken) return false;
  const auth = req.headers.get('authorization') || '';
  const bearer = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const hdr = req.headers.get('x-admin-token') || '';
  const tok = bearer || hdr;
  if (!tok || tok.length !== expectedToken.length) return false;
  let diff = 0;
  for (let i = 0; i < tok.length; i++) diff |= tok.charCodeAt(i) ^ expectedToken.charCodeAt(i);
  return diff === 0;
}

export async function handleContribRequest(
  req: Request,
  env: ContribEnv,
  fallbackIp?: string
): Promise<Response> {
  const url = new URL(req.url);
  const subPath = url.pathname.replace(/^\/api\/contrib\/?/, '').replace(/\/+$/, '');

  // 1. 公开启动包：实时已审增量补丁 + 词条协力署名 + 星辉荣誉榜 + 最新协力动态
  if (req.method === 'GET' && (subPath === 'bootstrap' || subPath === 'patches')) {
    const activePatches = await env.db.all<Pick<
      SubmissionRow,
      'id' | 'kind' | 'category' | 'target_key' | 'target_title' | 'field_name' | 'new_value' | 'nickname' | 'reviewed_at'
    >>(
      `SELECT id, kind, category, target_key, target_title, field_name, new_value, nickname, reviewed_at
       FROM contrib_submissions
       WHERE status = 'approved'
       ORDER BY id ASC`
    );

    const creditRows = await env.db.all<{
      category: string;
      target_key: string;
      nickname: string;
    }>(
      `SELECT category, target_key, nickname
       FROM contrib_submissions
       WHERE status IN ('approved', 'archived') AND nickname != '匿名旅人'
       ORDER BY id ASC`
    );

    const credits: Record<string, string[]> = {};
    for (const r of creditRows) {
      const k = `${r.category}:${r.target_key}`;
      if (!credits[k]) credits[k] = [];
      if (!credits[k].includes(r.nickname) && credits[k].length < 8) {
        credits[k].push(r.nickname);
      }
    }

    const leaderRows = await env.db.all<{
      nickname: string;
      points: number;
      approved_count: number;
      missing_fills: number;
      last_at: string;
    }>(
      `SELECT
         nickname,
         SUM(points) AS points,
         COUNT(*) AS approved_count,
         SUM(is_missing_fill) AS missing_fills,
         MAX(COALESCE(reviewed_at, created_at)) AS last_at
       FROM contrib_submissions
       WHERE status IN ('approved', 'archived')
       GROUP BY nickname
       ORDER BY points DESC, approved_count DESC, last_at ASC
       LIMIT 30`
    );

    const leaderboard = leaderRows.map((r) => {
      const pts = Number(r.points) || 0;
      const rk = computeRank(pts);
      return {
        nickname: r.nickname,
        points: pts,
        approvedCount: Number(r.approved_count) || 0,
        missingFills: Number(r.missing_fills) || 0,
        lastAt: r.last_at,
        rankLevel: rk.level,
        rankTitle: rk.title,
        rankIcon: rk.icon,
      };
    });

    const recent = await env.db.all<{
      id: number;
      kind: string;
      category: string;
      target_key: string;
      target_title: string;
      field_name: string;
      new_value: string;
      nickname: string;
      points: number;
      reviewed_at: string;
    }>(
      `SELECT id, kind, category, target_key, target_title, field_name, new_value, nickname, points, COALESCE(reviewed_at, created_at) AS reviewed_at
       FROM contrib_submissions
       WHERE status IN ('approved', 'archived')
       ORDER BY COALESCE(reviewed_at, created_at) DESC, id DESC
       LIMIT 10`
    );

    return jsonResp(
      {
        ok: true,
        patches: activePatches,
        credits,
        leaderboard,
        recent,
        turnstileSiteKey: env.turnstileSiteKey || '',
      },
      200,
      'public, max-age=5, s-maxage=20, stale-while-revalidate=60'
    );
  }

  // 2. 玩家提交补充 / 纠错 / 杂交配方 / 星屿物产
  if (req.method === 'POST' && subPath === 'submit') {
    let body: Record<string, unknown>;
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      return jsonResp({ ok: false, error: '请求格式不正确' }, 400);
    }

    const kind = cleanText(body.kind || 'item_field', 24);
    const category = cleanText(body.category, 24);
    const targetKey = cleanText(body.targetKey, 64);
    const targetTitle = cleanText(body.targetTitle || targetKey, 80);
    const fieldName = cleanText(body.fieldName, 32);
    const oldValue = cleanText(body.oldValue, 300);
    let newValue = cleanText(body.newValue, 300);
    const nickname = cleanNickname(body.nickname);
    const note = cleanText(body.note, 240);

    if (!VALID_KINDS.has(kind)) {
      return jsonResp({ ok: false, error: '不支持的提交类型' }, 400);
    }
    const allowed = ALLOWED_FIELDS[category];
    if (!allowed || !allowed.includes(fieldName)) {
      return jsonResp({ ok: false, error: '该字段暂未开放共建修改' }, 400);
    }
    if (!targetKey || !newValue) {
      return jsonResp({ ok: false, error: '请填写完整的补充内容' }, 400);
    }
    if (NUMERIC_FIELDS.has(fieldName)) {
      const cleanedNum = newValue.replace(/碎钱|点|体力|\s+/g, '');
      if (!/^\d+(\.\d+)?$/.test(cleanedNum)) {
        return jsonResp({ ok: false, error: `「${fieldName}」请填写纯数字（如 1200）` }, 400);
      }
      newValue = cleanedNum;
    }
    if (newValue === oldValue && kind === 'item_field') {
      return jsonResp({ ok: false, error: '提交的新数值与现有记录相同，无需重复提交' }, 400);
    }

    // Turnstile 无感验证（当配置了 TURNSTILE_SECRET 时启用）
    if (env.turnstileSecret) {
      const token = cleanText(body.turnstileToken, 2048);
      if (!token) return jsonResp({ ok: false, error: '请完成人机安全验证后再提交' }, 403);
      const form = new URLSearchParams();
      form.set('secret', env.turnstileSecret);
      form.set('response', token);
      form.set('remoteip', getClientIp(req, fallbackIp));
      const vr = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        body: form,
      });
      const vj = (await vr.json()) as { success?: boolean };
      if (!vj.success) return jsonResp({ ok: false, error: '人机验证未通过，请刷新重试' }, 403);
    }

    const ipHash = await hashIp(getClientIp(req, fallbackIp), env.ipSalt || 'glade-index-v1');
    const nowIso = new Date().toISOString();
    const tenMinsAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();

    // 单 IP 速率保护：10 分钟最多 18 条
    const rateRow = await env.db.first<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM contrib_submissions WHERE ip_hash = ? AND created_at >= ?`,
      [ipHash, tenMinsAgo]
    );
    if ((Number(rateRow?.cnt) || 0) >= 18) {
      return jsonResp({ ok: false, error: '提交太频繁啦，请稍歇片刻再继续投递手账' }, 429);
    }

    // 防止同设备重复投递完全一致的待审条目
    const dupRow = await env.db.first<{ id: number; points: number }>(
      `SELECT id, points FROM contrib_submissions
       WHERE ip_hash = ? AND kind = ? AND category = ? AND target_key = ? AND field_name = ? AND new_value = ? AND status = 'pending'
       LIMIT 1`,
      [ipHash, kind, category, targetKey, fieldName, newValue]
    );
    if (dupRow) {
      return jsonResp({
        ok: true,
        duplicated: true,
        id: dupRow.id,
        points: dupRow.points,
        message: '该条记录已在待审队列中，审核通过后将自动点亮署名',
      });
    }

    const isMissingFill = (!oldValue || oldValue === '—' || kind !== 'item_field') ? 1 : 0;
    const points = isMissingFill ? 20 : 10;

    await env.db.run(
      `INSERT INTO contrib_submissions
       (kind, category, target_key, target_title, field_name, old_value, new_value, is_missing_fill, nickname, note, ip_hash, status, points, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
      [kind, category, targetKey, targetTitle, fieldName, oldValue, newValue, isMissingFill, nickname, note, ipHash, points, nowIso]
    );

    const inserted = await env.db.first<{ id: number }>(
      `SELECT id FROM contrib_submissions WHERE ip_hash = ? AND created_at = ? ORDER BY id DESC LIMIT 1`,
      [ipHash, nowIso]
    );

    // 可选 Webhook 通知站长（兼容飞书 / 企业微信 / Bark / 通用 JSON）
    if (env.notifyWebhookUrl) {
      const msgText = `【谷地档案共建】@${nickname} 提交了 [${targetTitle}] 的「${fieldName}」→ ${newValue}${note ? `（备注：${note}）` : ''}`;
      fetch(env.notifyWebhookUrl, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          msg_type: 'text',
          msgtype: 'text',
          content: { text: msgText },
          text: { content: msgText },
          title: '谷地档案新共建待审',
          body: msgText,
        }),
      }).catch(() => {});
    }

    return jsonResp({
      ok: true,
      id: inserted?.id || 0,
      points,
      isMissingFill: Boolean(isMissingFill),
      message: isMissingFill
        ? `投递成功！填补空白档案可获双倍 +${points} 星辉，审核通过后即刻点亮署名`
        : `投递成功！审核通过后将获得 +${points} 星辉并计入博物协力榜`,
    });
  }

  // 3. 站长审核台列表（自动按同词条同数值做多人交叉印证聚合置顶）
  if (req.method === 'GET' && subPath === 'admin/list') {
    if (!checkAdminAuth(req, env.adminToken)) {
      return jsonResp({ ok: false, error: '审核口令无效或未授权' }, 401);
    }

    const pendingRows = await env.db.all<SubmissionRow>(
      `SELECT * FROM contrib_submissions WHERE status = 'pending' ORDER BY created_at DESC LIMIT 300`
    );

    // 按 (kind, category, target_key, field_name, new_value) 聚合交叉印证簇
    const clusterMap = new Map<string, {
      clusterKey: string;
      kind: string;
      category: string;
      targetKey: string;
      targetTitle: string;
      fieldName: string;
      oldValue: string;
      newValue: string;
      isMissingFill: boolean;
      points: number;
      ids: number[];
      nicknames: string[];
      notes: string[];
      ipSet: Set<string>;
      latestAt: string;
    }>();

    for (const r of pendingRows) {
      const ck = `${r.kind}|${r.category}|${r.target_key}|${r.field_name}|${r.new_value}`;
      let cl = clusterMap.get(ck);
      if (!cl) {
        cl = {
          clusterKey: ck,
          kind: r.kind,
          category: r.category,
          targetKey: r.target_key,
          targetTitle: r.target_title,
          fieldName: r.field_name,
          oldValue: r.old_value,
          newValue: r.new_value,
          isMissingFill: Boolean(r.is_missing_fill),
          points: r.points,
          ids: [],
          nicknames: [],
          notes: [],
          ipSet: new Set(),
          latestAt: r.created_at,
        };
        clusterMap.set(ck, cl);
      }
      cl.ids.push(r.id);
      if (!cl.nicknames.includes(r.nickname)) cl.nicknames.push(r.nickname);
      if (r.note && !cl.notes.includes(r.note)) cl.notes.push(`${r.nickname}：${r.note}`);
      cl.ipSet.add(r.ip_hash || String(r.id));
    }

    const clusters = [...clusterMap.values()]
      .map((c) => ({
        clusterKey: c.clusterKey,
        kind: c.kind,
        category: c.category,
        targetKey: c.targetKey,
        targetTitle: c.targetTitle,
        fieldName: c.fieldName,
        oldValue: c.oldValue,
        newValue: c.newValue,
        isMissingFill: c.isMissingFill,
        points: c.points,
        ids: c.ids,
        nicknames: c.nicknames,
        notes: c.notes,
        consensusCount: c.ipSet.size,
        latestAt: c.latestAt,
      }))
      .sort((a, b) => b.consensusCount - a.consensusCount || b.latestAt.localeCompare(a.latestAt));

    const historyRows = await env.db.all<SubmissionRow>(
      `SELECT * FROM contrib_submissions WHERE status IN ('approved', 'rejected', 'archived') ORDER BY COALESCE(reviewed_at, created_at) DESC, id DESC LIMIT 30`
    );

    const statsRow = await env.db.first<{
      pending_cnt: number;
      approved_cnt: number;
      archived_cnt: number;
      contributors_cnt: number;
    }>(
      `SELECT
         SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_cnt,
         SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved_cnt,
         SUM(CASE WHEN status = 'archived' THEN 1 ELSE 0 END) AS archived_cnt,
         COUNT(DISTINCT CASE WHEN status IN ('approved', 'archived') THEN nickname END) AS contributors_cnt
       FROM contrib_submissions`
    );

    return jsonResp({
      ok: true,
      clusters,
      history: historyRows,
      stats: {
        pending: Number(statsRow?.pending_cnt) || 0,
        approvedLive: Number(statsRow?.approved_cnt) || 0,
        archived: Number(statsRow?.archived_cnt) || 0,
        contributors: Number(statsRow?.contributors_cnt) || 0,
      },
    });
  }

  // 4. 站长一键 / 批量审核操作
  if (req.method === 'POST' && subPath === 'admin/review') {
    if (!checkAdminAuth(req, env.adminToken)) {
      return jsonResp({ ok: false, error: '审核口令无效或未授权' }, 401);
    }
    let body: { ids?: unknown; action?: unknown };
    try {
      body = (await req.json()) as { ids?: unknown; action?: unknown };
    } catch {
      return jsonResp({ ok: false, error: '请求格式错误' }, 400);
    }
    const action = body.action === 'approve' ? 'approved' : body.action === 'reject' ? 'rejected' : '';
    const ids = Array.isArray(body.ids)
      ? body.ids.map((x) => Number(x)).filter((n) => Number.isInteger(n) && n > 0).slice(0, 200)
      : [];
    if (!action || !ids.length) {
      return jsonResp({ ok: false, error: '请选择有效的审核条目与动作' }, 400);
    }

    const placeholders = ids.map(() => '?').join(',');
    const nowIso = new Date().toISOString();
    await env.db.run(
      `UPDATE contrib_submissions SET status = ?, reviewed_at = ? WHERE id IN (${placeholders})`,
      [action, nowIso, ...ids]
    );

    return jsonResp({ ok: true, updated: ids.length, status: action });
  }

  // 5. 站长导出当前线上已审补丁（供远程 D1 -> 本地 data/*.json 归档脚本拉取）
  if (req.method === 'GET' && subPath === 'admin/export') {
    if (!checkAdminAuth(req, env.adminToken)) {
      return jsonResp({ ok: false, error: '未授权' }, 401);
    }
    const rows = await env.db.all<SubmissionRow>(
      `SELECT * FROM contrib_submissions WHERE status = 'approved' ORDER BY id ASC`
    );
    return jsonResp({ ok: true, patches: rows });
  }

  if (req.method === 'POST' && subPath === 'admin/mark-archived') {
    if (!checkAdminAuth(req, env.adminToken)) {
      return jsonResp({ ok: false, error: '未授权' }, 401);
    }
    const body = (await req.json().catch(() => ({}))) as { ids?: unknown };
    const ids = Array.isArray(body.ids)
      ? body.ids.map((x) => Number(x)).filter((n) => Number.isInteger(n) && n > 0)
      : [];
    if (!ids.length) return jsonResp({ ok: true, archived: 0 });
    const placeholders = ids.map(() => '?').join(',');
    await env.db.run(
      `UPDATE contrib_submissions SET status = 'archived' WHERE id IN (${placeholders}) AND status = 'approved'`,
      ids
    );
    return jsonResp({ ok: true, archived: ids.length });
  }

  return jsonResp({ ok: false, error: 'Not Found' }, 404);
}
