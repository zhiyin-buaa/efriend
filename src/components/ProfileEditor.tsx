"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/components/api-client";
import { useAuth } from "@/components/AuthProvider";
import { ProfileCard } from "@/components/ProfileCard";
import { toast } from "@/components/Toaster";
import { CARD_THEMES } from "@/lib/shared";

type Form = {
  displayName: string;
  email: string;
  headline: string;
  bio: string;
  city: string;
  timezone: string;
  skills: string;
  tags: string;
  availability: string;
  contacts: string;
  cardTheme: string;
  isPublic: boolean;
};

const DEFAULT_FORM: Form = {
  displayName: "",
  email: "",
  headline: "",
  bio: "",
  city: "",
  timezone: "Asia/Shanghai UTC+8",
  skills: "",
  tags: "",
  availability: "",
  contacts: "",
  cardTheme: "indigo",
  isPublic: true,
};

export function ProfileEditor() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState<Form>(DEFAULT_FORM);
  const [fetching, setFetching] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [savedAt, setSavedAt] = useState<string>("");

  useEffect(() => {
    if (!loading && !user) router.replace("/login?next=/profile/edit");
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    api<{
      displayName: string;
      email: string | null;
      profile: (Omit<Form, "displayName" | "email"> & { isPublic: boolean }) | null;
    }>("/api/profile").then((res) => {
      if (res.success) {
        const p = res.data.profile;
        setForm({
          ...DEFAULT_FORM,
          displayName: res.data.displayName,
          email: res.data.email ?? "",
          ...(p
            ? {
                headline: p.headline,
                bio: p.bio,
                city: p.city,
                timezone: p.timezone,
                skills: p.skills,
                tags: p.tags,
                availability: p.availability,
                contacts: p.contacts,
                cardTheme: p.cardTheme,
                isPublic: p.isPublic,
              }
            : {}),
        });
      }
      setFetching(false);
    });
  }, [user]);

  function set<K extends keyof Form>(key: K, value: Form[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setDirty(true);
  }

  async function save() {
    if (!form.displayName.trim()) return toast("昵称不能为空", "error");
    setSaving(true);
    const res = await api("/api/profile", { method: "PUT", body: JSON.stringify(form) });
    setSaving(false);
    if (!res.success) return toast(res.message, "error");
    setDirty(false);
    setSavedAt(new Date().toLocaleTimeString("zh-CN"));
    toast("身份卡已保存", "success");
    router.refresh();
  }

  if (loading || fetching || !user) {
    return (
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="h-[36rem] rounded-3xl skeleton" />
        <div className="h-[30rem] rounded-3xl skeleton" />
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">编辑身份卡</h1>
            <p className="mt-1 text-sm text-slate-500">右侧实时预览，保存后其他人即可通过你的主页查看。</p>
          </div>
          <div className="flex items-center gap-3">
            {dirty ? (
              <span className="text-xs text-amber-600">有未保存的修改</span>
            ) : savedAt ? (
              <span className="text-xs text-emerald-600">已保存 {savedAt}</span>
            ) : null}
            <Link href={`/u/${user.username}`} className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              预览主页
            </Link>
            <button
              type="button"
              onClick={save}
              disabled={saving}
              className="rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 px-5 py-2 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 disabled:opacity-60"
            >
              {saving ? "保存中…" : "保存身份卡"}
            </button>
          </div>
        </div>

        <Panel title="基本信息">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="昵称">
              <input value={form.displayName} maxLength={20} onChange={(e) => set("displayName", e.target.value)} className={inputCls} />
            </Field>
            <Field label="邮箱（可选）">
              <input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="you@example.com" className={inputCls} />
            </Field>
          </div>
          <Field label="一句话介绍" hint={`${form.headline.length}/40`}>
            <input
              value={form.headline}
              maxLength={40}
              onChange={(e) => set("headline", e.target.value)}
              placeholder="例如：全栈工程师 · 开源爱好者"
              className={inputCls}
            />
          </Field>
          <Field label="自我介绍" hint={`${form.bio.length}/1000`}>
            <textarea
              value={form.bio}
              maxLength={1000}
              rows={5}
              onChange={(e) => set("bio", e.target.value)}
              placeholder="介绍你的经历、擅长的事情，以及正在寻找的机会…"
              className={`${inputCls} resize-y leading-7`}
            />
          </Field>
        </Panel>

        <Panel title="技能与标签">
          <Field label="技能" hint="用逗号分隔，最多 12 个">
            <input
              value={form.skills}
              maxLength={200}
              onChange={(e) => set("skills", e.target.value)}
              placeholder="React, TypeScript, 产品设计"
              className={inputCls}
            />
          </Field>
          <Field label="身份标签" hint="用逗号分隔，最多 12 个">
            <input
              value={form.tags}
              maxLength={200}
              onChange={(e) => set("tags", e.target.value)}
              placeholder="前端, 远程友好, 找合伙人"
              className={inputCls}
            />
          </Field>
        </Panel>

        <Panel title="合作信息">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="所在城市">
              <input value={form.city} maxLength={30} onChange={(e) => set("city", e.target.value)} placeholder="杭州" className={inputCls} />
            </Field>
            <Field label="可投入时间">
              <input
                value={form.availability}
                maxLength={60}
                onChange={(e) => set("availability", e.target.value)}
                placeholder="每周 10 小时 / 项目制"
                className={inputCls}
              />
            </Field>
          </div>
          <Field label="联系方式" hint="仅在报名通过后对招募方可见">
            <textarea
              value={form.contacts}
              maxLength={400}
              rows={3}
              onChange={(e) => set("contacts", e.target.value)}
              placeholder="微信：xxx；邮箱：xxx@example.com"
              className={`${inputCls} resize-y`}
            />
          </Field>
        </Panel>

        <Panel title="卡片外观">
          <Field label="主题色">
            <div className="flex flex-wrap gap-2">
              {CARD_THEMES.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => set("cardTheme", t.key)}
                  className={`rounded-xl border-2 px-3 py-1.5 text-xs font-medium transition ${
                    form.cardTheme === t.key ? "border-indigo-500 bg-indigo-50 text-indigo-700" : "border-transparent bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {t.name}
                </button>
              ))}
            </div>
          </Field>
          <label className="flex cursor-pointer items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
            <span>
              <span className="block text-sm font-semibold text-slate-800">公开我的身份卡</span>
              <span className="block text-xs text-slate-500">关闭后其他人无法查看，且无法报名招募</span>
            </span>
            <span className="relative inline-flex h-6 w-11 shrink-0 items-center">
              <input
                type="checkbox"
                className="peer sr-only"
                checked={form.isPublic}
                onChange={(e) => set("isPublic", e.target.checked)}
              />
              <span className="h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-indigo-500" />
              <span className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
            </span>
          </label>
        </Panel>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-slate-400">实时预览</p>
        <ProfileCard
          data={{
            username: user.username,
            displayName: form.displayName || user.displayName,
            profile: {
              ...form,
              contacts: form.contacts ? "报名通过后可见" : "",
              views: 0,
            },
          }}
        />
      </aside>
    </div>
  );
}

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100";

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-800">
        <span className="h-4 w-1 rounded-full bg-gradient-to-b from-indigo-500 to-sky-400" />
        {title}
      </h2>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-600">
        <span>{label}</span>
        {hint && <span className="font-normal text-slate-400">{hint}</span>}
      </span>
      {children}
    </label>
  );
}
