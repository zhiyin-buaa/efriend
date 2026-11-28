import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { COOKIE_NAME, cookieOptions, isAdminIdentity, signToken } from "@/lib/auth";
import { ERR, clientIp, fail, parseBody, rateLimit, handler } from "@/lib/api";

const schema = z.object({
  username: z.string().trim().min(1, "请输入用户名").max(40),
  password: z.string().min(1, "请输入密码").max(64),
});

export const POST = handler(async (req: Request) => {
  if (!rateLimit(`login:${clientIp(req)}`, 10, 60_000)) {
    return fail("尝试次数过多，请 1 分钟后再试", 429);
  }
  const parsed = await parseBody(req, schema);
  if (!parsed.ok) return parsed.res;

  const { username, password } = parsed.data;
  const user = await prisma.user.findUnique({
    where: { username },
    select: { id: true, username: true, displayName: true, passwordHash: true, email: true, role: true, status: true },
  });
  // 统一错误文案，避免暴露用户名是否存在
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return fail("用户名或密码不正确", 401);
  }
  if (user.status === "BANNED") {
    return fail("该账号已被封禁，如有疑问请联系管理员", 403);
  }

  const role = isAdminIdentity({ username: user.username, email: user.email, role: user.role }) ? "ADMIN" : "MEMBER";
  const token = await signToken({ id: user.id, username: user.username, displayName: user.displayName, role });
  const res = NextResponse.json({
    success: true,
    data: {
      user: { id: user.id, username: user.username, displayName: user.displayName, role },
      token,
    },
  });
  res.cookies.set(COOKIE_NAME, token, cookieOptions());
  return res;
});
