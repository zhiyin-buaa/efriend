"use client";

import { useState } from "react";

type Props = {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
  maxLength?: number;
  required?: boolean;
  label?: string;
};

/** 极简 Markdown 输入器：支持实时预览（# 标题、- 列表、段落） */
export function MarkdownEditor({ value, onChange, placeholder, rows = 10, maxLength = 5000, label }: Props) {
  const [tab, setTab] = useState<"write" | "preview">("write");

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-indigo-400 focus-within:ring-4 focus-within:ring-indigo-100">
      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-2 py-1.5">
        <div className="flex gap-1">
          {(["write", "preview"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                tab === t ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {t === "write" ? "编辑" : "预览"}
            </button>
          ))}
        </div>
        <span className="pr-1 text-xs text-slate-400">
          {value.length}/{maxLength}
          {label ? ` · ${label}` : ""}
        </span>
      </div>
      {tab === "write" ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value.slice(0, maxLength))}
          rows={rows}
          placeholder={placeholder}
          className="block w-full resize-y bg-transparent px-4 py-3 text-sm leading-7 text-slate-800 outline-none placeholder:text-slate-400"
        />
      ) : (
        <div className="min-h-[14rem] px-4 py-3">
          {value.trim() ? <Markdown text={value} /> : <p className="text-sm text-slate-400">暂无内容</p>}
        </div>
      )}
    </div>
  );
}

/** 安全渲染：不使用 dangerouslySetInnerHTML，只用 React 节点 */
export function Markdown({ text }: { text: string }) {
  const lines = text.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let list: string[] = [];

  const flush = () => {
    if (list.length) {
      blocks.push(
        <ul key={`ul-${blocks.length}`}>
          {list.map((li, i) => (
            <li key={i}>{li}</li>
          ))}
        </ul>
      );
      list = [];
    }
  };

  lines.forEach((raw, idx) => {
    const line = raw.trimEnd();
    if (/^\s*[-*]\s+/.test(line)) {
      list.push(line.replace(/^\s*[-*]\s+/, ""));
      return;
    }
    flush();
    if (!line.trim()) return;
    if (line.startsWith("### ")) blocks.push(<h3 key={idx}>{line.slice(4)}</h3>);
    else if (line.startsWith("## ")) blocks.push(<h2 key={idx}>{line.slice(3)}</h2>);
    else if (line.startsWith("# ")) blocks.push(<h2 key={idx}>{line.slice(2)}</h2>);
    else blocks.push(<p key={idx}>{line}</p>);
  });
  flush();

  return <div className="markdown">{blocks}</div>;
}
