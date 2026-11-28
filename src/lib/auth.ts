import { SignJWT, jwtVerify, type JWTPayload } from "jose";

const secretValue =
  process.env.JWT_SECRET ??
  // 本地未配置时使用开发密钥；生产环境务必设置 JWT_SECRET
  (process.env.NODE_ENV !== "production" ? "dev-only-insecure-secret-change-me-32chars" : "");
const secret = new TextEncoder().encode(secretValue);

export const COOKIE_NAME = "rh_token";
export const COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7 天

export type Role = "ADMIN" | "MEMBER";

export type SessionUser = {
  id: string;
  username: string;
  displayName: string;
  role: Role;
};

/**
 * 管理员判定（服务端唯一权威）
 * 1. 数据库 User.role = ADMIN
 * 2. 或用户名/邮箱命中环境变量 ADMIN_USERNAMES / ADMIN_EMAILS
 *
 * 环境变量方式便于在 Vercel 上直接授权，无需改库；
 * 注意：这里只做「授权」，登录时仍必须通过密码校验。
 */
export function adminUsernames(): string[] {
  return (process.env.ADMIN_USERNAMES ?? "")
    .split(/[,，\s]+/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(/[,，\s]+/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminIdentity(input: {
  username?: string | null;
  email?: string | null;
  role?: string | null;
}): boolean {
  if (input.role === "ADMIN") return true;
  const username = (input.username ?? "").toLowerCase();
  const email = (input.email ?? "").toLowerCase();
  if (username && adminUsernames().includes(username)) return true;
  if (email && adminEmails().includes(email)) return true;
  return false;
}

export async function signToken(user: SessionUser) {
  return new SignJWT({
    username: user.username,
    displayName: user.displayName,
    role: user.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${COOKIE_MAX_AGE}s`)
    .sign(secret);
}

export async function verifyToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    return payloadToUser(payload);
  } catch {
    return null;
  }
}

function payloadToUser(payload: JWTPayload): SessionUser | null {
  if (!payload.sub) return null;
  const username = String(payload.username ?? "");
  // 角色以「签发时的快照」为基础，再与环境变量实时合并：
  // 这样把某个用户名加进 ADMIN_USERNAMES 后无需重新登录即可生效
  const role: Role = payload.role === "ADMIN" || isAdminIdentity({ username }) ? "ADMIN" : "MEMBER";
  return {
    id: payload.sub,
    username,
    displayName: String(payload.displayName ?? ""),
    role,
  };
}

export function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  };
}
