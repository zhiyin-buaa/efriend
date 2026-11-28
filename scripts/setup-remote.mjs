/**
 * 一键接入数据库
 *
 * 用法：
 *   npm run setup:remote -- "postgresql://user:pass@host/db?sslmode=require"
 *
 * 作用（全部针对你传入的那个数据库，不改本地 .env）：
 *   1. 建表（prisma db push）
 *   2. 写入演示数据（可选，--seed）
 *   3. 创建管理员账号（可选，--admin=用户名 --password=密码 --name=昵称）
 *
 * 执行完把同样的连接串填进 Vercel 环境变量 DATABASE_URL 即可。
 */
import { spawnSync } from "node:child_process";

const args = process.argv.slice(2);
const url = args.find((a) => !a.startsWith("--"));
const adminArg = args.find((a) => a.startsWith("--admin="));
const passwordArg = args.find((a) => a.startsWith("--password="));
const nameArg = args.find((a) => a.startsWith("--name="));
const wantSeed = args.includes("--seed");

if (!url) {
  console.error('用法：npm run setup:remote -- "postgresql://..." [--seed] [--admin=用户名 --password=密码 --name=昵称]');
  console.error("示例：npm run setup:remote -- \"postgresql://neondb_owner:xxx@ep-xxx-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require\" --seed --admin=wangjinhao --password=654321 --name=管理员");
  process.exit(1);
}
if (!/^postgres(ql)?:\/\//.test(url)) {
  console.error("连接串格式不对，应以 postgresql:// 开头");
  process.exit(1);
}

const env = { ...process.env, DATABASE_URL: url };
const npx = process.platform === "win32" ? "npx.cmd" : "npx";

function run(title, cmd, cmdArgs) {
  console.log(`\n▶ ${title}`);
  const r = spawnSync(cmd, cmdArgs, { env, stdio: "inherit", shell: process.platform === "win32" });
  if (r.status !== 0) {
    console.error(`✗ ${title} 失败，已中止`);
    process.exit(r.status ?? 1);
  }
}

run("创建数据表", npx, ["prisma", "db", "push"]);

if (wantSeed) {
  run("写入演示数据", process.execPath, ["prisma/seed.mjs"]);
}

if (adminArg) {
  const username = adminArg.split("=")[1];
  const password = passwordArg ? passwordArg.split("=")[1] : "";
  const displayName = nameArg ? nameArg.split("=")[1] : username;
  if (!username || !password) {
    console.error("--admin 需要同时提供 --password");
    process.exit(1);
  }
  run(`创建管理员 ${username}`, process.execPath, [
    "scripts/create-admin.mjs",
    "--username",
    username,
    "--password",
    password,
    "--name",
    displayName,
  ]);
}

run("检查数据库", process.execPath, ["scripts/db-check.mjs"]);

console.log("\n✅ 完成。请把同一个连接串填入 Vercel 环境变量 DATABASE_URL，然后部署。");
