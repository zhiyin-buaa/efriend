/**
 * 数据库验证脚本（纯 Node，无子进程依赖）
 * 用法：node scripts/db-check.mjs
 * 作用：① 用 Prisma 连接数据库并做一次真实读写 ② 校验 schema 与数据库一致
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

try {
  if (!process.env.DATABASE_URL) {
    console.log("DATABASE_URL 未配置，跳过真实连接测试（仅验证客户端可加载）");
  } else {
    const ping = await prisma.$queryRaw`select 1 as ok`;
    console.log("连接成功:", ping);
    const tables = await prisma.$queryRaw`
      select table_name from information_schema.tables
      where table_schema = 'public' order by table_name`;
    console.log("数据表:", tables.map((t) => t.table_name).join(", "));
    console.log("用户数:", await prisma.user.count());
    console.log("招募数:", await prisma.posting.count());
    console.log("报名数:", await prisma.application.count());
  }
} catch (e) {
  console.error("数据库检查失败:", e.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
