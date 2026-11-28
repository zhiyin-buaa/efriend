import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ERR, ok, parseBody, handler } from "@/lib/api";
import { requireAdmin } from "@/lib/session";

type Params = { params: Promise<{ id: string }> };

const schema = z.object({
  status: z.enum(["OPEN", "CLOSED"]),
});

/** PATCH /api/admin/postings/[id] —— 管理员下架 / 恢复招募（不限制是否为本人发布） */
export const PATCH = handler(async (req: Request, { params }: Params) => {
  const admin = await requireAdmin(req);
  if (!admin) return ERR.FORBIDDEN("仅管理员可访问");
  const { id } = await params;

  const parsed = await parseBody(req, schema);
  if (!parsed.ok) return parsed.res;

  const posting = await prisma.posting.findUnique({ where: { id }, select: { id: true } });
  if (!posting) return ERR.NOT_FOUND("招募信息不存在");

  const updated = await prisma.posting.update({
    where: { id },
    data: { status: parsed.data.status },
    select: { id: true, status: true },
  });
  return ok({ ...updated, actedBy: admin.username });
});

/** DELETE /api/admin/postings/[id] —— 管理员强制删除违规招募 */
export const DELETE = handler(async (req: Request, { params }: Params) => {
  const admin = await requireAdmin(req);
  if (!admin) return ERR.FORBIDDEN("仅管理员可访问");
  const { id } = await params;
  const exists = await prisma.posting.findUnique({ where: { id }, select: { id: true } });
  if (!exists) return ERR.NOT_FOUND("招募信息不存在");
  await prisma.posting.delete({ where: { id } });
  return ok({ deleted: true, actedBy: admin.username });
});
