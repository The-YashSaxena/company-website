// Runs automatically each time Netlify accepts a form submission.
// Saves enquiries from the "enquiry" form so they show on /admin.
import { leadsStore, clean } from "../lib/leads.mjs";

export default async (req) => {
  let payload;
  try {
    ({ payload } = await req.json());
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  if (!payload || payload.form_name !== "enquiry") return new Response("Ignored");

  const data = payload.data || {};
  const createdAt = payload.created_at || new Date().toISOString();
  const id = (payload.id || crypto.randomUUID()).replace(/[^\w-]/g, "");
  const lead = {
    id,
    createdAt,
    name: clean(data.name, 60),
    business: clean(data.business, 80),
    type: clean(data.type, 40),
    contact: clean(data.contact, 100),
    message: clean(data.message, 1000),
    status: "new",
    note: "",
  };
  // Keys start with the time so the newest leads are easy to find
  const key = new Date(createdAt).getTime().toString().padStart(15, "0") + "-" + id;
  await leadsStore().setJSON(key, lead);
  return new Response("Saved");
};
