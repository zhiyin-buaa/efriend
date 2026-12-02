/**
 * Vercel 构建入口（跨平台、可降级、自我诊断）
 *
 * 用法：node scripts/vercel-build.mjs
 *
 * 设计原则：构建过程「只读」，默认不修改数据库。
 * 生产数据只能由用户操作产生，不能因为一次部署被重写/重置。
 *
 * 默认行为：
 *   1. 检查 DATABASE_URL，缺失时只告警并继续构建（网站以「未配置数据库」状态上线）
 *   2. 只做一次「连通性自检」，不建表、不写数据
 *   3. next build
 *
 * 显式开关（默认全部关闭，仅首次初始化数据库时用一次）：
 *   DB_SYNC_ON_BUILD=true   → 执行 prisma db push（建表 / 同步结构）
 *   INIT_ON_BUILD=true      → 执行 scripts/remote-init.mjs（创建管理员；SEED_ON_BUILD=true 时才灌演示数据）
 *
 * 日常部署保持两个开关都不设置即可，避免反复改动生产库。
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

const log = (...a) => console.log("[vercel-build]", ...a);

function run(title, cmd, args, { allowFail = false } = {}) {
  log(`▶ ${title}`);
  const r = spawnSync(cmd, args, {
    stdio: "inherit",
    env: process.env,
    shell: process.platform === "win32",
  });
  if (r.error) {
    log(`✗ ${title} 无法启动: ${r.error.message}`);
    if (!allowFail) process.exit(1);
    return false;
  }
  if (r.status !== 0) {
    if (allowFail) {
      log(`⚠ ${title} 失败（已忽略，继续构建）`);
      return false;
    }
    log(`✗ ${title} 失败，构建中止`);
    process.exit(r.status ?? 1);
  }
  return true;
}

/** 优先使用本地安装的 CLI，避免依赖全局 npx */
function cliPath(pkg, file) {
  const p = path.join(process.cwd(), "node_modules", pkg, file);
  return existsSync(p) ? p : null;
}

function prismaCli() {
  const p = cliPath("prisma", path.join("build", "index.js"));
  return p ? [process.execPath, [p]] : ["npx", ["prisma"]];
}

const hasDb = Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim());
const syncDb = process.env.DB_SYNC_ON_BUILD === "true";
const initDb = process.env.INIT_ON_BUILD === "true";

if (!hasDb) {
  log("⚠ 未检测到环境变量 DATABASE_URL，跳过数据库步骤，继续构建。");
  log("  修复方法：Vercel 项目 → Storage → 创建 Neon Postgres 并 Connect Project，");
  log("           或 Settings → Environment Variables 手动添加 DATABASE_URL（Production 环境）。");
} else {
  const masked = process.env.DATABASE_URL.replace(/:\/\/([^:]+):([^@]+)@/, "://$1:***@");
  log(`已检测到 DATABASE_URL: ${masked}`);

  if (syncDb) {
    const [bin, baseArgs] = prismaCli();
    run("同步数据结构 (prisma db push)", bin, [...baseArgs, "db", "push", "--skip-generate"], { allowFail: true });
  } else {
    log("跳过 prisma db push（未设置 DB_SYNC_ON_BUILD=true），生产数据结构不会被改动");
  }

  if (initDb) {
    run("初始化管理员 (scripts/remote-init.mjs)", process.execPath, ["scripts/remote-init.mjs"], { allowFail: true });
  } else {
    log("跳过数据初始化（未设置 INIT_ON_BUILD=true），本次部署不写入任何业务数据");
  }

  // 只读连通性自检，失败也不阻断
  const [bin, baseArgs] = prismaCli();
  run("数据库连通性自检", bin, [...baseArgs, "db", "execute", "--file", "scripts/ping.sql"], { allowFail: true });
}

const nextCli = cliPath("next", path.join("dist", "bin", "next"));
if (nextCli) {
  run("构建 Next.js", process.execPath, [nextCli, "build"]);
} else {
  run("构建 Next.js", "npx", ["next", "build"]);
}
