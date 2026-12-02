import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ERR, fail, ok, handler } from "@/lib/api";
import { requireAdmin } from "@/lib/session";
import { isAdminIdentity } from "@/lib/auth";

const query = z.object({
  q: z.string().trim().optional().default(""),
  status: z.enum(["ACTIVE", "BANNED", "ALL"]).optional().default("ALL"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

/** GET /api/admin/users —— 用户列表（供管理员封禁 / 解封） */
export const GET = handler(async (req: Request) => {
  const admin = await requireAdmin(req);
  if (!admin) return ERR.FORBIDDEN("仅管理员可访问");

  const { searchParams } = new URL(req.url);
  const parsed = query.safeParse(Object.fromEntries(searchParams));
  if (!parsed.success) return fail("查询参数不合法", 422);
  const { q, status, page, pageSize } = parsed.data;

  const where = {
    ...(status === "ALL" ? {} : { status }),
    ...(q
      ? {
          OR: [
            { username: { contains: q, mode: "insensitive" as const } },
            { displayName: { contains: q, mode: "insensitive" as const } },
            { email: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        username: true,
        displayName: true,
        email: true,
        role: true,
        status: true,
        bannedReason: true,
        failedLoginCount: true,
        lockedUntil: true,
        createdAt: true,
        _count: { select: { postings: true, applications: true } },
      },
    }),
  ]);

  return ok({
    items: users.map((u) => ({
      ...u,
      isAdmin: isAdminIdentity({ username: u.username, email: u.email, role: u.role }),
      isSelf: u.id === admin.id,
      // 是否处于登录锁定中（供管理台展示与「重置并解锁」）
      isLocked: Boolean(u.lockedUntil && u.lockedUntil.getTime() > Date.now()),
    })),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
});
