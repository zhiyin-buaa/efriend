import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { COOKIE_NAME, cookieOptions, isAdminIdentity, signToken } from "@/lib/auth";
import { ERR, clientIp, fail, parseBody, rateLimit, handler } from "@/lib/api";
import { MAX_FAILED_ATTEMPTS, evaluateLock, lockUntilFromNow } from "@/lib/login-lock";

const schema = z.object({
  username: z.string().trim().min(1, "请输入用户名").max(40),
  password: z.string().min(1, "请输入密码").max(64),
});

/**
 * 登录
 * - 连续失败 5 次 → 锁定 15 分钟
 * - 锁定期间不校验密码，直接返回剩余时间
 * - 登录成功清零计数
 */
export const POST = handler(async (req: Request) => {
  if (!rateLimit(`login:${clientIp(req)}`, 10, 60_000)) {
    return fail("尝试次数过多，请 1 分钟后再试", 429);
  }
  const parsed = await parseBody(req, schema);
  if (!parsed.ok) return parsed.res;

  const { username, password } = parsed.data;
  const user = await prisma.user.findUnique({
    where: { username },
    select: {
      id: true,
      username: true,
      displayName: true,
      passwordHash: true,
      email: true,
      role: true,
      status: true,
      failedLoginCount: true,
      lockedUntil: true,
    },
  });

  // 统一错误文案，避免暴露用户名是否存在
  if (!user) {
    return NextResponse.json(
      {
        success: false,
        message: `用户名或密码不正确，还可尝试 ${MAX_FAILED_ATTEMPTS - 1} 次`,
        code: "INVALID_CREDENTIALS",
        remainingAttempts: MAX_FAILED_ATTEMPTS - 1,
      },
      { status: 401 }
    );
  }

  if (user.status === "BANNED") {
    return fail("该账号已被封禁，如有疑问请联系管理员", 403);
  }

  // 锁定中：不再校验密码
  const lock = evaluateLock(user.failedLoginCount, user.lockedUntil);
  if (lock.locked) {
    return NextResponse.json(
      {
        success: false,
        message: `登录失败次数过多，账号已锁定，请 ${Math.ceil(lock.remainingMs / 60000)} 分钟后再试`,
        code: "LOCKED",
        remainingMs: lock.remainingMs,
        lockedUntil: user.lockedUntil?.toISOString() ?? null,
      },
      { status: 429 }
    );
  }

  if (!(await bcrypt.compare(password, user.passwordHash))) {
    const nextCount = user.failedLoginCount + 1;

    if (nextCount >= MAX_FAILED_ATTEMPTS) {
      const lockedUntil = lockUntilFromNow();
      await prisma.user.update({
        where: { id: user.id },
        data: { failedLoginCount: nextCount, lockedUntil },
      });
      return NextResponse.json(
        {
          success: false,
          message: `密码连续错误 ${MAX_FAILED_ATTEMPTS} 次，账号已锁定 15 分钟`,
          code: "LOCKED",
          remainingMs: lockedUntil.getTime() - Date.now(),
          lockedUntil: lockedUntil.toISOString(),
        },
        { status: 429 }
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { failedLoginCount: nextCount, lockedUntil: null },
    });
    return NextResponse.json(
      {
        success: false,
        message: `用户名或密码不正确，还可尝试 ${MAX_FAILED_ATTEMPTS - nextCount} 次`,
        code: "INVALID_CREDENTIALS",
        remainingAttempts: MAX_FAILED_ATTEMPTS - nextCount,
      },
      { status: 401 }
    );
  }

  // 登录成功：清零失败计数
  if (user.failedLoginCount !== 0 || user.lockedUntil) {
    await prisma.user.update({
      where: { id: user.id },
      data: { failedLoginCount: 0, lockedUntil: null },
    });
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

/** GET /api/auth/login?username=xxx —— 查询账号锁定状态（登录页刷新后恢复倒计时用） */
export const GET = handler(async (req: Request) => {
  const username = (new URL(req.url).searchParams.get("username") ?? "").trim();
  if (!username) return fail("缺少 username 参数", 422);

  const user = await prisma.user.findUnique({
    where: { username },
    select: { failedLoginCount: true, lockedUntil: true },
  });
  // 不暴露账号是否存在：统一返回未锁定
  if (!user) {
    return NextResponse.json({
      success: true,
      data: { locked: false, remainingMs: 0, remainingAttempts: MAX_FAILED_ATTEMPTS },
    });
  }

  const lock = evaluateLock(user.failedLoginCount, user.lockedUntil);
  return NextResponse.json({
    success: true,
    data: {
      locked: lock.locked,
      remainingMs: lock.remainingMs,
      remainingAttempts: Math.max(0, MAX_FAILED_ATTEMPTS - lock.failedCount),
    },
  });
});

export const runtime = "nodejs";
