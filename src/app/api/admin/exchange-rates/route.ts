import { isAdmin, validOrigin } from "@/lib/auth";
import { getExchangeRates, getFallbackRates, saveFallbackRates } from "@/lib/exchange-rates";

const guard = async (request: Request) => validOrigin(request) && await isAdmin();

/** Admin: force a refresh from the exchange-rate API, or save manual fallback rates used only if the API is unavailable. */
export async function POST(request: Request) {
  if (!await guard(request)) return Response.json({ error: "Unauthorized." }, { status: 401 });
  try {
    const body = await request.json().catch(() => ({}));
    if (body?.action === "fallback") {
      const rates = { EUR: Number(body.EUR), GBP: Number(body.GBP) };
      await saveFallbackRates(rates);
      return Response.json({ ok: true, fallback: await getFallbackRates() });
    }
    const rates = await getExchangeRates({ force: true });
    return Response.json({ ok: rates.source === "api", rates, error: rates.source === "api" ? undefined : "The exchange-rate service could not be reached; stored rates are still in use." });
  } catch (error) { return Response.json({ error: error instanceof Error ? error.message : "Could not update rates." }, { status: 400 }); }
}
