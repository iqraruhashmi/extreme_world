import { eq } from "drizzle-orm";
import { db } from "@/db";
import { ensureDatabaseSchema } from "@/db/bootstrap";
import { travelerUsers } from "@/db/schema";
import { validOrigin } from "@/lib/auth";
import { clearTravelerSession, hashPassword, setTravelerSession, verifyPassword } from "@/lib/traveler-auth";

const clean = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

export async function POST(request: Request) {
  if (!validOrigin(request)) {
    return Response.json({ error: "Invalid request origin." }, { status: 403 });
  }
  try {
    await ensureDatabaseSchema();
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return Response.json({ error: "Invalid request payload." }, { status: 400 });
    }
    const mode = body.mode === "signup" ? "signup" : "login";
    const email = clean(body.email, 254).toLowerCase();
    const password = typeof body.password === "string" ? body.password : "";

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json({ error: "Please enter a valid email address." }, { status: 400 });
    }
    if (password.length < 8 || password.length > 128) {
      return Response.json({ error: "Password must be between 8 and 128 characters." }, { status: 400 });
    }

    if (mode === "signup") {
      const name = clean(body.name, 160);
      if (!name) {
        return Response.json({ error: "Please enter your full name." }, { status: 400 });
      }
      const existing = await db
        .select({ id: travelerUsers.id, passwordHash: travelerUsers.passwordHash })
        .from(travelerUsers)
        .where(eq(travelerUsers.email, email))
        .limit(1);
      if (existing.length > 0 && !existing[0].passwordHash) {
        // A guest profile was created from earlier inquiries: let the traveler claim it.
        const [claimed] = await db.update(travelerUsers).set({ name, passwordHash: hashPassword(password) }).where(eq(travelerUsers.id, existing[0].id)).returning({ id: travelerUsers.id, name: travelerUsers.name, email: travelerUsers.email });
        await setTravelerSession(claimed.id);
        return Response.json({ ok: true, user: claimed });
      }
      if (existing.length > 0) {
        return Response.json({ error: "An account with this email already exists. Please log in instead." }, { status: 409 });
      }
      const [created] = await db
        .insert(travelerUsers)
        .values({ name, email, passwordHash: hashPassword(password) })
        .returning({ id: travelerUsers.id, name: travelerUsers.name, email: travelerUsers.email });
      await setTravelerSession(created.id);
      return Response.json({ ok: true, user: created });
    }

    const [user] = await db
      .select()
      .from(travelerUsers)
      .where(eq(travelerUsers.email, email))
      .limit(1);
    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      return Response.json({ error: "Invalid email or password." }, { status: 401 });
    }
    await setTravelerSession(user.id);
    return Response.json({ ok: true, user: { id: user.id, name: user.name, email: user.email } });
  } catch (error) {
    console.error("Account request failed:", error);
    return Response.json({ error: "Unable to process your request right now. Please try again." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  if (!validOrigin(request)) {
    return Response.json({ error: "Invalid request origin." }, { status: 403 });
  }
  await clearTravelerSession();
  return Response.json({ ok: true });
}
