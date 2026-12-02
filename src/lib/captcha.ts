import { SignJWT, jwtVerify } from "jose";

const secretValue =
  process.env.JWT_SECRET ??
  (process.env.NODE_ENV !== "production" ? "dev-only-insecure-secret-change-me-32chars" : "");
const secret = new TextEncoder().encode(secretValue);

/** 注册用的扫雷通关凭证有效期（分钟） */
const CAPTCHA_TTL_MIN = 15;
export const CAPTCHA_COOKIE = "rh_captcha";

/**
 * 扫雷通关后签发一次性凭证，注册接口校验它，防止绕过前端直接调注册接口。
 * 凭证里记录通关用时，便于排查异常（例如 0.2 秒通关的机器行为）。
 */
export async function issueCaptchaToken(durationMs: number) {
  return new SignJWT({ kind: "captcha", durationMs })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${CAPTCHA_TTL_MIN}m`)
    .sign(secret);
}

export async function verifyCaptchaToken(token: string | undefined | null): Promise<boolean> {
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload.kind === "captcha";
  } catch {
    return false;
  }
}

export const CAPTCHA_TTL_MINUTES = CAPTCHA_TTL_MIN;
