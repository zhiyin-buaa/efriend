import type { Metadata } from "next";
import { ProfileEditor } from "@/components/ProfileEditor";

export const metadata: Metadata = { title: "编辑身份卡 · RecruitHub" };

export default function ProfileEditPage() {
  return <ProfileEditor />;
}
