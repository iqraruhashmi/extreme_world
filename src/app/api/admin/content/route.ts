import { db } from "@/db";
import { ensureDatabaseSchema } from "@/db/bootstrap";
import { contentEntries, inquiries } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { isAdmin, validOrigin } from "@/lib/auth";
import { invalidateContentCache } from "@/lib/content";
const allowed = ["destination", "tour", "experience", "article", "testimonial", "settings"];
export async function POST(request: Request) {
  if (!await isAdmin() || !validOrigin(request)) return Response.json({ error: "Unauthorized." }, { status: 401 });
  await ensureDatabaseSchema();
  try {
    const body = await request.json();
    if (!allowed.includes(body.type) || typeof body.slug !== "string" || !/^[a-z0-9-]{1,180}$/.test(body.slug) || !body.data || typeof body.data !== "object" || Array.isArray(body.data)) return Response.json({ error: "Invalid content." }, { status: 400 });
    if (JSON.stringify(body.data).length > 1600000) return Response.json({ error: "Content is too large." }, { status: 400 });
    if (body.type === "destination") {
      const d = body.data as Record<string, unknown>;
      if (typeof d.name !== "string" || d.name.trim().length < 2) {
        return Response.json({ error: "Destination name is required (at least 2 characters)." }, { status: 400 });
      }
      if (typeof d.region !== "string" || !d.region.trim()) {
        return Response.json({ error: "Destination region is required." }, { status: 400 });
      }
      if (typeof d.description !== "string" || d.description.trim().length < 5) {
        return Response.json({ error: "Destination description is required." }, { status: 400 });
      }
    }
    await db.insert(contentEntries).values({ type: body.type, slug: body.slug, data: body.data, updatedAt: new Date() }).onConflictDoUpdate({ target: [contentEntries.type, contentEntries.slug], set: { data: body.data, updatedAt: new Date() } });
    invalidateContentCache();
    return Response.json({ ok: true });
  } catch { return Response.json({ error: "Could not save content." }, { status: 500 }); }
}
export async function DELETE(request: Request) {
  if (!await isAdmin() || !validOrigin(request)) return Response.json({ error: "Unauthorized." }, { status: 401 });
  await ensureDatabaseSchema();
  try {
    const body = await request.json();
    if (body.inquiryId && Number.isInteger(Number(body.inquiryId))) { await db.delete(inquiries).where(eq(inquiries.id, Number(body.inquiryId))); return Response.json({ ok: true }); }
    if (!allowed.includes(body.type) || typeof body.slug !== "string") return Response.json({ error: "Invalid request." }, { status: 400 });
    await db.delete(contentEntries).where(and(eq(contentEntries.type, body.type), eq(contentEntries.slug, body.slug)));
    invalidateContentCache();
    return Response.json({ ok: true });
  } catch { return Response.json({ error: "Could not delete." }, { status: 500 }); }
}
export async function PATCH(request: Request) {
  if (!await isAdmin() || !validOrigin(request)) return Response.json({ error: "Unauthorized." }, { status: 401 });
  try { const body = await request.json(); if (!Number.isInteger(Number(body.id)) || !["new", "contacted", "confirmed", "cancelled", "closed"].includes(body.status)) return Response.json({ error: "Invalid status." }, { status: 400 }); await db.update(inquiries).set({ status: body.status }).where(eq(inquiries.id, Number(body.id))); return Response.json({ ok: true }); }
  catch { return Response.json({ error: "Could not update inquiry." }, { status: 500 }); }
}
