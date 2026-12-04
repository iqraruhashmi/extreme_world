import { pgTable, serial, varchar, text, timestamp, jsonb, uniqueIndex, integer, boolean, index, date, numeric, customType } from "drizzle-orm/pg-core";

export const contentEntries = pgTable("content_entries", {
  id: serial("id").primaryKey(),
  type: varchar("type", { length: 40 }).notNull(),
  slug: varchar("slug", { length: 180 }).notNull(),
  data: jsonb("data").$type<Record<string, unknown>>().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [uniqueIndex("content_type_slug_idx").on(table.type, table.slug)]);

/** Database-managed tours. `section` separates the Tours and Trekking collections. */
export const tourRecords = pgTable("tour_records", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 180 }).notNull().unique(),
  section: varchar("section", { length: 20 }).default("tours").notNull(),
  status: varchar("status", { length: 20 }).default("draft").notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  subtitle: varchar("subtitle", { length: 300 }).default("").notNull(),
  summary: text("summary").default("").notNull(),
  description: text("description").default("").notNull(),
  category: varchar("category", { length: 80 }).default("").notNull(),
  region: varchar("region", { length: 120 }).default("").notNull(),
  durationDays: integer("duration_days"),
  durationNights: integer("duration_nights"),
  durationLabel: varchar("duration_label", { length: 80 }).default("").notNull(),
  /** The single base price, in whole US dollars. Null = missing (flagged for admin; never invented). */
  priceUsd: integer("price_usd"),
  /** "per_person" | "per_group". Null = not configured yet (booking totals are then confirmed by the team). */
  priceBasis: varchar("price_basis", { length: 20 }),
  bookingEnabled: boolean("booking_enabled").default(true).notNull(),
  difficulty: varchar("difficulty", { length: 80 }).default("").notNull(),
  bestTime: text("best_time").default("").notNull(),
  groupSize: text("group_size").default("").notNull(),
  maxGroupSize: integer("max_group_size"),
  accommodation: text("accommodation").default("").notNull(),
  transport: text("transport").default("").notNull(),
  meals: text("meals").default("").notNull(),
  startLocation: varchar("start_location", { length: 160 }).default("").notNull(),
  endLocation: varchar("end_location", { length: 160 }).default("").notNull(),
  route: text("route").default("").notNull(),
  travelNotes: text("travel_notes").default("").notNull(),
  durationNotes: text("duration_notes").default("").notNull(),
  flightPlan: text("flight_plan").default("").notNull(),
  fairyMeadowsNotes: text("fairy_meadows_notes").default("").notNull(),
  arrivalNight: jsonb("arrival_night").$type<{ title: string; description: string; overnight?: string; travelTime?: string } | null>(),
  featured: boolean("featured").default(false).notNull(),
  signature: boolean("signature").default(false).notNull(),
  image: text("image").default("").notNull(),
  imageAlt: varchar("image_alt", { length: 300 }).default("").notNull(),
  gallery: jsonb("gallery").$type<string[]>().default([]).notNull(),
  heroImages: jsonb("hero_images").$type<string[]>().default([]).notNull(),
  highlights: jsonb("highlights").$type<string[]>().default([]).notNull(),
  activities: jsonb("activities").$type<string[]>().default([]).notNull(),
  included: jsonb("included").$type<string[]>().default([]).notNull(),
  excluded: jsonb("excluded").$type<string[]>().default([]).notNull(),
  faqs: jsonb("faqs").$type<{ question: string; answer: string }[]>().default([]).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index("tour_records_section_status_idx").on(table.section, table.status)]);

/** Day-by-day itinerary. Deliberately has no price columns. */
export const tourItineraryDays = pgTable("tour_itinerary_days", {
  id: serial("id").primaryKey(),
  tourId: integer("tour_id").notNull().references(() => tourRecords.id, { onDelete: "cascade" }),
  position: integer("position").notNull(),
  dayNumber: integer("day_number").notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description").default("").notNull(),
  image: text("image"),
  overnight: text("overnight"),
  travelTime: text("travel_time"),
}, (table) => [index("tour_itinerary_tour_idx").on(table.tourId, table.position)]);

