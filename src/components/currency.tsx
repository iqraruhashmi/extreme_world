"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Star } from "lucide-react";
import { CURRENCIES, CURRENCY_CODES, convertFromUsd, formatMoney, isCurrency, type CurrencyCode, type ExchangeRates } from "@/lib/currency";

const STORAGE_KEY = "ew_currency";
const RATES_KEY = "ew_rates_v1";
const RATES_TTL = 60 * 60 * 1000;

type Ctx = { currency: CurrencyCode; setCurrency: (code: CurrencyCode) => void; rates: Partial<Record<CurrencyCode, number>>; ready: boolean; available: CurrencyCode[]; meta: ExchangeRates | null };
const CurrencyContext = createContext<Ctx>({ currency: "USD", setCurrency: () => undefined, rates: { USD: 1 }, ready: false, available: ["USD"], meta: null });
export const useCurrency = () => useContext(CurrencyContext);

/** One shared rate fetch per session (cached in sessionStorage); selection persisted in localStorage + cookie. */
export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>("USD");
  const [meta, setMeta] = useState<ExchangeRates | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isCurrency(saved)) setCurrencyState(saved);
    let cancelled = false;
    (async () => {
      try {
        const cached = JSON.parse(sessionStorage.getItem(RATES_KEY) || "null") as { at: number; value: ExchangeRates } | null;
        if (cached && Date.now() - cached.at < RATES_TTL) { if (!cancelled) setMeta(cached.value); return; }
        const response = await fetch("/api/exchange-rates");
        if (!response.ok) throw new Error("rates unavailable");
        const value = (await response.json()) as ExchangeRates;
        sessionStorage.setItem(RATES_KEY, JSON.stringify({ at: Date.now(), value }));
        if (!cancelled) setMeta(value);
      } catch { if (!cancelled) setMeta({ base: "USD", rates: { USD: 1 } as Record<CurrencyCode, number>, fetchedAt: null, source: "none", stale: true }); }
      finally { if (!cancelled) setReady(true); }
    })();
    return () => { cancelled = true; };
  }, []);

  const rates = useMemo(() => meta?.rates || { USD: 1 }, [meta]);
  const available = useMemo(() => CURRENCY_CODES.filter((code) => code === "USD" || (rates as Record<string, number>)[code] > 0), [rates]);
  const effective: CurrencyCode = available.includes(currency) ? currency : "USD";
  const setCurrency = useCallback((code: CurrencyCode) => {
    setCurrencyState(code);
    try { localStorage.setItem(STORAGE_KEY, code); document.cookie = `${STORAGE_KEY}=${code}; path=/; max-age=31536000; samesite=lax`; } catch { /* storage disabled */ }
  }, []);
  const value = useMemo(() => ({ currency: effective, setCurrency, rates, ready, available, meta }), [effective, setCurrency, rates, ready, available, meta]);
  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function CurrencySelect({ className = "" }: { className?: string }) {
  const { currency, setCurrency, available, ready } = useCurrency();
  return <label className={`currency-select ${className}`}>
    <span className="sr-only">Currency</span>
    <select aria-label="Select currency" value={currency} onChange={(event) => { if (isCurrency(event.target.value)) setCurrency(event.target.value); }}>
      {CURRENCY_CODES.map((code) => <option key={code} value={code} disabled={ready && !available.includes(code)}>{CURRENCIES[code].symbol} {code}</option>)}
    </select>
  </label>;
}

/** Converted price from the single stored USD amount. */
export function Price({ usd, className = "", suffix, missing = "Starting from $290/person" }: { usd: number | null | undefined; className?: string; suffix?: string; missing?: string }) {
  const { currency, rates } = useCurrency();
  if (!usd || usd <= 0) return <span className={`price price-missing ${className}`}>{missing}</span>;
  const converted = convertFromUsd(usd, currency, rates);
  const amount = converted ?? usd;
  const code = converted === null ? "USD" : currency;
  const formattedSuffix = suffix
    ? suffix.startsWith("/") ? suffix : ` ${suffix}`
    : "";
  return (
    <span className={`price ${className}`} data-currency={code}>
      {formatMoney(amount, code)}
      {formattedSuffix ? <small className="price-unit">{formattedSuffix}</small> : null}
    </span>
  );
}

export function RatingStars({
  avg,
  count,
  size = 14,
  showNewBadge = false,
}: {
  avg: number | null | undefined;
  count?: number;
  size?: number;
  showNewBadge?: boolean;
}) {
  if (!avg || !count) {
    if (!showNewBadge) return null;
    return (
      <span className="tour-new-badge" aria-label="New tour without customer reviews yet">
        New Tour
      </span>
    );
  }
  const rounded = Math.round(avg);
  return (
    <span className="card-rating" role="img" aria-label={`Rated ${avg.toFixed(1)} out of 5 from ${count} approved ${count === 1 ? "review" : "reviews"}`}>
      <span className="card-rating-stars" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => (
          <Star key={n} size={size} fill={n <= rounded ? "currentColor" : "none"} className={n <= rounded ? "on" : "off"} />
        ))}
      </span>
      <strong>{avg.toFixed(1)}/5</strong>
    </span>
  );
}
