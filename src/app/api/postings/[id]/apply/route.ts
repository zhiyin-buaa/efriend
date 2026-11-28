import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ERR, fail, ok, parseBody, rateLimit, handler } from "@/lib/api";
import { requireUser, isBanned } from "@/lib/session";

type Params = { params: Promise<{ id: string }> };

const schema = z.object({
  message: z.string().trim().min(5, "报名留言至少 5 个字").max(500, "报名留言最多 500 字"),
  shareProfile: z.boolean().optional().default(true),
});

/** POST /api/postings/[id]/apply —— 报名（需登录） */
export const POST = handler(async (req: Request, { params }: Params) => {
  const user = await requireUser(req);
  if (!user) return ERR.UNAUTHORIZED();
  if (await isBanned(user.id)) return ERR.FORBIDDEN("账号已被封禁，无法报名");
  if (!rateLimit(`apply:${user.id}`, 20, 60_000)) return fail("操作过于频繁，请稍后再试", 429);

  const { id } = await params;
  const parsed = await parseBody(req, schema);
  if (!parsed.ok) return parsed.res;

  const posting = await prisma.posting.findUnique({
    where: { id },
    select: { id: true, authorId: true, status: true, slots: true, deadline: true },
  });
  if (!posting) return ERR.NOT_FOUND("招募信息不存在");
  if (posting.authorId === user.id) return fail("不能报名自己发布的招募", 400);
  if (posting.status !== "OPEN") return fail("该招募已关闭报名", 400);
  if (posting.deadline && posting.deadline.getTime() < Date.now()) return fail("该招募已过报名截止时间", 400);

  const accepted = await prisma.application.count({ where: { postingId: id, status: "ACCEPTED" } });
  if (accepted >= posting.slots) return fail("名额已满，暂时无法报名", 400);

  // 已撤回 / 已被拒绝的可以重新报名，其余状态不可重复
  const existing = await prisma.application.findUnique({
    where: { postingId_applicantId: { postingId: id, applicantId: user.id } },
  });
  if (existing && (existing.status === "PENDING" || existing.status === "ACCEPTED")) {
    return fail(existing.status === "ACCEPTED" ? "你已经通过了该招募" : "你已经报名过啦，请等待对方审核", 409);
  }

  const profile = await prisma.profile.findUnique({ where: { userId: user.id }, select: { isPublic: true } });
  if (!profile?.isPublic) {
    return fail("请先在身份卡中设为公开，招募方需要查看你的身份卡", 400);
  }

  const data = {
    message: parsed.data.message,
    status: "PENDING" as const,
    roleRevealed: parsed.data.shareProfile,
  };

  const application = existing
    ? await prisma.application.update({ where: { id: existing.id }, data })
    : await prisma.application.create({ data: { ...data, postingId: id, applicantId: user.id } });

  return ok({ id: application.id, status: application.status }, existing ? 200 : 201);
});

/** DELETE /api/postings/[id]/apply —— 撤回报名（需登录） */
export const DELETE = handler(async (req: Request, { params }: Params) => {
  const user = await requireUser(req);
  if (!user) return ERR.UNAUTHORIZED();
  const { id } = await params;

  const existing = await prisma.application.findUnique({
    where: { postingId_applicantId: { postingId: id, applicantId: user.id } },
  });
  if (!existing) return ERR.NOT_FOUND("你还没有报名该招募");
  if (existing.status === "ACCEPTED") return fail("已通过的报名无法撤回，请联系发布者", 400);

  await prisma.application.update({ where: { id: existing.id }, data: { status: "WITHDRAWN" } });
  return ok({ status: "WITHDRAWN" });
});
