import type { Metadata } from "next";
import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { CheckCircle2 } from "lucide-react";
import { db } from "@/db";
import { bookings } from "@/db/schema";
import { CURRENCIES, formatMoney, isCurrency, PRICE_BASIS_LABEL } from "@/lib/currency";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Booking Request Received", robots: { index: false, follow: false } };
type Props = { searchParams: Promise<{ ref?: string; t?: string }> };

/** Shown only with the private token issued at submission, so references alone reveal nothing. */
export default async function BookingConfirmation({ searchParams }: Props) {
  const { ref = "", t = "" } = await searchParams;
  const [booking] = /^EW-\d{6}-[A-Z0-9]{5}$/.test(ref) && /^[A-Za-z0-9-]{16,64}$/.test(t)
    ? await db.select().from(bookings).where(and(eq(bookings.reference, ref), eq(bookings.clientToken, t))).limit(1).catch(() => [])
    : [];
  if (!booking) return <section className="page-content"><div className="container"><div className="empty-state"><h1 style={{ fontSize: 40 }}>Booking not found</h1><p style={{ margin: "14px 0 22px" }}>This confirmation link is invalid or has expired. If you submitted a booking, please contact us with your reference.</p><Link href="/tours" className="button button-dark">BROWSE TOURS</Link></div></div></section>;
  const code = isCurrency(booking.currency) ? booking.currency : "USD";
  const total = booking.totalInCurrency ? formatMoney(Number(booking.totalInCurrency), code, { exact: true }) : null;
  const date = new Date(`${booking.travelDate}T00:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return <section className="page-content booking-confirmation"><div className="container">
    <div className="success-box"><CheckCircle2 size={44} /><span className="eyebrow">BOOKING REQUEST RECEIVED</span><h1 style={{ fontSize: 44, margin: "12px 0" }}>Thank you, {booking.fullName.split(" ")[0]}.</h1>
      <p>Your booking reference is</p><p className="booking-ref">{booking.reference}</p>
      <p>Status: <strong className="booking-status pending">Pending</strong> — this is a request, not yet a confirmed reservation. Our team will check availability and contact you at <strong>{booking.email}</strong>. No payment has been taken.</p>
    </div>
    <dl className="booking-summary booking-summary-wide">
      {([["Tour", booking.tourTitle], ["Travel date", date], ["Travelers", `${booking.adults} adults${booking.children ? `, ${booking.children} children` : ""} (${booking.travelers} total)`], ["Currency", `${CURRENCIES[code].name} (${code})`], ["Estimated total", total ? `${total}${booking.priceBasis ? ` (${PRICE_BASIS_LABEL[booking.priceBasis]} pricing)` : ""}` : "To be confirmed by our team"], ["Submitted", booking.createdAt.toLocaleString("en-GB")]] as [string, string][]).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
    </dl>
    <p className="detail-hero-caption" style={{ textAlign: "center", marginTop: 18 }}>{code !== "USD" && total ? `Converted from USD ${booking.totalUsd?.toLocaleString("en-US")} at the rate on the day you booked (1 USD = ${Number(booking.exchangeRate).toFixed(4)} ${code}).` : ""} Please keep your reference for any correspondence.</p>
    <div style={{ display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap", marginTop: 26 }}><Link href={`/tours/${booking.tourSlug}`} className="text-link">BACK TO TOUR</Link><Link href="/tours" className="button button-dark">EXPLORE MORE TOURS</Link></div>
  </div></section>;
}
