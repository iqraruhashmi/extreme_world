import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { tourDepartures, tourRecords } from "@/db/schema";
import { isAdmin, validOrigin } from "@/lib/auth";

const guard = async (request: Request) => validOrigin(request) && await isAdmin();
const bad = (error: string, status = 400) => Response.json({ error }, { status });
async function used(departureId: number) {
  const result = await db.execute(sql`SELECT COALESCE(SUM(travelers),0)::int AS used, COUNT(*)::int AS count FROM bookings WHERE departure_id = ${departureId} AND status IN ('pending','confirmed')`);
  return result.rows[0] as { used: number; count: number };
}

export async function POST(request: Request) {
  if (!await guard(request)) return bad("Unauthorized.", 401);
  try {
    const body = await request.json();
    const tourId = Number(body?.tourId), capacity = Number(body?.capacity);
    const date = typeof body?.date === "string" ? body.date : "";
    if (!Number.isInteger(tourId)) return bad("Choose a tour.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < new Date().toISOString().slice(0, 10)) return bad("Choose a valid future date.");
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 500) return bad("Capacity must be between 1 and 500.");
    const [tour] = await db.select({ id: tourRecords.id }).from(tourRecords).where(eq(tourRecords.id, tourId)).limit(1);
    if (!tour) return bad("Tour not found.", 404);
    const inserted = await db.insert(tourDepartures).values({ tourId, departureDate: date, capacity, status: body.status === "closed" ? "closed" : "open", note: typeof body.note === "string" ? body.note.trim().slice(0, 300) : "" }).onConflictDoNothing().returning({ id: tourDepartures.id });
    if (!inserted.length) return bad("This tour already has a departure on that date.", 409);
    return Response.json({ ok: true, id: inserted[0].id });
  } catch { return bad("Could not add the departure.", 500); }
}

export async function PATCH(request: Request) {
  if (!await guard(request)) return bad("Unauthorized.", 401);
  try {
    const body = await request.json();
    const id = Number(body?.id);
    if (!Number.isInteger(id)) return bad("Invalid request.");
    const update: { capacity?: number; status?: string } = {};
    if (body.capacity !== undefined) {
      const capacity = Number(body.capacity);
      if (!Number.isInteger(capacity) || capacity < 1 || capacity > 500) return bad("Capacity must be between 1 and 500.");
      const { used: taken } = await used(id);
      if (capacity < taken) return bad(`Capacity cannot be lower than the ${taken} travelers already booked.`);
      update.capacity = capacity;
    }
    if (body.status !== undefined) { if (!["open", "closed"].includes(body.status)) return bad("Invalid status."); update.status = body.status; }
    const rows = await db.update(tourDepartures).set(update).where(eq(tourDepartures.id, id)).returning({ id: tourDepartures.id });
    if (!rows.length) return bad("Departure not found.", 404);
    return Response.json({ ok: true });
  } catch { return bad("Could not update the departure.", 500); }
}

export async function DELETE(request: Request) {
  if (!await guard(request)) return bad("Unauthorized.", 401);
  try {
    const id = Number((await request.json())?.id);
    if (!Number.isInteger(id)) return bad("Invalid request.");
    const { count } = await used(id);
    if (count > 0) return bad("This departure has active bookings. Close it instead of deleting it.", 409);
    await db.delete(tourDepartures).where(and(eq(tourDepartures.id, id)));
    return Response.json({ ok: true });
  } catch { return bad("Could not delete the departure.", 500); }
}
