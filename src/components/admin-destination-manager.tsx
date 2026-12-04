"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUp, Eye, ImagePlus, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { regionNames, type Destination } from "@/lib/data";
import { IMAGE_CATALOG } from "@/lib/image-catalog";
import { ButtonSpinner, useToast } from "@/components/toast";

type TourSummary = { slug: string; title: string };

type DestinationFormState = {
  isEdit: boolean;
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  region: string;
  country: string;
  image: string;
  imageAlt: string;
  imageCaption: string;
  gallery: string[];
  categories: string[];
  highlights: string[];
  season: string;
  activities: string[];
  nearby: string[];
  difficulty: string;
  travelInfo: string;
  relatedTours: string[];
  seoTitle: string;
  seoDescription: string;
  featured: boolean;
  status: "published" | "draft";
};

const CATEGORY_OPTIONS = [
  "Mountain Valley",
  "Alpine Lake",
  "Cultural Heritage",
  "Historical Fort",
  "Glacier & Trekking",
  "High Altitude",
  "National Park",
  "Village Life",
  "Scenic Pass",
];

const ACTIVITY_PRESETS = [
  "Village walks",
  "Cultural encounters",
  "Photography",
  "Mountain views",
  "Scenic drives",
  "Nature walks",
  "Local heritage",
  "Trekking",
  "Camping",
  "Lake visits",
  "Forest walks",
];

const DIFFICULTY_OPTIONS = [
  "Easy — suitable for all travellers",
  "Easy to moderate",
  "Varies by route; ask our travel team",
  "Moderate — mountain roads and walks",
  "Challenging; experience and route assessment recommended",
];

const LOCAL_PRESET_IMAGES = Object.keys(IMAGE_CATALOG).map((file) => `/images/${file}`);

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 180);

function blankDestination(): DestinationFormState {
  return {
    isEdit: false,
    slug: "",
    name: "",
    shortDescription: "",
    description: "",
    region: regionNames[1] || "Hunza & Nagar",
    country: "Pakistan",
    image: "/images/hunza-village.jpg",
    imageAlt: "",
    imageCaption: "",
    gallery: [],
    categories: ["Mountain Valley", "Cultural Heritage"],
    highlights: [],
    season: "April–October; spring blossom and autumn colour are seasonal",
    activities: ["Village walks", "Cultural encounters", "Photography"],
    nearby: [],
    difficulty: "Varies by route; ask our travel team",
    travelInfo:
      "Road conditions, permits, weather and accessibility can change. We will check the practical details and suitable route before your journey.",
    relatedTours: ["hunza-cultural-immersion"],
    seoTitle: "",
    seoDescription: "",
    featured: false,
    status: "published",
  };
}

function toDestinationForm(d: Destination): DestinationFormState {
  const isDraft = d.hidden === true || d.status === "draft";
  return {
    isEdit: true,
    slug: d.slug,
    name: d.name || "",
    shortDescription: d.shortDescription || (d.description ? d.description.split(".")[0] + "." : ""),
    description: d.description || "",
    region: d.region || "Hunza & Nagar",
    country: d.country || "Pakistan",
    image: d.image || "/images/hunza-village.jpg",
    imageAlt: d.imageAlt || d.name || "",
    imageCaption: d.imageCaption || `${d.name}, ${d.region}`,
    gallery: Array.isArray(d.gallery) ? d.gallery : [],
    categories: Array.isArray(d.categories) && d.categories.length ? d.categories : ["Mountain Valley"],
    highlights: Array.isArray(d.highlights) ? d.highlights : [],
    season: d.season || "April–October",
    activities: Array.isArray(d.activities) ? d.activities : [],
    nearby: Array.isArray(d.nearby) ? d.nearby : [],
    difficulty: d.difficulty || "Varies by route; ask our travel team",
    travelInfo: d.travelInfo || "",
    relatedTours: Array.isArray(d.relatedTours) ? d.relatedTours : [],
    seoTitle: d.seoTitle || `${d.name} Travel Guide | EXTREME WORLD`,
    seoDescription: d.seoDescription || d.description || "",
    featured: Boolean(d.featured),
    status: isDraft ? "draft" : "published",
  };
}

