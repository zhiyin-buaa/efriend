import { prisma } from "@/lib/prisma";
import type { SessionUser } from "@/lib/auth";

export type PostingDetail = {
  id: string;
  title: string;
  category: string;
  summary: string;
  content: string;
  tags: string;
  location: string;
  mode: string;
  slots: number;
  deadline: string | null;
  status: string;
  views: number;
  createdAt: string;
  author: {
    id: string;
    username: string;
    displayName: string;
    profile: { headline: string; cardTheme: string; city: string; skills: string } | null;
  };
  isOwner: boolean;
  applicationCount: number;
  acceptedCount: number;
  acceptedApplicants: {
    id: string;
    username: string;
    displayName: string;
    headline: string;
    cardTheme: string;
    skills: string;
    city: string;
  }[];
  applications?: {
    id: string;
    message: string;
    status: string;
    createdAt: string;
    applicant: { id: string; username: string; displayName: string; headline: string; city: string; skills: string; cardTheme: string };
  }[];
  myApplication: { id: string; status: string; createdAt: string; message: string } | null;
};

/** 服务端直接查库渲染首屏（比客户端二次请求更快），数据结构与 GET /api/postings/[id] 保持一致 */
export async function getPostingDetail(id: string, viewer: SessionUser | null): Promise<PostingDetail | null> {
  // 异步累加浏览量，失败不影响渲染
  prisma.posting
    .update({ where: { id }, data: { views: { increment: 1 } } })
    .catch(() => undefined);

  const posting = await prisma.posting.findUnique({
    where: { id },
    include: {
      author: {
        select: {
          id: true,
          username: true,
          displayName: true,
          profile: { select: { headline: true, cardTheme: true, city: true, skills: true } },
        },
      },
      applications: {
        orderBy: { createdAt: "asc" },
        include: {
          applicant: {
            select: {
              id: true,
              username: true,
              displayName: true,
              profile: { select: { headline: true, cardTheme: true, city: true, skills: true } },
            },
          },
        },
      },
    },
  });
  if (!posting) return null;

  const isOwner = viewer?.id === posting.authorId;
  const accepted = posting.applications.filter((a) => a.status === "ACCEPTED");

  return {
    id: posting.id,
    title: posting.title,
    category: posting.category,
    summary: posting.summary,
    content: posting.content,
    tags: posting.tags,
    location: posting.location,
    mode: posting.mode,
    slots: posting.slots,
    deadline: posting.deadline?.toISOString() ?? null,
    status: posting.status,
    views: posting.views,
    createdAt: posting.createdAt.toISOString(),
    author: posting.author,
    isOwner,
    applicationCount: posting.applications.length,
    acceptedCount: accepted.length,
    acceptedApplicants: accepted.map((a) => ({
      id: a.applicant.id,
      username: a.applicant.username,
      displayName: a.applicant.displayName,
      headline: a.applicant.profile?.headline ?? "",
      cardTheme: a.applicant.profile?.cardTheme ?? "indigo",
      skills: a.applicant.profile?.skills ?? "",
      city: a.applicant.profile?.city ?? "",
    })),
    applications: isOwner
      ? posting.applications.map((a) => ({
          id: a.id,
          message: a.message,
          status: a.status,
          createdAt: a.createdAt.toISOString(),
          applicant: {
            id: a.applicant.id,
            username: a.applicant.username,
            displayName: a.applicant.displayName,
            headline: a.applicant.profile?.headline ?? "",
            city: a.applicant.profile?.city ?? "",
            skills: a.applicant.profile?.skills ?? "",
            cardTheme: a.applicant.profile?.cardTheme ?? "indigo",
          },
        }))
      : undefined,
    myApplication: viewer
      ? (() => {
          const mine = posting.applications.find((a) => a.applicantId === viewer.id);
          return mine
            ? { id: mine.id, status: mine.status, createdAt: mine.createdAt.toISOString(), message: mine.message }
            : null;
        })()
      : null,
  };
}
