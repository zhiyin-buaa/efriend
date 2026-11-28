/**
 * 构建期初始化脚本（在 Vercel 构建时自动执行，不依赖本机环境）
 *
 * 由 vercel.json 的 buildCommand 调用：
 *   prisma db push --skip-compare && node scripts/remote-init.mjs && next build
 *
 * 行为由环境变量控制：
 *   SEED_ON_BUILD=true   → 写入演示数据（已有数据则跳过，可重复执行）
 *   ADMIN_USERNAME       → 管理员用户名（默认 wangjinhao）
 *   ADMIN_PASSWORD       → 管理员密码（设置了才会创建/重置该账号）
 *   ADMIN_DISPLAY_NAME   → 管理员昵称（默认「管理员」）
 *
 * 任何一步失败都只告警，不阻断构建，避免因为数据问题导致整站部署失败。
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const log = (...a) => console.log("[remote-init]", ...a);

async function ensureAdmin() {
  const username = process.env.ADMIN_USERNAME || "wangjinhao";
  const password = process.env.ADMIN_PASSWORD;
  const displayName = process.env.ADMIN_DISPLAY_NAME || "管理员";

  if (!password) {
    log(`未设置 ADMIN_PASSWORD，跳过管理员创建（用户名 ${username} 可通过 ADMIN_USERNAMES 授权）`);
    return;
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
      profile: { create: { headline: "站点管理员", bio: "负责维护社区秩序与内容质量。", cardTheme: "slate" } },
    },
    select: { username: true, role: true },
  });
  log(`管理员账号就绪：${user.username} (${user.role})`);
}

async function ensureSeed() {
  if (process.env.SEED_ON_BUILD !== "true") return;

  const count = await prisma.user.count();
  if (count > 0) {
    log(`数据库中已有 ${count} 个用户，跳过演示数据`);
    return;
  }

  const { execFileSync } = await import("node:child_process");
  // 复用同一套种子逻辑，避免两份数据不一致
  execFileSync(process.execPath, ["prisma/seed.mjs"], { stdio: "inherit", env: process.env });
  log("演示数据写入完成");
}

try {
  await ensureAdmin();
  await ensureSeed();
} catch (e) {
  console.warn("[remote-init] 初始化失败（不影响构建）:", e.message);
} finally {
  await prisma.$disconnect();
}
