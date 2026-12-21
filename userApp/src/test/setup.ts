import { afterEach, beforeEach, vi } from 'vitest';

// Logger output is asserted through transports; keep the test report readable.
beforeEach(() => {
  for (const method of ['debug', 'info', 'warn', 'error'] as const) {
    vi.spyOn(console, method).mockImplementation(() => undefined);
  }
  window.localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});
