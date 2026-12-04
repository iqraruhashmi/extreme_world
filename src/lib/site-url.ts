import { headers } from "next/headers";
/** Prefer the configured public domain; otherwise derive a safe URL from this request. */
export async function getSiteUrl(): Promise<string | null> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) { try { const url = new URL(configured); if (url.protocol === "https:" || url.protocol === "http:") return url.origin; } catch { /* fall back to the request */ } }
  const h = await headers();
  const host = (h.get("x-forwarded-host") || h.get("host") || "").split(",")[0].trim();
  if (!/^[a-zA-Z0-9.-]+(?::\d{1,5})?$/.test(host)) return null;
  const forwardedProto = (h.get("x-forwarded-proto") || "").split(",")[0].trim();
  const protocol = forwardedProto === "https" || (!forwardedProto && !/^(localhost|127\.0\.0\.1)(:|$)/.test(host)) ? "https" : "http";
  return `${protocol}://${host}`;
}
