/**
 * Browser-visible configuration. Next inlines NEXT_PUBLIC_* values at build
 * time, so every variable must be referenced by its literal name.
 */

export type LogLevelName = 'debug' | 'info' | 'warn' | 'error';

export interface AppConfig {
  apiBasePath: string;
  wsUrl: string;
  imageHostUrl: string;
  theme: string;
  defaultCurrency: string;
  defaultTaxPercent: number;
  logEndpoint: string;
  logLevel: LogLevelName;
  isProduction: boolean;
}

const LOG_LEVELS: readonly LogLevelName[] = ['debug', 'info', 'warn', 'error'];

function parseLogLevel(value: string | undefined, isProduction: boolean): LogLevelName {
  const normalized = value?.trim().toLowerCase();
  if (normalized && (LOG_LEVELS as readonly string[]).includes(normalized)) {
    return normalized as LogLevelName;
  }
  return isProduction ? 'warn' : 'debug';
}

function parseNumber(value: string | undefined, fallback: number): number {
  if (value === undefined || value.trim() === '') return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

const isProduction = process.env.NODE_ENV === 'production';

export const config: AppConfig = {
  apiBasePath: '/api/pos',
  wsUrl: stripTrailingSlash(process.env.NEXT_PUBLIC_WS_URL ?? ''),
  imageHostUrl: stripTrailingSlash(process.env.NEXT_PUBLIC_IMAGE_HOST_URL ?? ''),
  theme: (process.env.NEXT_PUBLIC_THEME ?? '').trim(),
  defaultCurrency: (process.env.NEXT_PUBLIC_DEFAULT_CURRENCY ?? '').trim() || 'USD',
  defaultTaxPercent: parseNumber(process.env.NEXT_PUBLIC_DEFAULT_TAX_PERCENT, 0),
  logEndpoint: (process.env.NEXT_PUBLIC_LOG_ENDPOINT ?? '').trim(),
  logLevel: parseLogLevel(process.env.NEXT_PUBLIC_LOG_LEVEL, isProduction),
  isProduction,
};

/** Returns human-readable problems with the configuration; empty when valid. */
export function validateConfig(value: AppConfig = config): string[] {
  const problems: string[] = [];
  if (!value.wsUrl) {
    problems.push('NEXT_PUBLIC_WS_URL is not set; live order updates will fall back to polling.');
  } else if (!/^wss?:\/\//.test(value.wsUrl)) {
    problems.push(`NEXT_PUBLIC_WS_URL must start with ws:// or wss:// (got "${value.wsUrl}").`);
  }
  if (!/^[A-Z]{3}$/.test(value.defaultCurrency)) {
    problems.push(`NEXT_PUBLIC_DEFAULT_CURRENCY must be an ISO 4217 code (got "${value.defaultCurrency}").`);
  }
  return problems;
}
