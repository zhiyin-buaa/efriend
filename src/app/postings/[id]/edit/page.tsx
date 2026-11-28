import { notFound, redirect } from "next/navigation";
import { PostingForm } from "@/components/PostingForm";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function EditPostingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=/postings/${id}/edit`);

  const posting = await prisma.posting.findUnique({ where: { id } });
  if (!posting) notFound();
  if (posting.authorId !== user.id) redirect(`/postings/${id}`);

  return (
    <PostingForm
      postingId={posting.id}
      initial={{
        title: posting.title,
        category: posting.category,
        summary: posting.summary,
        content: posting.content,
        tags: posting.tags,
        location: posting.location,
        mode: posting.mode,
        slots: posting.slots,
        deadline: posting.deadline ? posting.deadline.toISOString().slice(0, 10) : "",
      }}
    />
  );
}
