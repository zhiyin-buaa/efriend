"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/components/api-client";
import { Avatar } from "@/components/Avatar";
import { Badge } from "@/components/Badge";
import { toast } from "@/components/Toaster";
import { formatDate, timeAgo } from "@/lib/shared";

type Tab = "overview" | "postings" | "users";

type Stats = {
  users: number;
  bannedUsers: number;
  postings: number;
  openPostings: number;
  applications: number;
  pending: number;
  todayPostings: number;
  admin: { username: string; displayName: string };
};

type AdminPosting = {
  id: string;
  title: string;
  category: string;
  status: string;
  createdAt: string;
  deadline: string | null;
  author: { id: string; username: string; displayName: string; status: string };
  _count: { applications: number };
};

type AdminUser = {
  id: string;
  username: string;
  displayName: string;
  email: string | null;
  role: string;
  status: string;
  bannedReason: string;
  failedLoginCount: number;
  lockedUntil: string | null;
  isLocked: boolean;
  createdAt: string;
  isAdmin: boolean;
  isSelf: boolean;
  _count: { postings: number; applications: number };
};

export function AdminConsole() {
  const [tab, setTab] = useState<Tab>("overview");
  const [stats, setStats] = useState<Stats | null>(null);
  const [denied, setDenied] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<Stats>("/api/admin/stats").then((res) => {
      if (res.success) setStats(res.data);
      else setDenied(true);
    });
  }, []);

  if (denied) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-rose-50 text-2xl">🛡️</div>
        <h1 className="text-lg font-bold text-slate-900">需要管理员权限</h1>
        <p className="mt-1 text-sm text-slate-500">
          当前账号不是管理员。请在服务的环境变量
          <code className="mx-1 rounded bg-slate-100 px-1">ADMIN_USERNAMES</code>
          中加入你的用户名，或把数据库里的 role 改为 ADMIN。
        </p>
        <Link href="/" className="mt-5 inline-block rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">
          返回首页
        </Link>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="space-y-4">
        <div className="h-32 rounded-3xl skeleton" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 rounded-2xl skeleton" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="shine relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-800 p-6 text-white shadow-xl sm:p-8">
        <div className="relative flex flex-wrap items-center gap-4">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white/15 text-xl ring-1 ring-inset ring-white/25">🛡️</div>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold">管理中心</h1>
            <p className="mt-0.5 text-sm text-slate-300">
              当前管理员：{stats.admin.displayName}（@{stats.admin.username}）
            </p>
          </div>
          <Badge tone="amber">最小权限 · 仅限内容与账号治理</Badge>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="注册用户" value={stats.users} sub={`${stats.bannedUsers} 个已封禁`} />
        <StatCard label="招募总数" value={stats.postings} sub={`${stats.openPostings} 条报名中`} />
        <StatCard label="报名总数" value={stats.applications} sub={`${stats.pending} 份待审核`} />
        <StatCard label="今日新发布" value={stats.todayPostings} sub="最近 24 小时" />
      </section>

      <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
        <TabBtn active={tab === "overview"} onClick={() => setTab("overview")}>
          功能说明
        </TabBtn>
        <TabBtn active={tab === "postings"} onClick={() => setTab("postings")}>
          招募管理
        </TabBtn>
        <TabBtn active={tab === "users"} onClick={() => setTab("users")}>
          用户管理
        </TabBtn>
      </div>

      {tab === "overview" && <Overview />}
      {tab === "postings" && <PostingsPanel busy={busy} setBusy={setBusy} />}
      {tab === "users" && <UsersPanel busy={busy} setBusy={setBusy} />}
    </div>
  );
}

