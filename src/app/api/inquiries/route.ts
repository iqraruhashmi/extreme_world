import { and, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { ensureDatabaseSchema } from "@/db/bootstrap";
import { inquiries, tourRecords } from "@/db/schema";
import { validOrigin } from "@/lib/auth";
import { getSiteData } from "@/lib/content";
import { parsePlaceSlugs, selectedDestinations } from "@/lib/customTour";
import { findOrCreateTraveler, ensureToursSeeded } from "@/lib/tours-db";
import { getCurrentTraveler } from "@/lib/traveler-auth";
import { OWNER_CONTACT_EMAIL, sendContactNotificationEmail } from "@/lib/email";

const clean = (value: unknown, max = 1000) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9 ()-]{6,30}$/;

export async function POST(request: Request) {
  if (!validOrigin(request)) {
    return Response.json({ error: "Please submit this form from the website." }, { status: 403 });
  }
  try {
    await ensureDatabaseSchema();
    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return Response.json({ error: "Invalid request payload." }, { status: 400 });
    }
    if (raw.website || raw._honey) {
      return Response.json({ ok: true, recipient: OWNER_CONTACT_EMAIL });
    }

    const name = clean(raw.name, 160);
    const email = clean(raw.email, 254).toLowerCase();
    if (name.length < 2) {
      return Response.json({ error: "Please enter your full name (at least 2 characters)." }, { status: 400 });
    }
    if (!EMAIL_RE.test(email)) {
      return Response.json({ error: "Please provide a valid email address." }, { status: 400 });
    }

    const fields = [
      "nationality",
      "country",
      "phone",
      "whatsapp",
      "subject",
      "destination",
      "package",
      "experience",
      "arrivalDate",
      "departureDate",
      "preferredDates",
      "adults",
      "children",
      "travelers",
      "budget",
      "accommodation",
      "transport",
      "preferences",
      "requests",
    ];
    const inquiryType =
      raw.inquiryType === "soul-of-hunza"
        ? "soul-of-hunza"
        : raw.inquiryType === "custom-tour"
          ? "custom-tour"
          : null;

    const details: Record<string, string> = {};
    fields.forEach((field) => {
      details[field] = clean(raw[field], field === "requests" ? 4000 : 200);
    });
    if (!details.requests && typeof raw.message === "string") {
      details.requests = clean(raw.message, 4000);
    }
    if (details.phone && !PHONE_RE.test(details.phone)) {
      return Response.json(
        { error: "Please enter a valid phone or WhatsApp number, or leave it blank." },
        { status: 400 }
      );
    }
    if (details.whatsapp && !PHONE_RE.test(details.whatsapp)) {
      return Response.json({ error: "Please enter a valid WhatsApp number, or leave it blank." }, { status: 400 });
    }
    if (details.subject && !details.package) {
      details.package = details.subject;
    }
    details.recipientEmail = OWNER_CONTACT_EMAIL;

    if (details.arrivalDate && details.departureDate && details.departureDate < details.arrivalDate) {
      return Response.json({ error: "Departure date must be on or after the arrival date." }, { status: 400 });
    }
    if (details.adults && (!/^\d+$/.test(details.adults) || Number(details.adults) < 1 || Number(details.adults) > 100)) {
      return Response.json({ error: "Please enter a valid number of adults (1–100)." }, { status: 400 });
    }
    if (details.children && (!/^\d+$/.test(details.children) || Number(details.children) > 100)) {
      return Response.json({ error: "Please enter a valid number of children (0–100)." }, { status: 400 });
    }
    if (details.travelers && (!/^\d+$/.test(details.travelers) || Number(details.travelers) < 1 || Number(details.travelers) > 100)) {
      return Response.json({ error: "Please enter a valid number of travelers (1–100)." }, { status: 400 });
    }

    if (raw.destinationSlugs) {
      if (
        typeof raw.destinationSlugs !== "string" ||
        raw.destinationSlugs.length > 20000 ||
        raw.destinationSlugs.split(",").some((slug: string) => !/^[a-z0-9-]{1,180}$/.test(slug.trim()))
      ) {
        return Response.json({ error: "Please choose valid destinations from the custom tour directory." }, { status: 400 });
      }
      const slugs = parsePlaceSlugs(raw.destinationSlugs);
      const { destinations } = await getSiteData();
      const chosen = selectedDestinations(destinations, slugs);
      if (!chosen.length || chosen.length !== slugs.length) {
        return Response.json(
          { error: "One or more selected destinations are no longer available. Please review your selection." },
          { status: 400 }
        );
      }
      details.destinationSlugs = slugs.join(",");
      details.destinations = chosen.map((place) => `${place.name} (${place.region})`).join(" | ");
      details.destination = chosen.some((place) => place.name === details.destination) ? details.destination : chosen[0].name;
      details.package = "Custom Tour";
    }

    if (inquiryType === "soul-of-hunza" && !details.experience) {
      return Response.json({ error: "Please choose the experience or package you're interested in." }, { status: 400 });
    }

    // Prevent accidental rapid duplicate submissions within 45 seconds
    const recent = await db
      .select({ id: inquiries.id, details: inquiries.details })
      .from(inquiries)
      .where(
        and(
          eq(inquiries.email, email),
          gte(inquiries.createdAt, new Date(Date.now() - 45_000))
        )
      )
      .limit(3);
    const isDuplicate = recent.some(
      (r) =>
        (r.details?.requests || "") === (details.requests || "") &&
        (r.details?.package || "") === (details.package || "")
    );
    if (isDuplicate) {
      return Response.json({
        ok: true,
        duplicate: true,
        recipient: OWNER_CONTACT_EMAIL,
      });
    }

    await ensureToursSeeded();
    const session = await getCurrentTraveler();
    const travelerId =
      session?.id ?? (await findOrCreateTraveler({ name, email, phone: details.phone, country: details.country }));

    let tourId: number | null = null;
    const slug = typeof raw.tourSlug === "string" && /^[a-z0-9-]{1,180}$/.test(raw.tourSlug) ? raw.tourSlug : "";
    if (slug) {
      tourId =
        (
          await db
            .select({ id: tourRecords.id, title: tourRecords.title })
            .from(tourRecords)
            .where(eq(tourRecords.slug, slug))
            .limit(1)
        ).find((tour) => !details.package || tour.title === details.package)?.id ?? null;
    }
    if (!tourId && details.package && details.package !== "Custom Tour") {
      tourId =
        (
          await db
            .select({ id: tourRecords.id })
            .from(tourRecords)
            .where(sql`lower(${tourRecords.title}) = ${details.package.toLowerCase()}`)
            .limit(1)
        )[0]?.id ?? null;
    }

    const kind = inquiryType || (details.destinationSlugs || details.package === "Custom Tour" ? "custom-tour" : "journey");
    const [inserted] = await db
      .insert(inquiries)
      .values({ kind, name, email, details, travelerId, tourId: kind === "soul-of-hunza" ? null : tourId })
      .returning({ id: inquiries.id });

    // Best-effort email notification in background so external relay latency or domain activation never breaks DB submission
    const emailResult = await sendContactNotificationEmail({
      name,
      email,
      phone: details.phone || details.whatsapp,
      subject: details.subject || details.package || details.experience || "New Contact Form Message",
      message: details.requests || "Contact inquiry submitted.",
      destinations: details.destinations || details.destination,
    }).catch(() => ({ delivered: false, recipient: OWNER_CONTACT_EMAIL }));

    return Response.json({
      ok: true,
      id: inserted.id,
      recipient: emailResult.recipient,
      delivered: emailResult.delivered,
    });
  } catch (error) {
    console.error("Inquiry submission error:", error);
    return Response.json({ error: "We could not send your message right now. Please try again." }, { status: 500 });
  }
}
