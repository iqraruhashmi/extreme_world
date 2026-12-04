import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { travelerUsers } from "@/db/schema";

const TRAVELER_COOKIE = "ew_traveler_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function sessionSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || process.env.DATABASE_URL || "extreme-world-session-fallback-key";
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, existingHash] = stored.split(":");
  if (!salt || !existingHash) return false;
  const derived = scryptSync(password, salt, 64);
  const existing = Buffer.from(existingHash, "hex");
  if (derived.length !== existing.length) return false;
  return timingSafeEqual(derived, existing);
}

function signPayload(payload: string): string {
  return createHmac("sha256", sessionSecret()).update(payload).digest("hex");
}

export async function setTravelerSession(userId: number) {
  const exp = String(Date.now() + SESSION_TTL_MS);
  const payload = `${userId}.${exp}`;
  const token = `${payload}.${signPayload(payload)}`;
  (await cookies()).set(TRAVELER_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  });
}

export async function clearTravelerSession() {
  (await cookies()).delete(TRAVELER_COOKIE);
}

export type TravelerSessionUser = {
  id: number;
  name: string;
  email: string;
};

export async function getCurrentTraveler(): Promise<TravelerSessionUser | null> {
  try {
    const token = (await cookies()).get(TRAVELER_COOKIE)?.value;
    if (!token) return null;
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [idRaw, expRaw, sig] = parts;
    const id = Number(idRaw);
    const exp = Number(expRaw);
    if (!Number.isInteger(id) || id <= 0 || !Number.isFinite(exp) || exp <= Date.now()) return null;
    const expected = signPayload(`${idRaw}.${expRaw}`);
    const sigBuf = Buffer.from(sig, "utf8");
    const expBuf = Buffer.from(expected, "utf8");
    if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) return null;
    const { ensureDatabaseSchema } = await import("@/db/bootstrap");
    if (!(await ensureDatabaseSchema())) return null;
    const [user] = await db
      .select({ id: travelerUsers.id, name: travelerUsers.name, email: travelerUsers.email })
      .from(travelerUsers)
      .where(eq(travelerUsers.id, id))
      .limit(1);
    return user ?? null;
  } catch {
    return null;
  }
}
