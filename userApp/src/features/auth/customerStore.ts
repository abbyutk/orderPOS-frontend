import { useCallback, useSyncExternalStore } from 'react';
import { readJson, readRaw, subscribe, writeJson, writeRaw } from '@/lib/storage';

export const CUSTOMER_STORAGE_KEY = 'restropos:customer';
const DISMISS_PREFIX = 'restropos:login-prompt-dismissed:';

export interface Customer {
  name: string;
  phone: string;
  countryCode: string;
  token: string;
}

function isCustomer(value: unknown): value is Customer {
  if (typeof value !== 'object' || value === null) return false;
  const c = value as Record<string, unknown>;
  return (
    typeof c.name === 'string' &&
    typeof c.phone === 'string' &&
    typeof c.countryCode === 'string' &&
    typeof c.token === 'string' &&
    c.token.length > 0
  );
}

let cached: { raw: string | null; value: Customer | null } = { raw: null, value: null };

/** Stable reference while storage is unchanged (required by useSyncExternalStore). */
export function getCustomer(): Customer | null {
  const raw = readRaw(CUSTOMER_STORAGE_KEY);
  if (raw !== cached.raw) {
    cached = { raw, value: raw === null ? null : readJson(CUSTOMER_STORAGE_KEY, isCustomer) };
  }
  return cached.value;
}

export function setCustomer(customer: Customer): void {
  writeJson(CUSTOMER_STORAGE_KEY, customer);
}

export function clearCustomer(): void {
  writeRaw(CUSTOMER_STORAGE_KEY, null);
}

function subscribeCustomer(listener: () => void) {
  return subscribe(CUSTOMER_STORAGE_KEY, listener);
}

/** Server snapshot is null so SSR never reads storage. */
export function useCustomer(): Customer | null {
  return useSyncExternalStore(subscribeCustomer, getCustomer, () => null);
}

export function isLoginPromptDismissed(sessionId: string): boolean {
  return readRaw(`${DISMISS_PREFIX}${sessionId}`) === '1';
}

export function dismissLoginPrompt(sessionId: string): void {
  writeRaw(`${DISMISS_PREFIX}${sessionId}`, '1');
}

/** Server snapshot is "dismissed" so the prompt never flashes during SSR. */
export function useLoginPromptDismissed(sessionId: string): boolean {
  const key = `${DISMISS_PREFIX}${sessionId}`;
  const subscribeKey = useCallback((listener: () => void) => subscribe(key, listener), [key]);
  return useSyncExternalStore(subscribeKey, () => readRaw(key) === '1', () => true);
}
