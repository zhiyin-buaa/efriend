"use client";

import { useEffect, useState } from "react";

/** 轻量级 Toast：通过 window 事件触发，全局一个容器 */
export function toast(message: string, type: "success" | "error" | "info" = "info") {
  window.dispatchEvent(new CustomEvent("rh:toast", { detail: { message, type, id: Math.random() } }));
}

type Item = { id: number; message: string; type: "success" | "error" | "info" };

const STYLES: Record<Item["type"], string> = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-800",
  error: "border-rose-200 bg-rose-50 text-rose-800",
  info: "border-slate-200 bg-white text-slate-800",
};

const ICONS: Record<Item["type"], string> = { success: "✓", error: "!", info: "i" };

export function Toaster() {
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    function onToast(e: Event) {
      const detail = (e as CustomEvent<Item>).detail;
      setItems((prev) => [...prev, detail].slice(-4));
      setTimeout(() => {
        setItems((prev) => prev.filter((x) => x.id !== detail.id));
      }, 2600);
    }
    window.addEventListener("rh:toast", onToast);
    return () => window.removeEventListener("rh:toast", onToast);
  }, []);

  return (
    <div className="pointer-events-none fixed bottom-6 left-1/2 z-[60] flex w-[min(92vw,26rem)] -translate-x-1/2 flex-col gap-2">
      {items.map((item) => (
        <div
          key={item.id}
          className={`fade-in pointer-events-auto flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${STYLES[item.type]}`}
        >
          <span className="grid h-5 w-5 place-items-center rounded-full bg-white/70 text-xs font-bold">{ICONS[item.type]}</span>
          {item.message}
        </div>
      ))}
    </div>
  );
}
