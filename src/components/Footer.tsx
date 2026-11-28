import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200/70 bg-white/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
        <p>© 2026 RecruitHub · 让人和机会更快相遇</p>
        <div className="flex gap-5">
          <Link href="/" className="hover:text-indigo-600">
            招募广场
          </Link>
          <Link href="/postings/new" className="hover:text-indigo-600">
            发布招募
          </Link>
          <Link href="/me" className="hover:text-indigo-600">
            我的中心
          </Link>
        </div>
      </div>
    </footer>
  );
}
