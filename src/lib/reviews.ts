import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { ensureDatabaseSchema } from "@/db/bootstrap";
import { reviews } from "@/db/schema";

export type PublicReview = { id: number; name: string; tripName: string; rating: number; body: string; photo: string | null; createdAt: string };

export async function getApprovedReviews(limit = 60): Promise<PublicReview[]> {
  try {
    if (!(await ensureDatabaseSchema())) return [];
    const rows = await db.select({ id: reviews.id, name: reviews.name, tripName: reviews.tripName, rating: reviews.rating, body: reviews.body, photo: reviews.photo, createdAt: reviews.createdAt })
      .from(reviews).where(and(eq(reviews.status, "approved"), eq(reviews.scope, "site"))).orderBy(desc(reviews.createdAt)).limit(limit);
    return rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }));
  } catch { return []; }
}

/** Approved reviews for one tour only. */
export async function getApprovedTourReviews(tourId: number): Promise<PublicReview[]> {
  try {
    if (!(await ensureDatabaseSchema())) return [];
    const rows = await db.select({ id: reviews.id, name: reviews.name, tripName: reviews.tripName, rating: reviews.rating, body: reviews.body, photo: reviews.photo, createdAt: reviews.createdAt })
      .from(reviews).where(and(eq(reviews.status, "approved"), eq(reviews.tourId, tourId), eq(reviews.scope, "tour"))).orderBy(desc(reviews.createdAt)).limit(100);
    return rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }));
  } catch { return []; }
}
