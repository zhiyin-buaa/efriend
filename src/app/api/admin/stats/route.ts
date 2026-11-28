import { prisma } from "@/lib/prisma";
import { ERR, ok, handler } from "@/lib/api";
import { requireAdmin } from "@/lib/session";

/** GET /api/admin/stats —— 管理台概览统计 */
export const GET = handler(async (req: Request) => {
  const admin = await requireAdmin(req);
  if (!admin) return ERR.FORBIDDEN("仅管理员可访问");

  const [users, bannedUsers, postings, openPostings, applications, pending, todayPostings] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { status: "BANNED" } }),
    prisma.posting.count(),
    prisma.posting.count({ where: { status: "OPEN" } }),
    prisma.application.count(),
    prisma.application.count({ where: { status: "PENDING" } }),
    prisma.posting.count({ where: { createdAt: { gte: new Date(Date.now() - 86400000) } } }),
  ]);

  return ok({
    users,
    bannedUsers,
    postings,
    openPostings,
    applications,
    pending,
    todayPostings,
    admin: { username: admin.username, displayName: admin.displayName },
  });
});
