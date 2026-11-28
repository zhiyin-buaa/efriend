import { PrismaClient } from "@prisma/client";

// 在 Serverless（Vercel）环境中，每次冷启动都可能新建 lambda，
// 必须把 PrismaClient 挂在 globalThis 上，避免连接数爆炸。
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

/** 数据库是否已配置（未配置时接口返回友好提示而不是 500） */
export function isDbConfigured() {
  return Boolean(process.env.DATABASE_URL);
}
