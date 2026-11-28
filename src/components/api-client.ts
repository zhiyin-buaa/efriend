"use client";

/** 前端统一的 API 请求封装：自动带上 cookie、统一错误信息 */
export type ApiResult<T> = { success: true; data: T } | { success: false; message: string };

export async function api<T>(path: string, init?: RequestInit): Promise<ApiResult<T>> {
  try {
    const res = await fetch(path, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as ApiResult<T> | null;
    if (!json) return { success: false, message: `请求失败 (${res.status})` };
    return json;
  } catch {
    return { success: false, message: "网络异常，请检查连接后重试" };
  }
}
