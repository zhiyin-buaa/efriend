"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/components/api-client";
import { Avatar } from "@/components/Avatar";
import { CategoryBadge, Badge } from "@/components/Badge";
import { CATEGORIES, MODES, daysLeft, formatDate, parseList, timeAgo } from "@/lib/shared";

type Posting = {
  id: string;
  title: string;
  category: string;
  summary: string;
  tags: string;
  mode: string;
  location: string;
  slots: number;
  deadline: string | null;
  createdAt: string;
  status: string;
  author: { username: string; displayName: string; profile: { headline: string; cardTheme: string } | null };
  _count: { applications: number };
};

type ListResp = { items: Posting[]; total: number; page: number; totalPages: number };

const PAGE_SIZE = 9;

export function PostingFeed() {
  const [q, setQ] = useState("");
  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState("");
  const [mode, setMode] = useState("");
  const [sort, setSort] = useState<"latest" | "hot" | "deadline">("latest");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ListResp | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const queryString = useMemo(() => {
    const p = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE), sort });
    if (keyword) p.set("q", keyword);
    if (category) p.set("category", category);
    if (mode) p.set("mode", mode);
    return p.toString();
  }, [page, keyword, category, mode, sort]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    api<ListResp>(`/api/postings?${queryString}`).then((res) => {
      if (!alive) return;
      if (res.success) setData(res.data);
      else setError(res.message);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [queryString]);

  // 任何筛选变化都回到第一页
  useEffect(() => setPage(1), [keyword, category, mode, sort]);

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    setKeyword(q.trim());
    setPage(1);
  }

  return (
    <div className="space-y-6">
      {/* 筛选栏 */}
      <div className="rounded-2xl border border-slate-200 bg-white/85 p-4 shadow-sm">
        <form onSubmit={submitSearch} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <svg viewBox="0 0 20 20" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400">
              <circle cx="9" cy="9" r="6" fill="none" stroke="currentColor" strokeWidth="1.8" />
              <path d="M13.5 13.5L17 17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="搜索招募标题、简介或标签，例如：前端、像素画、合伙人"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700"
          >
            搜索
          </button>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Chip active={!category} onClick={() => setCategory("")}>
            全部分类
          </Chip>
          {CATEGORIES.map((c) => (
            <Chip key={c} active={category === c} onClick={() => setCategory(category === c ? "" : c)}>
              {c}
            </Chip>
          ))}
          <span className="mx-1 hidden h-5 w-px bg-slate-200 sm:inline-block" />
          {MODES.map((m) => (
            <Chip key={m} active={mode === m} onClick={() => setMode(mode === m ? "" : m)}>
              {m}
            </Chip>
          ))}
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
            className="ml-auto rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 outline-none focus:border-indigo-400"
          >
            <option value="latest">最新发布</option>
            <option value="hot">最热门</option>
            <option value="deadline">即将截止</option>
          </select>
        </div>
      </div>

      {/* 结果统计 */}
      <div className="flex items-center justify-between px-1">
        <p className="text-sm text-slate-500">
          {loading ? "正在加载…" : `共 ${data?.total ?? 0} 条招募`}
          {keyword && (
            <span className="ml-1">
              匹配「<span className="font-medium text-slate-800">{keyword}</span>」
            </span>
          )}
        </p>
        {(keyword || category || mode) && (
          <button
            type="button"
            onClick={() => {
              setQ("");
              setKeyword("");
              setCategory("");
              setMode("");
            }}
            className="text-xs font-medium text-indigo-600 hover:underline"
          >
            清空筛选
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">{error}</div>
      )}

      {/* 卡片列表 */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-56 rounded-2xl border border-slate-200 bg-white p-5">
                <div className="h-4 w-20 rounded skeleton" />
                <div className="mt-4 h-5 w-3/4 rounded skeleton" />
                <div className="mt-3 h-3 w-full rounded skeleton" />
                <div className="mt-2 h-3 w-5/6 rounded skeleton" />
                <div className="mt-8 h-8 w-1/2 rounded skeleton" />
              </div>
            ))
          : data?.items.map((p) => <PostingCard key={p.id} p={p} />)}
      </div>

      {!loading && data && data.items.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-14 text-center">
          <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-2xl">🔍</div>
          <p className="font-semibold text-slate-800">没有找到匹配的招募</p>
          <p className="mt-1 text-sm text-slate-500">试试换个关键词，或者成为第一个发布者</p>
          <Link
            href="/postings/new"
            className="mt-4 inline-block rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            发布招募
          </Link>
        </div>
      )}

      {/* 分页 */}
      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <PageBtn disabled={page <= 1} onClick={() => setPage(page - 1)}>
            上一页
          </PageBtn>
          {Array.from({ length: data.totalPages }).slice(0, 8).map((_, i) => {
            const n = i + 1;
            return (
              <button
                key={n}
                type="button"
                onClick={() => setPage(n)}
                className={`h-9 w-9 rounded-lg text-sm font-medium transition ${
                  n === page ? "bg-indigo-600 text-white shadow" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
                }`}
              >
                {n}
              </button>
            );
          })}
          <PageBtn disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>
            下一页
          </PageBtn>
        </div>
      )}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3 py-1 text-xs font-medium transition ${
        active
          ? "bg-indigo-600 text-white shadow-sm shadow-indigo-500/30"
          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
      }`}
    >
      {children}
    </button>
  );
}

function PageBtn({ disabled, onClick, children }: { disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
    </button>
  );
}

function PostingCard({ p }: { p: Posting }) {
  const left = daysLeft(p.deadline);
  return (
    <Link
      href={`/postings/${p.id}`}
      className="card-hover group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="flex items-center justify-between">
        <CategoryBadge category={p.category} />
        <span className="text-xs text-slate-400">{timeAgo(p.createdAt)}</span>
      </div>
      <h3 className="mt-3 line-clamp-2 text-base font-bold leading-6 text-slate-900 group-hover:text-indigo-700">{p.title}</h3>
      <p className="mt-2 line-clamp-2 flex-1 text-sm leading-6 text-slate-500">{p.summary}</p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {parseList(p.tags)
          .slice(0, 3)
          .map((t) => (
            <span key={t} className="rounded-md bg-slate-50 px-2 py-0.5 text-[11px] text-slate-500 ring-1 ring-inset ring-slate-200">
              #{t}
            </span>
          ))}
      </div>

      <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
        <Avatar name={p.author.displayName} theme={p.author.profile?.cardTheme} size={28} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold text-slate-700">{p.author.displayName}</p>
          <p className="truncate text-[11px] text-slate-400">{p.author.profile?.headline || `@${p.author.username}`}</p>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-3">
          <span title="已报名人数">👥 {p._count.applications} 人报名</span>
          <span title="招募人数">🎯 {p.slots} 人</span>
          {p.mode && <span>📍 {p.mode}</span>}
        </span>
        {p.deadline && (
          <Badge tone={left !== null && left < 0 ? "slate" : left !== null && left <= 7 ? "rose" : "slate"}>
            {left !== null && left >= 0 ? `${left} 天后截止` : "已截止"}
          </Badge>
        )}
      </div>
      <p className="mt-1 text-[11px] text-slate-400">截止：{formatDate(p.deadline)}</p>
    </Link>
  );
}
