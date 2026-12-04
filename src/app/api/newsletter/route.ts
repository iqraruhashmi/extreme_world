import { db } from "@/db";
import { ensureDatabaseSchema } from "@/db/bootstrap";
import { subscribers } from "@/db/schema";
export async function POST(request: Request) {
  try {
    await ensureDatabaseSchema();
    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 254) : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({ error: "Please enter a valid email address." }, { status: 400 });
    await db.insert(subscribers).values({ email }).onConflictDoNothing();
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Newsletter signup failed:", error);
    return Response.json({ error: "Unable to subscribe right now. Please try again." }, { status: 500 });
  }
}
