import { prisma } from "@/lib/prisma";
import { ERR, ok, handler } from "@/lib/api";
import { requireUser } from "@/lib/session";

/** GET /api/me/dashboard —— 我的中心：我发布的招募 + 我报名的招募 + 待办统计 */
export const GET = handler(async (req: Request) => {
  const user = await requireUser(req);
  if (!user) return ERR.UNAUTHORIZED();

  const [myPostings, myApplications] = await Promise.all([
    prisma.posting.findMany({
      where: { authorId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { applications: true } },
        applications: { where: { status: "ACCEPTED" }, select: { id: true } },
      },
    }),
    prisma.application.findMany({
      where: { applicantId: user.id, status: { not: "WITHDRAWN" } },
      orderBy: { createdAt: "desc" },
      include: {
        posting: {
          select: {
            id: true,
            title: true,
            category: true,
            mode: true,
            status: true,
            deadline: true,
            author: { select: { username: true, displayName: true } },
            _count: { select: { applications: true } },
          },
        },
      },
    }),
  ]);

  const pendingApplications = myPostings.reduce(
    (n, p) => n + Math.max(0, p._count.applications - p.applications.length),
    0
  );

  return ok({
    stats: {
      postings: myPostings.length,
      openPostings: myPostings.filter((p) => p.status === "OPEN").length,
      totalApplicants: myPostings.reduce((n, p) => n + p._count.applications, 0),
      pendingReview: pendingApplications,
      myApplications: myApplications.length,
      accepted: myApplications.filter((a) => a.status === "ACCEPTED").length,
    },
    myPostings: myPostings.map((p) => ({
      id: p.id,
      title: p.title,
      category: p.category,
      status: p.status,
      mode: p.mode,
      slots: p.slots,
      deadline: p.deadline,
      createdAt: p.createdAt,
      applicantCount: p._count.applications,
      acceptedCount: p.applications.length,
    })),
    myApplications: myApplications.map((a) => ({
      id: a.id,
      status: a.status,
      message: a.message,
      createdAt: a.createdAt,
      posting: a.posting,
    })),
  });
});
