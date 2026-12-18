// The private leads page talks to this: sign in, list leads, update a lead.
import { leadsStore, clean, json, STATUSES, passwordMatches, sessionCookie, clearCookie, signedIn } from "../lib/leads.mjs";

export const config = { path: ["/api/login", "/api/logout", "/api/leads", "/api/leads/:key"] };

export default async (req, context) => {
  const path = new URL(req.url).pathname;

  if (path === "/api/login" && req.method === "POST") {
    if (!process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD.length < 8) {
      return json({ error: "The admin password isn't set up yet in Netlify." }, 503);
    }
    let body = {};
    try { body = await req.json(); } catch {}
    if (!passwordMatches(body.password || "")) {
      await new Promise((r) => setTimeout(r, 800)); // slows down guessing
      return json({ error: "That password isn't right." }, 401);
    }
    return json({ ok: true }, 200, { "set-cookie": sessionCookie() });
  }

  if (path === "/api/logout" && req.method === "POST") {
    return json({ ok: true }, 200, { "set-cookie": clearCookie() });
  }

  if (!signedIn(req)) return json({ error: "Please sign in." }, 401);

  const store = leadsStore();

  if (path === "/api/leads" && req.method === "GET") {
    const { blobs } = await store.list();
    const leads = await Promise.all(
      blobs.map(async ({ key }) => ({ key, ...(await store.get(key, { type: "json" })) }))
    );
    leads.sort((a, b) => b.key.localeCompare(a.key)); // newest first
    return json({ leads });
  }

  const key = context.params?.key;
  if (key && req.method === "PATCH") {
    if (!/^[\w-]+$/.test(key)) return json({ error: "Unknown lead." }, 404);
    const lead = await store.get(key, { type: "json" });
    if (!lead) return json({ error: "Unknown lead." }, 404);
    let body = {};
    try { body = await req.json(); } catch {}
    if (body.status !== undefined) {
      if (!STATUSES.includes(body.status)) return json({ error: "Unknown status." }, 400);
      lead.status = body.status;
    }
    if (body.note !== undefined) lead.note = clean(body.note, 2000);
    lead.updatedAt = new Date().toISOString();
    await store.setJSON(key, lead);
    return json({ lead: { key, ...lead } });
  }

  return json({ error: "Not found." }, 404);
};
