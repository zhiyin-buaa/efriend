import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { COOKIE_NAME, cookieOptions, isAdminIdentity, signToken } from "@/lib/auth";
import { CAPTCHA_COOKIE, verifyCaptchaToken } from "@/lib/captcha";
import { ERR, clientIp, fail, ok, parseBody, rateLimit, handler } from "@/lib/api";

const schema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "用户名至少 3 个字符")
    .max(20, "用户名最多 20 个字符")
    .regex(/^[a-zA-Z0-9_\u4e00-\u9fa5]+$/, "用户名只能包含字母、数字、下划线或中文"),
  displayName: z.string().trim().min(1, "请填写昵称").max(20, "昵称最多 20 个字符"),
  email: z.string().trim().email("邮箱格式不正确").optional().or(z.literal("")),
  password: z.string().min(6, "密码至少 6 位").max(64, "密码最多 64 位"),
});

export const POST = handler(async (req: Request) => {
  if (!rateLimit(`register:${clientIp(req)}`, 8, 60_000)) {
    return fail("操作过于频繁，请稍后再试", 429);
  }

  // 注册必须通过扫雷验证：校验 HttpOnly Cookie 中的通关凭证，防止绕过前端直接调用接口
  const captchaToken = (await cookies()).get(CAPTCHA_COOKIE)?.value;
  if (!(await verifyCaptchaToken(captchaToken))) {
    return fail("请先完成安全验证（扫雷通关）后再注册", 403);
  }

  const parsed = await parseBody(req, schema);
  if (!parsed.ok) return parsed.res;
  const { username, displayName, password } = parsed.data;
  const email = parsed.data.email || null;

  const exists = await prisma.user.findFirst({
    where: { OR: [{ username }, ...(email ? [{ email }] : [])] },
    select: { username: true, email: true },
  });
  if (exists) {
    return exists.username === username ? ERR.CONFLICT("该用户名已被注册") : ERR.CONFLICT("该邮箱已被注册");
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      username,
      displayName,
      email,
      passwordHash,
      profile: {
        create: {
          headline: "刚加入的伙伴",
          bio: "还没有填写自我介绍，点击「编辑身份卡」开始介绍自己吧。",
        },
      },
    },
    select: { id: true, username: true, displayName: true },
  });

  // 注册时同样按「数据库 role + 环境变量」判定角色（例如先配置好 ADMIN_USERNAMES 再注册）
  const role = isAdminIdentity({ username: user.username, email, role: "MEMBER" }) ? "ADMIN" : "MEMBER";
  const token = await signToken({ id: user.id, username: user.username, displayName: user.displayName, role });
  const res = NextResponse.json(
    {
      success: true,
      data: {
        user: { id: user.id, username: user.username, displayName: user.displayName, role },
        token,
      },
    },
    { status: 201 }
  );
  res.cookies.set(COOKIE_NAME, token, cookieOptions());
  // 凭证用后即焚，防止同一张通关凭证重复注册
  res.cookies.set(CAPTCHA_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
});
