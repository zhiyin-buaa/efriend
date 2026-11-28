import type { Metadata } from "next";
import { PostingForm } from "@/components/PostingForm";

export const metadata: Metadata = { title: "发布招募 · RecruitHub" };

export default function NewPostingPage() {
  return <PostingForm />;
}
