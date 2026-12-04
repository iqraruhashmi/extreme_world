import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

/**
 * Normalise the connection string:
 * - strips square brackets left over from Supabase's `[YOUR-PASSWORD]` template
 *   (they make every login fail with "password authentication failed");
 * - drops the Prisma-only `pgbouncer=true` flag, which node-postgres does not use.
 */
function normalizeDatabaseUrl(raw: string): string {
  let url = raw.trim().replace(/^["']|["']$/g, "");
  url = url.replace(/^(postgres(?:ql)?:\/\/[^:/@]+:)\[([^\]@]*)\]@/, "$1$2@");
  try {
    const parsed = new URL(url);
    parsed.searchParams.delete("pgbouncer");
    url = parsed.toString();
  } catch {
    /* leave as-is; pg will report a clear error */
  }
  return url;
}

export const databaseUrl = normalizeDatabaseUrl(
  process.env.DATABASE_URL || "postgresql://postgres:postgres@127.0.0.1:5432/app_db"
);

const isLocalDatabase = /@(localhost|127\.0\.0\.1|\[::1\])(:|\/)/.test(databaseUrl);

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

export const pool =
  globalForDb.__arenaNextJsPostgresqlPool ??
  new Pool({
    connectionString: databaseUrl,
    // Hosted Postgres (Supabase pooler) is reached over TLS; local Postgres usually has no TLS.
    ssl: isLocalDatabase ? undefined : { rejectUnauthorized: false },
    connectionTimeoutMillis: 10_000,
    idleTimeoutMillis: 30_000,
    max: Number(process.env.DATABASE_POOL_MAX) || 5,
  });

// The pooler can drop idle connections; without a listener that error would crash the server.
if (!globalForDb.__arenaNextJsPostgresqlPool) {
  pool.on("error", (error) => console.error("[db] idle client error:", error.message));
}

if (process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

export const db = drizzle(pool);