function Overview() {
  return (
    <section className="grid gap-4 sm:grid-cols-2">
      {[
        {
          icon: "👁️",
          title: "全站查看",
          desc: "查看任意用户发布的招募与报名情况，用于处理举报与争议。",
        },
        {
          icon: "🗑️",
          title: "下架 / 恢复招募",
          desc: "对违规招募执行「关闭报名」，可随时恢复；也可强制删除。",
        },
        {
          icon: "🚫",
          title: "封禁 / 解封用户",
          desc: "封禁后无法登录、发布与报名，其招募对外隐藏；管理员账号受保护不可被封禁。",
        },
        {
          icon: "🔑",
          title: "重置用户密码",
          desc: "系统只存加密后的密码，无法查看原文；可在此为用户设置新密码并解除登录锁定。其他管理员的密码不可被他人重置。",
        },
        {
          icon: "📋",
          title: "用户列表",
          desc: "查看全部用户的信息、发布数、报名数与当前状态。",
        },
      ].map((c) => (
        <div key={c.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="text-2xl">{c.icon}</div>
          <p className="mt-2 text-sm font-bold text-slate-900">{c.title}</p>
          <p className="mt-1 text-sm leading-6 text-slate-500">{c.desc}</p>
        </div>
      ))}
    </section>
  );
}

function PostingsPanel({ busy, setBusy }: { busy: boolean; setBusy: (v: boolean) => void }) {
  const [q, setQ] = useState("");
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState<"ALL" | "OPEN" | "CLOSED">("ALL");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ items: AdminPosting[]; total: number; totalPages: number } | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const p = new URLSearchParams({ page: String(page), pageSize: "10", status });
    if (keyword) p.set("q", keyword);
    const res = await api<{ items: AdminPosting[]; total: number; totalPages: number }>(`/api/admin/postings?${p}`);
    if (res.success) setData(res.data);
    else toast(res.message, "error");
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, status, keyword]);

  async function toggle(p: AdminPosting) {
    setBusy(true);
    const res = await api(`/api/admin/postings/${p.id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: p.status === "OPEN" ? "CLOSED" : "OPEN" }),
    });
    setBusy(false);
    if (!res.success) return toast(res.message, "error");
    toast(p.status === "OPEN" ? "已下架该招募" : "已恢复该招募", "success");
    load();
  }

  async function remove(p: AdminPosting) {
    if (!window.confirm(`确定永久删除招募「${p.title}」吗？该操作不可恢复。`)) return;
    setBusy(true);
    const res = await api(`/api/admin/postings/${p.id}`, { method: "DELETE" });
    setBusy(false);
    if (!res.success) return toast(res.message, "error");
    toast("已删除", "success");
    load();
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setKeyword(q.trim());
          }}
          className="flex flex-1 gap-2"
        >
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="搜索标题或个人主页用户名"
            className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
          />
          <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700">
            搜索
          </button>
        </form>
        <select
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value as typeof status);
          }}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
        >
          <option value="ALL">全部状态</option>
          <option value="OPEN">报名中</option>
          <option value="CLOSED">已下架</option>
        </select>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[42rem] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs text-slate-400">
              <th className="py-2 pr-3 font-medium">招募</th>
              <th className="py-2 pr-3 font-medium">发布者</th>
              <th className="py-2 pr-3 font-medium">报名</th>
              <th className="py-2 pr-3 font-medium">状态</th>
              <th className="py-2 font-medium">操作</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={5} className="py-10 text-center text-slate-400">
                  加载中…
                </td>
              </tr>
            )}
            {!loading &&
              data?.items.map((p) => (
                <tr key={p.id} className="border-b border-slate-100 align-top">
                  <td className="max-w-[16rem] py-3 pr-3">
                    <Link href={`/postings/${p.id}`} className="font-semibold text-slate-800 hover:text-indigo-600">
                      {p.title}
                    </Link>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {p.category} · {timeAgo(p.createdAt)}
                    </p>
                  </td>
                  <td className="py-3 pr-3">
                    <Link href={`/u/${p.author.username}`} className="text-slate-700 hover:text-indigo-600">
                      {p.author.displayName}
                    </Link>
                    {p.author.status === "BANNED" && (
                      <div className="mt-1">
                        <Badge tone="rose">已封禁</Badge>
                      </div>
                    )}
                  </td>
                  <td className="py-3 pr-3 text-slate-600">{p._count.applications}</td>
                  <td className="py-3 pr-3">
                    <Badge tone={p.status === "OPEN" ? "green" : "slate"}>{p.status === "OPEN" ? "报名中" : "已下架"}</Badge>
                  </td>
                  <td className="py-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => toggle(p)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                      >
                        {p.status === "OPEN" ? "下架" : "恢复"}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => remove(p)}
                        className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                      >
                        删除
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            {!loading && data?.items.length === 0 && (
              <tr>
                <td colSpan={5} className="py-10 text-center text-slate-400">
                  没有符合条件的招募
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {data && data.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
            className="rounded-lg bg-white px-3 py-1.5 text-sm ring-1 ring-slate-200 disabled:opacity-40"
          >
            上一页
          </button>
          <span className="text-sm text-slate-500">
            {page} / {data.totalPages}
          </span>
          <button
            type="button"
            disabled={page >= data.totalPages}
            onClick={() => setPage(page + 1)}
            className="rounded-lg bg-white px-3 py-1.5 text-sm ring-1 ring-slate-200 disabled:opacity-40"
          >
            下一页
          </button>
        </div>
      )}
    </section>
  );
}

function UsersPanel({ busy, setBusy }: { busy: boolean; setBusy: (v: boolean) => void }) {
  const [q, setQ] = useState("");
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState<"ALL" | "ACTIVE" | "BANNED">("ALL");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ items: AdminUser[]; total: number; totalPages: number } | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const p = new URLSearchParams({ page: String(page), pageSize: "10", status });
    if (keyword) p.set("q", keyword);
    const res = await api<{ items: AdminUser[]; total: number; totalPages: number }>(`/api/admin/users?${p}`);
    if (res.success) setData(res.data);
    else toast(res.message, "error");
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, status, keyword]);

  async function resetPassword(u: AdminUser) {
    if (u.isAdmin && !u.isSelf) {
      return toast("不能重置其他管理员的密码", "error");
    }
    const pwd = window.prompt(
      `为「${u.displayName}」（@${u.username}）设置一个新密码\n\n说明：系统只保存加密后的密码，无法查看原密码，只能重置。\n新密码至少 6 位，请复制下来告知用户。`
    );
    if (pwd === null) return;
    if (pwd.length < 6) return toast("新密码至少 6 位", "error");

    setBusy(true);
    const res = await api(`/api/admin/users/${u.id}/reset-password`, {
      method: "POST",
      body: JSON.stringify({ newPassword: pwd, unlockAccount: true }),
    });
    setBusy(false);
    if (!res.success) return toast(res.message, "error");
    toast(`已重置 ${u.username} 的密码并解除锁定`, "success");
    load();
  }

  async function act(u: AdminUser) {
    const banning = u.status !== "BANNED";
    let reason = "";
    if (banning) {
      reason = window.prompt(`封禁「${u.displayName}」的理由（可留空）`, "违反社区规范") ?? "";
    } else if (!window.confirm(`确定解封「${u.displayName}」吗？`)) {
      return;
    }
    setBusy(true);
    const res = await api(`/api/admin/users/${u.id}`, {
      method: "PATCH",
      body: JSON.stringify({ action: banning ? "BAN" : "UNBAN", reason }),
    });
    setBusy(false);
    if (!res.success) return toast(res.message, "error");
    toast(banning ? "已封禁该用户" : "已解封该用户", "success");
    load();
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setKeyword(q.trim());
          }}
          className="flex flex-1 gap-2"
        >
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="搜索用户名、昵称或邮箱"
            className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
          />
          <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700">
            搜索
          </button>
        </form>
        <select
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value as typeof status);
          }}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
        >
          <option value="ALL">全部状态</option>
          <option value="ACTIVE">正常</option>
          <option value="BANNED">已封禁</option>
        </select>
      </div>

      <div className="mt-4 space-y-3">
        {loading && <p className="py-10 text-center text-sm text-slate-400">加载中…</p>}
        {!loading && data?.items.length === 0 && <p className="py-10 text-center text-sm text-slate-400">没有符合条件的用户</p>}
        {!loading &&
          data?.items.map((u) => (
            <div key={u.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 px-4 py-3">
              <Avatar name={u.displayName} size={36} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/u/${u.username}`} className="text-sm font-semibold text-slate-900 hover:text-indigo-600">
                    {u.displayName}
                  </Link>
                  <span className="text-xs text-slate-400">@{u.username}</span>
                  {u.isAdmin && <Badge tone="amber">管理员</Badge>}
                  {u.status === "BANNED" ? <Badge tone="rose">已封禁</Badge> : <Badge tone="green">正常</Badge>}
                  {u.isLocked && <Badge tone="rose">登录锁定中</Badge>}
                  {!u.isLocked && u.failedLoginCount > 0 && <Badge tone="amber">失败 {u.failedLoginCount} 次</Badge>}
                  {u.isSelf && <Badge tone="indigo">我</Badge>}
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {u.email || "未填邮箱"} · 发布 {u._count.postings} · 报名 {u._count.applications} · 注册于{" "}
                  {formatDate(u.createdAt)}
                </p>
                {u.status === "BANNED" && u.bannedReason && (
                  <p className="mt-1 text-xs text-rose-600">封禁原因：{u.bannedReason}</p>
                )}
                {u.isLocked && u.lockedUntil && (
                  <p className="mt-1 text-xs text-rose-600">
                    登录已锁定，解锁时间：{new Date(u.lockedUntil).toLocaleTimeString("zh-CN")}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => resetPassword(u)}
                  className="rounded-lg border border-indigo-200 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-40"
                  title="系统不保存明文密码，只能设置新密码"
                >
                  重置密码
                </button>
                <button
                  type="button"
                  disabled={busy || u.isSelf}
                  onClick={() => act(u)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-40 ${
                    u.status === "BANNED"
                      ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      : "border border-rose-200 text-rose-600 hover:bg-rose-50"
                  }`}
                >
                  {u.status === "BANNED" ? "解封" : "封禁"}
                </button>
              </div>
            </div>
          ))}
      </div>

      {data && data.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
            className="rounded-lg bg-white px-3 py-1.5 text-sm ring-1 ring-slate-200 disabled:opacity-40"
          >
            上一页
          </button>
          <span className="text-sm text-slate-500">
            {page} / {data.totalPages}
          </span>
          <button
            type="button"
            disabled={page >= data.totalPages}
            onClick={() => setPage(page + 1)}
            className="rounded-lg bg-white px-3 py-1.5 text-sm ring-1 ring-slate-200 disabled:opacity-40"
          >
            下一页
          </button>
        </div>
      )}
    </section>
  );
}

function StatCard({ label, value, sub }: { label: string; value: number; sub: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 bg-gradient-to-r from-indigo-600 to-sky-500 bg-clip-text text-2xl font-black text-transparent">{value}</p>
      <p className="mt-0.5 text-[11px] text-slate-400">{sub}</p>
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
