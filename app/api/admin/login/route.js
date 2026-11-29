import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE,
  passwordMatches,
  sessionToken,
} from "../../../../lib/admin-auth";

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  if (!(await passwordMatches(body?.password))) {
    return NextResponse.json(
      { error: "That password did not match. Try again." },
      { status: 401 }
    );
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, await sessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // one week
    secure: process.env.NODE_ENV === "production",
  });
  return res;
}
