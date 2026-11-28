import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ERR, ok, parseBody, handler } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { CATEGORIES, MODES } from "@/lib/shared";

type Params = { params: Promise<{ id: string }> };

/** GET /api/postings/[id] —— 详情（作者可看到全部报名，其他用户仅能看到自己的报名状态） */
export const GET = handler(async (req: Request, { params }: Params) => {
  const { id } = await params;
  const viewer = await requireUser(req);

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
              profile: {
                select: { headline: true, city: true, skills: true, cardTheme: true, contacts: true, isPublic: true },
              },
            },
          },
        },
      },
    },
  });

  if (!posting) return ERR.NOT_FOUND("招募信息不存在或已被删除");

  const isOwner = viewer?.id === posting.authorId;
  const acceptedApplicants = posting.applications
    .filter((a) => a.status === "ACCEPTED")
    .map((a) => ({
      id: a.applicant.id,
      username: a.applicant.username,
      displayName: a.applicant.displayName,
      headline: a.applicant.profile?.headline ?? "",
      cardTheme: a.applicant.profile?.cardTheme ?? "indigo",
      skills: a.applicant.profile?.skills ?? "",
      city: a.applicant.profile?.city ?? "",
    }));

  const myApplication = viewer ? posting.applications.find((a) => a.applicantId === viewer.id) : undefined;

  return ok({
    id: posting.id,
    title: posting.title,
    category: posting.category,
    summary: posting.summary,
    content: posting.content,
    tags: posting.tags,
    location: posting.location,
    mode: posting.mode,
    slots: posting.slots,
    deadline: posting.deadline,
    status: posting.status,
    views: posting.views,
    createdAt: posting.createdAt,
    author: posting.author,
    isOwner,
    applicationCount: posting.applications.length,
    acceptedCount: acceptedApplicants.length,
    acceptedApplicants,
    applications: isOwner
      ? posting.applications.map((a) => ({
          id: a.id,
          message: a.message,
          status: a.status,
          createdAt: a.createdAt,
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
    myApplication: myApplication
      ? {
          id: myApplication.id,
          status: myApplication.status,
          createdAt: myApplication.createdAt,
          message: myApplication.message,
        }
      : null,
  });
});

const patchSchema = z.object({
  title: z.string().trim().min(4).max(60).optional(),
  category: z.enum(CATEGORIES).optional(),
  summary: z.string().trim().min(10).max(120).optional(),
  content: z.string().trim().min(20).max(5000).optional(),
  tags: z.string().trim().max(100).optional(),
  location: z.string().trim().max(40).optional(),
  mode: z.enum(MODES).optional(),
  slots: z.coerce.number().int().min(1).max(999).optional(),
  deadline: z.union([z.string(), z.null()]).optional(),
  status: z.enum(["OPEN", "CLOSED"]).optional(),
});

/** PATCH /api/postings/[id] —— 仅发布者可编辑 / 关闭招募 */
export const PATCH = handler(async (req: Request, { params }: Params) => {
  const user = await requireUser(req);
  if (!user) return ERR.UNAUTHORIZED();
  const { id } = await params;
  const posting = await prisma.posting.findUnique({ where: { id }, select: { authorId: true } });
  if (!posting) return ERR.NOT_FOUND("招募信息不存在");
  if (posting.authorId !== user.id) return ERR.FORBIDDEN("只有发布者可以修改该招募");

  const parsed = await parseBody(req, patchSchema);
  if (!parsed.ok) return parsed.res;
  const { deadline, ...rest } = parsed.data;

  const updated = await prisma.posting.update({
    where: { id },
    data: {
      ...rest,
      ...(deadline !== undefined ? { deadline: deadline ? new Date(deadline) : null } : {}),
    },
  });
  return ok(updated);
});

/** DELETE /api/postings/[id] —— 仅发布者可删除 */
export const DELETE = handler(async (req: Request, { params }: Params) => {
  const user = await requireUser(req);
  if (!user) return ERR.UNAUTHORIZED();
  const { id } = await params;
  const posting = await prisma.posting.findUnique({ where: { id }, select: { authorId: true } });
  if (!posting) return ERR.NOT_FOUND("招募信息不存在");
  if (posting.authorId !== user.id) return ERR.FORBIDDEN("只有发布者可以删除该招募");

  await prisma.posting.delete({ where: { id } });
  return ok({ deleted: true });
});
