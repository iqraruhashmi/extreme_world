"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, Mail, MessageCircle, Phone, RefreshCw, Search, Trash2 } from "lucide-react";
import { CURRENCIES, formatMoney, isCurrency, PRICE_BASIS_LABEL, type ExchangeRates } from "@/lib/currency";
import { PIPELINE_STATUSES, statusLabel } from "@/lib/inquiry-status";

export type BookingRow = { id: number; reference: string; tourId: number | null; tourTitle: string; tourSlug: string; travelDate: string; fullName: string; email: string; phone: string; whatsapp: string; adults: number; children: number; travelers: number; unitPriceUsd: number | null; priceBasis: string | null; totalUsd: number | null; currency: string; exchangeRate: string; totalInCurrency: string | null; specialRequests: string; status: string; createdAt: string; departureId: number | null; history: { id: number; fromStatus: string | null; toStatus: string; note: string; emailSent: boolean; createdAt: string }[] };
export type DepartureRow = { id: number; tourId: number; tourTitle: string; date: string; capacity: number; status: string; note: string; used: number };
export type InquiryRow = { id: number; kind?: string; name: string; email: string; status: string; createdAt: string; details: Record<string, string>; notes?: { id: number; kind: string; body: string; createdAt: string }[] };
export type ReviewRow = { id: number; name: string; tripName: string; rating: number; body: string; photo: string | null; status: string; createdAt: string; scope?: string; tourSlug?: string | null };
type TourOption = { id: number; title: string; section: string };

