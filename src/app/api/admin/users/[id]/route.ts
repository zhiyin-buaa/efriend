import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ERR, fail, ok, parseBody, handler } from "@/lib/api";
import { requireAdmin } from "@/lib/session";
import { isAdminIdentity } from "@/lib/auth";

type Params = { params: Promise<{ id: string }> };

const schema = z.object({
  action: z.enum(["BAN", "UNBAN"]),
  reason: z.string().trim().max(200).optional().default(""),
});

/** PATCH /api/admin/users/[id] —— 封禁 / 解封用户 */
export const PATCH = handler(async (req: Request, { params }: Params) => {
  const admin = await requireAdmin(req);
  if (!admin) return ERR.FORBIDDEN("仅管理员可访问");
  const { id } = await params;

  const parsed = await parseBody(req, schema);
  if (!parsed.ok) return parsed.res;

  if (id === admin.id) return fail("不能封禁自己", 400);

  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, username: true, email: true, role: true, status: true },
  });
  if (!user) return ERR.NOT_FOUND("用户不存在");

  // 通过环境变量授权或数据库角色获得的管理员，不能被其它管理员封禁
  if (parsed.data.action === "BAN" && isAdminIdentity({ username: user.username, email: user.email, role: user.role })) {
    return fail("不能封禁管理员账号，请先在数据库或环境变量中移除其管理员身份", 400);
  }

  const updated = await prisma.user.update({
    where: { id },
    data:
      parsed.data.action === "BAN"
        ? { status: "BANNED", bannedReason: parsed.data.reason || "违反社区规范" }
        : { status: "ACTIVE", bannedReason: "" },
    select: { id: true, username: true, status: true, bannedReason: true },
  });
  return ok({ ...updated, actedBy: admin.username });
});
