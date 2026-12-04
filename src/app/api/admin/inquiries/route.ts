import { eq } from "drizzle-orm";
import { db } from "@/db";
import { inquiries, inquiryNotes } from "@/db/schema";
import { isAdmin, validOrigin } from "@/lib/auth";

import { INQUIRY_STATUSES } from "@/lib/inquiry-status";
const guard = async (request: Request) => validOrigin(request) && await isAdmin();

/** Update inquiry status (admin only). */
export async function PATCH(request: Request) {
  if (!await guard(request)) return Response.json({ error: "Unauthorized." }, { status: 401 });
  try {
    const body = await request.json();
    const id = Number(body?.id);
    if (!Number.isInteger(id) || !(INQUIRY_STATUSES as readonly string[]).includes(body?.status)) return Response.json({ error: "Invalid request." }, { status: 400 });
    const rows = await db.update(inquiries).set({ status: body.status }).where(eq(inquiries.id, id)).returning({ id: inquiries.id });
    if (!rows.length) return Response.json({ error: "Inquiry not found." }, { status: 404 });
    return Response.json({ ok: true });
  } catch { return Response.json({ error: "Could not update the inquiry." }, { status: 500 }); }
}

/** Add an internal note or a recorded response to an inquiry (admin only). */
export async function POST(request: Request) {
  if (!await guard(request)) return Response.json({ error: "Unauthorized." }, { status: 401 });
  try {
    const body = await request.json();
    const id = Number(body?.inquiryId);
    const text = typeof body?.body === "string" ? body.body.trim().slice(0, 5000) : "";
    const kind = body?.kind === "response" ? "response" : "note";
    if (!Number.isInteger(id) || text.length < 1) return Response.json({ error: "Please write a note." }, { status: 400 });
    const [inquiry] = await db.select({ id: inquiries.id }).from(inquiries).where(eq(inquiries.id, id)).limit(1);
    if (!inquiry) return Response.json({ error: "Inquiry not found." }, { status: 404 });
    const [note] = await db.insert(inquiryNotes).values({ inquiryId: id, kind, body: text }).returning();
    return Response.json({ ok: true, note: { ...note, createdAt: note.createdAt.toISOString() } });
  } catch { return Response.json({ error: "Could not save the note." }, { status: 500 }); }
}
