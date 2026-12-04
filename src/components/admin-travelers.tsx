"use client";
import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, ExternalLink, Mail, Phone } from "lucide-react";

export type TravelerActivity = { id: number; kind: string; status: string; createdAt: string; details: Record<string, string>; tour: { title: string; slug: string; section: string } | null };
export type TravelerBooking = { id: number; reference: string; tourTitle: string; travelDate: string; travelers: number; status: string };
export type TravelerProfile = { id: number; name: string; email: string; phone: string | null; country: string | null; hasAccount: boolean; createdAt: string; activity: TravelerActivity[]; bookings?: TravelerBooking[] };

const STATUSES = ["new", "contacted", "confirmed", "cancelled", "closed"];
const kindLabel = (kind: string) => kind === "custom-tour" ? "Custom tour inquiry" : kind === "chat" ? "Message" : "Tour inquiry / booking";

export default function AdminTravelers({ travelers }: { travelers: TravelerProfile[] }) {
  const [list, setList] = useState(travelers);
  useEffect(() => { setList(travelers); }, [travelers]);
  const [open, setOpen] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const shown = useMemo(() => list.filter((t) => `${t.name} ${t.email} ${t.activity.map((a) => a.tour?.title || a.details.package || "").join(" ")}`.toLowerCase().includes(query.toLowerCase())), [list, query]);

  async function updateStatus(travelerId: number, inquiryId: number, status: string) {
    const response = await fetch("/api/admin/content", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: inquiryId, status }) });
    if (!response.ok) { setMessage("Could not update the status."); return; }
    setList((current) => current.map((t) => t.id !== travelerId ? t : { ...t, activity: t.activity.map((a) => a.id === inquiryId ? { ...a, status } : a) }));
  }

  return <div>
    <h2 style={{ fontSize: 34 }}>Customer Management</h2>
    <p>One profile per customer email. Bookings and inquiries — submitted while signed in or with the same email — are linked to the same profile.</p>
    {message && <p className="admin-notice" role="alert">{message}</p>}
    <label className="tm-search">Search<input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, email or tour…" /></label>
    {shown.length === 0 && <p style={{ marginTop: 20 }}>No travelers yet.</p>}
    <div className="tv-list">{shown.map((t) => {
      const isOpen = open === t.id;
      const toursAsked = [...new Set(t.activity.map((a) => a.tour?.title || a.details.package).filter(Boolean))];
      return <article className="admin-inquiry tv-card" key={t.id}>
        <button type="button" className="tv-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : t.id)}>
          <span className="tv-avatar" aria-hidden="true">{t.name.split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase()}</span>
          <span className="tv-who"><strong>{t.name}</strong><small>{t.email} · {t.hasAccount ? "Registered account" : "Guest profile"} · since {new Date(t.createdAt).toLocaleDateString()}</small></span>
          <span className="tv-count">{(t.bookings || []).length} bookings · {t.activity.length} inquiries</span>
          {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </button>
        {toursAsked.length > 0 && <p className="tv-tours"><strong>Tours:</strong> {toursAsked.join(" · ")}</p>}
        {isOpen && <div className="tv-body">
          <div className="tv-contact"><a href={`mailto:${t.email}`}><Mail size={14} /> {t.email}</a>{t.phone && <a href={`tel:${t.phone}`}><Phone size={14} /> {t.phone}</a>}{t.country && <span>{t.country}</span>}</div>
          {(t.bookings || []).length > 0 && <><h4>Bookings</h4><ul className="tv-bookings">{t.bookings!.map((b) => <li key={b.id}><strong>{b.reference}</strong> · {b.tourTitle} · {new Date(`${b.travelDate}T00:00:00`).toLocaleDateString("en-GB")} · {b.travelers} travelers <span className={`admin-review-status ${b.status === "confirmed" || b.status === "completed" ? "approved" : b.status === "cancelled" ? "rejected" : "pending"}`}>{b.status.toUpperCase()}</span></li>)}</ul><h4>Inquiries</h4></>}
          {t.activity.length === 0 ? <p>No inquiries yet.</p> : <ol className="tv-activity">{t.activity.map((a) => <li key={a.id}>
            <div className="tv-activity-head">
              <div><span className="eyebrow">{kindLabel(a.kind)} · #{a.id}</span><h4>{a.tour ? <a href={`/tours/${a.tour.slug}`} target="_blank" rel="noopener noreferrer">{a.tour.title} <ExternalLink size={13} /></a> : (a.details.package || a.details.destination || "General inquiry")}</h4><small>{new Date(a.createdAt).toLocaleString()}{a.tour ? ` · ${a.tour.section === "trekking" ? "Trekking" : "Tours"}` : ""}</small></div>
              <label className="tv-status">Status<select value={a.status} onChange={(e) => updateStatus(t.id, a.id, e.target.value)}>{STATUSES.map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}</select></label>
            </div>
            <dl className="tv-details">{Object.entries(a.details).filter(([k, v]) => v && !["destinationSlugs", "tourSlug"].includes(k)).map(([k, v]) => <div key={k}><dt>{k.replace(/([A-Z])/g, " $1")}</dt><dd>{v}</dd></div>)}</dl>
          </li>)}</ol>}
        </div>}
      </article>;
    })}</div>
  </div>;
}
