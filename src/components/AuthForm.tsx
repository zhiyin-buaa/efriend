"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/components/api-client";
import { useAuth } from "@/components/AuthProvider";
import { toast } from "@/components/Toaster";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const { refresh } = useAuth();
  const [form, setForm] = useState({ username: "", displayName: "", email: "", password: "", confirm: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isRegister = mode === "register";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (isRegister && form.password !== form.confirm) {
      setError("两次输入的密码不一致");
      return;
    }
    setLoading(true);
    const res = await api<{ user: { username: string } }>(isRegister ? "/api/auth/register" : "/api/auth/login", {
      method: "POST",
      body: JSON.stringify(
        isRegister
          ? { username: form.username, displayName: form.displayName, email: form.email, password: form.password }
          : { username: form.username, password: form.password }
      ),
    });
    setLoading(false);
    if (!res.success) {
      setError(res.message);
      return;
    }
    await refresh();
    toast(isRegister ? "注册成功，欢迎加入！" : "登录成功", "success");
    router.push(isRegister ? "/profile/edit" : "/me");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-md">
      <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/60">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-sky-400 text-2xl font-black text-white shadow-lg shadow-indigo-500/30">
            招
          </div>
          <h1 className="text-xl font-bold text-slate-900">{isRegister ? "创建账号" : "欢迎回来"}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {isRegister ? "注册后即可发布招募、报名和编辑身份卡" : "登录后继续你的招募之旅"}
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <Field label={isRegister ? "用户名（用于个人主页 @链接）" : "用户名"}>
            <input
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              placeholder={isRegister ? "3-20 位字母、数字、下划线或中文" : "请输入用户名或昵称"}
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
              <Field label="邮箱（可选，用于找回）">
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

          {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-105 disabled:opacity-60"
          >
            {loading ? "处理中…" : isRegister ? "注册并登录" : "登录"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-500">
          {isRegister ? "已有账号？" : "还没有账号？"}{" "}
          <Link href={isRegister ? "/login" : "/register"} className="font-semibold text-indigo-600 hover:underline">
            {isRegister ? "去登录" : "免费注册"}
          </Link>
        </p>
      </div>

      {!isRegister && (
        <div className="mt-4 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4 text-center text-xs text-indigo-700">
          <p className="font-semibold">演示账号（需先运行种子数据 pnpm db:seed）</p>
          <p className="mt-1">linxia / zhouyu / chenmo / suqi / anran，密码均为 demo1234</p>
        </div>
      )}
    </div>
  );
}

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-slate-600">{label}</span>
      {children}
    </label>
  );
}
