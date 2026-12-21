import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  ADMIN_COOKIE,
  isValidSessionToken,
  isAdminPasswordConfigured,
} from "../../../../lib/admin-auth";
import { getSettingsFresh, saveSettings } from "../../../../lib/settings";

async function authed() {
  const token = cookies().get(ADMIN_COOKIE)?.value;
  return isValidSessionToken(token);
}

// GET — the full settings document for the admin editors, plus where it
// is stored and whether an admin password is configured.
export async function GET() {
  if (!(await authed())) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }
  const { settings, source } = await getSettingsFresh();
  return NextResponse.json({
    settings,
    source,
    adminPasswordConfigured: isAdminPasswordConfigured(),
  });
}

// PUT — save an edited settings document. The store layer sanitises the
// payload and reports which store (Supabase / local file) took it.
export async function PUT(request) {
  if (!(await authed())) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid settings." }, { status: 400 });
  }
  const { settings, source } = await saveSettings(body);
  return NextResponse.json({ ok: true, settings, source });
}
