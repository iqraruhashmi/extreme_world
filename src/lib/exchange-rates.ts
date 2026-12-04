import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { contentEntries } from "@/db/schema";
import type { CurrencyCode, ExchangeRates } from "@/lib/currency";

/**
 * One shared exchange-rate service for the whole site.
 * Source: Frankfurter (European Central Bank reference rates, no API key). Rates are cached in memory and in the
 * database for REFRESH_MS, so tour cards never trigger their own API calls. If the API fails, the last stored rates
 * are used (marked stale), then admin-entered fallback rates; if nothing is available, only USD is offered.
 */
const REFRESH_MS = 6 * 60 * 60 * 1000;
const STALE_AFTER_MS = 72 * 60 * 60 * 1000;
const API_URL = "https://api.frankfurter.dev/v1/latest?base=USD&symbols=EUR,GBP";
type Stored = { rates: { EUR: number; GBP: number }; fetchedAt: string };

let memory: { value: ExchangeRates; checkedAt: number } | null = null;
let inflight: Promise<ExchangeRates> | null = null;

const valid = (r: unknown): r is { EUR: number; GBP: number } => !!r && typeof r === "object" && [((r as Record<string, unknown>).EUR), ((r as Record<string, unknown>).GBP)].every((v) => typeof v === "number" && v > 0 && v < 10);

import { ensureDatabaseSchema } from "@/db/bootstrap";

async function readEntry(slug: string): Promise<Record<string, unknown> | null> {
  if (!(await ensureDatabaseSchema())) return null;
  const [row] = await db.select({ data: contentEntries.data }).from(contentEntries).where(and(eq(contentEntries.type, "system"), eq(contentEntries.slug, slug))).limit(1);
  return row?.data ?? null;
}
async function writeEntry(slug: string, data: Record<string, unknown>) {
  if (!(await ensureDatabaseSchema())) return;
  await db.insert(contentEntries).values({ type: "system", slug, data }).onConflictDoUpdate({ target: [contentEntries.type, contentEntries.slug], set: { data, updatedAt: new Date() } });
}

async function fetchFromApi(): Promise<Stored> {
  const response = await fetch(API_URL, { cache: "no-store", signal: AbortSignal.timeout(6000), headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`Exchange-rate API responded ${response.status}`);
  const json = await response.json();
  if (!valid(json?.rates)) throw new Error("Exchange-rate API returned unexpected data");
  return { rates: { EUR: json.rates.EUR, GBP: json.rates.GBP }, fetchedAt: new Date().toISOString() };
}

const build = (rates: { EUR: number; GBP: number }, fetchedAt: string | null, source: ExchangeRates["source"]): ExchangeRates => ({
  base: "USD", rates: { USD: 1, EUR: rates.EUR, GBP: rates.GBP } as Record<CurrencyCode, number>, fetchedAt, source,
  stale: source === "fallback" || !fetchedAt || Date.now() - new Date(fetchedAt).getTime() > STALE_AFTER_MS,
});

async function resolve(force: boolean): Promise<ExchangeRates> {
  const stored = await readEntry("exchange-rates").catch(() => null) as Stored | null;
  const fresh = stored && valid(stored.rates) && Date.now() - new Date(stored.fetchedAt).getTime() < REFRESH_MS;
  if (fresh && !force) return build(stored.rates, stored.fetchedAt, "cache");
  try {
    const latest = await fetchFromApi();
    await writeEntry("exchange-rates", latest).catch(() => undefined);
    return build(latest.rates, latest.fetchedAt, "api");
  } catch (error) {
    console.warn("Exchange-rate refresh failed:", error instanceof Error ? error.message : error);
    if (stored && valid(stored.rates)) return build(stored.rates, stored.fetchedAt, "cache");
    const fallback = await readEntry("exchange-rate-fallback").catch(() => null);
    if (fallback && valid(fallback.rates)) return build(fallback.rates as { EUR: number; GBP: number }, (fallback.updatedAt as string) || null, "fallback");
    return { base: "USD", rates: { USD: 1 } as Record<CurrencyCode, number>, fetchedAt: null, source: "none", stale: true };
  }
}

export async function getExchangeRates(options: { force?: boolean } = {}): Promise<ExchangeRates> {
  if (!options.force && memory && Date.now() - memory.checkedAt < 5 * 60 * 1000) return memory.value;
  if (!inflight) inflight = resolve(!!options.force).then((value) => { memory = { value, checkedAt: Date.now() }; return value; }).finally(() => { inflight = null; });
  return inflight;
}

export async function getFallbackRates() { return (await readEntry("exchange-rate-fallback").catch(() => null)) as { rates?: { EUR: number; GBP: number }; updatedAt?: string } | null; }
export async function saveFallbackRates(rates: { EUR: number; GBP: number }) {
  if (!valid(rates)) throw new Error("Rates must be positive numbers below 10.");
  await writeEntry("exchange-rate-fallback", { rates, updatedAt: new Date().toISOString() });
  memory = null;
}
