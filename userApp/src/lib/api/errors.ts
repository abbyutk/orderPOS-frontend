export class ApiError extends Error {
  override readonly name = 'ApiError';

  constructor(
    message: string,
    readonly status: number,
    readonly path: string,
    readonly details: string[] = [],
  ) {
    super(message);
  }
}

export class NetworkError extends Error {
  override readonly name = 'NetworkError';

  constructor(
    message: string,
    readonly path: string,
    readonly timedOut: boolean,
    options?: { cause?: unknown },
  ) {
    super(message, options);
  }
}

export class UnexpectedResponseError extends Error {
  override readonly name = 'UnexpectedResponseError';

  constructor(
    message: string,
    readonly status: number,
    readonly path: string,
  ) {
    super(message);
  }
}

const FALLBACK_MESSAGE = 'Something went wrong. Please try again.';

/** Message suitable for showing to a diner. */
export function toUserMessage(err: unknown): string {
  if (err instanceof ApiError) return err.details[0] ?? err.message ?? FALLBACK_MESSAGE;
  if (err instanceof NetworkError) {
    return err.timedOut
      ? 'The restaurant is taking too long to respond. Please try again.'
      : 'You appear to be offline. Check your connection and try again.';
  }
  return FALLBACK_MESSAGE;
}

export function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError';
}
