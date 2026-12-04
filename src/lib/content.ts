import { cache } from "react";
import { db } from "@/db";
import { ensureDatabaseSchema } from "@/db/bootstrap";
import { contentEntries } from "@/db/schema";
import { getPublishedTours } from "@/lib/tours-db";
import {
  destinations,
  experiences,
  articles,
  defaultSettings,
  type Destination,
  type Tour,
  type Experience,
  type Article,
  type Testimonial,
  type SiteSettings,
} from "@/lib/data";

type ContentRow = { type: string; slug: string; data: Record<string, unknown> };

const CACHE_TTL_MS = 30_000;
const globalForContent = globalThis as typeof globalThis & {
  __ewContentRowsCache?: { at: number; rows: ContentRow[] } | null;
};

export function invalidateContentCache() {
  globalForContent.__ewContentRowsCache = null;
}

async function rows(): Promise<ContentRow[]> {
  const cached = globalForContent.__ewContentRowsCache;
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return cached.rows;
  }
  try {
    if (!(await ensureDatabaseSchema())) return [];
    const fetched = await db
      .select({ type: contentEntries.type, slug: contentEntries.slug, data: contentEntries.data })
      .from(contentEntries);
    globalForContent.__ewContentRowsCache = { at: Date.now(), rows: fetched };
    return fetched;
  } catch {
    return [];
  }
}

function isHiddenOrDraft(data: Record<string, unknown> | undefined): boolean {
  if (!data) return false;
  return data.hidden === true || data.status === "draft";
}

function merge<T extends { slug: string }>(defaults: T[], all: ContentRow[], type: string, includeDrafts = false): T[] {
  const overrides = all.filter((r) => r.type === type);
  const result = defaults.map((item) => {
    const found = overrides.find((r) => r.slug === item.slug);
    return found ? ({ ...item, ...found.data, slug: item.slug } as T) : item;
  });
  for (const row of overrides) {
    if (!defaults.some((item) => item.slug === row.slug)) {
      if (includeDrafts || !isHiddenOrDraft(row.data)) {
        result.push({ ...row.data, slug: row.slug } as T);
      }
    }
  }
  if (includeDrafts) return result;
  return result.filter((item) => !isHiddenOrDraft(item as unknown as Record<string, unknown>));
}

/** Fast lightweight settings lookup for RootLayout (avoids loading 193 destinations + 19 tours on every layout render). */
export const getSiteSettings = cache(async function getSiteSettings(): Promise<SiteSettings> {
  const all = await rows();
  const settingsRow = all.find((r) => r.type === "settings" && r.slug === "site");
  return { ...defaultSettings, ...(settingsRow?.data || {}) } as SiteSettings;
});

/** Deduplicated per request: loads site content + published tours. */
export const getSiteData = cache(async function getSiteData(options?: { includeDrafts?: boolean }) {
  const includeDrafts = Boolean(options?.includeDrafts);
  const [all, publishedTours] = await Promise.all([rows(), getPublishedTours()]);
  const settingsRow = all.find((r) => r.type === "settings" && r.slug === "site");
  return {
    destinations: merge<Destination>(destinations, all, "destination", includeDrafts),
    tours: publishedTours as Tour[],
    experiences: merge<Experience>(experiences, all, "experience", includeDrafts),
    articles: merge<Article>(articles, all, "article", includeDrafts),
    testimonials: merge<Testimonial>([], all, "testimonial", includeDrafts),
    settings: { ...defaultSettings, ...(settingsRow?.data || {}) } as SiteSettings,
  };
});
