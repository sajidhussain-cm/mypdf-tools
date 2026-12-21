// ── Admin sign-in ──────────────────────────────────────────────────────────
// The panel is guarded by a single password. Set it with the
// ADMIN_PASSWORD environment variable (see .env.example / BUILD-REPORT).
// There is no default password: if it is not set, admin login is disabled.
//
// The session cookie holds an HMAC of a fixed message keyed by the
// password itself — so changing the password signs everyone out, and
// the cookie reveals nothing about the password. Only Web Crypto is
// used, so this module works in middleware (edge) and API routes alike.

export const ADMIN_COOKIE = "mypdf_admin_session";
// Only this address may sign in, together with ADMIN_PASSWORD.
export const ADMIN_EMAIL = "sajidhussaing25@gmail.com";
const SESSION_MESSAGE = "mypdf-tools-admin-session-v1";

export function getAdminPassword() {
  const password = process.env.ADMIN_PASSWORD;
  return password ? password : null;
}

export function isAdminPasswordConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD);
}

const enc = new TextEncoder();
const hex = (buf) =>
  [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

async function hmacHex(keyText, message) {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(keyText),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  return hex(await crypto.subtle.sign("HMAC", key, enc.encode(message)));
}

async function shaHex(text) {
  return hex(await crypto.subtle.digest("SHA-256", enc.encode(text)));
}

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length)
    return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function sessionToken() {
  const password = getAdminPassword();
  if (!password) return null;
  return hmacHex(password, SESSION_MESSAGE);
}

export async function isValidSessionToken(token) {
  if (!token || !getAdminPassword()) return false;
  return safeEqual(token, await sessionToken());
}

export async function passwordMatches(candidate) {
  const password = getAdminPassword();
  if (typeof candidate !== "string" || !candidate || !password) return false;
  const [a, b] = await Promise.all([shaHex(candidate), shaHex(password)]);
  return safeEqual(a, b);
}

export async function emailMatches(candidate) {
  if (typeof candidate !== "string" || !candidate) return false;
  const [a, b] = await Promise.all([
    shaHex(candidate.trim().toLowerCase()),
    shaHex(ADMIN_EMAIL),
  ]);
  return safeEqual(a, b);
}
