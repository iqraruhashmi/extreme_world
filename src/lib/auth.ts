import { createHmac, createHash, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

const COOKIE = "ew_admin_session";

function adminPassword(): string {
  return process.env.ADMIN_PASSWORD || "";
}

function sessionSecretKey(): Buffer {
  const raw = process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD || "extreme-world-session-secret";
  return createHash("sha256").update(raw).digest();
}

export function adminConfigured(): boolean {
  return Boolean(adminPassword().length > 0);
}

function equal(a: string, b: string) {
  const aa = createHash("sha256").update(a).digest();
  const bb = createHash("sha256").update(b).digest();
  return timingSafeEqual(aa, bb);
}

export function checkPassword(password: string) {
  return adminConfigured() && equal(password, adminPassword());
}

function signature(exp: string) {
  return createHmac("sha256", sessionSecretKey())
    .update(`${exp}:${createHash("sha256").update(adminPassword()).digest("hex")}`)
    .digest("hex");
}

export async function setAdminSession() {
  const exp = String(Date.now() + 8 * 60 * 60 * 1000);
  (await cookies()).set(COOKIE, `${exp}.${signature(exp)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 8 * 60 * 60,
  });
}

export async function clearAdminSession() {
  (await cookies()).delete(COOKIE);
}

export async function isAdmin() {
  if (!adminConfigured()) return false;
  const token = (await cookies()).get(COOKIE)?.value || "";
  const [exp, sig] = token.split(".");
  return Boolean(exp && sig && Number(exp) > Date.now() && equal(sig, signature(exp)));
}

function normalizeHost(host: string): string {
  return host
    .trim()
    .toLowerCase()
    .replace(/^(127\.0\.0\.1|0\.0\.0\.0|\[::1\])(?=:|$)/, "localhost");
}

export function validOrigin(request: Request): boolean {
  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite === "same-origin" || secFetchSite === "none") {
    return true;
  }
  if (secFetchSite === "cross-site") {
    return false;
  }

  const originHeader = request.headers.get("origin") || request.headers.get("referer");
  if (!originHeader) {
    // Same-origin fetch or server/CLI request without cross-site indicator
    return true;
  }

  try {
    const source = new URL(originHeader);
    const sourceHost = normalizeHost(source.host);
    const urlHost = normalizeHost(new URL(request.url).host);
    const headerHost = normalizeHost(request.headers.get("host") || "");
    const forwardedHosts = (request.headers.get("x-forwarded-host") || "")
      .split(",")
      .map(normalizeHost)
      .filter(Boolean);

    return (
      sourceHost === urlHost ||
      sourceHost === headerHost ||
      forwardedHosts.includes(sourceHost)
    );
  } catch {
    return false;
  }
}
