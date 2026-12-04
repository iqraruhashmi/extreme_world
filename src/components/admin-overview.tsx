"use client";
import { AlertTriangle, CalendarCheck, CalendarClock, Compass, Inbox, ListChecks, Star, Users } from "lucide-react";
import type { AdminTour } from "@/lib/tours-db";
import type { BookingRow, InquiryRow } from "@/components/admin-management";
import { statusLabel } from "@/lib/inquiry-status";

type Review = { id: number; status: string };

export function AdminOverview({ tours, bookings, inquiries, reviews, customers, onNavigate }: { tours: AdminTour[]; bookings: BookingRow[]; inquiries: InquiryRow[]; reviews: Review[]; customers: number; onNavigate: (tab: string) => void }) {
  const missingPrice = tours.filter((t) => t.status === "published" && !t.priceUsd).length;
  const cards = [
    { label: "Published tours", value: tours.filter((t) => t.status === "published").length, sub: `${tours.filter((t) => t.section === "tours").length} tours · ${tours.filter((t) => t.section === "trekking").length} treks`, icon: Compass, tab: "Tours" },
    { label: "Total bookings", value: bookings.length, sub: `${bookings.filter((b) => b.status === "completed").length} completed`, icon: ListChecks, tab: "Bookings" },
    { label: "Pending bookings", value: bookings.filter((b) => b.status === "pending").length, sub: "Awaiting confirmation", icon: CalendarClock, tab: "Bookings" },
    { label: "Confirmed bookings", value: bookings.filter((b) => b.status === "confirmed").length, sub: `${bookings.filter((b) => b.status === "cancelled").length} cancelled`, icon: CalendarCheck, tab: "Bookings" },
    { label: "New inquiries", value: inquiries.filter((i) => i.status === "new").length, sub: `${inquiries.filter((i) => i.kind === "custom-tour").length} Custom Tour · ${inquiries.filter((i) => i.kind === "soul-of-hunza").length} Soul of Hunza`, icon: Inbox, tab: "Inquiries" },
    { label: "Pending reviews", value: reviews.filter((r) => r.status === "pending").length, sub: `${reviews.filter((r) => r.status === "approved").length} published`, icon: Star, tab: "Reviews" },
    { label: "Total customers", value: customers, sub: "Unique traveler profiles", icon: Users, tab: "Customers" },
    { label: "Tours missing a price", value: missingPrice, sub: missingPrice ? "Shown as “Price on request”" : "All published tours priced", icon: AlertTriangle, tab: "Tours", warn: missingPrice > 0 },
  ];
  const recent = [...bookings.map((b) => ({ key: `b${b.id}`, when: b.createdAt, who: b.fullName, what: `Booking ${b.reference} · ${b.tourTitle}`, status: b.status, tab: "Bookings" })), ...inquiries.map((i) => ({ key: `i${i.id}`, when: i.createdAt, who: i.name, what: `${i.kind === "custom-tour" ? "Custom Tour" : i.kind === "soul-of-hunza" ? "Soul of Hunza" : "Inquiry"} · ${i.details.experience || i.details.package || i.details.destination || "General"}`, status: i.status, tab: "Inquiries" }))].sort((a, b) => b.when.localeCompare(a.when)).slice(0, 6);
  return <div>
    <h2 style={{ fontSize: 34 }}>Dashboard overview</h2>
    <p>Select a card to manage that section.</p>
    <div className="ov-grid ov-grid-4">{cards.map(({ label, value, sub, icon: Icon, tab, warn }) => <button type="button" key={label} className={`ov-card ${warn ? "ov-warn" : ""}`} onClick={() => onNavigate(tab)}><Icon size={20} /><strong>{value}</strong><span>{label}</span><small>{sub}</small></button>)}</div>
    <h3 className="ov-subhead">Latest activity</h3>
    <div className="ov-recent">{recent.map((r) => <button type="button" key={r.key} onClick={() => onNavigate(r.tab)}><span className={`admin-review-status ${["confirmed", "completed", "accepted"].includes(r.status) ? "approved" : ["cancelled", "rejected"].includes(r.status) ? "rejected" : "pending"}`}>{statusLabel(r.status).toUpperCase()}</span><strong>{r.who}</strong><span>{r.what}</span><small>{new Date(r.when).toLocaleDateString("en-GB")}</small></button>)}{recent.length === 0 && <p style={{ padding: 14 }}>No bookings or inquiries yet.</p>}</div>
  </div>;
}
