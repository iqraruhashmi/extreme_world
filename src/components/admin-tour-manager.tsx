"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Eye, ImagePlus, Pencil, Plus, Trash2, X } from "lucide-react";
import type { AdminTour, TourSection } from "@/lib/tours-db";

type Day = { title: string; description: string; image: string | null; overnight: string | null; travelTime: string | null };
type Form = Omit<AdminTour, "id" | "createdAt" | "updatedAt" | "itinerary" | "durationDays" | "durationNights" | "priceUsd" | "priceBasis" | "maxGroupSize" | "sortOrder"> & {
  id?: number; durationDays: string; durationNights: string; priceUsd: string; priceBasis: string; maxGroupSize: string; sortOrder: string; itinerary: Day[];
};

const slugify = (value: string) => value.toLowerCase().replace(/['’]/g, "").replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 180);
const numberText = (value: number | null | undefined) => (value ?? "") === "" || value === null || value === undefined ? "" : String(value);

function blank(section: TourSection): Form {
  return { slug: "", section, status: "draft", title: "", subtitle: "", summary: "", description: "", category: section === "trekking" ? "Trekking" : "", region: "", durationDays: "", durationNights: "", durationLabel: "", priceUsd: "", priceBasis: "", bookingEnabled: true, difficulty: "", bestTime: "", groupSize: "", maxGroupSize: "", accommodation: "", transport: "", meals: "", startLocation: "", endLocation: "", route: "", travelNotes: "", durationNotes: "", flightPlan: "", fairyMeadowsNotes: "", arrivalNight: null, featured: false, signature: false, image: "", imageAlt: "", gallery: [], heroImages: [], highlights: [], activities: [], included: [], excluded: [], faqs: [], sortOrder: "0", itinerary: [] };
}
function toForm(tour: AdminTour): Form {
  return { ...tour, durationDays: numberText(tour.durationDays), durationNights: numberText(tour.durationNights), priceUsd: numberText(tour.priceUsd), priceBasis: tour.priceBasis || "", maxGroupSize: numberText(tour.maxGroupSize), sortOrder: numberText((tour as AdminTour & { sortOrder?: number }).sortOrder ?? 0), itinerary: tour.itinerary.map(({ title, description, image, overnight, travelTime }) => ({ title, description, image, overnight, travelTime })) };
}

/** Uploads one file per request so each request stays under hosting body-size limits. */
async function uploadFiles(files: FileList | File[], folder: string, name: string): Promise<string[]> {
  const paths: string[] = [];
  for (const file of Array.from(files)) {
    const body = new FormData();
    body.set("folder", folder); body.set("name", name || "tour"); body.append("files", file);
    const response = await fetch("/api/admin/uploads", { method: "POST", body });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(json.error || (response.status === 413 ? `${file.name} is too large to upload.` : "Upload failed."));
    paths.push(...(json.paths as string[]));
  }
  return paths;
}

function StringList({ label, items, onChange, placeholder }: { label: string; items: string[]; onChange: (items: string[]) => void; placeholder: string }) {
  const [draft, setDraft] = useState("");
  const add = () => { const value = draft.trim(); if (value) { onChange([...items, value]); setDraft(""); } };
  return <div className="tm-list"><span className="tm-label">{label}</span>
    {items.map((item, i) => <div className="tm-list-row" key={`${i}-${item}`}><input value={item} aria-label={`${label} item ${i + 1}`} onChange={(e) => onChange(items.map((v, j) => j === i ? e.target.value : v))} /><button type="button" aria-label={`Move ${label} item ${i + 1} up`} disabled={i === 0} onClick={() => { const next = [...items]; [next[i - 1], next[i]] = [next[i], next[i - 1]]; onChange(next); }}><ArrowUp size={14} /></button><button type="button" aria-label={`Remove ${label} item ${i + 1}`} onClick={() => onChange(items.filter((_, j) => j !== i))}><X size={14} /></button></div>)}
    <div className="tm-list-row"><input value={draft} placeholder={placeholder} aria-label={`New ${label} item`} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} /><button type="button" className="tm-add" onClick={add}><Plus size={14} /> Add</button></div>
  </div>;
}

function ImageField({ label, images, multiple, folder, name, onChange, onError }: { label: string; images: string[]; multiple: boolean; folder: string; name: string; onChange: (images: string[]) => void; onError: (message: string) => void }) {
  const [busy, setBusy] = useState(false);
  async function pick(event: React.ChangeEvent<HTMLInputElement>) {
    // Copy the files first: resetting the input empties the browser's live FileList.
    const files = Array.from(event.target.files || []); event.target.value = "";
    if (!files.length) return;
    setBusy(true);
    try { const paths = await uploadFiles(files, folder, name); onChange(multiple ? [...images, ...paths] : paths.slice(0, 1)); }
    catch (error) { onError(error instanceof Error ? error.message : "Upload failed."); } finally { setBusy(false); }
  }
  return <div className="tm-images"><span className="tm-label">{label}</span>
    <div className="tm-image-grid">
      {images.map((src, i) => <figure key={`${src}-${i}`}><img src={src} alt="" /><figcaption>
        {multiple && <button type="button" aria-label="Move image earlier" disabled={i === 0} onClick={() => { const next = [...images]; [next[i - 1], next[i]] = [next[i], next[i - 1]]; onChange(next); }}><ArrowUp size={13} /></button>}
        <button type="button" aria-label="Remove image" onClick={() => onChange(images.filter((_, j) => j !== i))}><Trash2 size={13} /></button></figcaption></figure>)}
      <label className={`tm-upload ${busy ? "busy" : ""}`}><ImagePlus size={20} /><span>{busy ? "Uploading…" : images.length && !multiple ? "Replace" : "Upload"}</span><input type="file" accept="image/jpeg,image/png,image/webp" multiple={multiple} disabled={busy} onChange={pick} /></label>
    </div>
  </div>;
}

export default function AdminTourManager({ section, tours }: { section: TourSection; tours: AdminTour[] }) {
  const router = useRouter();
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const label = section === "trekking" ? "Trekking" : "Tours";
  const imageFolder = section === "trekking" ? "trekking" : "tours";
  const rows = useMemo(() => tours.filter((tour) => tour.section === section && `${tour.title} ${tour.slug} ${tour.category}`.toLowerCase().includes(query.toLowerCase())), [tours, section, query]);
  const rowsMissingPrice = tours.filter((tour) => tour.section === section && !tour.priceUsd).length;
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((current) => current ? { ...current, [key]: value } : current);

  async function request(method: string, body: unknown) {
    const response = await fetch("/api/admin/tours", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(json.error || "Request failed.");
    return json;
  }
  async function save(status?: "published" | "draft") {
    if (!form) return;
    setBusy(true); setMessage("");
    try {
      const payload = { ...form, status: status || form.status, itinerary: form.itinerary.map((day) => ({ ...day })) };
      await request(form.id ? "PUT" : "POST", payload);
      setMessage(`“${form.title}” saved${(status || form.status) === "published" ? " and published" : " as a draft"}.`);
      setForm(null); router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not save."); } finally { setBusy(false); }
  }
  async function toggle(tour: AdminTour) {
    try { await request("PATCH", { id: tour.id, status: tour.status === "published" ? "draft" : "published" }); setMessage(`“${tour.title}” ${tour.status === "published" ? "unpublished" : "published"}.`); router.refresh(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Could not update."); }
  }
  async function remove(tour: AdminTour) {
    if (!confirm(`Permanently delete “${tour.title}”? Its itinerary and uploaded images will be removed. Existing inquiries and reviews keep their history.`)) return;
    try { await request("DELETE", { id: tour.id }); setMessage(`“${tour.title}” deleted.`); router.refresh(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Could not delete."); }
  }

  if (form) {
    const day = (i: number, patch: Partial<Day>) => set("itinerary", form.itinerary.map((d, j) => j === i ? { ...d, ...patch } : d));
    const move = (i: number, delta: number) => { const next = [...form.itinerary]; const target = i + delta; if (target < 0 || target >= next.length) return; [next[i], next[target]] = [next[target], next[i]]; set("itinerary", next); };
    const text = (key: keyof Form, labelText: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => <label>{labelText}<input value={String(form[key] ?? "")} onChange={(e) => set(key, e.target.value as never)} {...props} /></label>;
    const area = (key: keyof Form, labelText: string, rows = 3) => <label className="tm-wide">{labelText}<textarea rows={rows} value={String(form[key] ?? "")} onChange={(e) => set(key, e.target.value as never)} /></label>;
    return <div className="tm-form-wrap">
      <div className="tm-form-head"><div><span className="eyebrow">{label.toUpperCase()}</span><h2 style={{ fontSize: 34 }}>{form.id ? `Edit “${form.title || "tour"}”` : `Create ${section === "trekking" ? "trekking tour" : "tour"}`}</h2></div><button type="button" className="tm-ghost" onClick={() => { if (confirm("Discard unsaved changes?")) setForm(null); }}>Cancel</button></div>
      {message && <p className="admin-notice" role="alert">{message}</p>}
      <form className="tm-form" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <fieldset><legend>Basic information</legend><div className="tm-grid">
          <label>Tour title *<input required maxLength={200} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value, slug: form.id || form.slug !== slugify(form.title) ? form.slug : slugify(e.target.value) })} /></label>
          <label>URL slug *<input required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={180} value={form.slug} onChange={(e) => set("slug", slugify(e.target.value))} /><small>/tours/{form.slug || "your-tour"}</small></label>
          <label className="tm-wide">Subtitle / tagline<input maxLength={300} value={form.subtitle} onChange={(e) => set("subtitle", e.target.value)} /></label>
          <label className="tm-wide">Short description *<textarea required rows={2} maxLength={1200} value={form.summary} onChange={(e) => set("summary", e.target.value)} /></label>
          {area("description", "Full description (blank line = new paragraph)", 6)}
          <label>Management table<select value={form.section} onChange={(e) => set("section", e.target.value as TourSection)}><option value="tours">Tours (Our Tours page)</option><option value="trekking">Trekking (Trekking page)</option></select></label>
          {text("category", "Category / type", { maxLength: 80, placeholder: "Culture, Scenic, Adventure…" })}
          {text("region", "Destination / region", { maxLength: 120 })}
          {text("difficulty", "Difficulty level", { maxLength: 80, placeholder: "Easy, Moderate, Challenging" })}
          {text("durationDays", "Duration – days", { type: "number", min: 0, max: 365 })}
          {text("durationNights", "Duration – nights", { type: "number", min: 0, max: 365 })}
          {text("durationLabel", "Duration label (optional)", { maxLength: 80, placeholder: "e.g. Flexible" })}
          {text("bestTime", "Best time to visit", { maxLength: 600 })}
          <label>Price (USD)<input type="number" min={0} step={1} value={form.priceUsd} placeholder="Leave blank if not yet set" onChange={(e) => set("priceUsd", e.target.value)} /><small>{form.priceUsd ? "EUR and GBP are converted automatically." : "⚠ Missing price — shown as “Price on request” until you add it."}</small></label>
          <label>Pricing basis<select value={form.priceBasis} onChange={(e) => set("priceBasis", e.target.value)}><option value="">Not configured</option><option value="per_person">Per person</option><option value="per_group">Per group</option></select><small>Used to calculate booking totals.</small></label>
          <label className="tm-check"><input type="checkbox" checked={form.bookingEnabled} onChange={(e) => set("bookingEnabled", e.target.checked)} /> Accept online bookings</label>
          {text("maxGroupSize", "Maximum group size", { type: "number", min: 1, max: 1000 })}
          {text("groupSize", "Group size description", { maxLength: 300 })}
          {text("sortOrder", "Display order", { type: "number", min: 0 })}
          <label>Status<select value={form.status} onChange={(e) => set("status", e.target.value as "published" | "draft")}><option value="draft">Draft</option><option value="published">Published</option></select></label>
          <label className="tm-check"><input type="checkbox" checked={form.featured} onChange={(e) => set("featured", e.target.checked)} /> Featured tour</label>
          <label className="tm-check"><input type="checkbox" checked={form.signature} onChange={(e) => set("signature", e.target.checked)} /> Signature Hunza collection</label>
        </div></fieldset>

        <fieldset><legend>Tour images</legend>
          <p className="tm-hint">Images are optimized and stored in <code>/assets/{imageFolder}</code> and <code>/assets/tour-gallery</code> via the tour database upload system.</p>
          <ImageField label="Cover image (required to publish)" images={form.image ? [form.image] : []} multiple={false} folder={imageFolder} name={form.slug || form.title} onChange={(imgs) => set("image", imgs[0] || "")} onError={setMessage} />
          <div className="tm-grid">{text("imageAlt", "Cover image description (alt text)", { maxLength: 300 })}</div>
          <ImageField label="Hero carousel images (shown at the top of the tour page)" images={form.heroImages} multiple folder={imageFolder} name={`${form.slug || form.title}-hero`} onChange={(imgs) => set("heroImages", imgs)} onError={setMessage} />
          <ImageField label="Gallery images" images={form.gallery} multiple folder="tour-gallery" name={`${form.slug || form.title}-gallery`} onChange={(imgs) => set("gallery", imgs)} onError={setMessage} />
        </fieldset>

        <fieldset><legend>Day-by-day itinerary <small>(no prices per day)</small></legend>
          {form.itinerary.length === 0 && <p className="tm-hint">No days yet. Add the first day below.</p>}
          {form.itinerary.map((d, i) => <div className="tm-day" key={i}>
            <div className="tm-day-head"><strong>DAY {String(i + 1).padStart(2, "0")}</strong><div><button type="button" aria-label={`Move day ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={14} /></button><button type="button" aria-label={`Move day ${i + 1} down`} disabled={i === form.itinerary.length - 1} onClick={() => move(i, 1)}><ArrowDown size={14} /></button><button type="button" aria-label={`Remove day ${i + 1}`} onClick={() => set("itinerary", form.itinerary.filter((_, j) => j !== i))}><Trash2 size={14} /></button></div></div>
            <div className="tm-grid">
              <label className="tm-wide">Day title *<input required maxLength={200} value={d.title} onChange={(e) => day(i, { title: e.target.value })} /></label>
              <label className="tm-wide">Description<textarea rows={3} maxLength={6000} value={d.description} onChange={(e) => day(i, { description: e.target.value })} /></label>
              <label>Overnight (optional)<input maxLength={600} value={d.overnight || ""} onChange={(e) => day(i, { overnight: e.target.value || null })} /></label>
              <label>Planning / travel time (optional)<input maxLength={600} value={d.travelTime || ""} onChange={(e) => day(i, { travelTime: e.target.value || null })} /></label>
            </div>
            <ImageField label="Day image (optional)" images={d.image ? [d.image] : []} multiple={false} folder="tour-gallery" name={`${form.slug || "tour"}-day-${i + 1}`} onChange={(imgs) => day(i, { image: imgs[0] || null })} onError={setMessage} />
          </div>)}
          <button type="button" className="tm-add tm-add-day" onClick={() => set("itinerary", [...form.itinerary, { title: "", description: "", image: null, overnight: null, travelTime: null }])}><Plus size={15} /> Add day {form.itinerary.length + 1}</button>
        </fieldset>

        <fieldset><legend>Inclusions & details</legend>
          <div className="tm-two">
            <StringList label="What's included" items={form.included} onChange={(v) => set("included", v)} placeholder="e.g. Private transport" />
            <StringList label="What's excluded" items={form.excluded} onChange={(v) => set("excluded", v)} placeholder="e.g. International flights" />
            <StringList label="Tour highlights" items={form.highlights} onChange={(v) => set("highlights", v)} placeholder="e.g. Sunset at Eagle's Nest" />
            <StringList label="Activities (tags)" items={form.activities} onChange={(v) => set("activities", v)} placeholder="e.g. Village walks" />
          </div>
          <div className="tm-grid">
            {area("accommodation", "Accommodation", 2)}{area("transport", "Transportation", 2)}{area("meals", "Meals", 2)}
            {text("startLocation", "Start location", { maxLength: 160 })}{text("endLocation", "End location", { maxLength: 160 })}
            {area("route", "Route", 2)}
          </div>
        </fieldset>

        <fieldset><legend>FAQs</legend>
          {form.faqs.map((faq, i) => <div className="tm-faq" key={i}><input placeholder="Question" maxLength={300} value={faq.question} aria-label={`FAQ ${i + 1} question`} onChange={(e) => set("faqs", form.faqs.map((f, j) => j === i ? { ...f, question: e.target.value } : f))} /><textarea placeholder="Answer" rows={2} maxLength={3000} value={faq.answer} aria-label={`FAQ ${i + 1} answer`} onChange={(e) => set("faqs", form.faqs.map((f, j) => j === i ? { ...f, answer: e.target.value } : f))} /><button type="button" aria-label={`Remove FAQ ${i + 1}`} onClick={() => set("faqs", form.faqs.filter((_, j) => j !== i))}><Trash2 size={14} /></button></div>)}
          <button type="button" className="tm-add" onClick={() => set("faqs", [...form.faqs, { question: "", answer: "" }])}><Plus size={14} /> Add FAQ</button>
        </fieldset>

        <fieldset><legend>Additional notes (optional)</legend><div className="tm-grid">
          {area("durationNotes", "Duration notes", 2)}{area("travelNotes", "Before you travel", 3)}{area("flightPlan", "Return flight & recovery notes", 3)}{area("fairyMeadowsNotes", "Route & feasibility notes", 3)}
          <label className="tm-wide">Arrival night title (leave blank if none)<input maxLength={200} value={form.arrivalNight?.title || ""} onChange={(e) => set("arrivalNight", e.target.value ? { ...(form.arrivalNight || { description: "" }), title: e.target.value } : null)} /></label>
          {form.arrivalNight && <><label className="tm-wide">Arrival night description<textarea rows={2} value={form.arrivalNight.description} onChange={(e) => set("arrivalNight", { ...form.arrivalNight!, description: e.target.value })} /></label>
            <label>Arrival overnight<input value={form.arrivalNight.overnight || ""} onChange={(e) => set("arrivalNight", { ...form.arrivalNight!, overnight: e.target.value })} /></label>
            <label>Arrival planning time<input value={form.arrivalNight.travelTime || ""} onChange={(e) => set("arrivalNight", { ...form.arrivalNight!, travelTime: e.target.value })} /></label></>}
        </div></fieldset>

        <div className="tm-actions"><button type="button" className="tm-ghost" disabled={busy} onClick={() => save("draft")}>Save as draft</button><button type="button" className="primary" disabled={busy} onClick={() => save("published")}>{busy ? "Saving…" : "Save & publish"}</button></div>
      </form>
    </div>;
  }

  return <div>
    <div className="tm-table-head"><div><h2 style={{ fontSize: 34 }}>{label}</h2><p>{section === "trekking" ? "Published treks appear on the Trekking page." : "Published tours appear on the Our Tours page."} Drafts stay private.{rowsMissingPrice > 0 && <> <strong className="tm-flag">{rowsMissingPrice} {rowsMissingPrice === 1 ? "tour needs" : "tours need"} a price.</strong></>}</p></div><button type="button" className="tm-create" onClick={() => { setMessage(""); setForm(blank(section)); }}><Plus size={16} /> Create Tour</button></div>
    {message && <p className="admin-notice" role="status">{message}</p>}
    <label className="tm-search">Search<input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${label.toLowerCase()}…`} /></label>
    <div className="tm-table-wrap"><table className="tm-table">
      <thead><tr><th>Image</th><th>Tour name</th><th>Category</th><th>Duration</th><th>Price</th><th>Status</th><th>Created</th><th>Actions</th></tr></thead>
      <tbody>{rows.length === 0 ? <tr><td colSpan={8} className="tm-empty">No {label.toLowerCase()} yet. Use “Create Tour” to add one.</td></tr> : rows.map((tour) => <tr key={tour.id}>
        <td data-label="Image">{tour.image ? <img src={tour.image} alt="" /> : <span className="tm-noimg">No image</span>}</td>
        <td data-label="Tour name"><strong>{tour.title}</strong><small>/{tour.slug}{tour.featured ? " · Featured" : ""}</small></td>
        <td data-label="Category">{tour.category || "—"}</td>
        <td data-label="Duration">{tour.durationLabel || (tour.durationDays ? `${tour.durationDays}D${tour.durationNights ? ` / ${tour.durationNights}N` : ""}` : "—")}</td>
        <td data-label="Price">{tour.priceUsd ? <>${tour.priceUsd.toLocaleString("en-US")}{tour.priceBasis ? <small>{tour.priceBasis === "per_person" ? "per person" : "per group"}</small> : <small className="tm-flag">Pricing basis not set</small>}</> : <span className="tm-flag">⚠ Price missing</span>}</td>
        <td data-label="Status"><span className={`admin-review-status ${tour.status === "published" ? "approved" : "pending"}`}>{tour.status.toUpperCase()}</span></td>
        <td data-label="Created">{new Date(tour.createdAt).toLocaleDateString()}</td>
        <td data-label="Actions"><div className="tm-row-actions">
          <a href={`/tours/${tour.slug}`} target="_blank" rel="noopener noreferrer" aria-label={`View ${tour.title}`}><Eye size={14} /> View</a>
          <button type="button" onClick={() => { setMessage(""); setForm(toForm(tour)); window.scrollTo({ top: 0, behavior: "smooth" }); }} aria-label={`Edit ${tour.title}`}><Pencil size={14} /> Edit</button>
          <button type="button" onClick={() => toggle(tour)}>{tour.status === "published" ? "Unpublish" : "Publish"}</button>
          <button type="button" className="tm-danger" onClick={() => remove(tour)} aria-label={`Delete ${tour.title}`}><Trash2 size={14} /> Delete</button>
        </div></td>
      </tr>)}</tbody>
    </table></div>
  </div>;
}
