import Link from "next/link";
import { PostingFeed } from "@/components/PostingFeed";

export const dynamic = "force-dynamic";

export default function HomePage() {
  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-600 via-indigo-500 to-sky-500 px-6 py-10 text-white shadow-xl shadow-indigo-500/20 sm:px-10 sm:py-14">
        <div className="shine absolute inset-0" />
        <div className="relative max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium ring-1 ring-inset ring-white/25 backdrop-blur">
            ✨ 发布 · 报名 · 身份卡
          </span>
          <h1 className="mt-4 text-3xl font-black leading-tight tracking-tight sm:text-4xl">
            找到对的人，<br className="sm:hidden" />
            一起把想法做出来
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-7 text-indigo-50/95 sm:text-base">
            发布一份招募信息，把你的项目、需求与时间预算讲清楚；报名的人带着自己的
            <span className="font-semibold text-white"> 身份卡 </span>
            来，一眼看懂彼此擅长什么。
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/postings/new"
              className="rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-indigo-700 shadow-md transition hover:bg-indigo-50"
            >
              发布招募
            </Link>
            <Link
              href="/register"
              className="rounded-xl border border-white/40 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
            >
              创建我的身份卡
            </Link>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-sm">
            {[
              ["①", "注册登录", "账号体系 + JWT 会话"],
              ["②", "发布与报名", "一键报名、发布者审核"],
              ["③", "身份卡", "自定义编辑，他人可查看"],
            ].map(([n, t, d]) => (
              <div key={t} className="flex items-center gap-2.5">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-white/15 text-xs font-bold ring-1 ring-inset ring-white/25">
                  {n}
                </span>
                <div>
                  <p className="text-sm font-semibold leading-4">{t}</p>
                  <p className="text-[11px] text-indigo-100/90">{d}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-24 right-10 h-72 w-72 rounded-full bg-sky-300/20 blur-3xl" />
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">招募广场</h2>
            <p className="mt-1 text-sm text-slate-500">最新发布的机会都在这里，点击卡片查看详情并报名</p>
          </div>
          <Link href="/postings/new" className="hidden text-sm font-semibold text-indigo-600 hover:underline sm:block">
            + 发布招募
          </Link>
        </div>
        <PostingFeed />
      </section>
    </div>
  );
}
