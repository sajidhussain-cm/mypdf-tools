import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE,
  isAdminPasswordConfigured,
  emailMatches,
  passwordMatches,
  sessionToken,
} from "../../../../lib/admin-auth";
import {
  loginClientKey,
  loginBlocked,
  recordLoginFailure,
  clearLoginFailures,
} from "../../../../lib/login-rate-limit";

export async function POST(request) {
  if (!isAdminPasswordConfigured()) {
    return NextResponse.json(
      { error: "Admin login is not configured." },
      { status: 503 }
    );
  }
  const clientKey = loginClientKey(request);
  if (loginBlocked(clientKey)) {
    return NextResponse.json(
      { error: "Too many failed attempts. Wait 15 minutes and try again." },
      { status: 429 }
    );
  }
  const body = await request.json().catch(() => ({}));
  const emailOk = await emailMatches(body?.email);
  const passwordOk = await passwordMatches(body?.password);
  if (!emailOk || !passwordOk) {
    recordLoginFailure(clientKey);
    return NextResponse.json(
      { error: "Email or password did not match. Try again." },
      { status: 401 }
    );
  }
  clearLoginFailures(clientKey);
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
