import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { tourItineraryDays, tourRecords } from "@/db/schema";
import { isAdmin, validOrigin } from "@/lib/auth";
import { deleteAsset, isLocalImagePath } from "@/lib/assets";
import { ensureToursSeeded, getAdminTours, invalidateToursCache, isImageReferencedElsewhere, tourImagePaths, type AdminTour } from "@/lib/tours-db";

class ValidationError extends Error {}
const str = (value: unknown, max: number, label: string, required = false) => {
  const text = typeof value === "string" ? value.trim() : "";
  if (required && !text) throw new ValidationError(`${label} is required.`);
  if (text.length > max) throw new ValidationError(`${label} must be ${max} characters or fewer.`);
  return text;
};
const int = (value: unknown, label: string, max = 100_000_000) => {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > max) throw new ValidationError(`${label} must be a whole number of 0 or more.`);
  return n;
};
const list = (value: unknown, label: string, maxItems = 60, maxLength = 600) => {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value) || value.length > maxItems) throw new ValidationError(`${label} must be a list of up to ${maxItems} items.`);
  return value.map((item) => str(item, maxLength, label)).filter(Boolean);
};
const images = (value: unknown, label: string) => {
  const items = list(value, label, 40, 400);
  for (const item of items) if (!isLocalImagePath(item)) throw new ValidationError(`${label}: images must be uploaded to local storage (/assets/...).`);
  return [...new Set(items)];
};

function parseTour(body: Record<string, unknown>) {
  const title = str(body.title, 200, "Tour title", true);
  const slug = str(body.slug, 180, "URL slug", true).toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new ValidationError("URL slug may contain lowercase letters, numbers and single hyphens only.");
  const section = body.section === "trekking" ? "trekking" : body.section === "tours" ? "tours" : null;
  if (!section) throw new ValidationError("Choose Tours or Trekking.");
  const status = body.status === "published" ? "published" : "draft";
  const image = str(body.image, 400, "Cover image");
  if (image && !isLocalImagePath(image)) throw new ValidationError("Cover image must be uploaded to local storage.");
  if (status === "published" && !image) throw new ValidationError("Add a cover image before publishing.");
  const priceBasis = body.priceBasis === "per_person" || body.priceBasis === "per_group" ? body.priceBasis : null;
  const maxGroup = int(body.maxGroupSize, "Maximum group size", 1000);
  if (maxGroup === 0) throw new ValidationError("Maximum group size must be at least 1 (or left blank).");
  if (status === "published" && !str(body.summary, 1200, "Short description")) throw new ValidationError("Published tours need a short description.");
  const faqsRaw = Array.isArray(body.faqs) ? body.faqs : [];
  if (faqsRaw.length > 40) throw new ValidationError("Up to 40 FAQs are allowed.");
  const faqs = faqsRaw.map((faq) => ({ question: str((faq as Record<string, unknown>)?.question, 300, "FAQ question"), answer: str((faq as Record<string, unknown>)?.answer, 3000, "FAQ answer") })).filter((faq) => faq.question && faq.answer);
  const daysRaw = Array.isArray(body.itinerary) ? body.itinerary : [];
  if (daysRaw.length > 60) throw new ValidationError("Up to 60 itinerary days are allowed.");
  const itinerary = daysRaw.map((day, index) => {
    const entry = (day || {}) as Record<string, unknown>;
    const dayImage = str(entry.image, 400, `Day ${index + 1} image`);
    if (dayImage && !isLocalImagePath(dayImage)) throw new ValidationError(`Day ${index + 1} image must be uploaded to local storage.`);
    return { dayNumber: index + 1, title: str(entry.title, 200, `Day ${index + 1} title`, true), description: str(entry.description, 6000, `Day ${index + 1} description`), image: dayImage || null, overnight: str(entry.overnight, 600, `Day ${index + 1} overnight`) || null, travelTime: str(entry.travelTime, 600, `Day ${index + 1} travel time`) || null };
  });
  const arrival = (body.arrivalNight || null) as Record<string, unknown> | null;
  const arrivalTitle = arrival ? str(arrival.title, 200, "Arrival night title") : "";
  const durationDays = int(body.durationDays, "Duration (days)", 365);
  const durationNights = int(body.durationNights, "Duration (nights)", 365);
  return {
    values: {
      slug, section, status, title, subtitle: str(body.subtitle, 300, "Subtitle"), summary: str(body.summary, 1200, "Short description", true), description: str(body.description, 20000, "Full description"),
      category: str(body.category, 80, "Category"), region: str(body.region, 120, "Destination / region"), durationDays, durationNights, durationLabel: str(body.durationLabel, 80, "Duration label"),
      priceUsd: int(body.priceUsd, "Price (USD)", 1_000_000), priceBasis, bookingEnabled: body.bookingEnabled !== false, difficulty: str(body.difficulty, 80, "Difficulty"), bestTime: str(body.bestTime, 600, "Best time to visit"),
      groupSize: str(body.groupSize, 300, "Group size"), maxGroupSize: maxGroup, accommodation: str(body.accommodation, 1500, "Accommodation"), transport: str(body.transport, 1500, "Transport"), meals: str(body.meals, 1000, "Meals"),
      startLocation: str(body.startLocation, 160, "Start location"), endLocation: str(body.endLocation, 160, "End location"), route: str(body.route, 1000, "Route"),
      travelNotes: str(body.travelNotes, 6000, "Travel notes"), durationNotes: str(body.durationNotes, 3000, "Duration notes"), flightPlan: str(body.flightPlan, 6000, "Flight plan"), fairyMeadowsNotes: str(body.fairyMeadowsNotes, 6000, "Additional route notes"),
      arrivalNight: arrival && arrivalTitle ? { title: arrivalTitle, description: str(arrival.description, 3000, "Arrival night description"), overnight: str(arrival.overnight, 600, "Arrival overnight") || undefined, travelTime: str(arrival.travelTime, 600, "Arrival planning time") || undefined } : null,
      featured: body.featured === true, signature: body.signature === true, image, imageAlt: str(body.imageAlt, 300, "Image description") || title,
      gallery: images(body.gallery, "Gallery"), heroImages: images(body.heroImages, "Hero carousel"), highlights: list(body.highlights, "Highlights"), activities: list(body.activities, "Activities"),
      included: list(body.included, "What's included"), excluded: list(body.excluded, "What's excluded"), faqs, sortOrder: int(body.sortOrder, "Sort order", 100000) ?? 0,
    },
    itinerary,
  };
}

