/**
 * 登录失败锁定策略（服务端权威实现）
 *
 * - 连续失败 5 次 → 锁定 15 分钟
 * - 登录成功 → 失败计数清零
 * - 锁定到期后自动解锁，计数从 0 重新开始
 *
 * 说明：这里的「锁定」是账号维度的。Vercel 多实例下内存限流不可靠，
 * 所以计数与锁定时间都持久化在数据库里。
 */
export const MAX_FAILED_ATTEMPTS = 5;
export const LOCK_MINUTES = 15;

export type LockState = {
  locked: boolean;
  /** 剩余锁定毫秒数，未锁定时为 0 */
  remainingMs: number;
  /** 当前已失败次数 */
  failedCount: number;
};

export function evaluateLock(failedLoginCount: number, lockedUntil: Date | null): LockState {
  const now = Date.now();
  if (lockedUntil && lockedUntil.getTime() > now) {
    return { locked: true, remainingMs: lockedUntil.getTime() - now, failedCount: failedLoginCount };
  }
  return { locked: false, remainingMs: 0, failedCount: failedLoginCount };
}

export function lockUntilFromNow() {
  return new Date(Date.now() + LOCK_MINUTES * 60 * 1000);
}

export function formatRemaining(ms: number) {
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}
