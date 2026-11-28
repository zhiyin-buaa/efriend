import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-indigo-50 text-3xl">🧭</div>
      <h1 className="text-xl font-bold text-slate-900">页面走丢了</h1>
      <p className="mt-2 text-sm text-slate-500">你访问的招募或用户不存在，可能已被删除。</p>
      <Link href="/" className="mt-6 inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500">
        回到招募广场
      </Link>
    </div>
  );
}
