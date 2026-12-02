/**
 * 构建期初始化脚本（在 Vercel 构建时自动执行）
 *
 * ⚠ 重要：此脚本会直接写生产数据库，因此默认行为必须「只读」。
 *
 * 设计原则：
 *   1. 默认不写任何业务数据（不灌演示数据），避免每次部署把用户内容搞乱
 *   2. 管理员账号仅在「不存在时创建」，绝不覆盖密码——否则管理员自己改的密码会在下次部署时被重置
 *   3. 所有写操作需显式开关，且只做 upsert / 不存在才插
 *
 * 环境变量：
 *   ADMIN_USERNAME        管理员用户名（默认 wangjinhao）
 *   ADMIN_PASSWORD        管理员密码；仅在该用户不存在时用于创建
 *   ADMIN_DISPLAY_NAME    管理员昵称（默认「管理员」）
 *   SEED_ON_BUILD         ⚠ 保持不设置 / false。仅用于「首次演示」：库中完全没有用户时写入示例数据
 *   FORCE_ADMIN_PASSWORD  设为 true 时才会用 ADMIN_PASSWORD 覆盖已有管理员的密码
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const log = (...a) => console.log("[remote-init]", ...a);

async function ensureAdmin() {
  const username = process.env.ADMIN_USERNAME || "wangjinhao";
  const password = process.env.ADMIN_PASSWORD;
  const displayName = process.env.ADMIN_DISPLAY_NAME || "管理员";
  const forcePassword = process.env.FORCE_ADMIN_PASSWORD === "true";

  if (!password) {
    log(`未设置 ADMIN_PASSWORD，跳过管理员创建（用户名 ${username} 可通过 ADMIN_USERNAMES 授权）`);
    return;
  }

  const existing = await prisma.user.findUnique({ where: { username }, select: { id: true } });

  if (!existing) {
    const passwordHash = await bcrypt.hash(password, 10);
    await prisma.user.create({
      data: {
        username,
        displayName,
        passwordHash,
        role: "ADMIN",
        status: "ACTIVE",
        profile: { create: { headline: "站点管理员", bio: "负责维护社区秩序与内容质量。", cardTheme: "slate" } },
      },
    });
    log(`管理员账号已创建：${username}`);
    return;
  }

  // 已存在：只保证角色正确，不碰密码
  await prisma.user.update({
    where: { username },
    data: { role: "ADMIN", status: "ACTIVE" },
  });
  if (forcePassword) {
    const passwordHash = await bcrypt.hash(password, 10);
    await prisma.user.update({ where: { username }, data: { passwordHash } });
    log(`⚠ FORCE_ADMIN_PASSWORD=true，已重置 ${username} 的密码`);
  } else {
    log(`管理员账号已存在：${username}（保留现有密码，未修改）`);
  }
}

async function ensureSeed() {
  if (process.env.SEED_ON_BUILD !== "true") {
    log("未开启 SEED_ON_BUILD，跳过演示数据（推荐保持关闭）");
    return;
  }

  const count = await prisma.user.count();
  if (count > 0) {
    log(`数据库中已有 ${count} 个用户，跳过演示数据`);
    return;
  }

  const { execFileSync } = await import("node:child_process");
  execFileSync(process.execPath, ["prisma/seed.mjs"], { stdio: "inherit", env: process.env });
  log("演示数据写入完成（仅首次）");
}

try {
  await ensureAdmin();
  await ensureSeed();
} catch (e) {
  console.warn("[remote-init] 初始化失败（不影响构建）:", e.message);
} finally {
  await prisma.$disconnect();
}
