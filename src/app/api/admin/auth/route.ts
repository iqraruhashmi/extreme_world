import { adminConfigured, checkPassword, clearAdminSession, setAdminSession, validOrigin } from "@/lib/auth";
const attempts = new Map<string, { count: number; until: number }>();
export async function POST(request: Request) {
  if (!validOrigin(request)) return Response.json({ error: "Invalid origin." }, { status: 403 });
  if (!adminConfigured()) return Response.json({ error: "Admin access is not configured. Set ADMIN_PASSWORD and a 32+ character ADMIN_SESSION_SECRET." }, { status: 503 });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0] || "local";
  const entry = attempts.get(ip); if (entry && entry.until > Date.now() && entry.count >= 5) return Response.json({ error: "Too many attempts. Try again in 15 minutes." }, { status: 429 });
  try {
    const body = await request.json();
    if (typeof body.password !== "string" || !checkPassword(body.password)) {
      const current = entry && entry.until > Date.now() ? entry : { count: 0, until: Date.now() + 15 * 60 * 1000 };
      current.count++; attempts.set(ip, current);
      return Response.json({ error: "Invalid password." }, { status: 401 });
    }
    attempts.delete(ip); await setAdminSession(); return Response.json({ ok: true });
  } catch { return Response.json({ error: "Invalid request." }, { status: 400 }); }
}
export async function DELETE(request: Request) { if (!validOrigin(request)) return Response.json({ error: "Invalid origin." }, { status: 403 }); await clearAdminSession(); return Response.json({ ok: true }); }
