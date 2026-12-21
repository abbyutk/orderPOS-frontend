import { logger } from '@/lib/logger';

const log = logger.child('ws:events');

export const SESSION_EVENT_TYPES = ['order.received', 'order.update', 'session.started', 'session.ended'] as const;
export type SessionEventType = (typeof SESSION_EVENT_TYPES)[number];

export interface SessionEventPayload {
  restaurantId?: string;
  sessionId?: string;
  orderId?: string;
  status?: string;
}

export interface SessionEvent {
  type: SessionEventType;
  message?: string;
  payload: SessionEventPayload;
  timestamp?: string;
}

function isEventType(value: unknown): value is SessionEventType {
  return typeof value === 'string' && (SESSION_EVENT_TYPES as readonly string[]).includes(value);
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;
}

function readString(record: Record<string, unknown> | undefined, ...keys: string[]): string | undefined {
  if (!record) return undefined;
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.trim()) return value;
  }
  return undefined;
}

/**
 * Accepts the documented envelope `{ event_type, message?, payload, timestamp? }`.
 * The event name is read from `event_type`; if that holds the room type
 * ("session" / "restaurant") instead, it falls back to `event`, `name` or
 * `payload.event_type`. Returns null for anything it cannot interpret.
 */
export function parseSessionEvent(raw: string): SessionEvent | null {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch (err) {
    log.warn('Dropped non-JSON socket frame', { length: raw.length }, err);
    return null;
  }

  const envelope = asRecord(data);
  if (!envelope) {
    log.warn('Dropped socket frame that is not an object');
    return null;
  }

  const payload = asRecord(envelope.payload) ?? {};
  const candidates = [envelope.event_type, envelope.event, envelope.name, envelope.type, payload.event_type];
  const type = candidates.find(isEventType);
  if (!type) {
    log.warn('Ignored unknown socket event', { eventType: envelope.event_type, event: envelope.event });
    return null;
  }

  return {
    type,
    message: readString(envelope, 'message'),
    timestamp: readString(envelope, 'timestamp'),
    payload: {
      restaurantId: readString(payload, 'restro_id', 'restaurant_id'),
      sessionId: readString(payload, 'session_id'),
      orderId: readString(payload, 'order_id'),
      status: readString(payload, 'status'),
    },
  };
}
