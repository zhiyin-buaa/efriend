import type { Metadata } from "next";
import { AdminConsole } from "@/components/AdminConsole";

export const metadata: Metadata = { title: "管理中心 · RecruitHub" };

export default function AdminPage() {
  return <AdminConsole />;
}
