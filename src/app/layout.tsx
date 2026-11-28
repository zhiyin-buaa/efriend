import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Toaster } from "@/components/Toaster";
import { DbBanner } from "@/components/DbBanner";

export const metadata: Metadata = {
  title: "RecruitHub · 招募广场",
  description: "发布招募信息、报名加入项目、展示个人身份卡 —— 让人和机会更快相遇。",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="app-bg">
        <AuthProvider>
          <DbBanner />
          <Header />
          <main className="mx-auto min-h-[62vh] w-full max-w-6xl px-4 py-8">{children}</main>
          <Footer />
          <Toaster />
        </AuthProvider>
      </body>
    </html>
  );
}
