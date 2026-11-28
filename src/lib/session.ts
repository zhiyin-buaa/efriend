import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { COOKIE_NAME, verifyToken, type SessionUser } from "@/lib/auth";

/** 读取当前登录用户（服务端组件 / Route Handler 通用） */
export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

/**
 * Route Handler 认证：从 cookie 或 Authorization: Bearer 中获取用户
 * （Bearer 便于从 H5/小程序等其它前端调用，真正前后端分离）
 */
export async function requireUser(req: Request): Promise<SessionUser | null> {
  const auth = req.headers.get("authorization");
  if (auth?.startsWith("Bearer ")) {
    const u = await verifyToken(auth.slice(7));
    if (u) return u;
  }
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

/** 仅管理员：未登录返回 null，非管理员返回 null（由调用方区分 401 / 403） */
export async function requireAdmin(req: Request): Promise<SessionUser | null> {
  const user = await requireUser(req);
  if (!user || user.role !== "ADMIN") return null;
  // 再校验一次账号状态，防止被封禁的管理员继续操作
  const account = await prisma.user.findUnique({ where: { id: user.id }, select: { status: true } });
  if (!account || account.status !== "ACTIVE") return null;
  return user;
}

/** 账号是否被封禁（登录时使用） */
export async function isBanned(userId: string) {
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { status: true } });
  return u?.status === "BANNED";
}
