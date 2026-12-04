import { and, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { ensureDatabaseSchema } from "@/db/bootstrap";
import { reviews, tourRecords } from "@/db/schema";
import { validOrigin } from "@/lib/auth";
import { ensureToursSeeded } from "@/lib/tours-db";

const attempts = new Map<string, { count: number; until: number }>();
const clean = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().replace(/\s+\n/g, "\n").slice(0, max) : "";
const PHOTO = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export async function POST(request: Request) {
  if (!validOrigin(request)) {
    return Response.json({ error: "Please submit your review from this website." }, { status: 403 });
  }
  try {
    await ensureDatabaseSchema();
    await ensureToursSeeded();

    const text = await request.text();
    if (text.length > 750_000) {
      return Response.json({ error: "Your photo is too large. Please choose a smaller image." }, { status: 413 });
    }
    let raw: Record<string, unknown>;
    try {
      raw = JSON.parse(text);
    } catch {
      return Response.json({ error: "Invalid review payload." }, { status: 400 });
    }
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return Response.json({ error: "Invalid review payload." }, { status: 400 });
    }
    if (raw.website) return Response.json({ ok: true });

    const name = clean(raw.name, 120);
    const body = clean(raw.body || raw.comment, 3000);
    let tripName = clean(raw.tripName, 160);

    let tourId: number | null = null;
    if (raw.tourSlug !== undefined && String(raw.tourSlug).trim() !== "") {
      const slug = typeof raw.tourSlug === "string" && /^[a-z0-9-]{1,180}$/.test(raw.tourSlug.trim()) ? raw.tourSlug.trim() : "";
      const [tour] = slug
        ? await db
            .select({ id: tourRecords.id, title: tourRecords.title })
            .from(tourRecords)
            .where(eq(tourRecords.slug, slug))
            .limit(1)
        : [];
      if (!tour) {
        return Response.json({ error: "This tour could not be found for review." }, { status: 400 });
      }
      tourId = tour.id;
      tripName = tour.title;
    }

    const rating = Number(raw.rating);
    if (name.length < 2) {
      return Response.json({ error: "Please enter your name (at least 2 characters)." }, { status: 400 });
    }
    if (!tripName) {
      return Response.json({ error: "Please tell us which trip or tour you took." }, { status: 400 });
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return Response.json({ error: "Please choose a star rating from 1 to 5." }, { status: 400 });
    }
    if (body.length < 10) {
      return Response.json(
        { error: "Please write at least 10 characters about your experience." },
        { status: 400 }
      );
    }

    let photo: string | null = null;
    if (raw.photo) {
      if (typeof raw.photo !== "string" || raw.photo.length > 650_000 || !PHOTO.test(raw.photo)) {
        return Response.json({ error: "Please upload a JPG, PNG or WebP photo under 450 KB." }, { status: 400 });
      }
      photo = raw.photo;
    }

    const now = Date.now();
    for (const [key, value] of attempts) if (value.until < now) attempts.delete(key);
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const entry = attempts.get(ip) || { count: 0, until: now + 60 * 60 * 1000 };
    if (entry.count >= 12) {
      return Response.json(
        { error: "You have submitted several reviews recently. Please try again later." },
        { status: 429 }
      );
    }

    // Prevent identical duplicate reviews on the same tour/trip
    const dupes = await db
      .select({ id: reviews.id })
      .from(reviews)
      .where(
        and(
          tourId ? eq(reviews.tourId, tourId) : eq(reviews.tripName, tripName),
          sql`lower(${reviews.name}) = ${name.toLowerCase()} AND lower(${reviews.body}) = ${body.toLowerCase()}`,
          gte(reviews.createdAt, new Date(Date.now() - 24 * 3600_000))
        )
      )
      .limit(1);

    if (dupes.length) {
      return Response.json(
        { error: "It looks like this exact review has already been submitted. Thank you!" },
        { status: 409 }
      );
    }

    entry.count++;
    attempts.set(ip, entry);

    const [created] = await db
      .insert(reviews)
      .values({
        name,
        tripName,
        rating,
        body,
        photo: tourId ? null : photo,
        tourId,
        scope: tourId ? "tour" : "site",
        status: "pending",
      })
      .returning({ id: reviews.id });

    return Response.json({ ok: true, id: created.id });
  } catch (error) {
    console.error("Review submission failed:", error);
    return Response.json(
      { error: "We could not save your review right now. Please try again." },
      { status: 500 }
    );
  }
}
