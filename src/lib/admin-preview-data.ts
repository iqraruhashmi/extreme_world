/* Realistic mock data for the Admin Dashboard preview. Client-safe: no database imports. */
import { destinations, experiences, articles, tours as seedTours, defaultTourPricesUsd, defaultSettings, type Tour } from "@/lib/data";
import type { AdminTour } from "@/lib/tours-db";
import type { TravelerProfile } from "@/components/admin-travelers";
import type { BookingRow, DepartureRow } from "@/components/admin-management";
import type { ExchangeRates } from "@/lib/currency";

export type PreviewInquiry = { id: number; kind?: string; name: string; email: string; status: string; createdAt: string; details: Record<string, string>; notes?: { id: number; kind: string; body: string; createdAt: string }[] };
export type PreviewReview = { id: number; name: string; tripName: string; rating: number; body: string; photo: string | null; status: string; createdAt: string; scope?: string; tourSlug?: string | null };
export type PreviewStore = {
  data: { destinations: unknown[]; tours: unknown[]; experiences: unknown[]; articles: unknown[]; testimonials: unknown[]; settings: Record<string, string> };
  tours: AdminTour[]; travelers: TravelerProfile[]; inquiries: PreviewInquiry[]; reviews: PreviewReview[]; subscribers: { id: number; email: string; createdAt: string }[];
  bookings: BookingRow[]; departures: DepartureRow[]; rates: ExchangeRates;
};

const day = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();
const TREK = new Set(["fairy-meadows-escape", "mountain-trekking-expeditions"]);
const HERO: Record<string, string[]> = {
  tours: ["/images/hunza-autumn.jpg", "/images/baltit.jpg", "/images/attabad.jpg", "/images/passu.jpg"],
  trekking: ["/images/nanga-parbat.jpg", "/images/karakoram.jpg", "/images/passu.jpg"],
};

function toAdminTour(tour: Tour, index: number): AdminTour {
  const section = TREK.has(tour.slug) ? "trekking" : "tours";
  const days = /^(\d+)/.exec(tour.duration)?.[1];
  return {
    id: index + 1, slug: tour.slug, section, status: index === 6 ? "draft" : "published", title: tour.title, subtitle: tour.subtitle, summary: tour.summary, description: tour.summary,
    category: tour.category, region: section === "trekking" ? "Gilgit-Baltistan" : "Hunza & Nagar", durationDays: days ? Number(days) : null, durationNights: days ? Number(days) - 1 : null, durationLabel: days ? "" : tour.duration,
    priceUsd: defaultTourPricesUsd[tour.slug] ?? 450, priceBasis: "per_person", bookingEnabled: true, difficulty: section === "trekking" ? "Moderate to challenging" : "Easy", bestTime: tour.season || "April–October", groupSize: tour.groupSize, maxGroupSize: section === "trekking" ? 10 : 12,
    accommodation: tour.accommodation, transport: tour.transport, meals: tour.meals, startLocation: tour.startLocation || "", endLocation: tour.endLocation || "", route: tour.route || "",
    travelNotes: tour.travelNotes || "", durationNotes: tour.durationNotes || "", flightPlan: tour.flightPlan || "", fairyMeadowsNotes: tour.fairyMeadowsNotes || "", arrivalNight: tour.arrivalNight ? { title: tour.arrivalNight.title, description: tour.arrivalNight.description, overnight: tour.arrivalNight.overnight, travelTime: tour.arrivalNight.travelTime } : null,
    featured: tour.signature, signature: tour.signature, image: tour.image, imageAlt: tour.imageAlt, gallery: HERO[section].slice(1), heroImages: [tour.image, ...HERO[section].filter((src) => src !== tour.image)].slice(0, 3),
    highlights: tour.activities, activities: tour.activities, included: tour.included, excluded: tour.excluded,
    faqs: index < 3 ? [{ question: "Is this suitable for families?", answer: "Yes. We tailor pace, accommodation and activities to your group." }] : [],
    itinerary: tour.itinerary.map((d, i) => ({ dayNumber: i + 1, title: d.title, description: d.description, image: null, overnight: d.overnight || null, travelTime: d.travelTime || null })),
    createdAt: day(60 - index * 3), updatedAt: day(10 - (index % 5)),
  } as AdminTour;
}

