"use client";
import { useEffect, useRef, useState } from "react";
import AdminDashboard from "@/components/admin-dashboard";
import { buildPreviewStore, type PreviewStore } from "@/lib/admin-preview-data";
import type { AdminTour } from "@/lib/tours-db";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value));

/**
 * Wraps the real AdminDashboard with mock data. Requests to /api/admin/* are answered in the browser from
 * local preview state, so every button works without touching the server or database.
 */
export default function AdminPreview() {
  const [store, setStore] = useState<PreviewStore>(() => buildPreviewStore());
  const storeRef = useRef(store);
  storeRef.current = store;

  useEffect(() => {
    const realFetch = window.fetch.bind(window);
    const commit = (next: PreviewStore) => { storeRef.current = next; setStore(next); };

    async function handle(url: URL, method: string, init?: RequestInit): Promise<Response> {
      const s = clone(storeRef.current);
      const body = typeof init?.body === "string" ? JSON.parse(init.body || "{}") : {};
      const route = url.pathname;
      if (route === "/api/admin/auth" && method === "DELETE") { window.location.href = "/admin"; return json({ ok: true }); }
      if (route === "/api/admin/uploads") {
        const form = init?.body instanceof FormData ? init.body : new FormData();
        const files = form.getAll("files").filter((f): f is File => f instanceof File);
        if (!files.length) return json({ error: "Please choose at least one image." }, 400);
        const bad = files.find((f) => !["image/jpeg", "image/png", "image/webp"].includes(f.type));
        if (bad) return json({ error: `${bad.name}: use JPG, PNG or WebP images.` }, 400);
        await new Promise((r) => setTimeout(r, 250));
        return json({ ok: true, paths: files.map(() => "/images/hunza-hero.jpg") });
      }
      if (route === "/api/admin/content") {
        if (method === "PATCH") {
          s.inquiries = s.inquiries.map((i) => i.id === body.id ? { ...i, status: body.status } : i);
          s.travelers = s.travelers.map((t) => ({ ...t, activity: t.activity.map((a) => a.id === body.id ? { ...a, status: body.status } : a) }));
        } else if (method === "DELETE" && body.inquiryId) {
          s.inquiries = s.inquiries.filter((i) => i.id !== body.inquiryId);
          s.travelers = s.travelers.map((t) => ({ ...t, activity: t.activity.filter((a) => a.id !== body.inquiryId) }));
        } else if (method === "POST" && body.type === "settings") {
          s.data.settings = body.data;
        } else if (method === "POST" && body.type === "destination" && body.data) {
          const item = { ...body.data, slug: body.slug };
          const list = s.data.destinations as { slug: string }[];
          s.data.destinations = list.some((d) => d.slug === body.slug)
            ? list.map((d) => (d.slug === body.slug ? item : d))
            : [item, ...list];
        }
        commit(s); return json({ ok: true });
      }
      if (route === "/api/admin/bookings" && method === "PATCH") {
        const b = s.bookings.find((x) => x.id === body.id); if (!b) return json({ error: "Booking not found." }, 404);
        s.bookings = s.bookings.map((x) => x.id === body.id ? { ...x, status: body.status, history: [...x.history, { id: Date.now(), fromStatus: x.status, toStatus: body.status, note: body.note || "", emailSent: false, createdAt: new Date().toISOString() }] } : x);
        s.departures = s.departures.map((d) => d.id === b.departureId ? { ...d, used: s.bookings.filter((x) => x.departureId === d.id && ["pending", "confirmed"].includes(x.status)).reduce((n, x) => n + x.travelers, 0) } : d);
        s.travelers = s.travelers.map((tv) => ({ ...tv, bookings: (tv.bookings || []).map((x) => x.id === body.id ? { ...x, status: body.status } : x) }));
        commit(s); return json({ ok: true, emailed: false });
      }
      if (route === "/api/admin/departures") {
        if (method === "POST") { if (!body.date || !(body.capacity >= 1)) return json({ error: "Choose a valid future date." }, 400); if (s.departures.some((d) => d.tourId === body.tourId && d.date === body.date)) return json({ error: "This tour already has a departure on that date." }, 409); const tour = s.tours.find((x) => x.id === body.tourId); s.departures = [...s.departures, { id: Date.now(), tourId: body.tourId, tourTitle: tour?.title || "", date: body.date, capacity: body.capacity, status: "open", note: body.note || "", used: 0 }]; }
        if (method === "PATCH") { const d = s.departures.find((x) => x.id === body.id); if (!d) return json({ error: "Departure not found." }, 404); if (body.capacity !== undefined && body.capacity < d.used) return json({ error: `Capacity cannot be lower than the ${d.used} travelers already booked.` }, 400); s.departures = s.departures.map((x) => x.id === body.id ? { ...x, ...(body.capacity !== undefined ? { capacity: body.capacity } : {}), ...(body.status ? { status: body.status } : {}) } : x); }
        if (method === "DELETE") { const d = s.departures.find((x) => x.id === body.id); if (d && d.used > 0) return json({ error: "This departure has active bookings. Close it instead of deleting it." }, 409); s.departures = s.departures.filter((x) => x.id !== body.id); }
        commit(s); return json({ ok: true });
      }
      if (route === "/api/admin/inquiries") {
        if (method === "PATCH") s.inquiries = s.inquiries.map((i) => i.id === body.id ? { ...i, status: body.status } : i);
        if (method === "POST") { const note = { id: Date.now(), kind: body.kind === "response" ? "response" : "note", body: String(body.body || ""), createdAt: new Date().toISOString() }; s.inquiries = s.inquiries.map((i) => i.id === body.inquiryId ? { ...i, notes: [...(i.notes || []), note] } : i); commit(s); return json({ ok: true, note }); }
        commit(s); return json({ ok: true });
      }
      if (route === "/api/admin/exchange-rates") {
        if (body.action === "fallback") return json({ ok: true });
        s.rates = { ...s.rates, fetchedAt: new Date().toISOString(), source: "api" }; commit(s); return json({ ok: true, rates: s.rates });
      }
      if (route === "/api/admin/reviews") {
        if (method === "PATCH") s.reviews = s.reviews.map((r) => r.id === body.id ? { ...r, status: body.status } : r);
        if (method === "DELETE") s.reviews = s.reviews.filter((r) => r.id !== body.id);
        commit(s); return json({ ok: true });
      }
      if (route === "/api/admin/tours") {
        const now = new Date().toISOString();
        const normalize = (b: Record<string, unknown>, base?: AdminTour): AdminTour => {
          const n = (v: unknown) => v === "" || v === null || v === undefined ? null : Number(v);
          return { ...(base || {}), ...b, id: base?.id ?? Math.max(0, ...s.tours.map((t) => t.id)) + 1, durationDays: n(b.durationDays), durationNights: n(b.durationNights), priceUsd: n(b.priceUsd), pricePkr: n(b.pricePkr), maxGroupSize: n(b.maxGroupSize), sortOrder: n(b.sortOrder) ?? 0,
            itinerary: ((b.itinerary as AdminTour["itinerary"]) || []).map((d, i) => ({ ...d, dayNumber: i + 1 })), createdAt: base?.createdAt ?? now, updatedAt: now } as AdminTour;
        };
        const validate = (b: Record<string, unknown>, id?: number) => {
          if (!String(b.title || "").trim()) return "Tour title is required.";
          if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(b.slug || ""))) return "URL slug may contain lowercase letters, numbers and single hyphens only.";
          if (!String(b.summary || "").trim()) return "Short description is required.";
          if (s.tours.some((t) => t.slug === b.slug && t.id !== id)) return "Another tour already uses this URL slug.";
          if (b.status === "published" && !b.image) return "Add a cover image before publishing.";
          if (((b.itinerary as { title?: string }[]) || []).some((d, i) => !String(d.title || "").trim() && i >= 0)) return "Every itinerary day needs a title.";
          return null;
        };
        if (method === "POST") { const error = validate(body); if (error) return json({ error }, 400); s.tours = [normalize(body), ...s.tours]; }
        else if (method === "PUT") { const base = s.tours.find((t) => t.id === body.id); if (!base) return json({ error: "Tour not found." }, 404); const error = validate(body, body.id); if (error) return json({ error }, 400); s.tours = s.tours.map((t) => t.id === body.id ? normalize(body, base) : t); }
        else if (method === "PATCH") { const base = s.tours.find((t) => t.id === body.id); if (!base) return json({ error: "Tour not found." }, 404); if (body.status === "published" && !base.image) return json({ error: "Add a cover image before publishing." }, 400); s.tours = s.tours.map((t) => t.id === body.id ? { ...t, status: body.status, updatedAt: now } : t); }
        else if (method === "DELETE") s.tours = s.tours.filter((t) => t.id !== body.id);
        await new Promise((r) => setTimeout(r, 250));
        commit(s); return json({ ok: true });
      }
      return json({ ok: true });
    }

    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url, window.location.origin);
      if (url.origin === window.location.origin && url.pathname.startsWith("/api/admin/")) return handle(url, (init?.method || "GET").toUpperCase(), init);
      return realFetch(input, init);
    };
    return () => { window.fetch = realFetch; };
  }, []);

  return <>
    <div className="admin-preview-banner" role="status"><strong>Preview mode</strong> — sample data only. Changes stay in this browser tab and are never saved. <button type="button" onClick={() => { if (confirm("Reset all preview data?")) setStore(buildPreviewStore()); }}>Reset preview data</button></div>
    <AdminDashboard preview data={JSON.parse(JSON.stringify(store.data))} inquiries={store.inquiries} subscribers={store.subscribers} overrides={[]} reviews={store.reviews} adminTours={store.tours} travelers={store.travelers} bookings={store.bookings} departures={store.departures} rates={store.rates} fallbackRates={null} />
  </>;
}
