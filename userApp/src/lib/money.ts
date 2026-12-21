import { config } from '@/config/env';
import { logger } from '@/lib/logger';

const formatterCache = new Map<string, Intl.NumberFormat>();

function getFormatter(currency: string): Intl.NumberFormat {
  const cached = formatterCache.get(currency);
  if (cached) return cached;
  let formatter: Intl.NumberFormat;
  try {
    formatter = new Intl.NumberFormat(undefined, { style: 'currency', currency, currencyDisplay: 'narrowSymbol' });
  } catch (err) {
    logger.child('money').warn('Unsupported currency, falling back to default', { currency }, err);
    formatter = new Intl.NumberFormat(undefined, { style: 'currency', currency: config.defaultCurrency });
  }
  formatterCache.set(currency, formatter);
  return formatter;
}

export function resolveCurrency(currency: string | undefined | null): string {
  const normalized = currency?.trim().toUpperCase();
  return normalized && /^[A-Z]{3}$/.test(normalized) ? normalized : config.defaultCurrency;
}

export function formatCents(cents: number, currency?: string | null): string {
  return getFormatter(resolveCurrency(currency)).format(cents / 100);
}

/** Converts a major-unit price (e.g. 16.5) to integer cents without float drift. */
export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

/** Tax rate in basis points; falls back to the configured percentage. */
export function resolveTaxBps(taxRateBps: number | undefined | null): number {
  if (typeof taxRateBps === 'number' && Number.isFinite(taxRateBps) && taxRateBps >= 0) return taxRateBps;
  return Math.round(config.defaultTaxPercent * 100);
}

/** Mirrors the backend, which truncates fractional cents. */
export function estimateTaxCents(subtotalCents: number, taxRateBps: number): number {
  return Math.floor((subtotalCents * taxRateBps) / 10_000);
}

/** "8.25%" or "8%" */
export function formatTaxRate(taxRateBps: number): string {
  const percent = taxRateBps / 100;
  return `${Number.isInteger(percent) ? percent : Number(percent.toFixed(2))}%`;
}
