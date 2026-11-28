import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // Prisma 在 Serverless 中需作为外部依赖运行（不要被打包进 bundle）
  serverExternalPackages: ["@prisma/client", ".prisma/client"],
  images: {
    // 头像/封面使用纯 CSS 生成，不依赖外部图片域名
    remotePatterns: [],
  },
  // 显式指定 workspace 根，避免 Turbopack 在 monorepo/链接目录下判断错误
  turbopack: {
    root: path.join(__dirname),
  },
  typescript: {
    // 构建期间跳过 TS 检查会拖慢部署时的反馈；
    // 这里保留类型检查（默认 false 表示不忽略），仅供参考
    ignoreBuildErrors: false,
  },
};

export default nextConfig;
