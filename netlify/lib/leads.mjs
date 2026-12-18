// Shared helpers for the leads backend: storage, sign-in and replies.
import { getStore } from "@netlify/blobs";
import { createHmac, timingSafeEqual } from "node:crypto";

export const STATUSES = ["new", "contacted", "won", "lost"];
const COOKIE = "admin_session";
const SESSION_HOURS = 12;

export function leadsStore() {
  // "strong" so a lead saved a moment ago shows up straight away
  return getStore({ name: "leads", consistency: "strong" });
}

// Keep stored text short and plain, whatever the form sent
export function clean(value, max) {
  return String(value ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, max);
}

export function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", ...headers },
  });
}

function password() {
  return process.env.ADMIN_PASSWORD || "";
}

function sign(text) {
  // The password is the signing key, so changing it signs everyone out
  return createHmac("sha256", "leads-admin:" + password()).update(text).digest("base64url");
}

function sameText(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

export function passwordMatches(given) {
  return password().length >= 8 && sameText(given, password());
}

export function sessionCookie() {
  const expires = Date.now() + SESSION_HOURS * 3600 * 1000;
  const token = expires + "." + sign(String(expires));
  return `${COOKIE}=${token}; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_HOURS * 3600}`;
}

export function clearCookie() {
  return `${COOKIE}=; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}

export function signedIn(req) {
  if (password().length < 8) return false;
  const cookies = req.headers.get("cookie") || "";
  const match = cookies.match(new RegExp("(?:^|;\\s*)" + COOKIE + "=([^;]+)"));
  if (!match) return false;
  const [expires, mac] = match[1].split(".");
  if (!expires || !mac || Number(expires) < Date.now()) return false;
  return sameText(mac, sign(expires));
}
