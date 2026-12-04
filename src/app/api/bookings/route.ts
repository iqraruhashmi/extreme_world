import { and, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { bookingStatusHistory, bookings, tourDepartures, tourRecords } from "@/db/schema";
import { validOrigin } from "@/lib/auth";
import { bookingReference, calculateTotalUsd } from "@/lib/bookings";
import { isCurrency, type CurrencyCode } from "@/lib/currency";
import { getExchangeRates } from "@/lib/exchange-rates";
import { sendEmail } from "@/lib/email";
import { ensureToursSeeded, findOrCreateTraveler } from "@/lib/tours-db";
import { getCurrentTraveler } from "@/lib/traveler-auth";

class BookingError extends Error { constructor(message: string, public status = 400) { super(message); } }
const attempts = new Map<string, { count: number; until: number }>();
const clean = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) : "";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[0-9 ()-]{6,30}$/;

export async function POST(request: Request) {
  if (!validOrigin(request)) return Response.json({ error: "Please submit your booking from this website." }, { status: 403 });
  try {
    await ensureToursSeeded();
    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new BookingError("Invalid booking request.");
    if (raw.website) return Response.json({ error: "Invalid booking request." }, { status: 400 });

    const clientToken = clean(raw.clientToken, 64);
    if (!/^[A-Za-z0-9-]{16,64}$/.test(clientToken)) throw new BookingError("Invalid booking session. Please reload the page.");
    // Duplicate submission (double click / retry): return the original booking instead of creating another.
    const [existing] = await db.select({ reference: bookings.reference }).from(bookings).where(eq(bookings.clientToken, clientToken)).limit(1);
    if (existing) return Response.json({ ok: true, reference: existing.reference, duplicate: true });

    const now = Date.now();
    for (const [key, value] of attempts) if (value.until < now) attempts.delete(key);
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const entry = attempts.get(ip) || { count: 0, until: now + 60 * 60 * 1000 };
    if (entry.count >= 8) throw new BookingError("Too many booking attempts. Please try again later or contact us on WhatsApp.", 429);

    const fullName = clean(raw.fullName, 160), email = clean(raw.email, 254).toLowerCase(), phone = clean(raw.phone, 60), whatsapp = clean(raw.whatsapp, 60), specialRequests = clean(raw.specialRequests, 3000);
    if (fullName.length < 2) throw new BookingError("Please enter your full name.");
    if (!EMAIL.test(email)) throw new BookingError("Please enter a valid email address.");
    if (!PHONE.test(phone)) throw new BookingError("Please enter a valid phone number, including country code.");
    if (whatsapp && !PHONE.test(whatsapp)) throw new BookingError("Please enter a valid WhatsApp number or leave it blank.");
    const adults = Number(raw.adults), children = Number(raw.children ?? 0);
    if (!Number.isInteger(adults) || adults < 1 || adults > 50) throw new BookingError("Please enter at least 1 adult (maximum 50).");
    if (!Number.isInteger(children) || children < 0 || children > 50) throw new BookingError("Please enter a valid number of children.");
    const travelers = adults + children;
    const currency: CurrencyCode = isCurrency(raw.currency) ? raw.currency : "USD";
    const slug = clean(raw.tourSlug, 180);

    const [tour] = await db.select().from(tourRecords).where(and(eq(tourRecords.slug, slug), eq(tourRecords.status, "published"))).limit(1);
    if (!tour) throw new BookingError("This tour is not available for booking.", 404);
    if (!tour.bookingEnabled) throw new BookingError("Online booking is currently closed for this tour. Please contact us.");
    if (tour.maxGroupSize && travelers > tour.maxGroupSize) throw new BookingError(`This tour accepts up to ${tour.maxGroupSize} travelers per booking.`);

    const today = new Date().toISOString().slice(0, 10);
    const rates = await getExchangeRates();
    const rate = currency === "USD" ? 1 : rates.rates[currency];
    if (!rate) throw new BookingError(`${currency} pricing is temporarily unavailable. Please choose USD.`);
    const totalUsd = calculateTotalUsd(tour.priceUsd, tour.priceBasis, travelers);
    const totalInCurrency = totalUsd === null ? null : (Math.round(totalUsd * rate * 100) / 100).toFixed(2);

    const reference = await db.transaction(async (tx) => {
      const scheduled = await tx.select({ id: tourDepartures.id }).from(tourDepartures).where(and(eq(tourDepartures.tourId, tour.id), gte(tourDepartures.departureDate, today))).limit(1);
      let departureId: number | null = null;
      let travelDate = clean(raw.travelDate, 10);
      if (scheduled.length) {
        // Tour has managed departures: a valid open departure with enough remaining capacity is required.
        departureId = Number(raw.departureId);
        if (!Number.isInteger(departureId)) throw new BookingError("Please choose one of the available departure dates.");
        const locked = await tx.execute(sql`SELECT id, departure_date::text AS date, capacity, status FROM tour_departures WHERE id = ${departureId} AND tour_id = ${tour.id} FOR UPDATE`);
        const departure = locked.rows[0] as { id: number; date: string; capacity: number; status: string } | undefined;
        if (!departure || departure.status !== "open" || departure.date < today) throw new BookingError("That departure date is no longer available. Please choose another.", 409);
        const used = await tx.execute(sql`SELECT COALESCE(SUM(travelers), 0)::int AS used FROM bookings WHERE departure_id = ${departureId} AND status IN ('pending','confirmed')`);
        const remaining = departure.capacity - Number((used.rows[0] as { used: number }).used);
        if (travelers > remaining) throw new BookingError(remaining > 0 ? `Only ${remaining} ${remaining === 1 ? "space remains" : "spaces remain"} on this date.` : "This departure is fully booked. Please choose another date.", 409);
        travelDate = departure.date;
      } else {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(travelDate) || Number.isNaN(Date.parse(travelDate))) throw new BookingError("Please choose your preferred travel date.");
        if (travelDate <= today) throw new BookingError("Please choose a future travel date.");
        if (travelDate > new Date(Date.now() + 2 * 365 * 86_400_000).toISOString().slice(0, 10)) throw new BookingError("Please choose a date within the next two years.");
      }
      const session = await getCurrentTraveler();
      const travelerId = session?.id ?? await findOrCreateTraveler({ name: fullName, email, phone });
      const ref = bookingReference();
      const [created] = await tx.insert(bookings).values({
        reference: ref, clientToken, tourId: tour.id, tourTitle: tour.title, tourSlug: tour.slug, departureId, travelerId, travelDate,
        fullName, email, phone, whatsapp, adults, children, travelers, unitPriceUsd: tour.priceUsd, priceBasis: tour.priceBasis,
        totalUsd, currency, exchangeRate: String(rate), totalInCurrency, specialRequests, status: "pending",
      }).returning({ id: bookings.id });
      await tx.insert(bookingStatusHistory).values({ bookingId: created.id, fromStatus: null, toStatus: "pending", note: "Booking submitted by customer" });
      return ref;
    });
    entry.count++; attempts.set(ip, entry);

    const emailed = await sendEmail(email, `Booking request received – ${reference}`,
      `Dear ${fullName},\n\nThank you for your booking request for ${tour.title}.\nReference: ${reference}\nStatus: Pending (not yet confirmed)\n\nOur team will review availability and contact you to confirm. No payment has been taken.\n\nEXTREME WORLD`);
    if (emailed) await db.update(bookingStatusHistory).set({ emailSent: true }).where(sql`booking_id = (SELECT id FROM bookings WHERE reference = ${reference})`);
    return Response.json({ ok: true, reference, emailed });
  } catch (error) {
    if (error instanceof BookingError) return Response.json({ error: error.message }, { status: error.status });
    console.error("Booking failed", error);
    return Response.json({ error: "We could not save your booking. Nothing was submitted — please try again." }, { status: 500 });
  }
}
