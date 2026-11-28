import { prisma } from "@/lib/prisma";
import { ok, ERR, handler } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { isAdminIdentity } from "@/lib/auth";

export const GET = handler(async (req: Request) => {
  const session = await requireUser(req);
  if (!session) return ok({ user: null });
  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: {
      id: true,
      username: true,
      displayName: true,
      email: true,
      avatarColor: true,
      role: true,
      status: true,
      createdAt: true,
      profile: true,
    },
  });
  if (!user) return ERR.NOT_FOUND("账号不存在");
  if (user.status === "BANNED") return ERR.FORBIDDEN("该账号已被封禁");

  // role 以数据库 + 环境变量共同判定后的结果返回给前端（仅用于界面展示）
  const role = isAdminIdentity({ username: user.username, email: user.email, role: user.role }) ? "ADMIN" : "MEMBER";
  return ok({ user: { ...user, role } });
});
