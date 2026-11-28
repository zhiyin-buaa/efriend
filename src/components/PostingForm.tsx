"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/components/api-client";
import { useAuth } from "@/components/AuthProvider";
import { toast } from "@/components/Toaster";
import { MarkdownEditor } from "@/components/MarkdownEditor";
import { CATEGORIES, MODES } from "@/lib/shared";

export type PostingFormValue = {
  title: string;
  category: string;
  summary: string;
  content: string;
  tags: string;
  location: string;
  mode: string;
  slots: number;
  deadline: string;
};

const EMPTY: PostingFormValue = {
  title: "",
  category: CATEGORIES[0],
  summary: "",
  content: "",
  tags: "",
  location: "",
  mode: "线上",
  slots: 1,
  deadline: "",
};

export function PostingForm({ initial, postingId }: { initial?: Partial<PostingFormValue>; postingId?: string }) {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState<PostingFormValue>({ ...EMPTY, ...initial });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace(`/login?next=${encodeURIComponent(postingId ? `/postings/${postingId}/edit` : "/postings/new")}`);
    }
  }, [authLoading, user, router, postingId]);

  function set<K extends keyof PostingFormValue>(key: K, value: PostingFormValue[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (form.title.trim().length < 4) return setError("标题至少 4 个字");
    if (form.summary.trim().length < 10) return setError("一句话简介至少 10 个字");
    if (form.content.trim().length < 20) return setError("详细说明至少 20 个字");

    setSaving(true);
    const payload = { ...form, deadline: form.deadline ? new Date(form.deadline).toISOString() : null };
    const res = postingId
      ? await api<{ id: string }>(`/api/postings/${postingId}`, { method: "PATCH", body: JSON.stringify(payload) })
      : await api<{ id: string }>("/api/postings", { method: "POST", body: JSON.stringify(payload) });
    setSaving(false);
    if (!res.success) {
      setError(res.message);
      return;
    }
    toast(postingId ? "已保存修改" : "发布成功！", "success");
    router.push(`/postings/${postingId ?? res.data.id}`);
    router.refresh();
  }

  if (authLoading || !user) {
    return (
      <div className="mx-auto max-w-3xl space-y-3">
        <div className="h-10 w-1/3 rounded skeleton" />
        <div className="h-40 rounded-2xl skeleton" />
        <div className="h-64 rounded-2xl skeleton" />
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{postingId ? "编辑招募" : "发布招募"}</h1>
        <p className="mt-1 text-sm text-slate-500">信息越具体，越容易匹配到合适的伙伴：说清做什么、需要什么、投入多少。</p>
      </div>

      <Panel title="基本信息">
        <Field label="招募标题" required hint={`${form.title.length}/60`}>
          <input
            value={form.title}
            maxLength={60}
            onChange={(e) => set("title", e.target.value)}
            placeholder="例如：招募前端搭子，一起做本地优先的笔记工具"
            className={inputCls}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="分类" required>
            <select value={form.category} onChange={(e) => set("category", e.target.value)} className={inputCls}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
          <Field label="招募人数" required>
            <input
              type="number"
              min={1}
              max={999}
              value={form.slots}
              onChange={(e) => set("slots", Number(e.target.value) || 1)}
              className={inputCls}
            />
          </Field>
        </div>

        <Field label="一句话简介" required hint={`${form.summary.length}/120`}>
          <input
            value={form.summary}
            maxLength={120}
            onChange={(e) => set("summary", e.target.value)}
            placeholder="用一句话说清楚这个招募最核心的信息"
            className={inputCls}
          />
        </Field>
      </Panel>

      <Panel title="详细说明">
        <Field label="详细内容" required hint="支持 ## 标题、- 列表，右侧可实时预览">
          <MarkdownEditor
            value={form.content}
            onChange={(v) => set("content", v)}
            rows={12}
            placeholder={"## 我们在做什么\n\n## 需要你\n\n- 技能 1\n- 技能 2\n\n## 合作方式与时间投入"}
          />
        </Field>
      </Panel>

      <Panel title="补充信息">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="协作方式">
            <div className="flex gap-2">
              {MODES.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => set("mode", m)}
                  className={`flex-1 rounded-xl border px-3 py-2 text-sm font-medium transition ${
                    form.mode === m
                      ? "border-indigo-400 bg-indigo-50 text-indigo-700"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </Field>
          <Field label="地点">
            <input
              value={form.location}
              maxLength={40}
              onChange={(e) => set("location", e.target.value)}
              placeholder="例如：远程 / 杭州 / 成都（可远程）"
              className={inputCls}
            />
          </Field>
          <Field label="标签" hint="用逗号分隔，最多 5 个">
            <input
              value={form.tags}
              maxLength={100}
              onChange={(e) => set("tags", e.target.value)}
              placeholder="前端, TypeScript, 远程"
              className={inputCls}
            />
          </Field>
          <Field label="报名截止日期">
            <input
              type="date"
              value={form.deadline}
              onChange={(e) => set("deadline", e.target.value)}
              className={inputCls}
            />
          </Field>
        </div>
      </Panel>

      {error && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">{error}</p>}

      <div className="flex items-center justify-end gap-3">
        <Link href={postingId ? `/postings/${postingId}` : "/"} className="rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100">
          取消
        </Link>
        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-105 disabled:opacity-60"
        >
          {saving ? "提交中…" : postingId ? "保存修改" : "立即发布"}
        </button>
      </div>
    </form>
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

function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-600">
        <span>
          {label}
          {required && <span className="ml-0.5 text-rose-500">*</span>}
        </span>
        {hint && <span className="font-normal text-slate-400">{hint}</span>}
      </span>
      {children}
    </label>
  );
}
