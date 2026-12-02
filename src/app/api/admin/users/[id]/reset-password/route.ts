import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { ERR, fail, ok, parseBody, handler } from "@/lib/api";
import { requireAdmin } from "@/lib/session";
import { isAdminIdentity } from "@/lib/auth";

type Params = { params: Promise<{ id: string }> };

const schema = z.object({
  newPassword: z.string().min(6, "新密码至少 6 位").max(64, "新密码最多 64 位"),
  /** 重置后是否同时解除登录锁定 */
  unlockAccount: z.boolean().optional().default(true),
});

/**
 * POST /api/admin/users/[id]/reset-password —— 管理员重置用户密码
 *
 * 说明：数据库只保存 bcrypt 哈希，原密码不可逆推，因此「查看密码」无法实现；
 * 管理员只能设置新密码，再由用户使用新密码登录。
 */
export const POST = handler(async (req: Request, { params }: Params) => {
  const admin = await requireAdmin(req);
  if (!admin) return ERR.FORBIDDEN("仅管理员可访问");
  const { id } = await params;

  const parsed = await parseBody(req, schema);
  if (!parsed.ok) return parsed.res;

  const target = await prisma.user.findUnique({
    where: { id },
    select: { id: true, username: true, displayName: true, email: true, role: true },
  });
  if (!target) return ERR.NOT_FOUND("用户不存在");

  // 管理员可以重置包括自己在内的账号，但不允许重置「其它管理员」的密码，
  // 避免一个管理员账号被盗后连锁接管全部管理员
  if (target.id !== admin.id) {
    const targetIsAdmin = isAdminIdentity({ username: target.username, email: target.email, role: target.role });
    if (targetIsAdmin) {
      return fail("不能重置其他管理员的密码，请让对方自行修改", 403);
    }
  }

  const passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
  await prisma.user.update({
    where: { id },
    data: {
      passwordHash,
      ...(parsed.data.unlockAccount ? { failedLoginCount: 0, lockedUntil: null } : {}),
    },
  });

  return ok({
    id: target.id,
    username: target.username,
    unlocked: parsed.data.unlockAccount,
    actedBy: admin.username,
  });
});
