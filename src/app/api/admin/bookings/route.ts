import { eq } from "drizzle-orm";
import { db } from "@/db";
import { bookingStatusHistory, bookings } from "@/db/schema";
import { isAdmin, validOrigin } from "@/lib/auth";
import { isBookingStatus } from "@/lib/bookings";
import { sendEmail } from "@/lib/email";

/** Update a booking's status (admin only). Every change is recorded in booking_status_history. */
export async function PATCH(request: Request) {
  if (!validOrigin(request) || !await isAdmin()) return Response.json({ error: "Unauthorized." }, { status: 401 });
  try {
    const body = await request.json();
    const id = Number(body?.id);
    const note = typeof body?.note === "string" ? body.note.trim().slice(0, 1000) : "";
    if (!Number.isInteger(id) || !isBookingStatus(body?.status)) return Response.json({ error: "Invalid request." }, { status: 400 });
    const [booking] = await db.select().from(bookings).where(eq(bookings.id, id)).limit(1);
    if (!booking) return Response.json({ error: "Booking not found." }, { status: 404 });
    if (booking.status === body.status && !note) return Response.json({ ok: true, unchanged: true });
    let emailed = false;
    if (booking.status !== body.status && (body.status === "confirmed" || body.status === "cancelled")) {
      emailed = await sendEmail(booking.email, `Your booking ${booking.reference} is ${body.status}`,
        body.status === "confirmed"
          ? `Dear ${booking.fullName},\n\nGood news — your booking ${booking.reference} for ${booking.tourTitle} on ${booking.travelDate} has been confirmed by our team.${note ? `\n\n${note}` : ""}\n\nEXTREME WORLD`
          : `Dear ${booking.fullName},\n\nYour booking ${booking.reference} for ${booking.tourTitle} on ${booking.travelDate} has been cancelled.${note ? `\n\n${note}` : ""}\n\nPlease contact us if you have any questions.\n\nEXTREME WORLD`);
    }
    await db.transaction(async (tx) => {
      await tx.update(bookings).set({ status: body.status, updatedAt: new Date() }).where(eq(bookings.id, id));
      await tx.insert(bookingStatusHistory).values({ bookingId: id, fromStatus: booking.status, toStatus: body.status, note, emailSent: emailed });
    });
    return Response.json({ ok: true, emailed });
  } catch { return Response.json({ error: "Could not update the booking." }, { status: 500 }); }
}
