// Prisma 6.19：连接串在 schema.prisma 的 datasource 中读取 DATABASE_URL
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "node prisma/seed.mjs",
  },
});
