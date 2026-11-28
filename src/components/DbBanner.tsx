/** 数据库未配置时在页面顶部给出提示（部署到 Vercel 忘记配置环境变量时非常有用） */
export function DbBanner() {
  if (process.env.DATABASE_URL) return null;
  return (
    <div className="bg-amber-50 px-4 py-2 text-center text-sm text-amber-800 ring-1 ring-inset ring-amber-200">
      ⚠️ 尚未配置 <code className="rounded bg-amber-100 px-1">DATABASE_URL</code>，
      注册/登录/发布等接口会失败。请参考 README 连接 Postgres（本地或 Neon / Vercel Postgres）。
    </div>
  );
}
