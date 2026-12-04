import type { Destination } from "@/lib/data";

/** URL-safe destination identifiers shared by selection, review and inquiry pages. */
export function parsePlaceSlugs(value?: string): string[] {
  if (!value) return [];
  return [...new Set(value.slice(0, 20000).split(",").map((slug) => slug.trim()).filter((slug) => /^[a-z0-9-]{1,180}$/.test(slug)))];
}
export function selectedDestinations(items: Destination[], slugs: string[]): Destination[] {
  const lookup = new Map(items.map((item) => [item.slug, item]));
  return slugs.flatMap((slug) => { const item = lookup.get(slug); return item ? [item] : []; });
}
export function customTourUrl(path: string, slugs: string[]) {
  const query = new URLSearchParams({ places: slugs.join(",") });
  return `${path}?${query.toString()}`;
}
