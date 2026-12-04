import { getExchangeRates } from "@/lib/exchange-rates";

/** Public, cached exchange rates (USD base). One request per browser session, not per tour card. */
export async function GET() {
  const rates = await getExchangeRates();
  return Response.json(rates, { headers: { "Cache-Control": "public, max-age=900, s-maxage=900, stale-while-revalidate=3600" } });
}
