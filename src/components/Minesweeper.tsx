"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const SIZE = 15;
const MINES = 40;

type Cell = {
  mine: boolean;
  revealed: boolean;
  flagged: boolean;
  count: number;
};

type Status = "idle" | "playing" | "won" | "lost";

function createEmpty(): Cell[][] {
  return Array.from({ length: SIZE }, () =>
    Array.from({ length: SIZE }, () => ({ mine: false, revealed: false, flagged: false, count: 0 }))
  );
}

function neighbors(r: number, c: number) {
  const out: [number, number][] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) out.push([nr, nc]);
    }
  }
  return out;
}

/** 首次点击后再布雷，保证第一下点开的区域是安全的 */
function placeMines(board: Cell[][], safeR: number, safeC: number) {
  const blocked = new Set<string>([`${safeR},${safeC}`]);
  for (const [r, c] of neighbors(safeR, safeC)) blocked.add(`${r},${c}`);

  const pool: [number, number][] = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (!blocked.has(`${r},${c}`)) pool.push([r, c]);
    }
  }
  // Fisher-Yates 洗牌，保证分布均匀
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  for (const [r, c] of pool.slice(0, MINES)) board[r][c].mine = true;

  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      board[r][c].count = neighbors(r, c).filter(([nr, nc]) => board[nr][nc].mine).length;
    }
  }
}

const COUNT_COLORS = [
  "",
  "text-blue-600",
  "text-emerald-600",
  "text-rose-600",
  "text-violet-700",
  "text-amber-700",
  "text-cyan-700",
  "text-slate-800",
  "text-slate-500",
];

