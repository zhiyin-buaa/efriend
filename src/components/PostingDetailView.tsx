"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/components/api-client";
import { useAuth } from "@/components/AuthProvider";
import { Avatar } from "@/components/Avatar";
import { Badge, CategoryBadge } from "@/components/Badge";
import { Markdown } from "@/components/MarkdownEditor";
import { toast } from "@/components/Toaster";
import type { PostingDetail } from "@/lib/server/posting-detail";
import { STATUS_LABEL, daysLeft, formatDate, parseList, timeAgo } from "@/lib/shared";

export function PostingDetailView({ initial }: { initial: PostingDetail }) {
  const { user } = useAuth();
  const router = useRouter();
  const [posting, setPosting] = useState<PostingDetail>(initial);
  const [applyOpen, setApplyOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [shareProfile, setShareProfile] = useState(true);
  const [busy, setBusy] = useState(false);

  const left = daysLeft(posting.deadline);
  const expired = left !== null && left < 0;
  const closed = posting.status !== "OPEN" || expired;
  const full = posting.acceptedCount >= posting.slots;
  const my = posting.myApplication;
  const canApply = !!user && !posting.isOwner && !closed && !full && (!my || my.status === "REJECTED" || my.status === "WITHDRAWN");

  async function refresh() {
    const res = await api<PostingDetail>(`/api/postings/${posting.id}`);
    if (res.success) setPosting(res.data);
  }

  async function doApply() {
    if (message.trim().length < 5) {
      toast("报名留言至少 5 个字", "error");
      return;
    }
    setBusy(true);
    const res = await api(`/api/postings/${posting.id}/apply`, {
      method: "POST",
      body: JSON.stringify({ message, shareProfile }),
    });
    setBusy(false);
    if (!res.success) return toast(res.message, "error");
    toast("报名成功，等待发布者审核", "success");
    setApplyOpen(false);
    setMessage("");
    await refresh();
  }

  async function withdraw() {
    setBusy(true);
    const res = await api(`/api/postings/${posting.id}/apply`, { method: "DELETE" });
    setBusy(false);
    if (!res.success) return toast(res.message, "error");
    toast("已撤回报名", "success");
    await refresh();
  }

  async function review(applicationId: string, status: "ACCEPTED" | "REJECTED") {
    setBusy(true);
    const res = await api(`/api/applications/${applicationId}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    setBusy(false);
    if (!res.success) return toast(res.message, "error");
    toast(status === "ACCEPTED" ? "已通过该报名，可点击其身份卡查看联系方式" : "已拒绝该报名", "success");
    await refresh();
  }

  async function toggleStatus() {
    setBusy(true);
    const res = await api(`/api/postings/${posting.id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: posting.status === "OPEN" ? "CLOSED" : "OPEN" }),
    });
    setBusy(false);
    if (!res.success) return toast(res.message, "error");
    toast(posting.status === "OPEN" ? "已关闭报名" : "已重新开放报名", "success");
    await refresh();
  }

  async function remove() {
    if (!window.confirm("确定删除这条招募吗？该操作不可恢复。")) return;
    setBusy(true);
    const res = await api(`/api/postings/${posting.id}`, { method: "DELETE" });
    setBusy(false);
    if (!res.success) return toast(res.message, "error");
    toast("已删除", "success");
    router.push("/me");
    router.refresh();
  }

  const pendingList = posting.applications?.filter((a) => a.status === "PENDING") ?? [];
  const reviewedList = posting.applications?.filter((a) => a.status !== "PENDING") ?? [];

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      {/* 主内容 */}
      <div className="space-y-5">
        <Link href="/" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-indigo-600">
          ← 返回招募广场
        </Link>

        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <CategoryBadge category={posting.category} />
            <Badge tone={posting.mode === "线上" ? "sky" : posting.mode === "线下" ? "amber" : "violet"}>
              {posting.mode}
            </Badge>
            {closed && <Badge tone="slate">{posting.status === "CLOSED" ? "已关闭报名" : "已截止"}</Badge>}
            <span className="ml-auto text-xs text-slate-400">
              {timeAgo(posting.createdAt)} · {posting.views} 次浏览
            </span>
          </div>

          <h1 className="mt-3 text-2xl font-black leading-9 text-slate-900 sm:text-3xl">{posting.title}</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">{posting.summary}</p>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="招募人数" value={`${posting.acceptedCount}/${posting.slots}`} />
            <Stat label="报名人数" value={String(posting.applicationCount)} />
            <Stat label="截止日期" value={formatDate(posting.deadline)} />
            <Stat label="地点" value={posting.location || "—"} />
          </div>

          <div className="mt-6 border-t border-slate-100 pt-5">
            <Markdown text={posting.content} />
          </div>

          {parseList(posting.tags).length > 0 && (
            <div className="mt-5 flex flex-wrap gap-1.5 border-t border-slate-100 pt-4">
              {parseList(posting.tags).map((t) => (
                <span key={t} className="rounded-md bg-slate-50 px-2 py-0.5 text-xs text-slate-500 ring-1 ring-inset ring-slate-200">
                  #{t}
                </span>
              ))}
            </div>
          )}

          {posting.isOwner && (
            <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
              <Link
                href={`/postings/${posting.id}/edit`}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                编辑招募
              </Link>
              <button
                type="button"
                disabled={busy}
                onClick={toggleStatus}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                {posting.status === "OPEN" ? "关闭报名" : "重新开放"}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={remove}
                className="rounded-lg border border-rose-200 px-3.5 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-50"
              >
                删除
              </button>
            </div>
          )}
        </article>

        {/* 发布者审核区 */}
        {posting.isOwner && posting.applications && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                报名审核 <span className="ml-1 text-sm font-normal text-slate-400">{posting.applications.length} 份</span>
              </h2>
              {pendingList.length > 0 && <Badge tone="amber">{pendingList.length} 份待处理</Badge>}
            </div>

            {posting.applications.length === 0 && (
              <div className="mt-4 rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-400">
                还没有人报名，把链接分享出去吧 🔗
              </div>
            )}

            <div className="mt-4 space-y-3">
              {[...pendingList, ...reviewedList].map((a) => (
                <div key={a.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-start gap-3">
                    <Avatar name={a.applicant.displayName} theme={a.applicant.cardTheme} size={40} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/u/${a.applicant.username}`}
                          className="text-sm font-semibold text-slate-900 hover:text-indigo-600"
                          title="查看身份卡"
                        >
                          {a.applicant.displayName}
                        </Link>
                        <span className="text-xs text-slate-400">@{a.applicant.username}</span>
                        <Badge tone={STATUS_LABEL[a.status]?.tone ?? "slate"}>{STATUS_LABEL[a.status]?.text ?? a.status}</Badge>
                        <span className="ml-auto text-xs text-slate-400">{timeAgo(a.createdAt)}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {a.applicant.headline || "未填写一句话介绍"}
                        {a.applicant.city ? ` · ${a.applicant.city}` : ""}
                      </p>
                      <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-sm leading-6 text-slate-700">{a.message}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <Link
                          href={`/u/${a.applicant.username}`}
                          className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                        >
                          查看身份卡
                        </Link>
                        {a.status === "PENDING" && (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => review(a.id, "ACCEPTED")}
                              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                            >
                              通过
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => review(a.id, "REJECTED")}
                              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                            >
                              拒绝
                            </button>
                          </>
                        )}
                        {a.status === "ACCEPTED" && a.applicant.skills && (
                          <span className="text-xs text-slate-400">技能：{a.applicant.skills}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* 侧边栏 */}
      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">发布者</p>
          <Link href={`/u/${posting.author.username}`} className="mt-3 flex items-center gap-3 group">
            <Avatar name={posting.author.displayName} theme={posting.author.profile?.cardTheme} size={46} />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900 group-hover:text-indigo-600">{posting.author.displayName}</p>
              <p className="truncate text-xs text-slate-500">{posting.author.profile?.headline || `@${posting.author.username}`}</p>
            </div>
          </Link>
          <Link
            href={`/u/${posting.author.username}`}
            className="mt-4 block rounded-xl border border-indigo-200 bg-indigo-50/60 py-2 text-center text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100"
          >
            打开身份卡
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">报名进度</p>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-sky-400 transition-all"
              style={{ width: `${Math.min(100, (posting.acceptedCount / Math.max(1, posting.slots)) * 100)}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-slate-500">
            已确认 <span className="font-semibold text-slate-800">{posting.acceptedCount}</span> / {posting.slots} 人
          </p>

          {posting.acceptedApplicants.length > 0 && (
            <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
              {posting.acceptedApplicants.map((a) => (
                <Link key={a.id} href={`/u/${a.username}`} className="flex items-center gap-2 rounded-lg px-1 py-1 hover:bg-slate-50">
                  <Avatar name={a.displayName} theme={a.cardTheme} size={26} />
                  <span className="truncate text-xs font-medium text-slate-700">{a.displayName}</span>
                  <span className="ml-auto text-[11px] text-emerald-600">已加入</span>
                </Link>
              ))}
            </div>
          )}

          <div className="mt-5 border-t border-slate-100 pt-4">
            {!user ? (
              <Link
                href={`/login?next=/postings/${posting.id}`}
                className="block w-full rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 py-2.5 text-center text-sm font-bold text-white shadow-md shadow-indigo-500/25"
              >
                登录后报名
              </Link>
            ) : posting.isOwner ? (
              <p className="text-center text-xs text-slate-400">这是你发布的招募</p>
            ) : my && !canApply ? (
              <div className="space-y-2 text-center">
                <Badge tone={STATUS_LABEL[my.status]?.tone}>{STATUS_LABEL[my.status]?.text}</Badge>
                <p className="text-xs text-slate-500">
                  {my.status === "PENDING" && "等待发布者审核，请耐心等候"}
                  {my.status === "ACCEPTED" && "恭喜！你已通过，双方可在身份卡中看到联系方式"}
                  {my.status === "WITHDRAWN" && "你已撤回报名"}
                  {my.status === "REJECTED" && "发布者未通过本次报名"}
                </p>
                {(my.status === "PENDING" || my.status === "REJECTED") && (
                  <button
                    type="button"
                    onClick={withdraw}
                    disabled={busy}
                    className="w-full rounded-xl border border-slate-200 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                  >
                    撤回报名
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setApplyOpen(true)}
                disabled={closed || full}
                className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-500/25 transition hover:brightness-105 disabled:cursor-not-allowed disabled:from-slate-300 disabled:to-slate-300"
              >
                {closed ? "报名已结束" : full ? "名额已满" : my ? "重新报名" : "立即报名"}
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* 报名弹层 */}
      {applyOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-4 backdrop-blur-sm sm:items-center" onClick={() => !busy && setApplyOpen(false)}>
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl fade-in" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">报名：{posting.title}</h3>
                <p className="mt-1 text-xs text-slate-500">介绍你的经验和想法，通过率会更高</p>
              </div>
              <button type="button" onClick={() => setApplyOpen(false)} className="text-slate-400 hover:text-slate-600" aria-label="关闭">
                ✕
              </button>
            </div>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={5}
              maxLength={500}
              placeholder="例如：我有 3 年 React 经验，做过类似的编辑器项目，每周可投入 10 小时…"
              className="mt-4 w-full resize-none rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
            />
            <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
              <span>{message.length}/500</span>
            </div>
            <label className="mt-3 flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={shareProfile} onChange={(e) => setShareProfile(e.target.checked)} className="h-4 w-4 rounded accent-indigo-600" />
              报名时向发布者展示完整身份卡（含联系方式）
            </label>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setApplyOpen(false)} className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">
                取消
              </button>
              <button
                type="button"
                onClick={doApply}
                disabled={busy}
                className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-bold text-white hover:bg-indigo-500 disabled:opacity-60"
              >
                {busy ? "提交中…" : "提交报名"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-3 py-2.5 ring-1 ring-inset ring-slate-100">
      <p className="text-[11px] text-slate-400">{label}</p>
      <p className="mt-0.5 truncate text-sm font-bold text-slate-800">{value}</p>
    </div>
  );
}
