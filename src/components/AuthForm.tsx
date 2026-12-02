"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/components/api-client";
import { useAuth } from "@/components/AuthProvider";
import { toast } from "@/components/Toaster";
import { Minesweeper } from "@/components/Minesweeper";

const MAX_ATTEMPTS = 5;

type LoginResp = {
  user: { username: string };
};

type LockResp = {
  locked: boolean;
  remainingMs: number;
  remainingAttempts: number;
};

/**
 * 扩展 api() 的返回：需要读取 429 响应里的 remainingMs
 * （现有 api() 会丢弃额外字段，所以登录这里单独实现）
 */
async function postJson<T>(url: string, body: unknown) {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as
      | { success: true; data: T }
      | { success: false; message: string; code?: string; remainingMs?: number; remainingAttempts?: number }
      | null;
    return { status: res.status, json };
  } catch {
    return { status: 0, json: { success: false as const, message: "网络异常，请检查连接后重试" } };
  }
}

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const { refresh } = useAuth();
  const [form, setForm] = useState({ username: "", displayName: "", email: "", password: "", confirm: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isRegister = mode === "register";

  // ---- 登录锁定状态 ----
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(0);
  const [attemptsLeft, setAttemptsLeft] = useState(MAX_ATTEMPTS);

  // ---- 扫雷验证状态 ----
  const [verified, setVerified] = useState(false);
  const [verifying, setVerifying] = useState(false);

  // 倒计时
  useEffect(() => {
    if (!lockedUntil) return;
    const tick = () => {
      const left = lockedUntil - Date.now();
      if (left <= 0) {
        setLockedUntil(null);
        setRemaining(0);
        setAttemptsLeft(MAX_ATTEMPTS);
        setError("");
      } else {
        setRemaining(left);
      }
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [lockedUntil]);

  // 刷新页面后恢复锁定状态
  const syncLock = useCallback(async (username: string) => {
    if (!username) return;
    const res = await api<LockResp>(`/api/auth/login?username=${encodeURIComponent(username)}`);
    if (res.success && res.data.locked && res.data.remainingMs > 0) {
      setLockedUntil(Date.now() + res.data.remainingMs);
      setAttemptsLeft(res.data.remainingAttempts);
    }
  }, []);

  useEffect(() => {
    if (isRegister) return;
    const saved = typeof window !== "undefined" ? window.localStorage.getItem("rh_last_username") : null;
    if (saved) {
      setForm((f) => ({ ...f, username: saved }));
      syncLock(saved);
    }
  }, [isRegister, syncLock]);

  const locked = Boolean(lockedUntil && remaining > 0);

  async function onSolved(durationMs: number) {
    setVerifying(true);
    const res = await postJson<{ ok: boolean }>("/api/auth/captcha", { durationMs });
    setVerifying(false);
    if (res.json?.success) {
      setVerified(true);
      toast("安全验证通过", "success");
    } else {
      setError((res.json as { message?: string })?.message ?? "验证失败，请重新挑战");
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (locked) {
      setError("账号已被锁定，请稍后再试");
      return;
    }
    if (isRegister) {
      if (!verified) {
        setError("请先完成扫雷验证");
        return;
      }
      if (form.password !== form.confirm) {
        setError("两次输入的密码不一致");
        return;
      }
    }

    setLoading(true);
    const payload = isRegister
      ? { username: form.username, displayName: form.displayName, email: form.email, password: form.password }
      : { username: form.username, password: form.password };
    const res = await postJson<LoginResp>(isRegister ? "/api/auth/register" : "/api/auth/login", payload);
    setLoading(false);

    const json = res.json;
    if (!json) {
      setError("请求失败，请重试");
      return;
    }

    if (!json.success) {
      const body = json as { message: string; code?: string; remainingMs?: number; remainingAttempts?: number };
      // 账号锁定
      if (body.code === "LOCKED" && body.remainingMs) {
        setLockedUntil(Date.now() + body.remainingMs);
        setRemaining(body.remainingMs);
        setError(body.message);
        return;
      }
      // 密码错误，提示剩余次数
      if (typeof body.remainingAttempts === "number") {
        setAttemptsLeft(body.remainingAttempts);
      }
      if (isRegister && body.message.includes("安全验证")) {
        setVerified(false);
      }
      setError(body.message);
      return;
    }

    if (!isRegister) {
      window.localStorage.setItem("rh_last_username", form.username);
    }
    await refresh();
    toast(isRegister ? "注册成功，欢迎加入！" : "登录成功", "success");
    router.push(isRegister ? "/profile/edit" : "/me");
    router.refresh();
  }

  function formatRemain(ms: number) {
    const total = Math.ceil(ms / 1000);
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
  }

  return (
    <div className={`mx-auto ${isRegister ? "max-w-xl" : "max-w-md"}`}>
      <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/60">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-sky-400 text-2xl font-black text-white shadow-lg shadow-indigo-500/30">
            招
          </div>
          <h1 className="text-xl font-bold text-slate-900">{isRegister ? "创建账号" : "欢迎回来"}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {isRegister ? "完成安全验证后即可注册" : "登录后继续你的招募之旅"}
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <Field label={isRegister ? "用户名（用于个人主页 @链接）" : "用户名"}>
            <input
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              onBlur={() => !isRegister && syncLock(form.username.trim())}
              placeholder={isRegister ? "3-20 位字母、数字、下划线或中文" : "请输入用户名"}
              autoComplete="username"
              className={inputCls}
              required
            />
          </Field>

          {isRegister && (
            <>
              <Field label="昵称（展示在身份卡上）">
                <input
                  value={form.displayName}
                  onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                  placeholder="例如：林夏"
                  className={inputCls}
                  required
                />
              </Field>
              <Field label="邮箱（可选）">
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                  className={inputCls}
                />
              </Field>
            </>
          )}

          <Field label="密码">
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder={isRegister ? "至少 6 位" : "请输入密码"}
              autoComplete={isRegister ? "new-password" : "current-password"}
              className={inputCls}
              required
              disabled={locked}
            />
          </Field>

          {isRegister && (
            <Field label="确认密码">
              <input
                type="password"
                value={form.confirm}
                onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                placeholder="再次输入密码"
                autoComplete="new-password"
                className={inputCls}
                required
              />
            </Field>
          )}

          {/* 扫雷验证（仅注册） */}
          {isRegister && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">安全验证</span>
                {verified ? (
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                    ✅ 已通过
                  </span>
                ) : (
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-200">
                    未通过
                  </span>
                )}
              </div>
              {verified ? (
                <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                  验证已通过，请继续填写信息并提交注册。
                </p>
              ) : (
                <Minesweeper onSolved={onSolved} />
              )}
              {verifying && <p className="text-center text-xs text-slate-500">正在签发凭证…</p>}
            </div>
          )}

          {error && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">{error}</p>
          )}

          {locked && (
            <div className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 ring-1 ring-inset ring-amber-200">
              🔒 登录已锁定，请 {formatRemain(remaining)} 后再试
            </div>
          )}

          <button
            type="submit"
            disabled={loading || locked || (isRegister && !verified)}
            className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {locked
              ? `已锁定 ${formatRemain(remaining)}`
              : loading
                ? "处理中…"
                : isRegister
                  ? verified
                    ? "注册并登录"
                    : "请先完成扫雷验证"
                  : "登录"}
          </button>

          {!isRegister && !locked && attemptsLeft < MAX_ATTEMPTS && attemptsLeft > 0 && (
            <p className="text-center text-xs text-amber-600">还可尝试 {attemptsLeft} 次，超过 {MAX_ATTEMPTS} 次将锁定 15 分钟</p>
          )}
        </form>

        <div className="mt-5 flex flex-col items-center gap-2 text-sm text-slate-500">
          <p>
            {isRegister ? "已有账号？" : "还没有账号？"}{" "}
            <Link href={isRegister ? "/login" : "/register"} className="font-semibold text-indigo-600 hover:underline">
              {isRegister ? "去登录" : "免费注册"}
            </Link>
          </p>
          {!isRegister && (
            <p className="rounded-lg bg-slate-50 px-3 py-1.5 text-xs text-slate-500">
              忘记密码？请联系管理员重置。
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-slate-600">{label}</span>
      {children}
    </label>
  );
}
