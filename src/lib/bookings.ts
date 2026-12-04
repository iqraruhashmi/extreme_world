import { randomBytes } from "crypto";

export const BOOKING_STATUSES = ["pending", "confirmed", "cancelled", "completed"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];
export const isBookingStatus = (value: unknown): value is BookingStatus => typeof value === "string" && (BOOKING_STATUSES as readonly string[]).includes(value);

/** Unambiguous reference, e.g. EW-261114-K7Q2M. */
export function bookingReference(date = new Date()) {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(5);
  const suffix = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
  const stamp = date.toISOString().slice(2, 10).replace(/-/g, "");
  return `EW-${stamp}-${suffix}`;
}

/**
 * Total in USD from the tour's own pricing model. Returns null when the price or pricing basis is not configured,
 * so the amount is confirmed by the team instead of being guessed.
 */
export function calculateTotalUsd(priceUsd: number | null, basis: string | null, travelers: number): number | null {
  if (!priceUsd || priceUsd <= 0) return null;
  if (basis === "per_person") return priceUsd * travelers;
  if (basis === "per_group") return priceUsd;
  return null;
}
