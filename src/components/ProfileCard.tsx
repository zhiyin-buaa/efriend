import { Avatar } from "./Avatar";
import { Badge } from "./Badge";
import { parseList, THEME_GRADIENT, timeAgo } from "@/lib/shared";

export type ProfileCardData = {
  username: string;
  displayName: string;
  createdAt?: string;
  profile: {
    headline: string;
    bio: string;
    city: string;
    timezone: string;
    skills: string;
    tags: string;
    availability: string;
    contacts: string;
    cardTheme: string;
    views: number;
    isPublic: boolean;
    updatedAt?: string;
  } | null;
};

export function ProfileCard({
  data,
  action,
}: {
  data: ProfileCardData;
  action?: React.ReactNode;
}) {
  const p = data.profile;
  const theme = p?.cardTheme ?? "indigo";
  const skills = parseList(p?.skills);
  const tags = parseList(p?.tags);

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-200/50">
      <div className="relative h-28 shine" style={{ background: THEME_GRADIENT[theme] ?? THEME_GRADIENT.indigo }}>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(255,255,255,.35),transparent_50%)]" />
        <span className="absolute right-4 top-4 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-medium text-white ring-1 ring-inset ring-white/30 backdrop-blur">
          IDENTITY CARD
        </span>
      </div>

      <div className="relative px-6 pb-6">
        <div className="-mt-9 flex items-end justify-between">
          <Avatar name={data.displayName} theme={theme} size={72} className="!ring-4" />
          <div className="mb-1 flex items-center gap-2">
            {p && !p.isPublic && <Badge tone="amber">仅自己可见</Badge>}
            <Badge tone="slate">@{data.username}</Badge>
          </div>
        </div>

        <h2 className="mt-3 text-xl font-black text-slate-900">{data.displayName}</h2>
        <p className="mt-0.5 text-sm font-medium text-slate-600">{p?.headline || "还没有填写一句话介绍"}</p>

        {tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {tags.map((t) => (
              <Badge key={t} tone="indigo">
                #{t}
              </Badge>
            ))}
          </div>
        )}

        <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-600">
          {p?.bio || "这个人很神秘，还没有填写自我介绍。"}
        </p>

        <div className="mt-5 grid gap-2.5 text-sm">
          <Row icon="📍" label="所在城市" value={p?.city || "未填写"} />
          <Row icon="🕒" label="时区" value={p?.timezone || "Asia/Shanghai UTC+8"} />
          <Row icon="⏳" label="可投入时间" value={p?.availability || "未填写"} />
          <Row
            icon="🛠"
            label="技能"
            value={
              skills.length ? (
                <span className="flex flex-wrap gap-1">
                  {skills.map((s) => (
                    <span key={s} className="rounded-md bg-slate-100 px-1.5 py-0.5 text-xs text-slate-700">
                      {s}
                    </span>
                  ))}
                </span>
              ) : (
                "未填写"
              )
            }
          />
          <Row
            icon="📮"
            label="联系方式"
            value={p?.contacts ? <span className="whitespace-pre-wrap break-all">{p.contacts}</span> : <span className="text-slate-400">报名通过或被通过后互相可见</span>}
          />
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-400">
          <span>
            {p?.updatedAt ? `更新于 ${timeAgo(p.updatedAt)}` : ""}
            {typeof p?.views === "number" ? ` · ${p.views} 次查看` : ""}
          </span>
          <span>{data.createdAt ? `加入于 ${new Date(data.createdAt).toLocaleDateString("zh-CN")}` : ""}</span>
        </div>

        {action && <div className="mt-4">{action}</div>}
      </div>
    </div>
  );
}

function Row({ icon, label, value }: { icon: string; label: string; value: React.ReactNode }) {
  return (
    <div className="flex gap-2">
      <span className="w-[4.5rem] shrink-0 text-xs leading-6 text-slate-400">
        {icon} {label}
      </span>
      <span className="min-w-0 flex-1 text-slate-700">{value}</span>
    </div>
  );
}
