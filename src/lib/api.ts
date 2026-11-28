/**
 * 统一响应格式：
 *   成功 { success: true, data }
 *   失败 { success: false, message }
 *
 * 防跨站说明：所有写操作接口要求 content-type: application/json，
 * 浏览器跨站简单请求无法携带该自定义头，因此可天然防御 CSRF。
 */
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

export function ok<T>(data: T, init?: number) {
  return NextResponse.json({ success: true, data }, { status: init ?? 200 });
}

export function fail(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ success: false, message, ...extra }, { status });
}

export const ERR = {
  UNAUTHORIZED: () => fail("请先登录后再操作", 401),
  FORBIDDEN: (msg = "没有权限执行该操作") => fail(msg, 403),
  NOT_FOUND: (msg = "内容不存在或已被删除") => fail(msg, 404),
  CONFLICT: (msg: string) => fail(msg, 409),
};

/** 简单的内存限流（单实例有效，Vercel 多实例下为近似保护） */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit = 10, windowMs = 60_000) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (b.count >= limit) return false;
  b.count += 1;
  return true;
}

export function clientIp(req: Request) {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "unknown"
  );
}

/** 统一解析 JSON body 并对 zod 错误做友好提示 */export async function parseBody<T>(req: Request, schema: { safeParse: (v: unknown) => { success: boolean; data?: T; error?: { issues: { message: string }[] } } }) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return { ok: false as const, res: fail("请求体不是合法的 JSON") };
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error?.issues?.[0]?.message ?? "参数不合法";
    return { ok: false as const, res: fail(first, 422) };
  }
  return { ok: true as const, data: parsed.data as T };
}

/** 包裹 Route Handler：把数据库/运行时异常转换成友好错误，避免直接暴露堆栈 */
export function handler<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError) {
        if (err.code === "P2002") return ERR.CONFLICT("数据已存在，请勿重复提交");
        if (err.code === "P2025") return ERR.NOT_FOUND();
      }
      if (err instanceof Prisma.PrismaClientInitializationError) {
        return fail("数据库连接失败，请检查 DATABASE_URL 配置", 503);
      }
      console.error("[api]", err);
      return fail("服务器开小差了，请稍后再试", 500);
    }
  };
}
