import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ERR, fail, ok, handler } from "@/lib/api";
import { requireAdmin } from "@/lib/session";

const query = z.object({
  q: z.string().trim().optional().default(""),
  status: z.enum(["OPEN", "CLOSED", "ALL"]).optional().default("ALL"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

/** GET /api/admin/postings —— 全站招募（含已关闭），供管理员下架 / 恢复 */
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
            { title: { contains: q, mode: "insensitive" as const } },
            { summary: { contains: q, mode: "insensitive" as const } },
            { author: { username: { contains: q, mode: "insensitive" as const } } },
          ],
        }
      : {}),
  };

  const [total, items] = await Promise.all([
    prisma.posting.count({ where }),
    prisma.posting.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        title: true,
        category: true,
        status: true,
        createdAt: true,
        deadline: true,
        author: { select: { id: true, username: true, displayName: true, status: true } },
        _count: { select: { applications: true } },
      },
    }),
  ]);

  return ok({ items, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) });
});