async function uploadDestinationFiles(files: File[], name: string): Promise<string[]> {
  const body = new FormData();
  body.set("folder", "destinations");
  body.set("name", name || "destination");
  for (const file of files) body.append("files", file);
  const response = await fetch("/api/admin/uploads", { method: "POST", body });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(json.error || "Image upload failed.");
  return json.paths as string[];
}

function DynamicTagList({
  label,
  items,
  onChange,
  placeholder,
}: {
  label: string;
  items: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
}) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const val = draft.trim();
    if (val && !items.includes(val)) {
      onChange([...items, val]);
      setDraft("");
    }
  };
  return (
    <div className="tm-list">
      <span className="tm-label">{label}</span>
      {items.map((item, i) => (
        <div className="tm-list-row" key={`${i}-${item}`}>
          <input
            value={item}
            aria-label={`${label} ${i + 1}`}
            onChange={(e) => onChange(items.map((v, j) => (j === i ? e.target.value : v)))}
          />
          <button
            type="button"
            aria-label={`Move ${item} up`}
            disabled={i === 0}
            onClick={() => {
              const next = [...items];
              [next[i - 1], next[i]] = [next[i], next[i - 1]];
              onChange(next);
            }}
          >
            <ArrowUp size={14} />
          </button>
          <button
            type="button"
            aria-label={`Remove ${item}`}
            onClick={() => onChange(items.filter((_, j) => j !== i))}
          >
            <X size={14} />
          </button>
        </div>
      ))}
      <div className="tm-list-row">
        <input
          value={draft}
          placeholder={placeholder}
          aria-label={`Add ${label}`}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
        />
        <button type="button" className="tm-add" onClick={add}>
          <Plus size={14} /> Add
        </button>
      </div>
    </div>
  );
}

