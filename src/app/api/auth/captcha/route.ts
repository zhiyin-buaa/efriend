import { NextResponse } from "next/server";
import { z } from "zod";
import { handler, parseBody } from "@/lib/api";
import { CAPTCHA_COOKIE, CAPTCHA_TTL_MINUTES, issueCaptchaToken } from "@/lib/captcha";

const schema = z.object({
  /** 通关用时（毫秒），用于服务端判断是否为异常速度的机器行为 */
  durationMs: z.coerce.number().int().min(0).max(24 * 3600 * 1000),
});

/** 最小通关时长：15×15/40 雷 人类最快也要十几秒，低于 3 秒基本可判定为脚本 */
const MIN_HUMAN_MS = 3000;

/** POST /api/auth/captcha —— 扫雷通关后签发注册凭证 */
export const POST = handler(async (req: Request) => {
  const parsed = await parseBody(req, schema);
  if (!parsed.ok) return parsed.res;

  if (parsed.data.durationMs < MIN_HUMAN_MS) {
    return NextResponse.json(
      { success: false, message: "通关用时异常，请重新挑战" },
      { status: 400 }
    );
  }

  const token = await issueCaptchaToken(parsed.data.durationMs);
  const res = NextResponse.json({
    success: true,
    data: { ok: true, ttlMinutes: CAPTCHA_TTL_MINUTES },
  });
  // 同时写入 HttpOnly Cookie，注册接口优先读它
  res.cookies.set(CAPTCHA_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CAPTCHA_TTL_MINUTES * 60,
  });
  return res;
});
