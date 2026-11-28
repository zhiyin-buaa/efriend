import type { Metadata } from "next";
import { Dashboard } from "@/components/Dashboard";

export const metadata: Metadata = { title: "我的中心 · RecruitHub" };

export default function MePage() {
  return <Dashboard />;
}
