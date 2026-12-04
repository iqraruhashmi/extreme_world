import { Client } from "pg";
import { databaseUrl, pool } from "@/db";

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS content_entries (
  id SERIAL PRIMARY KEY,
  type VARCHAR(40) NOT NULL,
  slug VARCHAR(180) NOT NULL,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS content_type_slug_idx ON content_entries (type, slug);

CREATE TABLE IF NOT EXISTS tour_records (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(180) NOT NULL UNIQUE,
  section VARCHAR(20) NOT NULL DEFAULT 'tours',
  status VARCHAR(20) NOT NULL DEFAULT 'draft',
  title VARCHAR(200) NOT NULL,
  subtitle VARCHAR(300) NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  category VARCHAR(80) NOT NULL DEFAULT '',
  region VARCHAR(120) NOT NULL DEFAULT '',
  duration_days INTEGER,
  duration_nights INTEGER,
  duration_label VARCHAR(80) NOT NULL DEFAULT '',
  price_usd INTEGER,
  price_basis VARCHAR(20),
  booking_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  difficulty VARCHAR(80) NOT NULL DEFAULT '',
  best_time TEXT NOT NULL DEFAULT '',
  group_size TEXT NOT NULL DEFAULT '',
  max_group_size INTEGER,
  accommodation TEXT NOT NULL DEFAULT '',
  transport TEXT NOT NULL DEFAULT '',
  meals TEXT NOT NULL DEFAULT '',
  start_location VARCHAR(160) NOT NULL DEFAULT '',
  end_location VARCHAR(160) NOT NULL DEFAULT '',
  route TEXT NOT NULL DEFAULT '',
  travel_notes TEXT NOT NULL DEFAULT '',
  duration_notes TEXT NOT NULL DEFAULT '',
  flight_plan TEXT NOT NULL DEFAULT '',
  fairy_meadows_notes TEXT NOT NULL DEFAULT '',
  arrival_night JSONB,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  signature BOOLEAN NOT NULL DEFAULT FALSE,
  image TEXT NOT NULL DEFAULT '',
  image_alt VARCHAR(300) NOT NULL DEFAULT '',
  gallery JSONB NOT NULL DEFAULT '[]'::jsonb,
  hero_images JSONB NOT NULL DEFAULT '[]'::jsonb,
  highlights JSONB NOT NULL DEFAULT '[]'::jsonb,
  activities JSONB NOT NULL DEFAULT '[]'::jsonb,
  included JSONB NOT NULL DEFAULT '[]'::jsonb,
  excluded JSONB NOT NULL DEFAULT '[]'::jsonb,
  faqs JSONB NOT NULL DEFAULT '[]'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE tour_records ADD COLUMN IF NOT EXISTS price_basis VARCHAR(20);
ALTER TABLE tour_records ADD COLUMN IF NOT EXISTS booking_enabled BOOLEAN NOT NULL DEFAULT TRUE;
CREATE INDEX IF NOT EXISTS tour_records_section_status_idx ON tour_records (section, status);

CREATE TABLE IF NOT EXISTS tour_itinerary_days (
  id SERIAL PRIMARY KEY,
  tour_id INTEGER NOT NULL REFERENCES tour_records(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  day_number INTEGER NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image TEXT,
  overnight TEXT,
  travel_time TEXT
);
CREATE INDEX IF NOT EXISTS tour_itinerary_tour_idx ON tour_itinerary_days (tour_id, position);

CREATE TABLE IF NOT EXISTS traveler_users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  password_hash TEXT,
  phone VARCHAR(200),
  country VARCHAR(200),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE traveler_users ALTER COLUMN password_hash DROP NOT NULL;
ALTER TABLE traveler_users ADD COLUMN IF NOT EXISTS phone VARCHAR(200);
ALTER TABLE traveler_users ADD COLUMN IF NOT EXISTS country VARCHAR(200);

CREATE TABLE IF NOT EXISTS inquiries (
  id SERIAL PRIMARY KEY,
  kind VARCHAR(40) NOT NULL DEFAULT 'journey',
  name VARCHAR(160) NOT NULL,
  email VARCHAR(254) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'new',
  details JSONB NOT NULL,
  traveler_id INTEGER REFERENCES traveler_users(id) ON DELETE SET NULL,
  tour_id INTEGER REFERENCES tour_records(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE inquiries ADD COLUMN IF NOT EXISTS traveler_id INTEGER REFERENCES traveler_users(id) ON DELETE SET NULL;
ALTER TABLE inquiries ADD COLUMN IF NOT EXISTS tour_id INTEGER REFERENCES tour_records(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS inquiries_traveler_idx ON inquiries (traveler_id);
CREATE INDEX IF NOT EXISTS inquiries_kind_status_idx ON inquiries (kind, status);

CREATE TABLE IF NOT EXISTS subscribers (
  id SERIAL PRIMARY KEY,
  email VARCHAR(254) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reviews (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  trip_name VARCHAR(160) NOT NULL,
  rating INTEGER NOT NULL,
  body TEXT NOT NULL,
  photo TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  scope VARCHAR(20) NOT NULL DEFAULT 'site',
  tour_id INTEGER REFERENCES tour_records(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ
);
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS scope VARCHAR(20) NOT NULL DEFAULT 'site';
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS tour_id INTEGER REFERENCES tour_records(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS reviews_tour_status_idx ON reviews (tour_id, status);

CREATE TABLE IF NOT EXISTS tour_departures (
  id SERIAL PRIMARY KEY,
  tour_id INTEGER NOT NULL REFERENCES tour_records(id) ON DELETE CASCADE,
  departure_date DATE NOT NULL,
  capacity INTEGER NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'open',
  note VARCHAR(300) NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS tour_departures_tour_date_idx ON tour_departures (tour_id, departure_date);

CREATE TABLE IF NOT EXISTS bookings (
  id SERIAL PRIMARY KEY,
  reference VARCHAR(24) NOT NULL UNIQUE,
  client_token VARCHAR(64) NOT NULL UNIQUE,
  tour_id INTEGER REFERENCES tour_records(id) ON DELETE SET NULL,
  tour_title VARCHAR(200) NOT NULL,
  tour_slug VARCHAR(180) NOT NULL,
  departure_id INTEGER REFERENCES tour_departures(id) ON DELETE SET NULL,
  traveler_id INTEGER REFERENCES traveler_users(id) ON DELETE SET NULL,
  travel_date DATE NOT NULL,
  full_name VARCHAR(160) NOT NULL,
  email VARCHAR(254) NOT NULL,
  phone VARCHAR(60) NOT NULL,
  whatsapp VARCHAR(60) NOT NULL DEFAULT '',
  adults INTEGER NOT NULL,
  children INTEGER NOT NULL DEFAULT 0,
  travelers INTEGER NOT NULL,
  unit_price_usd INTEGER,
  price_basis VARCHAR(20),
  total_usd INTEGER,
  currency VARCHAR(3) NOT NULL DEFAULT 'USD',
  exchange_rate NUMERIC(14, 6) NOT NULL DEFAULT 1,
  total_in_currency NUMERIC(14, 2),
  special_requests TEXT NOT NULL DEFAULT '',
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS bookings_status_idx ON bookings (status);
CREATE INDEX IF NOT EXISTS bookings_tour_idx ON bookings (tour_id);
CREATE INDEX IF NOT EXISTS bookings_travel_date_idx ON bookings (travel_date);
CREATE INDEX IF NOT EXISTS bookings_departure_idx ON bookings (departure_id);

CREATE TABLE IF NOT EXISTS booking_status_history (
  id SERIAL PRIMARY KEY,
  booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  from_status VARCHAR(20),
  to_status VARCHAR(20) NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  email_sent BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS booking_history_booking_idx ON booking_status_history (booking_id);

CREATE TABLE IF NOT EXISTS inquiry_notes (
  id SERIAL PRIMARY KEY,
  inquiry_id INTEGER NOT NULL REFERENCES inquiries(id) ON DELETE CASCADE,
  kind VARCHAR(20) NOT NULL DEFAULT 'note',
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS inquiry_notes_inquiry_idx ON inquiry_notes (inquiry_id);

-- Admin-uploaded images (tour covers, hero carousels, galleries, itinerary days), served at their public path.
CREATE TABLE IF NOT EXISTS uploaded_images (
  id SERIAL PRIMARY KEY,
  path VARCHAR(300) NOT NULL UNIQUE,
  folder VARCHAR(40) NOT NULL,
  mime VARCHAR(40) NOT NULL,
  data BYTEA NOT NULL,
  size INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`;

async function createDatabaseIfMissing() {
  try {
    const parsed = new URL(databaseUrl);
    const dbName = parsed.pathname.replace(/^\//, "");
    if (!dbName || !/^[a-zA-Z0-9_-]+$/.test(dbName)) return false;
    parsed.pathname = "/postgres";
    const adminClient = new Client({
      connectionString: parsed.toString(),
      connectionTimeoutMillis: 3000,
    });
    await adminClient.connect();
    try {
      const check = await adminClient.query("SELECT 1 FROM pg_database WHERE datname = $1", [dbName]);
      if (check.rowCount === 0) {
        await adminClient.query(`CREATE DATABASE "${dbName}"`);
      }
      return true;
    } finally {
      await adminClient.end().catch(() => undefined);
    }
  } catch {
    return false;
  }
}

const globalForBootstrap = globalThis as typeof globalThis & {
  __ewSchemaReady?: boolean;
  __ewSchemaPromise?: Promise<boolean> | null;
};

export async function ensureDatabaseSchema(): Promise<boolean> {
  if (globalForBootstrap.__ewSchemaReady) return true;
  if (globalForBootstrap.__ewSchemaPromise) return globalForBootstrap.__ewSchemaPromise;

  globalForBootstrap.__ewSchemaPromise = (async () => {
    try {
      await pool.query(SCHEMA_SQL);
      globalForBootstrap.__ewSchemaReady = true;
      return true;
    } catch (error) {
      const pgCode = (error as { code?: string })?.code;
      console.error("[db] schema bootstrap failed:", pgCode || "", (error as Error)?.message || error);
      if (pgCode === "3D000") {
        // Target database does not exist yet on local PostgreSQL; create it and initialize tables
        const created = await createDatabaseIfMissing();
        if (created) {
          try {
            await pool.query(SCHEMA_SQL);
            globalForBootstrap.__ewSchemaReady = true;
            return true;
          } catch {
            // Fall through to offline fallback
          }
        }
      }
      globalForBootstrap.__ewSchemaPromise = null;
      return false;
    }
  })();

  return globalForBootstrap.__ewSchemaPromise;
}
