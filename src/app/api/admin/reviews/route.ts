import { eq } from "drizzle-orm";
import { db } from "@/db";
import { reviews } from "@/db/schema";
import { isAdmin, validOrigin } from "@/lib/auth";
import { invalidateToursCache } from "@/lib/tours-db";

async function guard(request: Request) { return validOrigin(request) && await isAdmin(); }

export async function PATCH(request: Request) {
  if (!await guard(request)) return Response.json({ error: "Unauthorized." }, { status: 401 });
  try {
    const body = await request.json();
    const id = Number(body?.id);
    if (!Number.isInteger(id) || !["approved", "rejected", "pending"].includes(body?.status)) return Response.json({ error: "Invalid request." }, { status: 400 });
    const updated = await db.update(reviews).set({ status: body.status, reviewedAt: new Date() }).where(eq(reviews.id, id)).returning({ id: reviews.id });
    if (!updated.length) return Response.json({ error: "Review not found." }, { status: 404 });
    invalidateToursCache();
    return Response.json({ ok: true });
  } catch { return Response.json({ error: "Could not update review." }, { status: 500 }); }
}

export async function DELETE(request: Request) {
  if (!await guard(request)) return Response.json({ error: "Unauthorized." }, { status: 401 });
  try {
    const body = await request.json();
    const id = Number(body?.id);
    if (!Number.isInteger(id)) return Response.json({ error: "Invalid request." }, { status: 400 });
    await db.delete(reviews).where(eq(reviews.id, id));
    invalidateToursCache();
    return Response.json({ ok: true });
  } catch { return Response.json({ error: "Could not delete review." }, { status: 500 }); }
}