async function guard(request: Request) {
  if (!validOrigin(request) || !(await isAdmin())) return false;
  await ensureToursSeeded();
  return true;
}
const fail = (error: unknown) => error instanceof ValidationError ? Response.json({ error: error.message }, { status: 400 }) : (console.error(error), Response.json({ error: "Could not save the tour. Please try again." }, { status: 500 }));

async function cleanupRemovedImages(before: Set<string>, after: Set<string>, tourId: number) {
  for (const path of before) if (!after.has(path) && !await isImageReferencedElsewhere(path, tourId)) await deleteAsset(path);
}

export async function GET(request: Request) {
  if (!await isAdmin()) return Response.json({ error: "Unauthorized." }, { status: 401 });
  const section = new URL(request.url).searchParams.get("section");
  const all = await getAdminTours();
  return Response.json({ tours: section ? all.filter((tour) => tour.section === section) : all });
}

export async function POST(request: Request) {
  if (!await guard(request)) return Response.json({ error: "Unauthorized." }, { status: 401 });
  try {
    const { values, itinerary } = parseTour(await request.json());
    const clash = await db.select({ id: tourRecords.id }).from(tourRecords).where(eq(tourRecords.slug, values.slug)).limit(1);
    if (clash.length) throw new ValidationError("Another tour already uses this URL slug.");
    const created = await db.transaction(async (tx) => {
      const [row] = await tx.insert(tourRecords).values(values).returning({ id: tourRecords.id, slug: tourRecords.slug });
      if (itinerary.length) await tx.insert(tourItineraryDays).values(itinerary.map((day, position) => ({ ...day, tourId: row.id, position })));
      return row;
    });
    invalidateToursCache();
    return Response.json({ ok: true, tour: created });
  } catch (error) { return fail(error); }
}

export async function PUT(request: Request) {
  if (!await guard(request)) return Response.json({ error: "Unauthorized." }, { status: 401 });
  try {
    const body = await request.json();
    const id = Number(body?.id);
    if (!Number.isInteger(id)) throw new ValidationError("Missing tour id.");
    const before = (await getAdminTours()).find((tour) => tour.id === id);
    if (!before) return Response.json({ error: "Tour not found." }, { status: 404 });
    const { values, itinerary } = parseTour(body);
    const clash = await db.select({ id: tourRecords.id }).from(tourRecords).where(and(eq(tourRecords.slug, values.slug), ne(tourRecords.id, id))).limit(1);
    if (clash.length) throw new ValidationError("Another tour already uses this URL slug.");
    await db.transaction(async (tx) => {
      await tx.update(tourRecords).set({ ...values, updatedAt: new Date() }).where(eq(tourRecords.id, id));
      await tx.delete(tourItineraryDays).where(eq(tourItineraryDays.tourId, id));
      if (itinerary.length) await tx.insert(tourItineraryDays).values(itinerary.map((day, position) => ({ ...day, tourId: id, position })));
    });
    await cleanupRemovedImages(tourImagePaths(before), tourImagePaths({ ...values, itinerary } as unknown as AdminTour), id);
    invalidateToursCache();
    return Response.json({ ok: true, tour: { id, slug: values.slug } });
  } catch (error) { return fail(error); }
}

export async function PATCH(request: Request) {
  if (!await guard(request)) return Response.json({ error: "Unauthorized." }, { status: 401 });
  try {
    const body = await request.json();
    const id = Number(body?.id);
    if (!Number.isInteger(id) || !["published", "draft"].includes(body?.status)) throw new ValidationError("Invalid request.");
    if (body.status === "published") {
      const [row] = await db.select({ image: tourRecords.image }).from(tourRecords).where(eq(tourRecords.id, id)).limit(1);
      if (!row) return Response.json({ error: "Tour not found." }, { status: 404 });
      if (!row.image) throw new ValidationError("Add a cover image before publishing.");
    }
    const updated = await db.update(tourRecords).set({ status: body.status, updatedAt: new Date() }).where(eq(tourRecords.id, id)).returning({ id: tourRecords.id });
    if (!updated.length) return Response.json({ error: "Tour not found." }, { status: 404 });
    invalidateToursCache();
    return Response.json({ ok: true });
  } catch (error) { return fail(error); }
}

export async function DELETE(request: Request) {
  if (!await guard(request)) return Response.json({ error: "Unauthorized." }, { status: 401 });
  try {
    const id = Number((await request.json())?.id);
    if (!Number.isInteger(id)) throw new ValidationError("Invalid request.");
    const before = (await getAdminTours()).find((tour) => tour.id === id);
    if (!before) return Response.json({ error: "Tour not found." }, { status: 404 });
    // Itinerary days cascade; inquiries and reviews keep their history (tour link set to null).
    await db.delete(tourRecords).where(eq(tourRecords.id, id));
    await cleanupRemovedImages(tourImagePaths(before), new Set(), id);
    invalidateToursCache();
    return Response.json({ ok: true });
  } catch (error) { return fail(error); }
}
