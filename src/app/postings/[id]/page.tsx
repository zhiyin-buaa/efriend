import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PostingDetailView } from "@/components/PostingDetailView";
import { getPostingDetail } from "@/lib/server/posting-detail";
import { getSessionUser } from "@/lib/session";
import { isDbConfigured } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  if (!isDbConfigured()) return { title: "招募详情 · RecruitHub" };
  const { id } = await params;
  const viewer = await getSessionUser().catch(() => null);
  const posting = await getPostingDetail(id, viewer).catch(() => null);
  return {
    title: posting ? `${posting.title} · RecruitHub` : "招募详情 · RecruitHub",
    description: posting?.summary,
  };
}

export default async function PostingDetailPage({ params }: Props) {
  const { id } = await params;
  const viewer = await getSessionUser();
  const posting = await getPostingDetail(id, viewer).catch(() => null);
  if (!posting) notFound();
  return <PostingDetailView initial={posting} />;
}
