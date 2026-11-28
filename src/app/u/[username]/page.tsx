import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import { ProfileCard } from "@/components/ProfileCard";
import { CategoryBadge } from "@/components/Badge";
import { timeAgo } from "@/lib/shared";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ username: string }> };

async function loadUser(username: string) {
  return prisma.user.findUnique({
    where: { username },
    select: {
      id: true,
      username: true,
      displayName: true,
      createdAt: true,
      profile: true,
    },
  });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const u = await loadUser(username).catch(() => null);
  return {
    title: u ? `${u.displayName} 的身份卡 · RecruitHub` : "用户不存在 · RecruitHub",
    description: u?.profile?.headline,
  };
}

export default async function PublicProfilePage({ params }: Props) {
  const { username } = await params;
  const viewer = await getSessionUser();
  const user = await loadUser(username).catch(() => null);
  if (!user) notFound();

  const isSelf = viewer?.id === user.id;
  if (user.profile && !user.profile.isPublic && !isSelf) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-slate-100 text-2xl">🔒</div>
        <h1 className="text-lg font-bold text-slate-900">该用户未公开身份卡</h1>
        <p className="mt-1 text-sm text-slate-500">对方的身份卡设置为仅自己可见。</p>
        <Link href="/" className="mt-5 inline-block rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">
          返回招募广场
        </Link>
      </div>
    );
  }

  if (!isSelf) {
    prisma.profile.update({ where: { userId: user.id }, data: { views: { increment: 1 } } }).catch(() => undefined);
  }

  let canSeeContacts = isSelf;
  if (!canSeeContacts && viewer) {
    const accepted = await prisma.application.count({
      where: { applicantId: user.id, status: "ACCEPTED", posting: { authorId: viewer.id } },
    });
    canSeeContacts = accepted > 0;
  }

  const postings = await prisma.posting.findMany({
    where: { authorId: user.id, status: "OPEN" },
    orderBy: { createdAt: "desc" },
    take: 6,
    include: { _count: { select: { applications: true } } },
  });

  return (
    <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
      <div>
        <ProfileCard
          data={{
            username: user.username,
            displayName: user.displayName,
            createdAt: user.createdAt.toISOString(),
            profile: user.profile
              ? {
                  ...user.profile,
                  updatedAt: user.profile.updatedAt.toISOString(),
                  contacts: canSeeContacts ? user.profile.contacts : "",
                }
              : null,
          }}
          action={
            isSelf ? (
              <Link
                href="/profile/edit"
                className="block rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 py-2.5 text-center text-sm font-bold text-white shadow-md shadow-indigo-500/25"
              >
                编辑我的身份卡
              </Link>
            ) : null
          }
        />
      </div>

      <div className="space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">TA 正在招募</h2>
            <span className="text-xs text-slate-400">{postings.length} 条开放中</span>
          </div>
          {postings.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-400">
              暂无进行中的招募
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {postings.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/postings/${p.id}`}
                    className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 transition hover:border-indigo-200 hover:bg-indigo-50/40"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <CategoryBadge category={p.category} />
                        <span className="text-[11px] text-slate-400">{timeAgo(p.createdAt)}</span>
                      </div>
                      <p className="mt-1 truncate text-sm font-semibold text-slate-800">{p.title}</p>
                      <p className="truncate text-xs text-slate-500">{p.summary}</p>
                    </div>
                    <span className="shrink-0 text-xs text-slate-400">{p._count.applications} 人报名</span>
                    <span className="text-slate-300">›</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-5 text-sm text-indigo-800">
          <p className="font-semibold">关于联系方式的可见性</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-indigo-700/90">
            <li>你自己的身份卡：始终可见</li>
            <li>TA 报名了你的招募且被你通过：可以看到 TA 的联系方式</li>
            <li>其他情况下联系方式仅对方本人可见</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