export const travelerUsers = pgTable("traveler_users", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  email: varchar("email", { length: 254 }).notNull().unique(),
  /** Null for guest profiles created automatically from inquiries; set when the traveler signs up. */
  passwordHash: text("password_hash"),
  phone: varchar("phone", { length: 200 }),
  country: varchar("country", { length: 200 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const inquiries = pgTable("inquiries", {
  id: serial("id").primaryKey(),
  kind: varchar("kind", { length: 40 }).default("journey").notNull(),
  name: varchar("name", { length: 160 }).notNull(),
  email: varchar("email", { length: 254 }).notNull(),
  status: varchar("status", { length: 30 }).default("new").notNull(),
  details: jsonb("details").$type<Record<string, string>>().notNull(),
  travelerId: integer("traveler_id").references(() => travelerUsers.id, { onDelete: "set null" }),
  tourId: integer("tour_id").references(() => tourRecords.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index("inquiries_traveler_idx").on(table.travelerId), index("inquiries_kind_status_idx").on(table.kind, table.status)]);

export const subscribers = pgTable("subscribers", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 254 }).notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const reviews = pgTable("reviews", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  /** Snapshot of the trip/tour name, kept even if a tour is later deleted. */
  tripName: varchar("trip_name", { length: 160 }).notNull(),
  rating: integer("rating").notNull(),
  body: text("body").notNull(),
  photo: text("photo"),
  status: varchar("status", { length: 20 }).default("pending").notNull(),
  /** "site" reviews appear on /reviews; "tour" reviews appear only on their own tour page. */
  scope: varchar("scope", { length: 20 }).default("site").notNull(),
  tourId: integer("tour_id").references(() => tourRecords.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
}, (table) => [index("reviews_tour_status_idx").on(table.tourId, table.status)]);

/** Admin-managed departure dates and capacity for a tour. */
export const tourDepartures = pgTable("tour_departures", {
  id: serial("id").primaryKey(),
  tourId: integer("tour_id").notNull().references(() => tourRecords.id, { onDelete: "cascade" }),
  departureDate: date("departure_date").notNull(),
  capacity: integer("capacity").notNull(),
  status: varchar("status", { length: 20 }).default("open").notNull(),
  note: varchar("note", { length: 300 }).default("").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [uniqueIndex("tour_departures_tour_date_idx").on(table.tourId, table.departureDate)]);

/** Regular tour & trekking bookings. Amounts are snapshotted so history never changes with exchange rates. */
export const bookings = pgTable("bookings", {
  id: serial("id").primaryKey(),
  reference: varchar("reference", { length: 24 }).notNull().unique(),
  clientToken: varchar("client_token", { length: 64 }).notNull().unique(),
  tourId: integer("tour_id").references(() => tourRecords.id, { onDelete: "set null" }),
  tourTitle: varchar("tour_title", { length: 200 }).notNull(),
  tourSlug: varchar("tour_slug", { length: 180 }).notNull(),
  departureId: integer("departure_id").references(() => tourDepartures.id, { onDelete: "set null" }),
  travelerId: integer("traveler_id").references(() => travelerUsers.id, { onDelete: "set null" }),
  travelDate: date("travel_date").notNull(),
  fullName: varchar("full_name", { length: 160 }).notNull(),
  email: varchar("email", { length: 254 }).notNull(),
  phone: varchar("phone", { length: 60 }).notNull(),
  whatsapp: varchar("whatsapp", { length: 60 }).default("").notNull(),
  adults: integer("adults").notNull(),
  children: integer("children").default(0).notNull(),
  travelers: integer("travelers").notNull(),
  unitPriceUsd: integer("unit_price_usd"),
  priceBasis: varchar("price_basis", { length: 20 }),
  totalUsd: integer("total_usd"),
  currency: varchar("currency", { length: 3 }).default("USD").notNull(),
  exchangeRate: numeric("exchange_rate", { precision: 14, scale: 6 }).default("1").notNull(),
  totalInCurrency: numeric("total_in_currency", { precision: 14, scale: 2 }),
  specialRequests: text("special_requests").default("").notNull(),
  status: varchar("status", { length: 20 }).default("pending").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index("bookings_status_idx").on(table.status), index("bookings_tour_idx").on(table.tourId), index("bookings_travel_date_idx").on(table.travelDate), index("bookings_departure_idx").on(table.departureId)]);

export const bookingStatusHistory = pgTable("booking_status_history", {
  id: serial("id").primaryKey(),
  bookingId: integer("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }),
  fromStatus: varchar("from_status", { length: 20 }),
  toStatus: varchar("to_status", { length: 20 }).notNull(),
  note: text("note").default("").notNull(),
  emailSent: boolean("email_sent").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index("booking_history_booking_idx").on(table.bookingId)]);

/** Internal admin notes and recorded responses for inquiries. */
export const inquiryNotes = pgTable("inquiry_notes", {
  id: serial("id").primaryKey(),
  inquiryId: integer("inquiry_id").notNull().references(() => inquiries.id, { onDelete: "cascade" }),
  kind: varchar("kind", { length: 20 }).default("note").notNull(),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index("inquiry_notes_inquiry_idx").on(table.inquiryId)]);

const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => "bytea" });

/**
 * Admin-uploaded tour images, stored in the database so they survive redeploys and work on serverless hosts.
 * `path` is the public URL (`/assets/<folder>/<file>.webp`), served by `src/app/assets/[...path]/route.ts`.
 */
export const uploadedImages = pgTable("uploaded_images", {
  id: serial("id").primaryKey(),
  path: varchar("path", { length: 300 }).notNull().unique(),
  folder: varchar("folder", { length: 40 }).notNull(),
  mime: varchar("mime", { length: 40 }).notNull(),
  data: bytea("data").notNull(),
  size: integer("size").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
