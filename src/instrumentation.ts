export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    void (async () => {
      try {
        const { ensureToursSeeded } = await import("@/lib/tours-db");
        await ensureToursSeeded();
      } catch {
        // Non-fatal during startup
      }
    })();
  }
}
