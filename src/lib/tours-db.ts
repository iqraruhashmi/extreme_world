import { cache } from "react";
import { and, asc, desc, eq, gte, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { ensureDatabaseSchema } from "@/db/bootstrap";
import { contentEntries, inquiries, reviews, tourDepartures, tourItineraryDays, tourRecords, travelerUsers } from "@/db/schema";
import { tours as seedTours, defaultTourPricesUsd, type Tour, type ItineraryDay } from "@/lib/data";

export type TourSection = "tours" | "trekking";
type TourRow = typeof tourRecords.$inferSelect;
type DayRow = typeof tourItineraryDays.$inferSelect;

export type AdminTour = {
  id: number; slug: string; section: TourSection; status: "published" | "draft";
  title: string; subtitle: string; summary: string; description: string; category: string; region: string;
  durationDays: number | null; durationNights: number | null; durationLabel: string;
  priceUsd: number | null; priceBasis: "per_person" | "per_group" | null; bookingEnabled: boolean;
  difficulty: string; bestTime: string; groupSize: string; maxGroupSize: number | null;
  accommodation: string; transport: string; meals: string;
  startLocation: string; endLocation: string; route: string;
  travelNotes: string; durationNotes: string; flightPlan: string; fairyMeadowsNotes: string;
  arrivalNight: { title: string; description: string; overnight?: string; travelTime?: string } | null;
  featured: boolean; signature: boolean; image: string; imageAlt: string;
  gallery: string[]; heroImages: string[]; highlights: string[]; activities: string[]; included: string[]; excluded: string[];
  faqs: { question: string; answer: string }[];
  itinerary: { dayNumber: number; title: string; description: string; image: string | null; overnight: string | null; travelTime: string | null }[];
  createdAt: string; updatedAt: string;
};

/* ---------- Seeding & Fallback Helpers ---------- */

const TREKKING_SLUGS = new Set(["fairy-meadows-escape", "mountain-trekking-expeditions"]);
const IMAGE_SETS: [RegExp, string[]][] = [
  [/skardu/, ["/images/skardu.jpg", "/images/skardu-desert.jpg", "/images/skardu-autumn.jpg", "/images/karakoram.jpg"]],
  [/fairy|trek|expedition|nanga/, ["/images/nanga-parbat.jpg", "/images/karakoram.jpg", "/images/passu.jpg", "/images/hunza-viewpoint.jpg"]],
  [/swat/, ["/images/swat.jpg", "/images/mahodand.jpg", "/images/kumrat.jpg", "/images/katora.jpg"]],
  [/kaghan|naran/, ["/images/kaghan.jpg", "/images/katora.jpg", "/images/kumrat.jpg"]],
  [/kashmir/, ["/images/kashmir.jpg", "/images/kaghan.jpg", "/images/kumrat.jpg"]],
  [/chitral|kalash/, ["/images/kumrat.jpg", "/images/katora.jpg", "/images/kashmir.jpg"]],
  [/family/, ["/images/swat.jpg", "/images/hunza-village.jpg", "/images/mahodand.jpg"]],
];
const HUNZA_SET = ["/images/hunza-autumn.jpg", "/images/hunza-village.jpg", "/images/baltit.jpg", "/images/attabad.jpg", "/images/passu.jpg", "/images/hunza-orchard.jpg", "/images/hunza-chapchor.jpg"];

function seedImages(tour: Tour) {
  const set = IMAGE_SETS.find(([pattern]) => pattern.test(tour.slug))?.[1] || HUNZA_SET;
  const hero = [tour.image, ...set.filter((image) => image !== tour.image)].slice(0, 4);
  return { heroImages: hero, gallery: set.filter((image) => image !== tour.image).slice(0, 6) };
}
const parseDays = (label: string) => { const match = /^(\d+)\s*days?/i.exec(label); return match ? Number(match[1]) : null; };
const parsePrice = (value: string) => { const n = Number(String(value).replace(/[^\d]/g, "")); return n > 0 && /\d/.test(value) ? n : null; };

function fallbackPublicTours(section?: TourSection): Tour[] {
  const list = seedTours.map((tour, index): Tour => {
    const tourSection: TourSection = TREKKING_SLUGS.has(tour.slug) ? "trekking" : "tours";
    const days = parseDays(tour.duration || "");
    const images = seedImages(tour);
    const usd = tour.priceUsdValue ?? parsePrice(tour.priceUsd || "") ?? defaultTourPricesUsd[tour.slug] ?? ((days || 5) * 95);
    return {
      ...tour,
      id: index + 1,
      section: tourSection,
      status: "published",
      description: tour.description || tour.summary,
      durationDays: days,
      durationNights: days ? Math.max(days - 1, 0) : null,
      priceUsd: `$${usd.toLocaleString("en-US")}`,
      priceUsdValue: usd,
      priceBasis: tour.priceBasis ?? "per_person",
      bookingEnabled: true,
      featured: tour.signature,
      difficulty: tourSection === "trekking" ? "Moderate to challenging" : "Easy to moderate",
      highlights: tour.activities,
      gallery: images.gallery,
      heroImages: images.heroImages,
      itinerary: (tour.itinerary || []).map((day, idx) => ({ ...day, dayNumber: idx + 1 })),
      ratingAvg: null,
      ratingCount: 0,
    };
  });
  return section ? list.filter((t) => t.section === section) : list;
}

function fallbackAdminTours(): AdminTour[] {
  const now = new Date().toISOString();
  return fallbackPublicTours().map((t, index) => ({
    id: t.id ?? index + 1,
    slug: t.slug,
    section: (t.section || "tours") as TourSection,
    status: "published",
    title: t.title,
    subtitle: t.subtitle,
    summary: t.summary,
    description: t.description || t.summary,
    category: t.category,
    region: t.region || "Northern Pakistan",
    durationDays: t.durationDays ?? null,
    durationNights: t.durationNights ?? null,
    durationLabel: t.duration,
    priceUsd: t.priceUsdValue ?? 450,
    priceBasis: t.priceBasis ?? "per_person",
    bookingEnabled: true,
    difficulty: t.difficulty || "",
    bestTime: t.season || "April–October",
    groupSize: t.groupSize,
    maxGroupSize: t.maxGroupSize ?? null,
    accommodation: t.accommodation,
    transport: t.transport,
    meals: t.meals,
    startLocation: t.startLocation || "",
    endLocation: t.endLocation || "",
    route: t.route || "",
    travelNotes: t.travelNotes || "",
    durationNotes: t.durationNotes || "",
    flightPlan: t.flightPlan || "",
    fairyMeadowsNotes: t.fairyMeadowsNotes || "",
    arrivalNight: t.arrivalNight ? { title: t.arrivalNight.title, description: t.arrivalNight.description, overnight: t.arrivalNight.overnight, travelTime: t.arrivalNight.travelTime } : null,
    featured: Boolean(t.featured),
    signature: t.signature,
    image: t.image,
    imageAlt: t.imageAlt,
    gallery: t.gallery || [],
    heroImages: t.heroImages || [t.image],
    highlights: t.highlights || t.activities || [],
    activities: t.activities || [],
    included: t.included || [],
    excluded: t.excluded || [],
    faqs: t.faqs || [],
    itinerary: (t.itinerary || []).map((d, i) => ({
      dayNumber: d.dayNumber ?? i + 1,
      title: d.title,
      description: d.description,
      image: d.image ?? null,
      overnight: d.overnight ?? null,
      travelTime: d.travelTime ?? null,
    })),
    createdAt: now,
    updatedAt: now,
  }));
}

const TOURS_CACHE_TTL_MS = 30_000;
const globalForTours = globalThis as typeof globalThis & {
  __ewSeededPromise?: Promise<boolean> | null;
  __ewPublishedToursCache?: { at: number; all: Tour[] } | null;
  __ewTourImagesImport?: Promise<void>;
};

export function invalidateToursCache() {
  globalForTours.__ewPublishedToursCache = null;
}

export function ensureToursSeeded(): Promise<boolean> {
  if (!globalForTours.__ewSeededPromise) {
    globalForTours.__ewSeededPromise = seedOnce().catch(() => {
      globalForTours.__ewSeededPromise = null;
      return false;
    });
  }
  return globalForTours.__ewSeededPromise;
}

async function seedOnce(): Promise<boolean> {
  const schemaReady = await ensureDatabaseSchema();
  if (!schemaReady) return false;

  try {
    const marker = await db
      .select({ id: contentEntries.id })
      .from(contentEntries)
      .where(and(eq(contentEntries.type, "system"), eq(contentEntries.slug, "tours-seeded")))
      .limit(1);

    if (!marker.length) {
      const overrides = await db.select().from(contentEntries).where(eq(contentEntries.type, "tour"));
      const merged: Tour[] = seedTours.map((tour) => {
        const found = overrides.find((row) => row.slug === tour.slug);
        return found ? { ...tour, ...(found.data as Partial<Tour>), slug: tour.slug } : tour;
      });
      for (const row of overrides) {
        if (!seedTours.some((tour) => tour.slug === row.slug)) {
          merged.push({ ...(row.data as unknown as Tour), slug: row.slug });
        }
      }
      await db.transaction(async (tx) => {
        for (const [index, tour] of merged.entries()) {
          if (!tour.title) continue;
          const hidden = (tour as Tour & { hidden?: boolean }).hidden === true;
          const days = parseDays(tour.duration || "");
          const images = seedImages(tour);
          const [created] = await tx
            .insert(tourRecords)
            .values({
              slug: tour.slug,
              section: TREKKING_SLUGS.has(tour.slug) ? "trekking" : "tours",
              status: hidden ? "draft" : "published",
              title: tour.title,
              subtitle: tour.subtitle || "",
              summary: tour.summary || "",
              description: tour.summary || "",
              category: tour.category || "",
              region: "",
              durationDays: days,
              durationNights: days ? Math.max(days - 1, 0) : null,
              durationLabel: tour.duration || "",
              priceUsd: parsePrice(tour.priceUsd || "") ?? defaultTourPricesUsd[tour.slug] ?? ((days || 5) * 95),
              priceBasis: "per_person",
              difficulty: TREKKING_SLUGS.has(tour.slug) ? "Moderate to challenging" : "",
              bestTime: tour.season || "",
              groupSize: tour.groupSize || "",
              accommodation: tour.accommodation || "",
              transport: tour.transport || "",
              meals: tour.meals || "",
              startLocation: tour.startLocation || "",
              endLocation: tour.endLocation || "",
              route: tour.route || "",
              travelNotes: tour.travelNotes || "",
              durationNotes: tour.durationNotes || "",
              flightPlan: tour.flightPlan || "",
              fairyMeadowsNotes: tour.fairyMeadowsNotes || "",
              arrivalNight: tour.arrivalNight
                ? {
                    title: tour.arrivalNight.title,
                    description: tour.arrivalNight.description,
                    overnight: tour.arrivalNight.overnight,
                    travelTime: tour.arrivalNight.travelTime,
                  }
                : null,
              featured: tour.signature,
              signature: tour.signature,
              image: tour.image || "",
              imageAlt: tour.imageAlt || tour.title,
              gallery: images.gallery,
              heroImages: images.heroImages,
              highlights: tour.activities || [],
              activities: tour.activities || [],
              included: tour.included || [],
              excluded: tour.excluded || [],
              faqs: [],
              sortOrder: index,
            })
            .onConflictDoNothing({ target: tourRecords.slug })
            .returning({ id: tourRecords.id });

          if (created && tour.itinerary?.length) {
            await tx.insert(tourItineraryDays).values(
              tour.itinerary.map((day, position) => ({
                tourId: created.id,
                position,
                dayNumber: position + 1,
                title: day.title,
                description: day.description,
                overnight: day.overnight || null,
                travelTime: day.travelTime || null,
              }))
            );
          }
        }
        await tx
          .insert(contentEntries)
          .values({ type: "system", slug: "tours-seeded", data: { at: new Date().toISOString(), count: merged.length } })
          .onConflictDoNothing();
      });
    }
    await backfillInquiryLinks();
    if (!globalForTours.__ewTourImagesImport) {
      // Runs in the background so the first page request is not held up by image processing.
      globalForTours.__ewTourImagesImport = importStaticTourImages().catch((error) => {
        console.error("[tours] importing static tour images failed:", error instanceof Error ? error.message : error);
      });
    }
    return true;
  } catch (error) {
    console.error("[tours] seeding failed:", error instanceof Error ? error.message : error);
    globalForTours.__ewSeededPromise = null;
    return false;
  }
}

/**
 * Tour images are dynamic: they live in the database (`uploaded_images`) and are managed from the admin.
 * Tours seeded from the built-in catalogue start out pointing at static `/images/...` files; this copies
 * each of those pictures into the database once and repoints the tour at the `/assets/...` copy.
 * Static files that are not present are left untouched and retried on the next server start.
 */
async function importStaticTourImages() {
  const [done] = await db
    .select({ id: contentEntries.id })
    .from(contentEntries)
    .where(and(eq(contentEntries.type, "system"), eq(contentEntries.slug, "tour-images-imported")))
    .limit(1);
  if (done) return;

  const { importStaticImage } = await import("@/lib/assets");
  type Folder = "tours" | "trekking" | "tour-gallery";
  const copies = new Map<string, Promise<string | null>>();
  let missing = 0;
  let converted = 0;
  const convert = async (value: string, folder: Folder, name: string) => {
    if (!value.startsWith("/images/")) return value;
    const key = `${folder}:${value}`;
    if (!copies.has(key)) copies.set(key, importStaticImage(value, folder, name));
    const next = await copies.get(key)!;
    if (!next) {
      missing++;
      return value;
    }
    converted++;
    return next;
  };

  const tours = await db
    .select({ id: tourRecords.id, slug: tourRecords.slug, section: tourRecords.section, image: tourRecords.image, gallery: tourRecords.gallery, heroImages: tourRecords.heroImages })
    .from(tourRecords);
  for (const tour of tours) {
    const folder: Folder = tour.section === "trekking" ? "trekking" : "tours";
    const image = tour.image ? await convert(tour.image, folder, tour.slug) : tour.image;
    const heroImages: string[] = [];
    for (const src of tour.heroImages) heroImages.push(await convert(src, folder, tour.slug));
    const gallery: string[] = [];
    for (const src of tour.gallery) gallery.push(await convert(src, "tour-gallery", tour.slug));
    const changed =
      image !== tour.image ||
      heroImages.some((src, i) => src !== tour.heroImages[i]) ||
      gallery.some((src, i) => src !== tour.gallery[i]);
    if (changed) await db.update(tourRecords).set({ image, heroImages, gallery }).where(eq(tourRecords.id, tour.id));
  }

  const days = await db
    .select({ id: tourItineraryDays.id, image: tourItineraryDays.image, slug: tourRecords.slug })
    .from(tourItineraryDays)
    .innerJoin(tourRecords, eq(tourRecords.id, tourItineraryDays.tourId));
  for (const day of days) {
    if (!day.image?.startsWith("/images/")) continue;
    const image = await convert(day.image, "tour-gallery", day.slug);
    if (image !== day.image) await db.update(tourItineraryDays).set({ image }).where(eq(tourItineraryDays.id, day.id));
  }

  if (converted) invalidateToursCache();
  if (missing) {
    console.warn(`[tours] ${missing} tour image reference(s) point to files missing from public/images; they will be retried on next start.`);
    return;
  }
  await db
    .insert(contentEntries)
    .values({ type: "system", slug: "tour-images-imported", data: { at: new Date().toISOString(), images: copies.size } })
    .onConflictDoNothing();
}

/** Link historic inquiries to traveler profiles (by email) and tours (by package title). Idempotent. */
async function backfillInquiryLinks() {
  try {
    const pending = await db.select().from(inquiries).where(isNull(inquiries.travelerId)).limit(500);
    if (!pending.length) return;
    const allTours = await db.select({ id: tourRecords.id, title: tourRecords.title }).from(tourRecords);
    for (const inquiry of pending) {
      const travelerId = await findOrCreateTraveler({
        name: inquiry.name,
        email: inquiry.email,
        phone: inquiry.details?.phone,
        country: inquiry.details?.country,
      });
      const tourId = inquiry.tourId ?? allTours.find((tour) => tour.title === inquiry.details?.package)?.id ?? null;
      await db.update(inquiries).set({ travelerId, tourId }).where(eq(inquiries.id, inquiry.id));
    }
  } catch {
    // Non-fatal
  }
}

/** One profile per email address: reuse an existing account, otherwise create a guest profile. */
export async function findOrCreateTraveler(input: {
  name: string;
  email: string;
  phone?: string | null;
  country?: string | null;
}): Promise<number> {
  await ensureDatabaseSchema();
  const email = input.email.trim().toLowerCase();
  const [created] = await db
    .insert(travelerUsers)
    .values({ name: input.name.slice(0, 160) || email, email, phone: input.phone || null, country: input.country || null })
    .onConflictDoNothing({ target: travelerUsers.email })
    .returning({ id: travelerUsers.id });
  if (created) return created.id;
  const [existing] = await db
    .select({ id: travelerUsers.id, phone: travelerUsers.phone, country: travelerUsers.country })
    .from(travelerUsers)
    .where(eq(travelerUsers.email, email))
    .limit(1);
  if (existing && ((!existing.phone && input.phone) || (!existing.country && input.country))) {
    await db
      .update(travelerUsers)
      .set({ phone: existing.phone || input.phone || null, country: existing.country || input.country || null })
      .where(eq(travelerUsers.id, existing.id));
  }
  return existing.id;
}

/* ---------- Reading ---------- */

function durationText(row: TourRow) {
  if (row.durationLabel) return row.durationLabel;
  if (row.durationDays) return `${row.durationDays} days${row.durationNights ? ` / ${row.durationNights} nights` : ""}`;
  return "Flexible";
}

function toPublicTour(row: TourRow, days: DayRow[], rating?: { avg: number; count: number }): Tour {
  const itinerary: ItineraryDay[] = days.map((day) => ({
    title: day.title,
    description: day.description,
    overnight: day.overnight || undefined,
    travelTime: day.travelTime || undefined,
    image: day.image || undefined,
    dayNumber: day.dayNumber,
  }));
  const heroImages = row.heroImages.length ? row.heroImages : [row.image, ...row.gallery].filter(Boolean);
  const resolvedUsd = row.priceUsd && row.priceUsd > 0 ? row.priceUsd : defaultTourPricesUsd[row.slug] ?? (row.durationDays || 5) * 95;
  const resolvedBasis = (row.priceBasis as "per_person" | "per_group" | null) ?? "per_person";
  return {
    id: row.id,
    slug: row.slug,
    section: row.section as TourSection,
    status: row.status as "published" | "draft",
    title: row.title,
    subtitle: row.subtitle || row.summary,
    category: row.category || (row.section === "trekking" ? "Trekking" : "Tour"),
    duration: durationText(row),
    durationDays: row.durationDays,
    durationNights: row.durationNights,
    groupSize: row.groupSize || (row.maxGroupSize ? `Up to ${row.maxGroupSize} travellers` : "Private / small group"),
    maxGroupSize: row.maxGroupSize,
    accommodation: row.accommodation || "Confirmed in your quote",
    transport: row.transport || "Confirmed in your quote",
    meals: row.meals || "Confirmed in your quote",
    priceUsd: `$${resolvedUsd.toLocaleString("en-US")}`,
    priceUsdValue: resolvedUsd,
    priceBasis: resolvedBasis,
    bookingEnabled: row.bookingEnabled,
    image: row.image || heroImages[0] || "/images/hunza-hero.jpg",
    imageAlt: row.imageAlt || row.title,
    summary: row.summary,
    description: row.description,
    activities: row.activities,
    highlights: row.highlights,
    included: row.included,
    excluded: row.excluded,
    faqs: row.faqs,
    itinerary,
    signature: row.signature,
    featured: row.featured,
    region: row.region,
    difficulty: row.difficulty,
    startLocation: row.startLocation || undefined,
    endLocation: row.endLocation || undefined,
    route: row.route || undefined,
    season: row.bestTime || undefined,
    travelNotes: row.travelNotes || undefined,
    durationNotes: row.durationNotes || undefined,
    flightPlan: row.flightPlan || undefined,
    fairyMeadowsNotes: row.fairyMeadowsNotes || undefined,
    arrivalNight: row.arrivalNight || undefined,
    gallery: row.gallery,
    heroImages,
    createdAt: row.createdAt.toISOString(),
    ratingAvg: rating?.count ? rating.avg : null,
    ratingCount: rating?.count ?? 0,
  };
}

async function daysFor(ids: number[]) {
  if (!ids.length) return new Map<number, DayRow[]>();
  const rows = await db
    .select()
    .from(tourItineraryDays)
    .where(inArray(tourItineraryDays.tourId, ids))
    .orderBy(asc(tourItineraryDays.tourId), asc(tourItineraryDays.position));
  const map = new Map<number, DayRow[]>();
  for (const row of rows) map.set(row.tourId, [...(map.get(row.tourId) || []), row]);
  return map;
}

/** Average approved-review rating per tour (approved tour reviews only). */
async function ratingsFor(ids: number[]) {
  const map = new Map<number, { avg: number; count: number }>();
  if (!ids.length) return map;
  const rows = await db
    .select({ tourId: reviews.tourId, avg: sql<string>`avg(${reviews.rating})`, count: sql<number>`count(*)::int` })
    .from(reviews)
    .where(and(inArray(reviews.tourId, ids), eq(reviews.status, "approved"), eq(reviews.scope, "tour")))
    .groupBy(reviews.tourId);
  for (const row of rows) if (row.tourId) map.set(row.tourId, { avg: Math.round(Number(row.avg) * 10) / 10, count: row.count });
  return map;
}

export type OpenDeparture = { id: number; date: string; capacity: number; remaining: number; note: string };
/** Future open departures with remaining capacity (pending + confirmed bookings count against capacity). */
export async function getOpenDepartures(tourId: number): Promise<OpenDeparture[]> {
  try {
    const ready = await ensureDatabaseSchema();
    if (!ready) return [];
    const today = new Date().toISOString().slice(0, 10);
    const rows = await db.execute(sql`SELECT d.id, d.departure_date::text AS date, d.capacity, d.note,
      d.capacity - COALESCE((SELECT SUM(b.travelers) FROM bookings b WHERE b.departure_id = d.id AND b.status IN ('pending','confirmed')), 0) AS remaining
      FROM tour_departures d WHERE d.tour_id = ${tourId} AND d.status = 'open' AND d.departure_date >= ${today} ORDER BY d.departure_date`);
    return (rows.rows as { id: number; date: string; capacity: number; remaining: string | number; note: string }[]).map((r) => ({
      id: r.id,
      date: r.date,
      capacity: r.capacity,
      remaining: Math.max(0, Number(r.remaining)),
      note: r.note,
    }));
  } catch {
    return [];
  }
}

export async function hasConfiguredDepartures(tourId: number): Promise<boolean> {
  try {
    const ready = await ensureDatabaseSchema();
    if (!ready) return false;
    const today = new Date().toISOString().slice(0, 10);
    const [row] = await db
      .select({ id: tourDepartures.id })
      .from(tourDepartures)
      .where(and(eq(tourDepartures.tourId, tourId), gte(tourDepartures.departureDate, today)))
      .limit(1);
    return Boolean(row);
  } catch {
    return false;
  }
}

export const getPublishedTours = cache(async function getPublishedTours(section?: TourSection): Promise<Tour[]> {
  try {
    const cached = globalForTours.__ewPublishedToursCache;
    if (cached && Date.now() - cached.at < TOURS_CACHE_TTL_MS) {
      return section ? cached.all.filter((t) => t.section === section) : cached.all;
    }
    const ready = await ensureToursSeeded();
    if (!ready) return fallbackPublicTours(section);
    const rows = await db
      .select()
      .from(tourRecords)
      .where(eq(tourRecords.status, "published"))
      .orderBy(asc(tourRecords.sortOrder), desc(tourRecords.createdAt));
    if (!rows.length) {
      const totalRows = await db.select({ id: tourRecords.id }).from(tourRecords).limit(1);
      if (!totalRows.length) return fallbackPublicTours(section);
    }
    const ids = rows.map((row) => row.id);
    const [days, ratings] = await Promise.all([daysFor(ids), ratingsFor(ids)]);
    const allPublished = rows.map((row) => toPublicTour(row, days.get(row.id) || [], ratings.get(row.id)));
    globalForTours.__ewPublishedToursCache = { at: Date.now(), all: allPublished };
    return section ? allPublished.filter((t) => t.section === section) : allPublished;
  } catch {
    return fallbackPublicTours(section);
  }
});

export async function getTourBySlug(slug: string, includeDrafts = false): Promise<Tour | null> {
  try {
    const ready = await ensureToursSeeded();
    if (!ready) {
      return fallbackPublicTours().find((t) => t.slug === slug) ?? null;
    }
    const [row] = await db.select().from(tourRecords).where(eq(tourRecords.slug, slug)).limit(1);
    if (!row) {
      const totalRows = await db.select({ id: tourRecords.id }).from(tourRecords).limit(1);
      if (!totalRows.length) return fallbackPublicTours().find((t) => t.slug === slug) ?? null;
      return null;
    }
    if (!includeDrafts && row.status !== "published") return null;
    const [days, ratings] = await Promise.all([daysFor([row.id]), ratingsFor([row.id])]);
    return toPublicTour(row, days.get(row.id) || [], ratings.get(row.id));
  } catch {
    return fallbackPublicTours().find((t) => t.slug === slug) ?? null;
  }
}

export async function getAdminTours(): Promise<AdminTour[]> {
  try {
    const ready = await ensureToursSeeded();
    if (!ready) return fallbackAdminTours();
    const rows = await db.select().from(tourRecords).orderBy(asc(tourRecords.sortOrder), desc(tourRecords.createdAt));
    if (!rows.length) return fallbackAdminTours();
    const days = await daysFor(rows.map((row) => row.id));
    return rows.map((row) => ({
      ...row,
      section: row.section as TourSection,
      status: row.status as "published" | "draft",
      priceUsd: row.priceUsd && row.priceUsd > 0 ? row.priceUsd : defaultTourPricesUsd[row.slug] ?? (row.durationDays || 5) * 95,
      priceBasis: (row.priceBasis as AdminTour["priceBasis"]) ?? "per_person",
      itinerary: (days.get(row.id) || []).map((day) => ({
        dayNumber: day.dayNumber,
        title: day.title,
        description: day.description,
        image: day.image,
        overnight: day.overnight,
        travelTime: day.travelTime,
      })),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }));
  } catch {
    return fallbackAdminTours();
  }
}

/** Every local image path a tour references (used to clean up removed uploads). */
export function tourImagePaths(tour: Pick<AdminTour, "image" | "gallery" | "heroImages" | "itinerary">) {
  return new Set(
    [tour.image, ...tour.gallery, ...tour.heroImages, ...tour.itinerary.map((day) => day.image || "")].filter((value) =>
      value.startsWith("/assets/")
    )
  );
}

export async function isImageReferencedElsewhere(path: string, exceptTourId: number) {
  const result = await db.execute(
    sql`SELECT 1 FROM tour_records WHERE id <> ${exceptTourId} AND (image = ${path} OR gallery ? ${path} OR hero_images ? ${path}) UNION SELECT 1 FROM tour_itinerary_days WHERE tour_id <> ${exceptTourId} AND image = ${path} LIMIT 1`
  );
  return result.rows.length > 0;
}
