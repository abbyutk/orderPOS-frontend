import { useSyncExternalStore } from 'react';
import { readJson, readRaw, subscribe, writeJson } from '@/lib/storage';

export const HISTORY_STORAGE_KEY = 'restropos.history.v1';
const MAX_ENTRIES = 50;

export type HistoryStatus = 'open' | 'paid' | 'closed';

export interface HistoryEntry {
  sessionId: string;
  restaurantId: string;
  restaurantName?: string;
  tableNumber?: string;
  /** Needed to reload the menu for another round; menu API is keyed by QR token. */
  qrToken?: string;
  currency?: string;
  status: HistoryStatus;
  orderCount: number;
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  openedAt: string;
  updatedAt: string;
  closedAt?: string;
}

function isHistoryEntry(value: unknown): value is HistoryEntry {
  if (typeof value !== 'object' || value === null) return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.sessionId === 'string' &&
    typeof entry.restaurantId === 'string' &&
    (entry.status === 'open' || entry.status === 'paid' || entry.status === 'closed') &&
    typeof entry.totalCents === 'number' &&
    typeof entry.updatedAt === 'string'
  );
}

function isHistoryList(value: unknown): value is HistoryEntry[] {
  return Array.isArray(value) && value.every(isHistoryEntry);
}

const EMPTY: HistoryEntry[] = [];
let cached: { raw: string | null; value: HistoryEntry[] } = { raw: null, value: EMPTY };

/** Stable reference while storage is unchanged (required by useSyncExternalStore). */
export function readHistory(): HistoryEntry[] {
  const raw = readRaw(HISTORY_STORAGE_KEY);
  if (raw !== cached.raw) {
    cached = { raw, value: readJson(HISTORY_STORAGE_KEY, isHistoryList) ?? EMPTY };
  }
  return cached.value;
}

export function getHistoryEntry(sessionId: string): HistoryEntry | undefined {
  return readHistory().find((entry) => entry.sessionId === sessionId);
}

type HistoryPatch = Partial<HistoryEntry> & Pick<HistoryEntry, 'sessionId' | 'restaurantId'>;

/** Merges into an existing entry; undefined fields keep their stored value. */
export function upsertHistory(patch: HistoryPatch, now: Date = new Date()): HistoryEntry {
  const list = readHistory();
  const existing = list.find((entry) => entry.sessionId === patch.sessionId);
  const defined = Object.fromEntries(Object.entries(patch).filter(([, value]) => value !== undefined)) as HistoryPatch;
  const timestamp = now.toISOString();
  const next: HistoryEntry = {
    status: 'open',
    orderCount: 0,
    subtotalCents: 0,
    taxCents: 0,
    totalCents: 0,
    openedAt: timestamp,
    ...existing,
    ...defined,
    updatedAt: timestamp,
  };
  const rest = list.filter((entry) => entry.sessionId !== patch.sessionId);
  writeJson(HISTORY_STORAGE_KEY, [next, ...rest].slice(0, MAX_ENTRIES));
  return next;
}

function subscribeHistory(listener: () => void) {
  return subscribe(HISTORY_STORAGE_KEY, listener);
}

/** Newest first. Server snapshot is empty so SSR never reads storage. */
export function useHistory(): HistoryEntry[] {
  return useSyncExternalStore(subscribeHistory, readHistory, () => EMPTY);
}

export function sortByRecent(entries: HistoryEntry[]): HistoryEntry[] {
  return [...entries].sort((a, b) => (b.closedAt ?? b.updatedAt).localeCompare(a.closedAt ?? a.updatedAt));
}
