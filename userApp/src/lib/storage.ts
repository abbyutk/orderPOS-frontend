import { logger } from '@/lib/logger';

const log = logger.child('storage');

type Listener = () => void;

const memoryFallback = new Map<string, string>();
const listeners = new Map<string, Set<Listener>>();
let warnedUnavailable = false;

function getLocalStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch (err) {
    if (!warnedUnavailable) {
      warnedUnavailable = true;
      log.warn('localStorage is unavailable; data will only last for this visit', undefined, err);
    }
    return null;
  }
}

function emit(key: string): void {
  listeners.get(key)?.forEach((listener) => listener());
}

export function readRaw(key: string): string | null {
  const storage = getLocalStorage();
  if (!storage) return memoryFallback.get(key) ?? null;
  try {
    return storage.getItem(key);
  } catch (err) {
    log.warn('Failed to read from storage', { key }, err);
    return memoryFallback.get(key) ?? null;
  }
}

export function writeRaw(key: string, value: string | null): void {
  const storage = getLocalStorage();
  try {
    if (storage) {
      if (value === null) storage.removeItem(key);
      else storage.setItem(key, value);
    }
  } catch (err) {
    log.warn('Failed to write to storage (quota or privacy mode)', { key }, err);
  }
  if (value === null) memoryFallback.delete(key);
  else memoryFallback.set(key, value);
  emit(key);
}

export function readJson<T>(key: string, validate: (value: unknown) => value is T): T | null {
  const raw = readRaw(key);
  if (raw === null) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (validate(parsed)) return parsed;
    log.warn('Discarded stored value with an unexpected shape', { key });
  } catch (err) {
    log.warn('Discarded corrupt stored value', { key }, err);
  }
  writeRaw(key, null);
  return null;
}

export function writeJson(key: string, value: unknown): void {
  writeRaw(key, JSON.stringify(value));
}

/** Subscribes to changes from this tab and from other tabs. */
export function subscribe(key: string, listener: Listener): () => void {
  let set = listeners.get(key);
  if (!set) {
    set = new Set();
    listeners.set(key, set);
  }
  set.add(listener);

  const onStorage = (event: StorageEvent) => {
    if (event.key === key || event.key === null) listener();
  };
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage);

  return () => {
    set?.delete(listener);
    if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage);
  };
}
