"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/components/api-client";
import { useAuth } from "@/components/AuthProvider";
import { Avatar } from "@/components/Avatar";
import { Badge, CategoryBadge } from "@/components/Badge";
import { toast } from "@/components/Toaster";
import { STATUS_LABEL, formatDate, timeAgo } from "@/lib/shared";

type Dashboard = {
  stats: {
    postings: number;
    openPostings: number;
    totalApplicants: number;
    pendingReview: number;
    myApplications: number;
    accepted: number;
  };
  myPostings: {
    id: string;
    title: string;
    category: string;
    status: string;
    mode: string;
    slots: number;
    deadline: string | null;
    createdAt: string;
    applicantCount: number;
    acceptedCount: number;
  }[];
  myApplications: {
    id: string;
    status: string;
    message: string;
    createdAt: string;
    posting: {
      id: string;
      title: string;
      category: string;
      mode: string;
      status: string;
      deadline: string | null;
      author: { username: string; displayName: string };
      _count: { applications: number };
    };
  }[];
};

type Tab = "posted" | "applied";

export function Dashboard() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<Dashboard | null>(null);
  const [tab, setTab] = useState<Tab>("posted");
  const [filter, setFilter] = useState<"ALL" | "PENDING" | "ACCEPTED" | "REJECTED">("ALL");

  async function load() {
    const res = await api<Dashboard>("/api/me/dashboard");
    if (res.success) setData(res.data);
    else toast(res.message, "error");
  }

  useEffect(() => {
    if (!loading && !user) router.replace("/login?next=/me");
  }, [loading, user, router]);

  useEffect(() => {
    if (user) load();
  }, [user]);

  if (loading || !user || !data) {
    return (
      <div className="space-y-4">
        <div className="h-36 rounded-3xl skeleton" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 rounded-2xl skeleton" />
          ))}
        </div>
        <div className="h-64 rounded-2xl skeleton" />
      </div>
    );
  }

  const filteredApps = data.myApplications.filter((a) => filter === "ALL" || a.status === filter);

  return (
    <div className="space-y-6">
      {/* 头部 */}
      <section className="shine relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-900 p-6 text-white shadow-xl sm:p-8">
        <div className="relative flex flex-wrap items-center gap-4">
          <Avatar name={user.displayName} size={56} />
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold">你好，{user.displayName}</h1>
            <p className="mt-0.5 text-sm text-slate-300">@{user.username} · 在这里管理你的招募与报名</p>
          </div>
          <div className="flex gap-2">
            <Link href="/profile/edit" className="rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-sm font-medium backdrop-blur hover:bg-white/20">
              编辑身份卡
            </Link>
            <Link href="/postings/new" className="rounded-xl bg-white px-4 py-2 text-sm font-bold text-slate-900 hover:bg-slate-100">
              + 发布招募
            </Link>
          </div>
        </div>
      </section>

      {/* 统计 */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="我发布的招募" value={data.stats.postings} sub={`${data.stats.openPostings} 条开放中`} tone="indigo" />
        <StatCard label="收到的报名" value={data.stats.totalApplicants} sub={`${data.stats.pendingReview} 份待审核`} tone="amber" />
        <StatCard label="我的报名" value={data.stats.myApplications} sub="不含已撤回" tone="sky" />
        <StatCard label="已被通过" value={data.stats.accepted} sub="恭喜！继续加油" tone="green" />
      </section>

      {/* Tab */}
      <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
        <TabBtn active={tab === "posted"} onClick={() => setTab("posted")}>
          我发布的 <span className="ml-1 text-xs opacity-70">{data.myPostings.length}</span>
        </TabBtn>
        <TabBtn active={tab === "applied"} onClick={() => setTab("applied")}>
          我的报名 <span className="ml-1 text-xs opacity-70">{data.myApplications.length}</span>
        </TabBtn>
      </div>

      {tab === "posted" && (
        <section className="space-y-3">
          {data.myPostings.length === 0 && <Empty text="你还没有发布招募" cta={{ href: "/postings/new", label: "发布第一条招募" }} />}
          {data.myPostings.map((p) => (
            <div key={p.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex flex-wrap items-center gap-2">
                <CategoryBadge category={p.category} />
                <Badge tone={p.status === "OPEN" ? "green" : "slate"}>{p.status === "OPEN" ? "报名中" : "已关闭"}</Badge>
                {p.deadline && <span className="text-xs text-slate-400">截止 {formatDate(p.deadline)}</span>}
                <span className="ml-auto text-xs text-slate-400">{timeAgo(p.createdAt)}</span>
              </div>
              <Link href={`/postings/${p.id}`} className="mt-2 block text-base font-bold text-slate-900 hover:text-indigo-600">
                {p.title}
              </Link>
              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                <span>👥 {p.applicantCount} 人报名</span>
                <span>✅ 已通过 {p.acceptedCount}/{p.slots}</span>
                <span>📍 {p.mode}</span>
                <div className="ml-auto flex gap-2">
                  <Link href={`/postings/${p.id}`} className="rounded-lg bg-indigo-50 px-3 py-1.5 font-semibold text-indigo-700 hover:bg-indigo-100">
                    查看/审核
                  </Link>
                  <Link href={`/postings/${p.id}/edit`} className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-600 hover:bg-slate-50">
                    编辑
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </section>
      )}

      {tab === "applied" && (
        <section className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["ALL", "全部"],
                ["PENDING", "待审核"],
                ["ACCEPTED", "已通过"],
                ["REJECTED", "未通过"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilter(k)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  filter === k ? "bg-indigo-600 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {filteredApps.length === 0 && <Empty text="暂无报名记录" cta={{ href: "/", label: "去招募广场看看" }} />}

          {filteredApps.map((a) => (
            <div key={a.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex flex-wrap items-center gap-2">
                <CategoryBadge category={a.posting.category} />
                <Badge tone={STATUS_LABEL[a.status]?.tone}>{STATUS_LABEL[a.status]?.text ?? a.status}</Badge>
                <span className="text-xs text-slate-400">
                  发布者：{a.posting.author.displayName} · 共 {a.posting._count.applications} 人报名
                </span>
                <span className="ml-auto text-xs text-slate-400">{timeAgo(a.createdAt)}</span>
              </div>
              <Link href={`/postings/${a.posting.id}`} className="mt-2 block text-base font-bold text-slate-900 hover:text-indigo-600">
                {a.posting.title}
              </Link>
              <p className="mt-1 line-clamp-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">{a.message}</p>
              <div className="mt-3 flex items-center gap-2">
                <Link href={`/postings/${a.posting.id}`} className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200">
                  查看详情
                </Link>
                {a.status === "ACCEPTED" && (
                  <Link href={`/u/${a.posting.author.username}`} className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100">
                    查看发布者身份卡
                  </Link>
                )}
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

function TabBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition ${
        active ? "bg-indigo-600 text-white shadow" : "text-slate-600 hover:bg-slate-50"
      }`}
    >
      {children}
    </button>
  );
}

const TONE: Record<string, string> = {
  indigo: "from-indigo-500 to-indigo-400",
  amber: "from-amber-500 to-amber-400",
  sky: "from-sky-500 to-sky-400",
  green: "from-emerald-500 to-emerald-400",
};

function StatCard({ label, value, sub, tone }: { label: string; value: number; sub: string; tone: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-1 bg-gradient-to-r bg-clip-text text-2xl font-black text-transparent ${TONE[tone]}`}>{value}</p>
      <p className="mt-0.5 text-[11px] text-slate-400">{sub}</p>
    </div>
  );
}

function Empty({ text, cta }: { text: string; cta?: { href: string; label: string } }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 py-12 text-center">
      <p className="text-sm text-slate-500">{text}</p>
      {cta && (
        <Link href={cta.href} className="mt-3 inline-block rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500">
          {cta.label}
        </Link>
      )}
    </div>
  );
}
