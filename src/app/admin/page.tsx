import type { Metadata } from "next";
import { asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { ensureDatabaseSchema } from "@/db/bootstrap";
import {
  inquiries,
  subscribers,
  contentEntries,
  reviews,
  travelerUsers,
  tourRecords,
  bookings,
  bookingStatusHistory,
  tourDepartures,
  inquiryNotes,
} from "@/db/schema";
import { getExchangeRates, getFallbackRates } from "@/lib/exchange-rates";
import { getAdminTours } from "@/lib/tours-db";
import { adminConfigured, isAdmin } from "@/lib/auth";
import { getSiteData } from "@/lib/content";
import AdminDashboard, { AdminLogin } from "@/components/admin-dashboard";

export const metadata: Metadata = { title: "Administration", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!(await isAdmin())) {
    return (
      <section className="page-content">
        <div className="container admin-shell">
          <span className="eyebrow">
            <i />
            EXTREME WORLD
          </span>
          <h1 style={{ fontSize: 52, margin: "15px 0" }}>Administration</h1>
          <p>Secure access for the website administrator.</p>
          <AdminLogin configured={adminConfigured()} />
        </div>
      </section>
    );
  }

  const dbReady = await ensureDatabaseSchema();
  const [data, adminTours, rates, fallbackRates] = await Promise.all([
    getSiteData({ includeDrafts: true }),
    getAdminTours(),
    getExchangeRates().catch(() => null),
    getFallbackRates().catch(() => null),
  ]);

  let inquiryRows: (typeof inquiries.$inferSelect)[] = [];
  let subscriberRows: (typeof subscribers.$inferSelect)[] = [];
  let overrides: (typeof contentEntries.$inferSelect)[] = [];
  let reviewRows: (typeof reviews.$inferSelect)[] = [];
  let travelerRows: (typeof travelerUsers.$inferSelect)[] = [];
  let linked: {
    inquiry: typeof inquiries.$inferSelect;
    tourTitle: string | null;
    tourSlug: string | null;
    tourSection: string | null;
  }[] = [];
  let bookingRows: (typeof bookings.$inferSelect)[] = [];
  let historyRows: (typeof bookingStatusHistory.$inferSelect)[] = [];
  let departureRows: { d: typeof tourDepartures.$inferSelect; tourTitle: string }[] = [];
  let usedRows: { rows: unknown[] } = { rows: [] };
  let noteRows: (typeof inquiryNotes.$inferSelect)[] = [];

  if (dbReady) {
    try {
      [
        inquiryRows,
        subscriberRows,
        overrides,
        reviewRows,
        travelerRows,
        linked,
        bookingRows,
        historyRows,
        departureRows,
        usedRows,
        noteRows,
      ] = await Promise.all([
        db.select().from(inquiries).orderBy(desc(inquiries.createdAt)),
        db.select().from(subscribers).orderBy(desc(subscribers.createdAt)),
        db.select().from(contentEntries),
        db.select().from(reviews).orderBy(desc(reviews.createdAt)),
        db.select().from(travelerUsers).orderBy(desc(travelerUsers.createdAt)),
        db
          .select({
            inquiry: inquiries,
            tourTitle: tourRecords.title,
            tourSlug: tourRecords.slug,
            tourSection: tourRecords.section,
          })
          .from(inquiries)
          .leftJoin(tourRecords, eq(inquiries.tourId, tourRecords.id))
          .orderBy(desc(inquiries.createdAt)),
        db.select().from(bookings).orderBy(desc(bookings.createdAt)),
        db.select().from(bookingStatusHistory).orderBy(asc(bookingStatusHistory.createdAt)),
        db
          .select({ d: tourDepartures, tourTitle: tourRecords.title })
          .from(tourDepartures)
          .innerJoin(tourRecords, eq(tourDepartures.tourId, tourRecords.id))
          .orderBy(asc(tourDepartures.departureDate)),
        db.execute(
          sql`SELECT departure_id, COALESCE(SUM(travelers),0)::int AS used FROM bookings WHERE departure_id IS NOT NULL AND status IN ('pending','confirmed') GROUP BY departure_id`
        ),
        db.select().from(inquiryNotes).orderBy(asc(inquiryNotes.createdAt)),
      ]);
    } catch {
      // Fall back to empty operational lists if any table query fails
    }
  }

  const travelers = travelerRows.map((t) => ({
    id: t.id,
    name: t.name,
    email: t.email,
    phone: t.phone,
    country: t.country,
    hasAccount: Boolean(t.passwordHash),
    createdAt: t.createdAt.toISOString(),
    activity: linked
      .filter((row) => row.inquiry.travelerId === t.id)
      .map((row) => ({
        id: row.inquiry.id,
        kind: row.inquiry.kind,
        status: row.inquiry.status,
        createdAt: row.inquiry.createdAt.toISOString(),
        details: row.inquiry.details,
        tour: row.tourSlug ? { title: row.tourTitle!, slug: row.tourSlug, section: row.tourSection! } : null,
      })),
    bookings: bookingRows
      .filter((b) => b.travelerId === t.id)
      .map((b) => ({
        id: b.id,
        reference: b.reference,
        tourTitle: b.tourTitle,
        travelDate: b.travelDate,
        travelers: b.travelers,
        status: b.status,
      })),
  }));

  const usedBy = new Map((usedRows.rows as { departure_id: number; used: number }[]).map((r) => [r.departure_id, r.used]));
  const bookingData = bookingRows.map((b) => ({
    ...b,
    createdAt: b.createdAt.toISOString(),
    updatedAt: b.updatedAt.toISOString(),
    history: historyRows
      .filter((h) => h.bookingId === b.id)
      .map((h) => ({
        id: h.id,
        fromStatus: h.fromStatus,
        toStatus: h.toStatus,
        note: h.note,
        emailSent: h.emailSent,
        createdAt: h.createdAt.toISOString(),
      })),
  }));
  const departureData = departureRows.map(({ d, tourTitle }) => ({
    id: d.id,
    tourId: d.tourId,
    tourTitle,
    date: d.departureDate,
    capacity: d.capacity,
    status: d.status,
    note: d.note,
    used: usedBy.get(d.id) ?? 0,
  }));
  const inquiryData = inquiryRows.map((i) => ({
    ...i,
    notes: noteRows
      .filter((n) => n.inquiryId === i.id)
      .map((n) => ({ id: n.id, kind: n.kind, body: n.body, createdAt: n.createdAt.toISOString() })),
  }));
  const slugById = new Map(adminTours.map((t) => [t.id, t.slug]));
  const reviewData = reviewRows.map((r) => ({
    ...r,
    photo: r.photo,
    tourSlug: r.tourId ? slugById.get(r.tourId) ?? null : null,
  }));

  return (
    <section className="page-content">
      <div className="container admin-shell">
        <span className="eyebrow">
          <i />
          EXTREME WORLD
        </span>
        <h1 style={{ fontSize: 52, margin: "15px 0" }}>Website administration</h1>
        <p>Manage inquiries, content, prices, photos, your original logo and contact details.</p>
        <AdminDashboard
          data={JSON.parse(JSON.stringify(data))}
          inquiries={JSON.parse(JSON.stringify(inquiryData))}
          subscribers={JSON.parse(JSON.stringify(subscriberRows))}
          overrides={JSON.parse(JSON.stringify(overrides))}
          reviews={JSON.parse(JSON.stringify(reviewData))}
          adminTours={JSON.parse(JSON.stringify(adminTours))}
          travelers={JSON.parse(JSON.stringify(travelers))}
          bookings={JSON.parse(JSON.stringify(bookingData))}
          departures={departureData}
          rates={rates}
          fallbackRates={fallbackRates}
        />
      </div>
    </section>
  );
}
