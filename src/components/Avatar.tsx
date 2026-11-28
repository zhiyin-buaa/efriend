import { initials } from "@/lib/shared";

const PALETTE: Record<string, string> = {
  indigo: "linear-gradient(135deg,#6366f1 0%,#38bdf8 100%)",
  violet: "linear-gradient(135deg,#8b5cf6 0%,#ec4899 100%)",
  teal: "linear-gradient(135deg,#0f766e 0%,#34d399 100%)",
  amber: "linear-gradient(135deg,#f59e0b 0%,#ef4444 100%)",
  rose: "linear-gradient(135deg,#f43f5e 0%,#fb923c 100%)",
  slate: "linear-gradient(135deg,#334155 0%,#94a3b8 100%)",
};

export function Avatar({
  name,
  theme = "indigo",
  size = 40,
  className = "",
}: {
  name: string;
  theme?: string;
  size?: number;
  className?: string;
}) {
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full font-semibold text-white shadow-sm ring-2 ring-white ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(12, size * 0.42),
        background: PALETTE[theme] ?? PALETTE.indigo,
      }}
      aria-label={name}
      title={name}
    >
      {initials(name)}
    </div>
  );
}
