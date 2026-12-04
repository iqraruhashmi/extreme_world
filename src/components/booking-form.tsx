"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarDays, Users } from "lucide-react";
import { useCurrency } from "@/components/currency";
import { CURRENCIES, PRICE_BASIS_LABEL, convertFromUsd, formatMoney } from "@/lib/currency";
import { ButtonSpinner, useToast } from "@/components/toast";

type Departure = { id: number; date: string; capacity: number; remaining: number; note: string };
type Props = { tour: { slug: string; title: string; image: string; imageAlt: string; duration: string; priceUsd: number | null; priceBasis: string | null; maxGroupSize: number | null }; departures: Departure[]; scheduled: boolean };

const fmtDate = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric" });
const newToken = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`);

export default function BookingForm({ tour, departures, scheduled }: Props) {
  const router = useRouter();
  const { notify } = useToast();
  const { currency, rates } = useCurrency();
  const [token] = useState(newToken);
  const [step, setStep] = useState<"details" | "summary">("details");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [values, setValues] = useState({ fullName: "", email: "", phone: "", whatsapp: "", travelDate: "", departureId: departures[0] ? String(departures[0].id) : "", adults: 2, children: 0, specialRequests: "" });
  const set = <K extends keyof typeof values>(key: K, value: (typeof values)[K]) => setValues((v) => ({ ...v, [key]: value }));
  const travelers = values.adults + values.children;
  const departure = departures.find((d) => String(d.id) === values.departureId) || null;
  const capacityLimit = Math.min(tour.maxGroupSize ?? Infinity, departure ? departure.remaining : Infinity);
  const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);

  const pricing = useMemo(() => {
    const usdTotal = !tour.priceUsd ? null : tour.priceBasis === "per_person" ? tour.priceUsd * travelers : tour.priceBasis === "per_group" ? tour.priceUsd : null;
    const code = convertFromUsd(1, currency, rates) === null ? "USD" : currency;
    const show = (usd: number) => formatMoney(convertFromUsd(usd, code, rates) ?? usd, code);
    return { usdTotal, code, unit: tour.priceUsd ? show(tour.priceUsd) : null, total: usdTotal !== null ? show(usdTotal) : null };
  }, [tour.priceUsd, tour.priceBasis, travelers, currency, rates]);

  function validate(): string {
    if (values.fullName.trim().length < 2) return "Please enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) return "Please enter a valid email address.";
    if (!/^\+?[0-9 ()-]{6,30}$/.test(values.phone.trim())) return "Please enter a valid phone number, including country code.";
    if (values.whatsapp && !/^\+?[0-9 ()-]{6,30}$/.test(values.whatsapp.trim())) return "Please enter a valid WhatsApp number or leave it blank.";
    if (values.adults < 1) return "At least one adult is required.";
    if (scheduled && !departure) return "Please choose an available departure date.";
    if (!scheduled && (!values.travelDate || values.travelDate < tomorrow)) return "Please choose a future travel date.";
    if (travelers > capacityLimit) return departure && departure.remaining < (tour.maxGroupSize ?? Infinity) ? `Only ${departure.remaining} spaces remain on this date.` : `This tour accepts up to ${tour.maxGroupSize} travelers.`;
    return "";
  }

  async function submit() {
    if (busy) return;
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/bookings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...values, tourSlug: tour.slug, currency: pricing.code, clientToken: token, departureId: scheduled ? Number(values.departureId) : undefined }) });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(json.error || "We could not submit your booking. Please try again.");
      notify({ kind: "success", title: "Booking submitted", message: `Reference ${json.reference} received.` });
      router.push(`/booking/confirmation?ref=${encodeURIComponent(json.reference)}&t=${encodeURIComponent(token)}`);
    } catch (failure) {
      const msg = failure instanceof Error ? failure.message : "Please try again.";
      setError(msg);
      notify({ kind: "error", title: "Booking failed", message: msg });
      setBusy(false);
      setStep("details");
    }
  }

  const basisNote = tour.priceUsd && tour.priceBasis ? PRICE_BASIS_LABEL[tour.priceBasis] : null;
  const summaryRows: [string, string][] = [
    ["Tour", tour.title], ["Duration", tour.duration],
    [scheduled ? "Departure" : "Preferred date", scheduled && departure ? fmtDate(departure.date) : values.travelDate ? fmtDate(values.travelDate) : "—"],
    ["Travelers", `${values.adults} ${values.adults === 1 ? "adult" : "adults"}${values.children ? `, ${values.children} ${values.children === 1 ? "child" : "children"}` : ""} (${travelers} total)`],
    ["Lead traveler", values.fullName], ["Email", values.email], ["Phone", values.phone], ...(values.whatsapp ? [["WhatsApp", values.whatsapp] as [string, string]] : []),
    ["Tour price", pricing.unit ? `${pricing.unit}${basisNote ? ` ${basisNote}` : ""}` : "Price on request"], ["Currency", `${CURRENCIES[pricing.code].name} (${pricing.code})`],
    ["Estimated total", pricing.total ?? "To be confirmed by our team"],
  ];

  return <div className="booking-layout">
    <div className="journey-form booking-form">
      {error && <p className="form-error" role="alert">{error}</p>}
      {step === "details" ? <form onSubmit={(e) => { e.preventDefault(); const problem = validate(); if (problem) { setError(problem); return; } setError(""); setStep("summary"); window.scrollTo({ top: 0, behavior: "smooth" }); }} noValidate>
        <h3 className="booking-step"><span>1</span> Travel details</h3>
        <div className="form-grid">
          {scheduled ? <label className="full-field">Departure date <span>*</span>
            {departures.length ? <select value={values.departureId} onChange={(e) => set("departureId", e.target.value)} required>{departures.map((d) => <option key={d.id} value={d.id} disabled={d.remaining === 0}>{fmtDate(d.date)} — {d.remaining === 0 ? "Fully booked" : `${d.remaining} of ${d.capacity} spaces left`}{d.note ? ` · ${d.note}` : ""}</option>)}</select>
              : <span className="booking-closed">All scheduled departures are currently full or closed. Please contact us for alternative dates.</span>}
          </label> : <label className="full-field">Preferred travel date <span>*</span><input type="date" min={tomorrow} value={values.travelDate} onChange={(e) => set("travelDate", e.target.value)} required /><small className="booking-hint">Availability for your preferred date will be checked and confirmed by our team.</small></label>}
          <label>Adults <span>*</span><input type="number" min={1} max={50} value={values.adults} onChange={(e) => set("adults", Math.max(0, Math.floor(Number(e.target.value) || 0)))} required /></label>
          <label>Children<input type="number" min={0} max={50} value={values.children} onChange={(e) => set("children", Math.max(0, Math.floor(Number(e.target.value) || 0)))} /></label>
          <p className="full-field booking-travelers"><Users size={15} /> Total travelers: <strong>{travelers}</strong>{Number.isFinite(capacityLimit) && <> · maximum {capacityLimit}</>}</p>
        </div>
        <h3 className="booking-step"><span>2</span> Your details</h3>
        <div className="form-grid">
          <label className="full-field">Full name <span>*</span><input value={values.fullName} onChange={(e) => set("fullName", e.target.value)} maxLength={160} autoComplete="name" required /></label>
          <label>Email address <span>*</span><input type="email" value={values.email} onChange={(e) => set("email", e.target.value)} maxLength={254} autoComplete="email" required /></label>
          <label>Phone number <span>*</span><input type="tel" value={values.phone} onChange={(e) => set("phone", e.target.value)} maxLength={60} autoComplete="tel" placeholder="+44 7700 900000" required /></label>
          <label className="full-field">WhatsApp number<input type="tel" value={values.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} maxLength={60} placeholder="If different from your phone" /></label>
          <label className="full-field">Special requests<textarea rows={4} value={values.specialRequests} onChange={(e) => set("specialRequests", e.target.value)} maxLength={3000} placeholder="Dietary needs, accessibility, room preferences…" /></label>
        </div>
        <button type="submit" className="button button-dark" disabled={scheduled && !departures.some((d) => d.remaining > 0)}>REVIEW BOOKING SUMMARY <ArrowRight size={16} /></button>
      </form> : <div>
        <h3 className="booking-step"><span>3</span> Review your booking</h3>
        <dl className="booking-summary">{summaryRows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        {values.specialRequests && <p className="booking-requests"><strong>Special requests:</strong> {values.specialRequests}</p>}
        <div className="notice">Submitting sends a <strong>booking request</strong> with status <strong>Pending</strong>. It is confirmed only after our team checks availability and contacts you. No payment is taken on this website.{pricing.code !== "USD" && pricing.usdTotal ? ` Amounts in ${pricing.code} are converted from USD at today's rate.` : ""}</div>
        <div className="booking-actions"><button type="button" className="tm-ghost" onClick={() => setStep("details")} disabled={busy}><ArrowLeft size={15} /> Edit details</button><button type="button" className="button button-dark" onClick={submit} disabled={busy}>{busy ? <><ButtonSpinner size={16} /><span>SUBMITTING…</span></> : <><span>SUBMIT BOOKING REQUEST</span> <ArrowRight size={16} /></>}</button></div>
      </div>}
    </div>
    <aside className="detail-sidebar booking-side">
      <img src={tour.image} alt={tour.imageAlt} className="booking-side-img" />
      <h3>{tour.title}</h3>
      <div className="fact-row"><small>DURATION</small><span>{tour.duration}</span></div>
      <div className="fact-row"><small><CalendarDays size={11} /> DATE</small><span>{scheduled ? (departure ? fmtDate(departure.date) : "—") : values.travelDate ? fmtDate(values.travelDate) : "Choose a date"}</span></div>
      <div className="fact-row"><small>TRAVELERS</small><span>{travelers}</span></div>
      <div className="fact-row"><small>TOUR PRICE</small><span>{pricing.unit ? `${pricing.unit}${basisNote ? ` ${basisNote}` : ""}` : "Price on request"}</span></div>
      <div className="fact-row booking-total"><small>ESTIMATED TOTAL ({pricing.code})</small><span>{pricing.total ?? "To be confirmed"}</span></div>
      {!pricing.total && <p className="detail-hero-caption">{tour.priceUsd ? "Pricing basis is being configured; our team will confirm the total." : "This tour's price will be confirmed by our team."}</p>}
    </aside>
  </div>;
}
