import type { MetadataRoute } from "next";
import { getSiteData } from "@/lib/content";
import { getSiteUrl } from "@/lib/site-url";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> { const base = await getSiteUrl(); if (!base) return []; const { destinations, tours, articles } = await getSiteData(); return ["", "/destinations", "/tours", "/soul-of-hunza", "/customTour", "/trekking-tours", "/reviews", "/about", "/journal", "/contact", "/privacy", "/photo-credits", ...destinations.map(d => `/destinations/${d.slug}`), ...tours.map(t => `/tours/${t.slug}`), ...articles.map(a => `/journal/${a.slug}`)].map(path => ({ url: `${base}${path}`, lastModified: new Date(), changeFrequency: "weekly" as const, priority: path === "" ? 1 : .7 })); }
