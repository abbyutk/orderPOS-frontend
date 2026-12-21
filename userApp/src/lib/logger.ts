import { config, type LogLevelName } from '@/config/env';

export type LogContext = Record<string, unknown>;

export interface LogEntry {
  ts: string;
  level: LogLevelName;
  scope: string;
  msg: string;
  context?: LogContext;
  err?: SerializedError;
}

export interface SerializedError {
  name: string;
  message: string;
  stack?: string;
  cause?: unknown;
  [key: string]: unknown;
}

export type LogTransport = (entry: LogEntry) => void;

export interface Logger {
  debug(msg: string, context?: LogContext): void;
  info(msg: string, context?: LogContext): void;
  warn(msg: string, context?: LogContext, err?: unknown): void;
  error(msg: string, context?: LogContext, err?: unknown): void;
  child(scope: string): Logger;
}

const LEVEL_WEIGHT: Record<LogLevelName, number> = { debug: 10, info: 20, warn: 30, error: 40 };

const SENSITIVE_KEY = /(token|authorization|password|secret|phone|cookie)/i;
const REDACTED = '[redacted]';
const MAX_DEPTH = 5;

export function redact(value: unknown, depth = 0): unknown {
  if (value === null || typeof value !== 'object') return value;
  if (depth >= MAX_DEPTH) return '[truncated]';
  if (Array.isArray(value)) return value.map((item) => redact(item, depth + 1));
  const result: Record<string, unknown> = {};
  for (const [key, inner] of Object.entries(value)) {
    result[key] = SENSITIVE_KEY.test(key) ? REDACTED : redact(inner, depth + 1);
  }
  return result;
}

export function serializeError(err: unknown): SerializedError | undefined {
  if (err === undefined || err === null) return undefined;
  if (err instanceof Error) {
    const extra: Record<string, unknown> = {};
    for (const key of Object.keys(err)) {
      extra[key] = (err as unknown as Record<string, unknown>)[key];
    }
    return {
      ...(redact(extra) as Record<string, unknown>),
      name: err.name,
      message: err.message,
      stack: err.stack,
      cause: err.cause === undefined ? undefined : serializeError(err.cause) ?? err.cause,
    };
  }
  return { name: 'NonErrorThrown', message: typeof err === 'string' ? err : safeStringify(err) };
}

function safeStringify(value: unknown): string {
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

const consoleTransport: LogTransport = (entry) => {
  const prefix = `[${entry.scope}] ${entry.msg}`;
  const details = { ...(entry.context ? { context: entry.context } : {}), ...(entry.err ? { err: entry.err } : {}) };
  const hasDetails = Object.keys(details).length > 0;
  switch (entry.level) {
    case 'debug':
      if (hasDetails) console.debug(prefix, details);
      else console.debug(prefix);
      break;
    case 'info':
      if (hasDetails) console.info(prefix, details);
      else console.info(prefix);
      break;
    case 'warn':
      if (hasDetails) console.warn(prefix, details);
      else console.warn(prefix);
      break;
    case 'error':
      if (hasDetails) console.error(prefix, details);
      else console.error(prefix);
      break;
  }
};

function createBeaconTransport(endpoint: string): LogTransport {
  return (entry) => {
    if (LEVEL_WEIGHT[entry.level] < LEVEL_WEIGHT.warn) return;
    if (typeof navigator === 'undefined' || typeof navigator.sendBeacon !== 'function') return;
    try {
      const body = new Blob([JSON.stringify({ ...entry, url: window.location.pathname })], {
        type: 'application/json',
      });
      navigator.sendBeacon(endpoint, body);
    } catch {
      // A failing log sink must never break the app.
    }
  };
}

export interface LoggerOptions {
  level: LogLevelName;
  transports: LogTransport[];
  scope: string;
}

export function createLogger({ level, transports, scope }: LoggerOptions): Logger {
  const emit = (entryLevel: LogLevelName, msg: string, context?: LogContext, err?: unknown) => {
    if (LEVEL_WEIGHT[entryLevel] < LEVEL_WEIGHT[level]) return;
    const entry: LogEntry = {
      ts: new Date().toISOString(),
      level: entryLevel,
      scope,
      msg,
      ...(context ? { context: redact(context) as LogContext } : {}),
      ...(err !== undefined ? { err: serializeError(err) } : {}),
    };
    for (const transport of transports) {
      try {
        transport(entry);
      } catch {
        // Ignore transport failures so logging stays side-effect free.
      }
    }
  };

  return {
    debug: (msg, context) => emit('debug', msg, context),
    info: (msg, context) => emit('info', msg, context),
    warn: (msg, context, err) => emit('warn', msg, context, err),
    error: (msg, context, err) => emit('error', msg, context, err),
    child: (childScope) => createLogger({ level, transports, scope: `${scope}:${childScope}` }),
  };
}

const transports: LogTransport[] = [consoleTransport];
if (config.logEndpoint) transports.push(createBeaconTransport(config.logEndpoint));

export const logger = createLogger({ level: config.logLevel, transports, scope: 'userApp' });

let globalHandlersInstalled = false;

/** Logs uncaught errors and unhandled promise rejections. Safe to call repeatedly. */
export function installGlobalErrorHandlers(): () => void {
  if (typeof window === 'undefined' || globalHandlersInstalled) return () => undefined;
  globalHandlersInstalled = true;
  const log = logger.child('global');

  const onError = (event: ErrorEvent) => {
    log.error('Uncaught error', { source: event.filename, line: event.lineno, column: event.colno }, event.error ?? event.message);
  };
  const onRejection = (event: PromiseRejectionEvent) => {
    log.error('Unhandled promise rejection', undefined, event.reason);
  };

  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onRejection);
  return () => {
    window.removeEventListener('error', onError);
    window.removeEventListener('unhandledrejection', onRejection);
    globalHandlersInstalled = false;
  };
}
