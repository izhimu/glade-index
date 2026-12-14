/**
 * Cloudflare Pages Functions 路由入口：/api/contrib/*
 * 自动绑定 Cloudflare D1 (`env.DB`) 与环境变量 (`ADMIN_TOKEN` 等)
 */
import { handleContribRequest, type SqlAdapter } from '../../_shared/contrib-core';

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<unknown>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

interface PagesEnv {
  DB: D1Database;
  ADMIN_TOKEN?: string;
  IP_SALT?: string;
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET?: string;
  NOTIFY_WEBHOOK_URL?: string;
}

function makeD1Adapter(d1: D1Database): SqlAdapter {
  return {
    async all<T>(sql: string, params: unknown[] = []): Promise<T[]> {
      const stmt = params.length ? d1.prepare(sql).bind(...params) : d1.prepare(sql);
      const res = await stmt.all<T>();
      return res.results || [];
    },
    async first<T>(sql: string, params: unknown[] = []): Promise<T | null> {
      const stmt = params.length ? d1.prepare(sql).bind(...params) : d1.prepare(sql);
      return (await stmt.first<T>()) ?? null;
    },
    async run(sql: string, params: unknown[] = []): Promise<void> {
      const stmt = params.length ? d1.prepare(sql).bind(...params) : d1.prepare(sql);
      await stmt.run();
    },
  };
}

export const onRequest = async (context: { request: Request; env: PagesEnv }): Promise<Response> => {
  if (!context.env.DB) {
    return new Response(
      JSON.stringify({ ok: false, error: '尚未绑定 Cloudflare D1 数据库 (DB)' }),
      { status: 503, headers: { 'content-type': 'application/json; charset=utf-8' } }
    );
  }
  return handleContribRequest(context.request, {
    db: makeD1Adapter(context.env.DB),
    adminToken: context.env.ADMIN_TOKEN || '',
    ipSalt: context.env.IP_SALT || 'glade-index-cf-v1',
    turnstileSiteKey: context.env.TURNSTILE_SITE_KEY || '',
    turnstileSecret: context.env.TURNSTILE_SECRET || '',
    notifyWebhookUrl: context.env.NOTIFY_WEBHOOK_URL || '',
  });
};
