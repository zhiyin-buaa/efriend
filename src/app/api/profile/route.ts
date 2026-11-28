import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ERR, ok, parseBody, handler } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { CARD_THEMES } from "@/lib/shared";

const themeKeys = CARD_THEMES.map((t) => t.key) as [string, ...string[]];

const schema = z.object({
  displayName: z.string().trim().min(1, "请填写昵称").max(20, "昵称最多 20 个字符").optional(),
  email: z.string().trim().email("邮箱格式不正确").or(z.literal("")).optional(),
  avatarColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "头像颜色需为 #RRGGBB 格式")
    .optional(),
  headline: z.string().trim().max(40, "一句话介绍最多 40 字").optional(),
  bio: z.string().trim().max(1000, "自我介绍最多 1000 字").optional(),
  city: z.string().trim().max(30, "城市最多 30 字").optional(),
  timezone: z.string().trim().max(40).optional(),
  skills: z.string().trim().max(200, "技能最多 200 字").optional(),
  tags: z.string().trim().max(200, "标签最多 200 字").optional(),
  availability: z.string().trim().max(60, "可投入时间最多 60 字").optional(),
  contacts: z.string().trim().max(400, "联系方式最多 400 字").optional(),
  cardTheme: z.enum(themeKeys).optional(),
  isPublic: z.boolean().optional(),
});

/** GET /api/profile —— 获取自己的身份卡 */
export const GET = handler(async (req: Request) => {
  const user = await requireUser(req);
  if (!user) return ERR.UNAUTHORIZED();
  const info = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      id: true,
      username: true,
      displayName: true,
      email: true,
      avatarColor: true,
      createdAt: true,
      profile: true,
    },
  });
  if (!info) return ERR.NOT_FOUND("账号不存在");
  return ok(info);
});

/** PUT /api/profile —— 保存身份卡自定义信息 */
export const PUT = handler(async (req: Request) => {
  const user = await requireUser(req);
  if (!user) return ERR.UNAUTHORIZED();

  const parsed = await parseBody(req, schema);
  if (!parsed.ok) return parsed.res;
  const { displayName, email, avatarColor, ...profileFields } = parsed.data;

  const result = await prisma.$transaction(async (tx) => {
    const base = await tx.user.update({
      where: { id: user.id },
      data: {
        ...(displayName ? { displayName } : {}),
        ...(email !== undefined ? { email: email || null } : {}),
        ...(avatarColor ? { avatarColor } : {}),
      },
      select: { id: true, displayName: true, email: true, avatarColor: true },
    });
    const profile = await tx.profile.upsert({
      where: { userId: user.id },
      create: { userId: user.id, ...profileFields },
      update: { ...profileFields },
    });
    return { ...base, profile };
  });
  return ok(result);
});