export default function AdminDestinationManager({
  destinations: initialDestinations,
  tours,
}: {
  destinations: Destination[];
  tours: TourSummary[];
}) {
  const router = useRouter();
  const { notify } = useToast();
  const [list, setList] = useState<Destination[]>(initialDestinations);
  const [form, setForm] = useState<DestinationFormState | null>(null);
  const [query, setQuery] = useState("");
  const [regionFilter, setRegionFilter] = useState("All regions");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [message, setMessage] = useState("");

  const PAGE_SIZE = 24;
  const allRegions = useMemo(
    () => Array.from(new Set([...regionNames, ...list.map((d) => d.region)])),
    [list]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return list.filter((d) => {
      const isDraft = d.hidden === true || d.status === "draft";
      if (regionFilter !== "All regions" && d.region !== regionFilter) return false;
      if (statusFilter === "published" && isDraft) return false;
      if (statusFilter === "draft" && !isDraft) return false;
      if (statusFilter === "featured" && !d.featured) return false;
      if (q && !`${d.name} ${d.slug} ${d.region} ${d.country || "Pakistan"}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [list, query, regionFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visibleRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const setField = <K extends keyof DestinationFormState>(key: K, value: DestinationFormState[K]) =>
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));

  function toggleMultiSelect(key: "categories" | "activities" | "relatedTours", item: string) {
    if (!form) return;
    const current = form[key];
    setField(
      key,
      current.includes(item) ? current.filter((x) => x !== item) : [...current, item]
    );
  }

  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length || !form) return;
    setUploadingCover(true);
    try {
      const paths = await uploadDestinationFiles(files.slice(0, 1), form.slug || form.name || "destination");
      if (paths[0]) {
        setField("image", paths[0]);
        notify({ kind: "success", title: "Featured image uploaded", message: paths[0] });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed.";
      setMessage(msg);
      notify({ kind: "error", title: "Upload error", message: msg });
    } finally {
      setUploadingCover(false);
    }
  }

  async function handleGalleryUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length || !form) return;
    setUploadingGallery(true);
    try {
      const paths = await uploadDestinationFiles(files, `${form.slug || form.name || "destination"}-gallery`);
      setField("gallery", [...form.gallery, ...paths]);
      notify({ kind: "success", title: "Gallery updated", message: `Added ${paths.length} image(s).` });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gallery upload failed.";
      setMessage(msg);
      notify({ kind: "error", title: "Upload error", message: msg });
    } finally {
      setUploadingGallery(false);
    }
  }

  async function saveDestination(forcedStatus?: "published" | "draft") {
    if (!form || busy) return;
    const name = form.name.trim();
    const slug = slugify(form.slug || name);
    const description = form.description.trim();
    const region = form.region.trim();
    const finalStatus = forcedStatus || form.status;

    if (name.length < 2) {
      const msg = "Destination Name is required (at least 2 characters).";
      setMessage(msg);
      notify({ kind: "error", title: "Validation error", message: msg });
      return;
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      const msg = "Slug must contain lowercase letters, numbers, and hyphens only.";
      setMessage(msg);
      notify({ kind: "error", title: "Validation error", message: msg });
      return;
    }
    if (!form.isEdit && list.some((d) => d.slug === slug)) {
      const msg = `A destination with slug "${slug}" already exists. Please edit it or choose a unique slug.`;
      setMessage(msg);
      notify({ kind: "error", title: "Duplicate slug", message: msg });
      return;
    }
    if (description.length < 10) {
      const msg = "Please provide a Full Description (at least 10 characters).";
      setMessage(msg);
      notify({ kind: "error", title: "Validation error", message: msg });
      return;
    }
    if (!region) {
      const msg = "Please specify a Location / Region.";
      setMessage(msg);
      notify({ kind: "error", title: "Validation error", message: msg });
      return;
    }
    if (!form.image.trim()) {
      const msg = "Please provide or upload a Featured Image.";
      setMessage(msg);
      notify({ kind: "error", title: "Validation error", message: msg });
      return;
    }

    const payloadData: Destination = {
      slug,
      name,
      shortDescription: form.shortDescription.trim() || description.split(".")[0] + ".",
      description,
      region,
      country: form.country.trim() || "Pakistan",
      image: form.image.trim(),
      imageAlt: form.imageAlt.trim() || `${name} in ${region}`,
      imageCaption: form.imageCaption.trim() || `${name}, ${region}`,
      gallery: form.gallery,
      categories: form.categories,
      highlights: form.highlights,
      season: form.season.trim() || "May–October",
      activities: form.activities.length ? form.activities : ["Scenic drives", "Photography"],
      nearby: form.nearby,
      difficulty: form.difficulty.trim() || "Varies by route; ask our travel team",
      travelInfo: form.travelInfo.trim(),
      relatedTours: form.relatedTours,
      seoTitle: form.seoTitle.trim() || `${name} Travel Guide | EXTREME WORLD`,
      seoDescription: form.seoDescription.trim() || description.slice(0, 160),
      featured: form.featured,
      status: finalStatus,
      hidden: finalStatus === "draft",
    };

    setBusy(true);
    setMessage("");
    try {
      const res = await fetch("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "destination",
          slug,
          data: payloadData,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Could not save destination.");

      setList((prev) => {
        const exists = prev.some((d) => d.slug === slug);
        return exists ? prev.map((d) => (d.slug === slug ? payloadData : d)) : [payloadData, ...prev];
      });
      const successMsg = `“${name}” saved ${finalStatus === "published" ? "and published" : "as a draft"}.`;
      setMessage(successMsg);
      notify({ kind: "success", title: "Destination saved", message: successMsg });
      setForm(null);
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not save destination.";
      setMessage(msg);
      notify({ kind: "error", title: "Save failed", message: msg });
    } finally {
      setBusy(false);
    }
  }

  async function toggleStatus(dest: Destination) {
    const currentlyDraft = dest.hidden === true || dest.status === "draft";
    const nextStatus: "published" | "draft" = currentlyDraft ? "published" : "draft";
    const updated: Destination = {
      ...dest,
      status: nextStatus,
      hidden: nextStatus === "draft",
    };
    try {
      const res = await fetch("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "destination", slug: dest.slug, data: updated }),
      });
      if (!res.ok) throw new Error("Could not update destination status.");
      setList((prev) => prev.map((d) => (d.slug === dest.slug ? updated : d)));
      const msg = `“${dest.name}” ${nextStatus === "published" ? "published" : "moved to draft"}.`;
      setMessage(msg);
      notify({ kind: "success", title: "Status updated", message: msg });
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not update status.";
      setMessage(msg);
      notify({ kind: "error", title: "Update failed", message: msg });
    }
  }

  async function removeDestination(dest: Destination) {
    if (!confirm(`Remove or reset “${dest.name}”? Custom destinations will be deleted; built-in destinations will be hidden from the public directory.`)) {
      return;
    }
    try {
      // Mark hidden so built-in destinations are also unpublished cleanly
      const res = await fetch("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "destination",
          slug: dest.slug,
          data: { ...dest, status: "draft", hidden: true },
        }),
      });
      if (!res.ok) throw new Error("Could not remove destination.");
      setList((prev) => prev.map((d) => (d.slug === dest.slug ? { ...d, status: "draft", hidden: true } : d)));
      const msg = `“${dest.name}” unpublished from the public directory.`;
      setMessage(msg);
      notify({ kind: "info", title: "Destination unpublished", message: msg });
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not remove destination.";
      setMessage(msg);
      notify({ kind: "error", title: "Action failed", message: msg });
    }
  }

  if (form) {
    return (
      <div className="tm-form-wrap">
        <div className="tm-form-head">
          <div>
            <span className="eyebrow">DESTINATION MANAGEMENT</span>
            <h2 style={{ fontSize: 34 }}>
              {form.isEdit ? `Edit “${form.name || "Destination"}”` : "Create New Destination"}
            </h2>
          </div>
          <button
            type="button"
            className="tm-ghost"
            onClick={() => {
              if (confirm("Discard unsaved changes?")) setForm(null);
            }}
          >
            Cancel
          </button>
        </div>

        {message && (
          <p className="admin-notice" role="alert">
            {message}
          </p>
        )}

        <form
          className="tm-form"
          onSubmit={(e) => {
            e.preventDefault();
            saveDestination();
          }}
          noValidate
        >
          <fieldset>
            <legend>Basic Information & Location</legend>
            <div className="tm-grid">
              <label>
                Destination Name *
                <input
                  required
                  maxLength={160}
                  placeholder="e.g. Attabad Lake"
                  value={form.name}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setForm((prev) =>
                      prev
                        ? {
                            ...prev,
                            name: nextName,
                            slug: prev.isEdit || prev.slug !== slugify(prev.name) ? prev.slug : slugify(nextName),
                          }
                        : prev
                    );
                  }}
                />
              </label>

              <label>
                URL Slug *
                <input
                  required
                  maxLength={180}
                  disabled={form.isEdit}
                  placeholder="e.g. attabad-lake"
                  value={form.slug}
                  onChange={(e) => setField("slug", slugify(e.target.value))}
                />
                <small>/destinations/{form.slug || "destination-slug"}</small>
              </label>

              <label>
                Location / Region *
                <input
                  required
                  list="destination-region-options"
                  maxLength={120}
                  value={form.region}
                  onChange={(e) => setField("region", e.target.value)}
                  placeholder="e.g. Hunza & Nagar"
                />
                <datalist id="destination-region-options">
                  {allRegions.map((r) => (
                    <option key={r} value={r} />
                  ))}
                </datalist>
              </label>

              <label>
                Country *
                <input
                  required
                  maxLength={100}
                  value={form.country}
                  onChange={(e) => setField("country", e.target.value)}
                  placeholder="Pakistan"
                />
              </label>

              <label>
                Best Time to Visit *
                <input
                  required
                  maxLength={300}
                  value={form.season}
                  onChange={(e) => setField("season", e.target.value)}
                  placeholder="e.g. April–October"
                />
              </label>

              <label>
                Travel Difficulty
                <input
                  list="destination-difficulty-options"
                  maxLength={200}
                  value={form.difficulty}
                  onChange={(e) => setField("difficulty", e.target.value)}
                />
                <datalist id="destination-difficulty-options">
                  {DIFFICULTY_OPTIONS.map((opt) => (
                    <option key={opt} value={opt} />
                  ))}
                </datalist>
              </label>

              <label className="tm-wide">
                Short Description
                <input
                  maxLength={300}
                  value={form.shortDescription}
                  onChange={(e) => setField("shortDescription", e.target.value)}
                  placeholder="Brief 1-sentence summary for cards and previews"
                />
              </label>

              <label className="tm-wide">
                Full Description *
                <textarea
                  required
                  rows={4}
                  maxLength={6000}
                  value={form.description}
                  onChange={(e) => setField("description", e.target.value)}
                  placeholder="Detailed description of the destination, its landscape, heritage, and atmosphere..."
                />
              </label>

              <label className="tm-wide">
                Practical Travel Information
                <textarea
                  rows={2}
                  maxLength={2000}
                  value={form.travelInfo}
                  onChange={(e) => setField("travelInfo", e.target.value)}
                  placeholder="Road access, seasonal notes, permits, or altitude guidance..."
                />
              </label>

              <label>
                Publication Status
                <select
                  value={form.status}
                  onChange={(e) => setField("status", e.target.value as "published" | "draft")}
                >
                  <option value="published">Published (Visible on website)</option>
                  <option value="draft">Draft (Hidden from public)</option>
                </select>
              </label>

              <label className="tm-check">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setField("featured", e.target.checked)}
                />
                Featured Destination
              </label>
            </div>
          </fieldset>

          <fieldset>
            <legend>Featured Image & Gallery (with Live Preview)</legend>
            <div className="tm-grid">
              <label className="tm-wide">
                Featured Image Path or Choose Preset *
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 5 }}>
                  <input
                    style={{ flex: "1 1 260px", marginTop: 0 }}
                    value={form.image}
                    onChange={(e) => setField("image", e.target.value)}
                    placeholder="/images/hunza-village.jpg"
                  />
                  <select
                    style={{ width: "auto", minWidth: 220, marginTop: 0 }}
                    value={LOCAL_PRESET_IMAGES.includes(form.image) ? form.image : ""}
                    onChange={(e) => {
                      if (e.target.value) setField("image", e.target.value);
                    }}
                    aria-label="Choose local destination photograph"
                  >
                    <option value="">Choose from built-in photos…</option>
                    {Object.values(IMAGE_CATALOG).map((entry) => (
                      <option key={entry.file} value={`/images/${entry.file}`}>
                        {entry.title} (/images/{entry.file})
                      </option>
                    ))}
                  </select>
                </div>
              </label>

              <label>
                Image Alt Text
                <input
                  maxLength={240}
                  value={form.imageAlt}
                  onChange={(e) => setField("imageAlt", e.target.value)}
                  placeholder={`Scenic view of ${form.name || "destination"}`}
                />
              </label>

              <label className="tm-wide">
                Image Caption
                <input
                  maxLength={240}
                  value={form.imageCaption}
                  onChange={(e) => setField("imageCaption", e.target.value)}
                  placeholder={`${form.name || "Destination"}, ${form.region}`}
                />
              </label>
            </div>

            <div className="tm-images">
              <span className="tm-label">Featured Image Preview & Upload</span>
              <div className="tm-image-grid">
                {form.image && (
                  <figure style={{ width: 180 }}>
                    <img src={form.image} alt={form.imageAlt || form.name} style={{ width: 180, height: 112 }} />
                  </figure>
                )}
                <label className={`tm-upload ${uploadingCover ? "busy" : ""}`} style={{ width: 150, height: 112 }}>
                  {uploadingCover ? <ButtonSpinner size={18} /> : <ImagePlus size={20} />}
                  <span>{uploadingCover ? "Uploading…" : "Upload New Photo"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploadingCover}
                    onChange={handleCoverUpload}
                  />
                </label>
              </div>
            </div>

            <div className="tm-images" style={{ marginTop: 18 }}>
              <span className="tm-label">Image Gallery (Optional additional photos)</span>
              <div className="tm-image-grid">
                {form.gallery.map((src, i) => (
                  <figure key={`${src}-${i}`}>
                    <img src={src} alt="" />
                    <figcaption>
                      <button
                        type="button"
                        aria-label="Remove gallery image"
                        onClick={() => setField("gallery", form.gallery.filter((_, j) => j !== i))}
                      >
                        <Trash2 size={13} />
                      </button>
                    </figcaption>
                  </figure>
                ))}
                <label className={`tm-upload ${uploadingGallery ? "busy" : ""}`}>
                  {uploadingGallery ? <ButtonSpinner size={18} /> : <ImagePlus size={20} />}
                  <span>{uploadingGallery ? "Uploading…" : "Add Gallery"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    disabled={uploadingGallery}
                    onChange={handleGalleryUpload}
                  />
                </label>
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>Categories, Activities, Highlights & Nearby Places</legend>

            <div style={{ marginBottom: 18 }}>
              <span className="tm-label">Categories (Click to select multiple)</span>
              <div className="filter-pills" style={{ margin: "8px 0" }}>
                {CATEGORY_OPTIONS.map((cat) => {
                  const selected = form.categories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      className={selected ? "selected" : ""}
                      aria-pressed={selected}
                      onClick={() => toggleMultiSelect("categories", cat)}
                    >
                      {selected ? `✓ ${cat}` : cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ marginBottom: 18 }}>
              <span className="tm-label">Quick-Select Available Activities</span>
              <div className="filter-pills" style={{ margin: "8px 0" }}>
                {ACTIVITY_PRESETS.map((act) => {
                  const selected = form.activities.includes(act);
                  return (
                    <button
                      key={act}
                      type="button"
                      className={selected ? "selected" : ""}
                      aria-pressed={selected}
                      onClick={() => toggleMultiSelect("activities", act)}
                    >
                      {selected ? `✓ ${act}` : act}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="tm-two">
              <DynamicTagList
                label="Available Activities"
                items={form.activities}
                onChange={(next) => setField("activities", next)}
                placeholder="Add custom activity…"
              />
              <DynamicTagList
                label="Destination Highlights"
                items={form.highlights}
                onChange={(next) => setField("highlights", next)}
                placeholder="e.g. Panoramic Karakoram views"
              />
              <DynamicTagList
                label="Nearby Attractions"
                items={form.nearby}
                onChange={(next) => setField("nearby", next)}
                placeholder="e.g. Baltit Fort"
              />
            </div>

            <div style={{ marginTop: 14 }}>
              <span className="tm-label">Related Tours (Displayed on the destination page)</span>
              <div className="filter-pills" style={{ margin: "8px 0" }}>
                {tours.map((t) => {
                  const selected = form.relatedTours.includes(t.slug);
                  return (
                    <button
                      key={t.slug}
                      type="button"
                      className={selected ? "selected" : ""}
                      aria-pressed={selected}
                      onClick={() => toggleMultiSelect("relatedTours", t.slug)}
                    >
                      {selected ? `✓ ${t.title}` : t.title}
                    </button>
                  );
                })}
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>SEO Metadata</legend>
            <div className="tm-grid">
              <label className="tm-wide">
                SEO Title
                <input
                  maxLength={160}
                  value={form.seoTitle}
                  onChange={(e) => setField("seoTitle", e.target.value)}
                  placeholder={`${form.name || "Destination"} Travel Guide | EXTREME WORLD`}
                />
              </label>
              <label className="tm-wide">
                SEO Meta Description
                <textarea
                  rows={2}
                  maxLength={320}
                  value={form.seoDescription}
                  onChange={(e) => setField("seoDescription", e.target.value)}
                  placeholder="Search engine summary for this destination..."
                />
              </label>
            </div>
          </fieldset>

          <div className="tm-actions">
            <button type="button" className="tm-ghost" disabled={busy} onClick={() => saveDestination("draft")}>
              {busy ? (
                <>
                  <ButtonSpinner size={14} /> Saving…
                </>
              ) : (
                "Save as Draft"
              )}
            </button>
            <button type="button" className="primary" disabled={busy} onClick={() => saveDestination("published")}>
              {busy ? (
                <>
                  <ButtonSpinner size={14} /> Saving…
                </>
              ) : (
                "Save & Publish Destination"
              )}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div>
      <div className="tm-table-head">
        <div>
          <h2 style={{ fontSize: 34 }}>Destination Management</h2>
          <p>
            Manage all {list.length} Northern Pakistan destinations with visual forms, image previews, activities, and
            SEO settings—no manual JSON required.
          </p>
        </div>
        <button
          type="button"
          className="tm-create"
          onClick={() => {
            setMessage("");
            setForm(blankDestination());
          }}
        >
          <Plus size={16} /> Create Destination
        </button>
      </div>

      {message && (
        <p className="admin-notice" role="status">
          {message}
        </p>
      )}

      <div className="bm-filters" style={{ marginBottom: 14 }}>
        <label className="bm-search">
          <Search size={15} />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search destinations by name, slug or region…"
            aria-label="Search destinations"
          />
        </label>
        <label>
          Region
          <select
            value={regionFilter}
            onChange={(e) => {
              setRegionFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter destinations by region"
          >
            <option>All regions</option>
            {allRegions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
        <label>
          Status
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter destinations by status"
          >
            <option value="all">All ({list.length})</option>
            <option value="published">
              Published ({list.filter((d) => !(d.hidden === true || d.status === "draft")).length})
            </option>
            <option value="draft">
              Draft / Hidden ({list.filter((d) => d.hidden === true || d.status === "draft").length})
            </option>
            <option value="featured">Featured ({list.filter((d) => d.featured).length})</option>
          </select>
        </label>
      </div>

      <div className="tm-table-wrap">
        <table className="tm-table">
          <thead>
            <tr>
              <th>Image</th>
              <th>Destination</th>
              <th>Region & Country</th>
              <th>Best Season</th>
              <th>Activities</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.length === 0 ? (
              <tr>
                <td colSpan={7} className="tm-empty">
                  No destinations match your filters.
                </td>
              </tr>
            ) : (
              visibleRows.map((dest) => {
                const isDraft = dest.hidden === true || dest.status === "draft";
                return (
                  <tr key={dest.slug}>
                    <td data-label="Image">
                      <img src={dest.image || "/images/hunza-village.jpg"} alt={dest.imageAlt || dest.name} />
                    </td>
                    <td data-label="Destination">
                      <strong>{dest.name}</strong>
                      <small>
                        /{dest.slug}
                        {dest.featured ? " · ★ Featured" : ""}
                      </small>
                    </td>
                    <td data-label="Region & Country">
                      {dest.region}
                      <small style={{ display: "block" }}>{dest.country || "Pakistan"}</small>
                    </td>
                    <td data-label="Best Season">{dest.season.split(";")[0]}</td>
                    <td data-label="Activities">{(dest.activities || []).slice(0, 3).join(", ")}</td>
                    <td data-label="Status">
                      <span className={`admin-review-status ${isDraft ? "pending" : "approved"}`}>
                        {isDraft ? "DRAFT" : "PUBLISHED"}
                      </span>
                    </td>
                    <td data-label="Actions">
                      <div className="tm-row-actions">
                        <a
                          href={`/destinations/${dest.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`View ${dest.name}`}
                        >
                          <Eye size={14} /> View
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            setMessage("");
                            setForm(toDestinationForm(dest));
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          aria-label={`Edit ${dest.name}`}
                        >
                          <Pencil size={14} /> Edit
                        </button>
                        <button type="button" onClick={() => toggleStatus(dest)}>
                          {isDraft ? "Publish" : "Unpublish"}
                        </button>
                        <button
                          type="button"
                          className="tm-danger"
                          onClick={() => removeDestination(dest)}
                          aria-label={`Delete ${dest.name}`}
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="admin-actions" style={{ justifyContent: "space-between", marginTop: 16 }}>
          <small style={{ color: "#6c7a7d" }}>
            Showing {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} of{" "}
            {filtered.length} destinations
          </small>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <span style={{ padding: "8px 12px", fontSize: 12, fontWeight: 700 }}>
              Page {currentPage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
