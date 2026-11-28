import { NextResponse } from "next/server";
import { COOKIE_NAME } from "@/lib/auth";
import { handler } from "@/lib/api";

export const POST = handler(async () => {
  const res = NextResponse.json({ success: true, data: { loggedOut: true } });
  res.cookies.set(COOKIE_NAME, "", { path: "/", maxAge: 0 });
  return res;
});