export function buildPreviewStore(): PreviewStore {
  const tours = seedTours.map(toAdminTour);
  const t = (slug: string) => { const tour = tours.find((x) => x.slug === slug)!; return { title: tour.title, slug: tour.slug, section: tour.section }; };
  const people = [
    { name: "Sophie Laurent", email: "sophie.laurent@example.com", phone: "+33 6 12 34 56 78", country: "France", account: true },
    { name: "James Whitaker", email: "james.whitaker@example.com", phone: "+44 7700 900123", country: "United Kingdom", account: false },
    { name: "Hana Kobayashi", email: "hana.k@example.com", phone: "+81 90 1234 5678", country: "Japan", account: true },
    { name: "Lukas Brenner", email: "lukas.brenner@example.com", phone: "+49 151 2345 6789", country: "Germany", account: false },
    { name: "Emily Carter", email: "emily.carter@example.com", phone: "+1 415 555 0142", country: "United States", account: false },
  ];
  const activities: [number, string | null, string, string, number, Record<string, string>][] = [
    [0, "hunza-cultural-immersion", "journey", "confirmed", 12, { adults: "2", children: "0", arrivalDate: "2026-09-12", departureDate: "2026-09-17", accommodation: "Local guesthouse", requests: "We'd love a cooking class with a local family." }],
    [0, "hunza-and-skardu", "journey", "new", 2, { adults: "2", children: "0", arrivalDate: "2027-06-03", departureDate: "2027-06-17", budget: "USD 3,000 per person" }],
    [1, "fairy-meadows-escape", "journey", "contacted", 6, { adults: "4", children: "1", arrivalDate: "2026-08-20", departureDate: "2026-08-24", requests: "Is the hike suitable for a 10-year-old?" }],
    [2, null, "custom-tour", "new", 1, { package: "Custom Tour", destinations: "Attabad Lake (Hunza & Nagar) | Passu Cones (Hunza & Nagar) | Shigar Fort (Skardu)", adults: "2", requests: "Photography-focused, slow pace please." }],
    [3, "mountain-trekking-expeditions", "journey", "cancelled", 20, { adults: "1", requests: "Interested in K2 Base Camp next summer." }],
    [4, null, "soul-of-hunza", "new", 0, { experience: "A taste of Hunza", package: "A taste of Hunza", travelers: "4", preferredDates: "Early October 2026", requests: "Two teenagers — keen on a cooking class." }],
  ];
  let nextId = 101;
  const inquiries: PreviewInquiry[] = [];
  const travelers: TravelerProfile[] = people.map((p, i) => ({ id: i + 1, name: p.name, email: p.email, phone: p.phone, country: p.country, hasAccount: p.account, createdAt: day(40 - i * 5), activity: [] }));
  for (const [who, slug, kind, status, ago, extra] of activities) {
    const person = people[who];
    const details: Record<string, string> = { nationality: person.country, country: person.country, phone: person.phone, package: slug ? t(slug).title : "Custom Tour", destination: "", ...extra };
    const id = nextId++;
    inquiries.push({ id, kind, name: person.name, email: person.email, status, createdAt: day(ago), details });
    travelers[who].activity.push({ id, kind, status, createdAt: day(ago), details, tour: slug ? t(slug) : null });
  }
  for (const traveler of travelers) traveler.activity.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  inquiries.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const reviews: PreviewReview[] = [
    { id: 1, name: "Sophie Laurent", tripName: t("hunza-cultural-immersion").title, rating: 5, body: "Our host family in Karimabad made us feel completely at home. The cooking afternoon was the highlight of our year.", photo: null, status: "pending", createdAt: day(1), scope: "tour", tourSlug: "hunza-cultural-immersion" },
    { id: 2, name: "Lukas Brenner", tripName: t("fairy-meadows-escape").title, rating: 4, body: "Spectacular views of Nanga Parbat. The jeep ride is wild but the team handled everything safely.", photo: null, status: "pending", createdAt: day(3), scope: "tour", tourSlug: "fairy-meadows-escape" },
    { id: 3, name: "Hana Kobayashi", tripName: "Custom Tour", rating: 5, body: "Every place we chose was woven into a route that just made sense. Thoughtful, honest planning.", photo: null, status: "approved", createdAt: day(14), scope: "site", tourSlug: null },
    { id: 4, name: "Anonymous", tripName: t("the-real-hunza").title, rating: 2, body: "Check out my website for cheap flights!!!", photo: null, status: "pending", createdAt: day(0), scope: "tour", tourSlug: "the-real-hunza" },
    { id: 5, name: "James Whitaker", tripName: t("hunza-and-skardu").title, rating: 5, body: "Fourteen days that felt like a month of memories. Flawless logistics and wonderful guides.", photo: null, status: "approved", createdAt: day(30), scope: "tour", tourSlug: "hunza-and-skardu" },
    { id: 6, name: "Mark D.", tripName: t("hunza-valley-journey").title, rating: 3, body: "Nice trip but the weather was poor.", photo: null, status: "rejected", createdAt: day(45), scope: "tour", tourSlug: "hunza-valley-journey" },
  ];
  const fut = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
  const tourId = (slug: string) => tours.find((x) => x.slug === slug)!.id;
  const departures: DepartureRow[] = [
    { id: 1, tourId: tourId("hunza-cultural-immersion"), tourTitle: t("hunza-cultural-immersion").title, date: fut(40), capacity: 12, status: "open", note: "Autumn colours", used: 6 },
    { id: 2, tourId: tourId("hunza-cultural-immersion"), tourTitle: t("hunza-cultural-immersion").title, date: fut(75), capacity: 12, status: "open", note: "", used: 0 },
    { id: 3, tourId: tourId("fairy-meadows-escape"), tourTitle: t("fairy-meadows-escape").title, date: fut(30), capacity: 8, status: "closed", note: "Road works", used: 0 },
  ];
  const rateMap: Record<string, number> = { USD: 1, EUR: 0.9048, GBP: 0.7561 };
  const mkBooking = (id: number, who: number, slug: string, status: string, travelDate: string, adults: number, children: number, ago: number, departureId: number | null, currency = "USD"): BookingRow => {
    const tourObj = tours.find((x) => x.slug === slug)!;
    const guests = adults + children;
    const unitUsd = tourObj.priceUsd ?? 450;
    const totalUsd = unitUsd * guests;
    const fx = rateMap[currency] ?? 1;
    const totalInCurrency = (Math.round(totalUsd * fx * 100) / 100).toFixed(2);
    return {
      id, reference: `EW-PREV-${String(id).padStart(5, "0")}`, tourId: tourObj.id, tourTitle: tourObj.title, tourSlug: slug, travelDate, fullName: people[who].name, email: people[who].email, phone: people[who].phone, whatsapp: who % 2 ? people[who].phone : "",
      adults, children, travelers: guests, unitPriceUsd: unitUsd, priceBasis: "per_person", totalUsd, currency, exchangeRate: String(fx), totalInCurrency, specialRequests: id === 1 ? "Vegetarian meals for one traveler." : "", status, createdAt: day(ago), departureId,
      history: [{ id: id * 10, fromStatus: null, toStatus: "pending", note: "Booking submitted by customer", emailSent: false, createdAt: day(ago) }, ...(status !== "pending" ? [{ id: id * 10 + 1, fromStatus: "pending", toStatus: status, note: status === "confirmed" ? "Availability checked with guesthouse." : "", emailSent: false, createdAt: day(Math.max(0, ago - 1)) }] : [])],
    };
  };
  const bookings: BookingRow[] = [
    mkBooking(1, 0, "hunza-cultural-immersion", "confirmed", departures[0].date, 2, 0, 9, 1, "EUR"),
    mkBooking(2, 3, "hunza-cultural-immersion", "pending", departures[0].date, 3, 1, 2, 1, "GBP"),
    mkBooking(3, 1, "hunza-and-skardu", "pending", fut(120), 2, 0, 1, null),
    mkBooking(4, 4, "the-real-hunza", "completed", day(20).slice(0, 10), 2, 2, 50, null),
    mkBooking(5, 2, "fairy-meadows-escape", "cancelled", fut(25), 1, 0, 15, null),
  ];
  for (const b of bookings) { const who = travelers.find((x) => x.email === b.email); if (who) (who.bookings ||= []).push({ id: b.id, reference: b.reference, tourTitle: b.tourTitle, travelDate: b.travelDate, travelers: b.travelers, status: b.status }); }
  const rates: ExchangeRates = { base: "USD", rates: { USD: 1, EUR: 0.9048, GBP: 0.7561 }, fetchedAt: day(0), source: "cache", stale: false };
  return {
    bookings, departures, rates,
    data: { destinations, tours: seedTours, experiences, articles, testimonials: [], settings: { ...defaultSettings, email: "extremeworld203@gmail.com", phone: "+92 348 5061935" } },
    tours, travelers, inquiries, reviews,
    subscribers: ["traveller.one@example.com", "mountains@example.com", "hunza.fan@example.com"].map((email, i) => ({ id: i + 1, email, createdAt: day(i * 7 + 2) })),
  };
}
