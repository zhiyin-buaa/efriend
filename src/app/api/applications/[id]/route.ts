import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ERR, fail, ok, parseBody, handler } from "@/lib/api";
import { requireUser } from "@/lib/session";

type Params = { params: Promise<{ id: string }> };

const schema = z.object({
  status: z.enum(["ACCEPTED", "REJECTED"]),
});

/** PATCH /api/applications/[id] —— 发布者审核报名（通过 / 拒绝） */
export const PATCH = handler(async (req: Request, { params }: Params) => {
  const user = await requireUser(req);
  if (!user) return ERR.UNAUTHORIZED();
  const { id } = await params;

  const parsed = await parseBody(req, schema);
  if (!parsed.ok) return parsed.res;

  const application = await prisma.application.findUnique({
    where: { id },
    include: { posting: { select: { id: true, authorId: true, slots: true } } },
  });
  if (!application) return ERR.NOT_FOUND("报名记录不存在");
  if (application.posting.authorId !== user.id) return ERR.FORBIDDEN("只有发布者可以审核报名");
  if (application.status === "WITHDRAWN") return fail("该用户已撤回报名", 400);

  if (parsed.data.status === "ACCEPTED") {
    const accepted = await prisma.application.count({
      where: { postingId: application.postingId, status: "ACCEPTED", id: { not: id } },
    });
    if (accepted >= application.posting.slots) return fail("招募名额已满，请先拒绝或增加名额", 400);
  }

  const updated = await prisma.application.update({
    where: { id },
    data: { status: parsed.data.status },
  });
  return ok({ id: updated.id, status: updated.status });
});
