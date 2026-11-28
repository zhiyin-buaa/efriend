import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ERR, fail, ok, parseBody, rateLimit, clientIp, handler } from "@/lib/api";
import { requireUser, isBanned } from "@/lib/session";
import { CATEGORIES, MODES } from "@/lib/shared";

const postingSchema = z.object({
  title: z.string().trim().min(4, "标题至少 4 个字").max(60, "标题最多 60 个字"),
  category: z.enum(CATEGORIES, { message: "请选择有效的分类" }),
  summary: z.string().trim().min(10, "一句话简介至少 10 个字").max(120, "简介最多 120 个字"),
  content: z.string().trim().min(20, "详细说明至少 20 个字").max(5000, "详细说明最多 5000 字"),
  tags: z.string().trim().max(100, "标签最多 100 字").optional().default(""),
  location: z.string().trim().max(40, "地点最多 40 字").optional().default(""),
  mode: z.enum(MODES).default("线上"),
  slots: z.coerce.number().int().min(1, "招募人数至少 1").max(999, "招募人数最多 999").default(1),
  deadline: z
    .union([z.string(), z.null()])
    .optional()
    .transform((v) => (v ? new Date(v) : null)),
});

const listQuery = z.object({
  q: z.string().trim().optional().default(""),
  category: z.string().trim().optional().default(""),
  mode: z.string().trim().optional().default(""),
  sort: z.enum(["latest", "hot", "deadline"]).optional().default("latest"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(9),
  status: z.enum(["OPEN", "CLOSED", "ALL"]).optional().default("OPEN"),
});

/** GET /api/postings —— 公开的招募信息列表（支持搜索、筛选、排序、分页） */
export const GET = handler(async (req: Request) => {
  const { searchParams } = new URL(req.url);
  const parsed = listQuery.safeParse(Object.fromEntries(searchParams));
  if (!parsed.success) return fail("查询参数不合法", 422);
  const { q, category, mode, sort, page, pageSize, status } = parsed.data;

  const where = {
    ...(status === "ALL" ? {} : { status }),
    // 被封禁用户发布的招募不再对外展示
    author: { status: "ACTIVE" as const },
    ...(category ? { category } : {}),
    ...(mode ? { mode } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" as const } },
            { summary: { contains: q, mode: "insensitive" as const } },
            { tags: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const orderBy =
    sort === "hot"
      ? [{ applications: { _count: "desc" as const } }, { createdAt: "desc" as const }]
      : sort === "deadline"
        ? [{ deadline: "asc" as const }, { createdAt: "desc" as const }]
        : [{ createdAt: "desc" as const }];

  const [total, items] = await Promise.all([
    prisma.posting.count({ where }),
    prisma.posting.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        author: {
          select: {
            id: true,
            username: true,
            displayName: true,
            profile: { select: { headline: true, cardTheme: true } },
          },
        },
        _count: { select: { applications: true } },
      },
    }),
  ]);

  return ok({ items, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) });
});

/** POST /api/postings —— 登录用户发布招募 */
export const POST = handler(async (req: Request) => {
  const user = await requireUser(req);
  if (!user) return ERR.UNAUTHORIZED();
  if (await isBanned(user.id)) return ERR.FORBIDDEN("账号已被封禁，无法发布招募");
  if (!rateLimit(`posting:create:${user.id}:${clientIp(req)}`, 10, 60_000)) {
    return fail("发布太频繁了，请稍后再试", 429);
  }
  const parsed = await parseBody(req, postingSchema);
  if (!parsed.ok) return parsed.res;

  const data = parsed.data;
  if (data.deadline && Number.isNaN(data.deadline.getTime())) {
    return fail("截止日期格式不正确", 422);
  }

  const posting = await prisma.posting.create({
    data: {
      authorId: user.id,
      title: data.title,
      category: data.category,
      summary: data.summary,
      content: data.content,
      tags: data.tags,
      location: data.location,
      mode: data.mode,
      slots: data.slots,
      deadline: data.deadline,
    },
  });
  return ok(posting, 201);
});
