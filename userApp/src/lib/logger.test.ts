import { createLogger, redact, serializeError, type LogEntry } from './logger';

function capture(level: 'debug' | 'info' | 'warn' | 'error' = 'debug') {
  const entries: LogEntry[] = [];
  const logger = createLogger({ level, scope: 'test', transports: [(entry) => entries.push(entry)] });
  return { logger, entries };
}

describe('logger', () => {
  it('filters entries below the configured level', () => {
    const { logger, entries } = capture('warn');
    logger.debug('hidden');
    logger.info('hidden');
    logger.warn('shown');
    logger.error('shown too');
    expect(entries.map((entry) => entry.level)).toEqual(['warn', 'error']);
  });

  it('prefixes child scopes', () => {
    const { logger, entries } = capture();
    logger.child('ws').child('hook').info('hello');
    expect(entries[0]?.scope).toBe('test:ws:hook');
  });

  it('redacts sensitive keys, including nested ones', () => {
    const { logger, entries } = capture();
    logger.info('request', { qr_token: 'abc', nested: { Authorization: 'Bearer x', ok: 1 }, list: [{ phone: '123' }] });
    expect(entries[0]?.context).toEqual({ qr_token: '[redacted]', nested: { Authorization: '[redacted]', ok: 1 }, list: [{ phone: '[redacted]' }] });
  });

  it('serializes errors with their cause', () => {
    const err = new Error('outer', { cause: new TypeError('inner') });
    const serialized = serializeError(err);
    expect(serialized?.message).toBe('outer');
    expect((serialized?.cause as { name: string }).name).toBe('TypeError');
    expect(serializeError('plain')).toEqual({ name: 'NonErrorThrown', message: 'plain' });
  });

  it('never throws when a transport fails', () => {
    const logger = createLogger({
      level: 'debug',
      scope: 'test',
      transports: [
        () => {
          throw new Error('sink down');
        },
      ],
    });
    expect(() => logger.error('still fine')).not.toThrow();
  });

  it('truncates deeply nested values', () => {
    expect(redact({ a: { b: { c: { d: { e: { f: 1 } } } } } })).toEqual({ a: { b: { c: { d: { e: '[truncated]' } } } } });
  });
});