async function send(url: string, method: string, body: unknown) {
  const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(json.error || "Request failed.");
  return json;
}
const fmtDate = (iso: string) => new Date(iso.length === 10 ? `${iso}T00:00:00` : iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
function bookingAmount(b: Pick<BookingRow, "totalInCurrency" | "currency" | "totalUsd">) {
  if (!b.totalUsd) return "To be confirmed";
  const code = isCurrency(b.currency) ? b.currency : "USD";
  const local = b.totalInCurrency ? formatMoney(Number(b.totalInCurrency), code, { exact: true }) : formatMoney(b.totalUsd, "USD");
  return code === "USD" ? local : `${local} (USD ${b.totalUsd.toLocaleString("en-US")})`;
}
const BOOKING_STATUSES = ["pending", "confirmed", "cancelled", "completed"];
const statusClass = (s: string) => ["confirmed", "completed", "accepted"].includes(s) ? "approved" : ["cancelled", "rejected"].includes(s) ? "rejected" : "pending";

/* ---------------- Booking management ---------------- */
export function AdminBookingsManager({ bookings, departures, tours }: { bookings: BookingRow[]; departures: DepartureRow[]; tours: TourOption[] }) {
  const router = useRouter();
  const [view, setView] = useState<"bookings" | "availability">("bookings");
  const [list, setList] = useState(bookings);
  useEffect(() => setList(bookings), [bookings]);
  const [query, setQuery] = useState(""); const [tourFilter, setTourFilter] = useState(""); const [status, setStatus] = useState("all"); const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const shown = useMemo(() => list.filter((b) => (status === "all" || b.status === status) && (!tourFilter || String(b.tourId) === tourFilter) && (!from || b.travelDate >= from) && (!to || b.travelDate <= to)
    && `${b.reference} ${b.fullName} ${b.email}`.toLowerCase().includes(query.trim().toLowerCase())), [list, status, tourFilter, from, to, query]);
  const selected = list.find((b) => b.id === open) || null;

  return <div>
    <div className="tm-table-head"><div><h2 style={{ fontSize: 34 }}>Booking Management</h2><p>Booking requests start as <strong>Pending</strong> and become Confirmed only when you confirm them.</p></div>
      <div className="admin-tabs"><button type="button" className={view === "bookings" ? "selected" : ""} onClick={() => setView("bookings")}>Bookings ({list.length})</button><button type="button" className={view === "availability" ? "selected" : ""} onClick={() => setView("availability")}>Availability & capacity</button></div></div>
    {message && <p className="admin-notice" role="status">{message}</p>}
    {view === "availability" ? <AdminAvailability departures={departures} tours={tours} onMessage={setMessage} /> : <>
      <div className="bm-filters">
        <label className="bm-search"><Search size={15} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Reference, name or email" aria-label="Search bookings" /></label>
        <label>Tour<select value={tourFilter} onChange={(e) => setTourFilter(e.target.value)}><option value="">All tours</option>{tours.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}</select></label>
        <label>Travel from<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label>Travel to<input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
      </div>
      <div className="admin-tabs" style={{ margin: "12px 0" }}>{["all", ...BOOKING_STATUSES].map((s) => <button key={s} type="button" className={status === s ? "selected" : ""} onClick={() => setStatus(s)}>{statusLabel(s)} ({s === "all" ? list.length : list.filter((b) => b.status === s).length})</button>)}</div>
      <div className="tm-table-wrap"><table className="tm-table">
        <thead><tr><th>Reference</th><th>Customer</th><th>Tour</th><th>Travel date</th><th>Travelers</th><th>Amount</th><th>Created</th><th>Status</th></tr></thead>
        <tbody>{shown.length === 0 ? <tr><td colSpan={8} className="tm-empty">{list.length ? "No bookings match these filters." : "No bookings yet. Bookings submitted on tour pages appear here."}</td></tr> : shown.map((b) => <tr key={b.id} className={open === b.id ? "bm-active" : ""}>
          <td data-label="Reference"><button type="button" className="bm-ref" onClick={() => setOpen(open === b.id ? null : b.id)}>{b.reference}</button></td>
          <td data-label="Customer"><strong>{b.fullName}</strong><small>{b.email}</small></td>
          <td data-label="Tour">{b.tourTitle}</td>
          <td data-label="Travel date">{fmtDate(b.travelDate)}</td>
          <td data-label="Travelers">{b.travelers}</td>
          <td data-label="Amount">{bookingAmount(b)}</td>
          <td data-label="Created">{fmtDate(b.createdAt)}</td>
          <td data-label="Status"><span className={`admin-review-status ${statusClass(b.status)}`}>{b.status.toUpperCase()}</span></td>
        </tr>)}</tbody>
      </table></div>
      {selected && <BookingDetail booking={selected} onSaved={(next, info) => { setList((l) => l.map((b) => b.id === next.id ? next : b)); setMessage(info); router.refresh(); }} onClose={() => setOpen(null)} />}
    </>}
  </div>;
}

function BookingDetail({ booking, onSaved, onClose }: { booking: BookingRow; onSaved: (b: BookingRow, info: string) => void; onClose: () => void }) {
  const [next, setNext] = useState(booking.status); const [note, setNote] = useState(""); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  useEffect(() => { setNext(booking.status); setNote(""); setError(""); }, [booking.id, booking.status]);
  const code = isCurrency(booking.currency) ? booking.currency : "USD";
  async function save() {
    if (next !== booking.status && ["cancelled"].includes(next) && !confirm(`Change ${booking.reference} to ${next.toUpperCase()}?`)) return;
    setBusy(true); setError("");
    try {
      const json = await send("/api/admin/bookings", "PATCH", { id: booking.id, status: next, note });
      const entry = { id: Date.now(), fromStatus: booking.status, toStatus: next, note, emailSent: !!json.emailed, createdAt: new Date().toISOString() };
      onSaved({ ...booking, status: next, history: [...booking.history, entry] }, `${booking.reference} updated to ${next.toUpperCase()}.${["confirmed", "cancelled"].includes(next) && next !== booking.status ? (json.emailed ? " Customer notified by email." : " Email not sent (email service not configured) — please contact the customer directly.") : ""}`);
      setNote("");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not update."); } finally { setBusy(false); }
  }
  return <section className="bm-detail" aria-label={`Booking ${booking.reference}`}>
    <div className="bm-detail-head"><div><span className="eyebrow">BOOKING {booking.reference}</span><h3>{booking.tourTitle}</h3></div><button type="button" className="tm-ghost" onClick={onClose}>Close</button></div>
    <div className="bm-grid">
      <div><h4>Customer</h4><p><strong>{booking.fullName}</strong></p><p className="bm-links"><a href={`mailto:${booking.email}?subject=${encodeURIComponent(`Your booking ${booking.reference}`)}`}><Mail size={13} /> {booking.email}</a><a href={`tel:${booking.phone}`}><Phone size={13} /> {booking.phone}</a>{booking.whatsapp && <a href={`https://wa.me/${booking.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={13} /> {booking.whatsapp}</a>}</p></div>
      <div><h4>Trip</h4><p>{fmtDate(booking.travelDate)}{booking.departureId ? " · scheduled departure" : " · preferred date (check availability)"}</p><p>{booking.adults} adults{booking.children ? `, ${booking.children} children` : ""} · {booking.travelers} travelers</p></div>
      <div><h4>Amount</h4><p>{bookingAmount(booking)}</p><p className="bm-muted">{booking.unitPriceUsd ? `Base $${booking.unitPriceUsd.toLocaleString("en-US")} ${booking.priceBasis ? PRICE_BASIS_LABEL[booking.priceBasis] : "(basis not set)"}` : "No price set at booking time"} · {CURRENCIES[code].name}{code !== "USD" ? ` @ ${Number(booking.exchangeRate).toFixed(4)}` : ""}</p></div>
    </div>
    {booking.specialRequests && <p className="bm-requests"><strong>Special requests:</strong> {booking.specialRequests}</p>}
    <div className="bm-status"><label>Booking status<select value={next} onChange={(e) => setNext(e.target.value)}>{BOOKING_STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}</select></label><label className="bm-note">Note (saved in history{["confirmed", "cancelled"].includes(next) ? "; included in the customer email when email is configured" : ""})<input value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} /></label><button type="button" className="tm-create" disabled={busy || (next === booking.status && !note.trim())} onClick={save}>{busy ? "Saving…" : "Update status"}</button></div>
    {error && <p className="form-error" role="alert">{error}</p>}
    <h4>Status history</h4>
    <ol className="bm-history">{[...booking.history].reverse().map((h) => <li key={h.id}><strong>{h.fromStatus ? `${statusLabel(h.fromStatus)} → ` : ""}{statusLabel(h.toStatus)}</strong> <span>{new Date(h.createdAt).toLocaleString("en-GB")}</span>{h.note && <p>{h.note}</p>}{h.emailSent && <small>Email sent</small>}</li>)}</ol>
  </section>;
}

function AdminAvailability({ departures, tours, onMessage }: { departures: DepartureRow[]; tours: TourOption[]; onMessage: (m: string) => void }) {
  const router = useRouter();
  const [tourId, setTourId] = useState(tours[0] ? String(tours[0].id) : "");
  const [form, setForm] = useState({ date: "", capacity: "12", note: "" });
  const [busy, setBusy] = useState(false);
  const rows = departures.filter((d) => String(d.tourId) === tourId).sort((a, b) => a.date.localeCompare(b.date));
  const act = async (fn: () => Promise<unknown>, ok: string) => { setBusy(true); try { await fn(); onMessage(ok); router.refresh(); } catch (e) { onMessage(e instanceof Error ? e.message : "Request failed."); } finally { setBusy(false); } };
  return <div>
    <p className="tm-hint">Tours with scheduled departures only accept bookings on those dates, up to the remaining capacity. Tours without departures accept a preferred date, which your team confirms.</p>
    <label className="tm-search">Tour<select value={tourId} onChange={(e) => setTourId(e.target.value)}>{tours.map((t) => <option key={t.id} value={t.id}>{t.title} ({t.section === "trekking" ? "Trekking" : "Tours"})</option>)}</select></label>
    <form className="bm-add" onSubmit={(e) => { e.preventDefault(); act(() => send("/api/admin/departures", "POST", { tourId: Number(tourId), date: form.date, capacity: Number(form.capacity), note: form.note }), "Departure added."); setForm({ ...form, date: "", note: "" }); }}>
      <label>Departure date<input type="date" required min={new Date().toISOString().slice(0, 10)} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
      <label>Capacity<input type="number" required min={1} max={500} value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} /></label>
      <label>Note (optional)<input maxLength={300} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="e.g. Blossom season" /></label>
      <button type="submit" className="tm-create" disabled={busy || !tourId}><CalendarPlus size={15} /> Add departure</button>
    </form>
    <div className="tm-table-wrap"><table className="tm-table">
      <thead><tr><th>Date</th><th>Capacity</th><th>Booked</th><th>Remaining</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody>{rows.length === 0 ? <tr><td colSpan={6} className="tm-empty">No scheduled departures — this tour accepts preferred-date requests.</td></tr> : rows.map((d) => <tr key={d.id}>
        <td data-label="Date"><strong>{fmtDate(d.date)}</strong>{d.note && <small>{d.note}</small>}</td>
        <td data-label="Capacity"><input className="bm-cap" type="number" min={Math.max(1, d.used)} max={500} defaultValue={d.capacity} aria-label={`Capacity for ${d.date}`} onBlur={(e) => { const v = Number(e.target.value); if (v !== d.capacity) act(() => send("/api/admin/departures", "PATCH", { id: d.id, capacity: v }), "Capacity updated."); }} /></td>
        <td data-label="Booked">{d.used}</td>
        <td data-label="Remaining">{Math.max(0, d.capacity - d.used)}</td>
        <td data-label="Status"><span className={`admin-review-status ${d.status === "open" ? "approved" : "rejected"}`}>{d.status.toUpperCase()}</span></td>
        <td data-label="Actions"><div className="tm-row-actions"><button type="button" disabled={busy} onClick={() => act(() => send("/api/admin/departures", "PATCH", { id: d.id, status: d.status === "open" ? "closed" : "open" }), d.status === "open" ? "Departure closed." : "Departure reopened.")}>{d.status === "open" ? "Close" : "Reopen"}</button><button type="button" className="tm-danger" disabled={busy} onClick={() => { if (confirm("Delete this departure?")) act(() => send("/api/admin/departures", "DELETE", { id: d.id }), "Departure deleted."); }}><Trash2 size={13} /> Delete</button></div></td>
      </tr>)}</tbody>
    </table></div>
  </div>;
}

/* ---------------- Inquiry management ---------------- */
const TYPE_LABEL: Record<string, string> = { "custom-tour": "Custom Tour", "soul-of-hunza": "Soul of Hunza", journey: "Tour & general", chat: "Message" };
export function AdminInquiries({ inquiries }: { inquiries: InquiryRow[] }) {
  const [list, setList] = useState(inquiries);
  useEffect(() => setList(inquiries), [inquiries]);
  const [type, setType] = useState("custom-tour"); const [status, setStatus] = useState("all"); const [query, setQuery] = useState(""); const [open, setOpen] = useState<number | null>(null); const [message, setMessage] = useState("");
  const ofType = list.filter((i) => type === "all" || (i.kind || "journey") === type);
  const shown = ofType.filter((i) => (status === "all" || i.status === status) && `${i.name} ${i.email} ${Object.values(i.details).join(" ")}`.toLowerCase().includes(query.toLowerCase()));
  const statuses = Array.from(new Set([...PIPELINE_STATUSES, ...ofType.map((i) => i.status)]));
  async function setInquiryStatus(id: number, value: string) { try { await send("/api/admin/inquiries", "PATCH", { id, status: value }); setList((l) => l.map((i) => i.id === id ? { ...i, status: value } : i)); } catch (e) { setMessage(e instanceof Error ? e.message : "Could not update."); } }
  async function addNote(id: number, kind: string, body: string) { const json = await send("/api/admin/inquiries", "POST", { inquiryId: id, kind, body }); setList((l) => l.map((i) => i.id === id ? { ...i, notes: [...(i.notes || []), json.note] } : i)); }
  async function remove(id: number) { if (!confirm("Permanently delete this inquiry?")) return; try { await send("/api/admin/content", "DELETE", { inquiryId: id }); setList((l) => l.filter((i) => i.id !== id)); } catch (e) { setMessage(e instanceof Error ? e.message : "Could not delete."); } }
  return <div>
    <h2 style={{ fontSize: 34 }}>Inquiry Management</h2>
    <p>Custom Tour and Soul of Hunza inquiries are personalised requests, kept separate from bookings.</p>
    {message && <p className="admin-notice" role="alert">{message}</p>}
    <div className="admin-tabs" style={{ margin: "14px 0" }}>{["custom-tour", "soul-of-hunza", "journey", "all"].map((t) => <button key={t} type="button" className={type === t ? "selected" : ""} onClick={() => { setType(t); setStatus("all"); }}>{t === "all" ? "All" : TYPE_LABEL[t]} ({t === "all" ? list.length : list.filter((i) => (i.kind || "journey") === t).length})</button>)}</div>
    <div className="bm-filters"><label className="bm-search"><Search size={15} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, email, destination…" aria-label="Search inquiries" /></label><label>Status<select value={status} onChange={(e) => setStatus(e.target.value)}><option value="all">All statuses</option>{statuses.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}</select></label></div>
    {shown.length === 0 && <p style={{ marginTop: 20 }}>No inquiries here yet.</p>}
    {shown.map((i) => <article key={i.id} className="admin-inquiry iq-card">
      <button type="button" className="tv-head" aria-expanded={open === i.id} onClick={() => setOpen(open === i.id ? null : i.id)}>
        <span className="tv-who"><strong>{i.name}</strong><small>{TYPE_LABEL[i.kind || "journey"]} · {i.details.experience || i.details.package || i.details.destination || "General"} · {new Date(i.createdAt).toLocaleString("en-GB")} · #{i.id}</small></span>
        <span className={`admin-review-status ${statusClass(i.status)}`}>{statusLabel(i.status).toUpperCase()}</span>
      </button>
      {open === i.id && <InquiryDetail inquiry={i} statuses={statuses} onStatus={(v) => setInquiryStatus(i.id, v)} onNote={(k, b) => addNote(i.id, k, b)} onDelete={() => remove(i.id)} />}
    </article>)}
  </div>;
}

function InquiryDetail({ inquiry, statuses, onStatus, onNote, onDelete }: { inquiry: InquiryRow; statuses: string[]; onStatus: (v: string) => void; onNote: (kind: string, body: string) => Promise<void>; onDelete: () => void }) {
  const [text, setText] = useState(""); const [kind, setKind] = useState("note"); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const d = inquiry.details;
  const fields: [string, string | undefined][] = [["Destinations", d.destinations || d.destination], ["Experience / package", d.experience || d.package], ["Travel dates", d.preferredDates || [d.arrivalDate, d.departureDate].filter(Boolean).join(" → ")], ["Travelers", d.travelers || [d.adults && `${d.adults} adults`, d.children && d.children !== "0" && `${d.children} children`].filter(Boolean).join(", ")], ["Budget", d.budget], ["Travel preferences", d.preferences], ["Accommodation", d.accommodation], ["Transportation", d.transport], ["Nationality / country", [d.nationality, d.country].filter(Boolean).join(" / ")], ["Special requirements", d.requests]];
  return <div className="tv-body">
    <div className="tv-contact"><a href={`mailto:${inquiry.email}`}><Mail size={14} /> {inquiry.email}</a>{d.phone && <a href={`tel:${d.phone}`}><Phone size={14} /> {d.phone}</a>}{(d.whatsapp || d.phone) && <a href={`https://wa.me/${(d.whatsapp || d.phone).replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={14} /> WhatsApp</a>}</div>
    <dl className="tv-details">{fields.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    <div className="bm-status"><label>Status<select value={inquiry.status} onChange={(e) => onStatus(e.target.value)}>{statuses.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}</select></label><button type="button" className="tm-ghost tm-danger" onClick={onDelete}><Trash2 size={13} /> Delete</button></div>
    <h4>Notes & responses</h4>
    {(inquiry.notes || []).length === 0 ? <p className="bm-muted">No notes yet.</p> : <ol className="bm-history">{(inquiry.notes || []).map((n) => <li key={n.id}><strong>{n.kind === "response" ? "Response sent" : "Internal note"}</strong> <span>{new Date(n.createdAt).toLocaleString("en-GB")}</span><p>{n.body}</p></li>)}</ol>}
    <form className="iq-note" onSubmit={async (e) => { e.preventDefault(); if (!text.trim()) return; setBusy(true); setError(""); try { await onNote(kind, text); setText(""); } catch (err) { setError(err instanceof Error ? err.message : "Could not save."); } finally { setBusy(false); } }}>
      <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Note type"><option value="note">Internal note</option><option value="response">Record a response sent</option></select>
      <textarea rows={2} value={text} maxLength={5000} onChange={(e) => setText(e.target.value)} placeholder={kind === "note" ? "Visible to admins only" : "Summarise what you sent the customer"} aria-label="Note text" />
      <button type="submit" className="tm-create" disabled={busy || !text.trim()}>{busy ? "Saving…" : "Save"}</button>
    </form>
    {error && <p className="form-error" role="alert">{error}</p>}
  </div>;
}

/* ---------------- Review management ---------------- */
export function AdminReviews({ reviews, tours }: { reviews: ReviewRow[]; tours: { slug: string; title: string }[] }) {
  const router = useRouter();
  const [list, setList] = useState(reviews); useEffect(() => setList(reviews), [reviews]);
  const [status, setStatus] = useState("pending"); const [tour, setTour] = useState(""); const [message, setMessage] = useState("");
  const shown = list.filter((r) => (status === "all" || r.status === status) && (!tour || (tour === "__site" ? r.scope !== "tour" : r.tourSlug === tour)));
  async function moderate(id: number, next: string) { try { await send("/api/admin/reviews", "PATCH", { id, status: next }); setList((l) => l.map((r) => r.id === id ? { ...r, status: next } : r)); router.refresh(); } catch (e) { setMessage(e instanceof Error ? e.message : "Could not update review."); } }
  async function remove(id: number) { if (!confirm("Permanently delete this review?")) return; try { await send("/api/admin/reviews", "DELETE", { id }); setList((l) => l.filter((r) => r.id !== id)); router.refresh(); } catch (e) { setMessage(e instanceof Error ? e.message : "Could not delete review."); } }
  return <div>
    <h2 style={{ fontSize: 34 }}>Review Management</h2>
    <p>Only approved reviews appear publicly. Approving a tour review updates that tour&apos;s average rating automatically.</p>
    {message && <p className="admin-notice" role="alert">{message}</p>}
    <div className="bm-filters"><label>Tour<select value={tour} onChange={(e) => setTour(e.target.value)}><option value="">All tours</option><option value="__site">General site reviews</option>{tours.map((t) => <option key={t.slug} value={t.slug}>{t.title}</option>)}</select></label></div>
    <div className="admin-tabs" style={{ margin: "12px 0" }}>{["pending", "approved", "rejected", "all"].map((f) => <button key={f} type="button" className={status === f ? "selected" : ""} onClick={() => setStatus(f)}>{statusLabel(f)} ({list.filter((r) => (f === "all" || r.status === f) && (!tour || (tour === "__site" ? r.scope !== "tour" : r.tourSlug === tour))).length})</button>)}</div>
    {shown.length === 0 && <p style={{ marginTop: 20 }}>No reviews here.</p>}
    {shown.map((r) => <div className="admin-inquiry admin-review" key={r.id}>
      <div className="admin-review-head">{r.photo ? <img src={r.photo} alt={`Photo of ${r.name}`} /> : null}<div><h3>{r.name}</h3><p>{r.scope === "tour" ? <>Tour review · {r.tourSlug ? <a href={`/tours/${r.tourSlug}#reviews`} target="_blank" rel="noopener noreferrer">{r.tripName}</a> : `${r.tripName} (tour removed)`}</> : <>Site review · {r.tripName}</>} · <span aria-label={`${r.rating} out of 5 stars`}>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span> · {new Date(r.createdAt).toLocaleString("en-GB")} · #{r.id}</p></div><span className={`admin-review-status ${r.status}`}>{r.status.toUpperCase()}</span></div>
      <pre>{r.body}</pre>
      <div className="admin-actions">{r.status !== "approved" && <button className="primary" onClick={() => moderate(r.id, "approved")}>Approve</button>}{r.status !== "rejected" && <button onClick={() => moderate(r.id, "rejected")}>Reject</button>}<button onClick={() => remove(r.id)}>Delete</button></div>
    </div>)}
  </div>;
}

/* ---------------- Currency & exchange-rate settings ---------------- */
export function AdminCurrency({ rates, fallback }: { rates: ExchangeRates; fallback: { rates?: { EUR: number; GBP: number }; updatedAt?: string } | null }) {
  const [current, setCurrent] = useState(rates); const [fb, setFb] = useState({ EUR: String(fallback?.rates?.EUR ?? ""), GBP: String(fallback?.rates?.GBP ?? "") }); const [busy, setBusy] = useState(false); const [message, setMessage] = useState("");
  const sourceLabel = { api: "Live from the exchange-rate API", cache: "Cached API rates", fallback: "Admin fallback rates (API unavailable)", none: "Unavailable — only USD is offered" }[current.source];
  return <div>
    <h2 style={{ fontSize: 34 }}>Currency & exchange rates</h2>
    <p>Tour prices are stored in USD only. EUR and GBP are converted using European Central Bank reference rates (Frankfurter API), refreshed every 6 hours and shared across the whole site.</p>
    {message && <p className="admin-notice" role="status">{message}</p>}
    <div className="ov-grid">{(["USD", "EUR", "GBP"] as const).map((code) => <div key={code} className="ov-card"><strong>{CURRENCIES[code].symbol}</strong><span>{CURRENCIES[code].name} ({code})</span><small>{code === "USD" ? "Base currency" : current.rates[code] ? `1 USD = ${current.rates[code].toFixed(4)} ${code} · $1,000 = ${formatMoney(1000 * current.rates[code], code)}` : "Unavailable"}</small></div>)}</div>
    <p><strong>Source:</strong> {sourceLabel}{current.fetchedAt ? ` · updated ${new Date(current.fetchedAt).toLocaleString("en-GB")}` : ""}{current.stale ? " · ⚠ rates may be out of date" : ""}</p>
    <button type="button" className="tm-create" disabled={busy} onClick={async () => { setBusy(true); try { const json = await send("/api/admin/exchange-rates", "POST", { action: "refresh" }); setCurrent(json.rates); setMessage(json.error || "Rates refreshed from the API."); } catch (e) { setMessage(e instanceof Error ? e.message : "Refresh failed."); } finally { setBusy(false); } }}><RefreshCw size={15} /> Refresh rates now</button>
    <h3 className="ov-subhead" style={{ marginTop: 30 }}>Fallback rates</h3>
    <p className="tm-hint">Used only if the API cannot be reached and no recent rates are stored. Leave blank to offer USD only in that situation.</p>
    <form className="bm-add" onSubmit={async (e) => { e.preventDefault(); setBusy(true); try { await send("/api/admin/exchange-rates", "POST", { action: "fallback", EUR: Number(fb.EUR), GBP: Number(fb.GBP) }); setMessage("Fallback rates saved."); } catch (err) { setMessage(err instanceof Error ? err.message : "Could not save."); } finally { setBusy(false); } }}>
      <label>1 USD = EUR<input type="number" step="0.0001" min="0.01" max="9.99" required value={fb.EUR} onChange={(e) => setFb({ ...fb, EUR: e.target.value })} /></label>
      <label>1 USD = GBP<input type="number" step="0.0001" min="0.01" max="9.99" required value={fb.GBP} onChange={(e) => setFb({ ...fb, GBP: e.target.value })} /></label>
      <button type="submit" className="tm-create" disabled={busy}>Save fallback rates</button>
    </form>
  </div>;
}