export function Minesweeper({
  onSolved,
}: {
  /** 通关时回调，用于签发凭证 */
  onSolved: (durationMs: number) => void;
}) {
  const [board, setBoard] = useState<Cell[][]>(createEmpty);
  const [status, setStatus] = useState<Status>("idle");
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [flagMode, setFlagMode] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const solvedRef = useRef(false);

  const flagCount = useMemo(() => board.flat().filter((c) => c.flagged).length, [board]);
  const revealedCount = useMemo(() => board.flat().filter((c) => c.revealed).length, [board]);

  useEffect(() => {
    if (status !== "playing" || !startedAt) return;
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 500);
    return () => clearInterval(t);
  }, [status, startedAt]);

  // 进度：需要点开的非雷格子数
  const totalSafe = SIZE * SIZE - MINES;
  const safeRevealed = useMemo(() => board.flat().filter((c) => c.revealed && !c.mine).length, [board]);

  const restart = useCallback(() => {
    setBoard(createEmpty());
    setStatus("idle");
    setStartedAt(null);
    setElapsed(0);
    solvedRef.current = false;
  }, []);

  function revealAllMines(b: Cell[][]) {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (b[r][c].mine) b[r][c].revealed = true;
      }
    }
  }

  function handleClick(r: number, c: number) {
    if (status === "won" || status === "lost") return;

    setBoard((prev) => {
      const b = prev.map((row) => row.map((cell) => ({ ...cell })));
      if (b[r][c].flagged) return prev;

      // 右键模式：插旗
      if (flagMode) {
        if (!b[r][c].revealed) b[r][c].flagged = !b[r][c].flagged;
        return b;
      }

      // 第一次点击才开始游戏并布雷
      if (status === "idle") {
        placeMines(b, r, c);
        setStatus("playing");
        setStartedAt(Date.now());
      }

      if (b[r][c].revealed) return prev;

      if (b[r][c].mine) {
        b[r][c].revealed = true;
        revealAllMines(b);
        setStatus("lost");
        return b;
      }

      // 广度优先展开空白区域
      const queue: [number, number][] = [[r, c]];
      while (queue.length) {
        const [cr, cc] = queue.shift()!;
        const cell = b[cr][cc];
        if (cell.revealed || cell.mine) continue;
        cell.revealed = true;
        if (cell.count === 0) {
          for (const [nr, nc] of neighbors(cr, cc)) {
            if (!b[nr][nc].revealed && !b[nr][nc].mine) queue.push([nr, nc]);
          }
        }
      }

      // 通关判定
      const safe = b.flat().filter((x) => !x.mine);
      if (safe.every((x) => x.revealed)) {
        setStatus("won");
        if (!solvedRef.current) {
          solvedRef.current = true;
          onSolved(Date.now() - (startedAt ?? Date.now()));
        }
      }
      return b;
    });
  }

  function handleFlag(e: React.MouseEvent, r: number, c: number) {
    e.preventDefault();
    if (status !== "playing" && status !== "idle") return;
    setBoard((prev) => {
      const b = prev.map((row) => row.map((cell) => ({ ...cell })));
      if (b[r][c].revealed) return prev;
      // 首次右键也按「开始」处理，避免插旗后无法再布雷
      if (status === "idle") {
        setStatus("playing");
        setStartedAt(Date.now());
      }
      b[r][c].flagged = !b[r][c].flagged;
      return b;
    });
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-slate-800">安全验证：扫雷</p>
          <p className="text-xs text-slate-500">
            通关后才能提交注册 · {SIZE}×{SIZE} · {MINES} 颗雷 · 左键翻开，右键插旗
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="rounded-lg bg-slate-100 px-2 py-1 font-mono text-slate-600">💣 {MINES - flagCount}</span>
          <span className="rounded-lg bg-slate-100 px-2 py-1 font-mono text-slate-600">⏱ {elapsed}s</span>
          <button
            type="button"
            onClick={() => setFlagMode((v) => !v)}
            className={`rounded-lg px-2 py-1 font-medium transition ${
              flagMode ? "bg-amber-500 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
            title="手机上无法右键，用此按钮切换插旗模式"
          >
            🚩 {flagMode ? "插旗模式" : "翻开模式"}
          </button>
          <button
            type="button"
            onClick={restart}
            className="rounded-lg bg-slate-100 px-2 py-1 font-medium text-slate-600 hover:bg-slate-200"
          >
            重开
          </button>
        </div>
      </div>

      <div className="mb-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-sky-400 transition-all"
          style={{ width: `${(safeRevealed / totalSafe) * 100}%` }}
        />
      </div>

      <div
        className="mx-auto grid w-full select-none gap-[2px]"
        style={{ gridTemplateColumns: `repeat(${SIZE}, minmax(0, 1fr))`, maxWidth: 480 }}
        onContextMenu={(e) => e.preventDefault()}
      >
        {board.map((row, r) =>
          row.map((cell, c) => {
            const isMineShown = cell.revealed && cell.mine;
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => handleClick(r, c)}
                onContextMenu={(e) => handleFlag(e, r, c)}
                disabled={status === "won" || status === "lost"}
                className={[
                  "flex aspect-square items-center justify-center rounded-[3px] text-[11px] font-bold leading-none transition",
                  cell.revealed
                    ? isMineShown
                      ? "bg-rose-500 text-white"
                      : "bg-slate-100 text-slate-700"
                    : "bg-slate-600 hover:bg-slate-500 active:bg-slate-400",
                ].join(" ")}
              >
                {cell.revealed
                  ? isMineShown
                    ? "💣"
                    : cell.count > 0
                      ? cell.count
                      : ""
                  : cell.flagged
                    ? "🚩"
                    : ""}
              </button>
            );
          })
        )}
      </div>

      <div className="mt-3 text-center text-sm">
        {status === "idle" && <span className="text-slate-500">点击任意格子开始</span>}
        {status === "playing" && <span className="text-slate-500">已揭开 {safeRevealed}/{totalSafe}</span>}
        {status === "lost" && (
          <div className="flex items-center justify-center gap-3">
            <span className="font-semibold text-rose-600">踩到雷了，请重开再试</span>
            <button type="button" onClick={restart} className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-semibold text-white">
              重新挑战
            </button>
          </div>
        )}
        {status === "won" && <span className="font-semibold text-emerald-600">✅ 验证通过，可以提交注册了</span>}
      </div>
      {revealedCount > 0 && status === "playing" && (
        <p className="mt-1 text-center text-[11px] text-slate-400">提示：数字代表周围 8 格中的雷数</p>
      )}
    </div>
  );
}

export { SIZE as MINESWEEPER_SIZE, MINES as MINESWEEPER_MINES };
