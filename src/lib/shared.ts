export const CATEGORIES = ["技术开发", "设计创意", "创业合伙", "线上协作", "社群活动"] as const;
export const MODES = ["线上", "线下", "混合"] as const;

export const STATUS_LABEL: Record<string, { text: string; tone: string }> = {
  PENDING: { text: "待审核", tone: "amber" },
  ACCEPTED: { text: "已通过", tone: "green" },
  REJECTED: { text: "未通过", tone: "slate" },
  WITHDRAWN: { text: "已撤回", tone: "slate" },
};

export const CARD_THEMES = [
  { key: "indigo", name: "晨雾蓝" },
  { key: "violet", name: "薰衣草" },
  { key: "teal", name: "深海绿" },
  { key: "amber", name: "落日橙" },
  { key: "rose", name: "玫瑰粉" },
  { key: "slate", name: "石墨灰" },
] as const;

export const THEME_GRADIENT: Record<string, string> = {
  indigo: "linear-gradient(135deg,#6366f1 0%,#38bdf8 100%)",
  violet: "linear-gradient(135deg,#8b5cf6 0%,#ec4899 100%)",
  teal: "linear-gradient(135deg,#0f766e 0%,#34d399 100%)",
  amber: "linear-gradient(135deg,#f59e0b 0%,#ef4444 100%)",
  rose: "linear-gradient(135deg,#f43f5e 0%,#fb923c 100%)",
  slate: "linear-gradient(135deg,#334155 0%,#94a3b8 100%)",
};

export function parseList(s: string | null | undefined): string[] {
  return (s ?? "")
    .split(/[,，]/)
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 12);
}

export function initials(name: string) {
  return name?.trim()?.slice(0, 1)?.toUpperCase() || "?";
}

export function timeAgo(input: string | Date) {
  const d = typeof input === "string" ? new Date(input) : input;
  const diff = Date.now() - d.getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "刚刚";
  if (m < 60) return `${m} 分钟前`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} 小时前`;
  const day = Math.floor(h / 24);
  if (day < 30) return `${day} 天前`;
  return d.toLocaleDateString("zh-CN");
}

export function formatDate(input: string | Date | null | undefined) {
  if (!input) return "—";
  return new Date(input).toLocaleDateString("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit" });
}

export function daysLeft(deadline: string | Date | null | undefined) {
  if (!deadline) return null;
  const d = Math.floor((new Date(deadline).getTime() - Date.now()) / 86400000);
  return d;
}
