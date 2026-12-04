/** Shared currency definitions (client- and server-safe). USD is the only stored base currency. */
export const CURRENCIES = {
  USD: { code: "USD", symbol: "$", name: "US Dollar", locale: "en-US" },
  EUR: { code: "EUR", symbol: "€", name: "Euro", locale: "de-DE" },
  GBP: { code: "GBP", symbol: "£", name: "British Pound", locale: "en-GB" },
} as const;
export type CurrencyCode = keyof typeof CURRENCIES;
export const CURRENCY_CODES = Object.keys(CURRENCIES) as CurrencyCode[];
export const isCurrency = (value: unknown): value is CurrencyCode => typeof value === "string" && value in CURRENCIES;

export type ExchangeRates = { base: "USD"; rates: Record<CurrencyCode, number>; fetchedAt: string | null; source: "api" | "cache" | "fallback" | "none"; stale: boolean };

/** Convert a USD amount; returns null if the rate is unavailable. */
export function convertFromUsd(usd: number, code: CurrencyCode, rates: Partial<Record<CurrencyCode, number>>): number | null {
  if (code === "USD") return usd;
  const rate = rates[code];
  return rate && rate > 0 ? usd * rate : null;
}

export function formatMoney(amount: number, code: CurrencyCode, options: { exact?: boolean } = {}) {
  const meta = CURRENCIES[code];
  return new Intl.NumberFormat(meta.locale, { style: "currency", currency: code, minimumFractionDigits: options.exact ? 2 : 0, maximumFractionDigits: options.exact ? 2 : 0 }).format(amount);
}

export const PRICE_BASIS_LABEL: Record<string, string> = { per_person: "per person", per_group: "per group" };
