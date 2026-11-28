import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { ERR, fail, ok, handler } from "@/lib/api";

type Params = { params: Promise<{ username: string }> };

/** GET /api/users/[username] —— 查看他人身份卡（公开可见） */
export const GET = handler(async (req: Request, { params }: Params) => {
  const viewer = await requireUser(req);
  const { username } = await params;

  const user = await prisma.user.findUnique({
    where: { username },
    select: {
      id: true,
      username: true,
      displayName: true,
      avatarColor: true,
      createdAt: true,
      profile: true,
      _count: { select: { postings: { where: { status: "OPEN" } } } },
    },
  });
  if (!user) return ERR.NOT_FOUND("该用户不存在");

  const isSelf = viewer?.id === user.id;
  if (user.profile && !user.profile.isPublic && !isSelf) {
    return fail("该用户未公开身份卡", 403);
  }

  // 非本人查看时累加浏览量
  if (!isSelf) {
    prisma.profile
      .update({ where: { userId: user.id }, data: { views: { increment: 1 } } })
      .catch(() => undefined);
  }

  const postings = await prisma.posting.findMany({
    where: { authorId: user.id, status: "OPEN" },
    orderBy: { createdAt: "desc" },
    take: 6,
    select: {
      id: true,
      title: true,
      category: true,
      summary: true,
      createdAt: true,
      slots: true,
      _count: { select: { applications: true } },
    },
  });

  // 联系方式仅本人，或已通过该用户报名的招募方可见
  let canSeeContacts = isSelf;
  if (!canSeeContacts && viewer) {
    const accepted = await prisma.application.count({
      where: { applicantId: user.id, status: "ACCEPTED", posting: { authorId: viewer.id } },
    });
    canSeeContacts = accepted > 0;
  }

  const profile = user.profile
    ? { ...user.profile, contacts: canSeeContacts ? user.profile.contacts : "" }
    : null;

  return ok({
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    avatarColor: user.avatarColor,
    createdAt: user.createdAt,
    profile,
    isSelf,
    canSeeContacts,
    openPostingCount: user._count.postings,
    postings,
  });
});
