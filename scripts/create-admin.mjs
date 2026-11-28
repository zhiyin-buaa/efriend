/**
 * 创建 / 更新管理员账号
 * 用法：npm run admin:create -- --username <用户名> --password <密码> [--name <昵称>]
 * 示例：npm run admin:create -- --username wangjinhao --password 654321 --name 管理员
 *
 * 会同时：
 *   1. 在数据库中把该用户的 role 设为 ADMIN
 *   2. 输出需要写进环境变量的 ADMIN_USERNAMES（env 授权方式）
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function arg(name, fallback = "") {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const username = arg("username");
const password = arg("password");
const displayName = arg("name", username);

if (!username || !password) {
  console.error("用法：npm run admin:create -- --username <用户名> --password <密码> [--name <昵称>]");
  process.exit(1);
}
if (password.length < 6) {
  console.error("密码至少 6 位");
  process.exit(1);
}

const passwordHash = await bcrypt.hash(password, 10);

const user = await prisma.user.upsert({
  where: { username },
  update: { role: "ADMIN", status: "ACTIVE", bannedReason: "", passwordHash, displayName },
  create: {
    username,
    displayName,
    passwordHash,
    role: "ADMIN",
    profile: {
      create: {
        headline: "站点管理员",
        bio: "负责维护社区秩序与内容质量。",
        cardTheme: "slate",
      },
    },
  },
  select: { id: true, username: true, displayName: true, role: true, status: true },
});

console.log("✅ 管理员账号已就绪:", user);
console.log("");
console.log("请把下面这行加到环境变量（本地 .env / Vercel 环境变量），即可用 env 方式授权：");
console.log(`ADMIN_USERNAMES="${username}"`);
console.log("");
console.log("登录地址：/login   管理台：/admin");

await prisma.$disconnect();
