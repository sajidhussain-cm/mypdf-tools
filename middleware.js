import { NextResponse } from "next/server";
import { ADMIN_COOKIE, isValidSessionToken } from "./lib/admin-auth";

// Keeps the admin panel private: anyone without a valid session cookie
// is sent to /admin/login. The check is a signed token (see
// lib/admin-auth.js), verified here so no admin page is ever rendered
// for a signed-out visitor.
export async function middleware(request) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(ADMIN_COOKIE)?.value;
  const authed = await isValidSessionToken(token);

  if (pathname === "/mp-desk-4q8z2m7/login") {
    if (authed) {
      const url = request.nextUrl.clone();
      url.pathname = "/mp-desk-4q8z2m7";
      url.search = "";
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  if (!authed) {
    const url = request.nextUrl.clone();
    url.pathname = "/mp-desk-4q8z2m7/login";
    url.search = "";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/mp-desk-4q8z2m7/:path*"],
};
