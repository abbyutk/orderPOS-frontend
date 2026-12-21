import { logger } from '@/lib/logger';
import { parseSessionEvent, type SessionEvent } from './events';

const log = logger.child('ws');

export type ConnectionStatus = 'idle' | 'connecting' | 'open' | 'reconnecting' | 'closed';

export interface BackoffOptions {
  baseMs: number;
  maxMs: number;
}

export const DEFAULT_BACKOFF: BackoffOptions = { baseMs: 1000, maxMs: 30_000 };

/** Exponential backoff with jitter between 50% and 100% of the capped delay. */
export function computeBackoffDelay(attempt: number, options: BackoffOptions = DEFAULT_BACKOFF, random: () => number = Math.random): number {
  const capped = Math.min(options.maxMs, options.baseMs * 2 ** Math.max(0, attempt));
  return Math.round(capped * (0.5 + random() * 0.5));
}

export function buildSessionSocketUrl(baseUrl: string, sessionId: string): string {
  const url = new URL(baseUrl);
  url.searchParams.set('type', 'session');
  url.searchParams.set('session_id', sessionId);
  // Browsers can't set headers on a WebSocket handshake, so ngrok accepts this as a query param.
  url.searchParams.set('ngrok-skip-browser-warning', 'true');
  return url.toString();
}

type WebSocketFactory = (url: string) => WebSocket;

export interface EventSocketOptions {
  url: string;
  onEvent: (event: SessionEvent) => void;
  onStatusChange?: (status: ConnectionStatus) => void;
  createSocket?: WebSocketFactory;
  backoff?: BackoffOptions;
  random?: () => number;
}

/** Session-room WebSocket that reconnects until explicitly closed. */
export class EventSocket {
  private socket: WebSocket | null = null;
  private attempt = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private stopped = false;
  private status: ConnectionStatus = 'idle';
  private readonly createSocket: WebSocketFactory;

  constructor(private readonly options: EventSocketOptions) {
    this.createSocket = options.createSocket ?? ((url) => new WebSocket(url));
  }

  get connectionStatus(): ConnectionStatus {
    return this.status;
  }

  connect(): void {
    this.stopped = false;
    this.open();
  }

  /** Skips any pending backoff, e.g. when the phone wakes up or goes online. */
  reconnectNow(): void {
    if (this.stopped) return;
    if (this.socket && (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING)) return;
    this.clearReconnectTimer();
    this.attempt = 0;
    this.open();
  }

  close(): void {
    this.stopped = true;
    this.clearReconnectTimer();
    if (this.socket) {
      this.detach(this.socket);
      try {
        this.socket.close(1000, 'client closed');
      } catch {
        // Already closed.
      }
      this.socket = null;
    }
    this.setStatus('closed');
  }

  private open(): void {
    this.setStatus(this.attempt === 0 ? 'connecting' : 'reconnecting');
    let socket: WebSocket;
    try {
      socket = this.createSocket(this.options.url);
    } catch (err) {
      log.error('Could not create WebSocket', { url: this.options.url }, err);
      this.scheduleReconnect();
      return;
    }
    this.socket = socket;

    socket.onopen = () => {
      log.info('Socket connected', { attempt: this.attempt });
      this.attempt = 0;
      this.setStatus('open');
    };
    socket.onmessage = (message: MessageEvent) => {
      if (typeof message.data !== 'string') {
        log.warn('Dropped non-text socket frame');
        return;
      }
      const event = parseSessionEvent(message.data);
      if (!event) return;
      log.debug('Socket event received', { type: event.type, orderId: event.payload.orderId });
      try {
        this.options.onEvent(event);
      } catch (err) {
        log.error('Socket event handler threw', { type: event.type }, err);
      }
    };
    socket.onerror = () => {
      log.warn('Socket error', { attempt: this.attempt });
    };
    socket.onclose = (event: CloseEvent) => {
      this.detach(socket);
      if (this.socket === socket) this.socket = null;
      if (this.stopped) return;
      log.warn('Socket closed unexpectedly', { code: event.code, reason: event.reason, attempt: this.attempt });
      this.scheduleReconnect();
    };
  }

  private scheduleReconnect(): void {
    if (this.stopped) return;
    const delay = computeBackoffDelay(this.attempt, this.options.backoff, this.options.random);
    this.attempt += 1;
    this.setStatus('reconnecting');
    this.clearReconnectTimer();
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.open();
    }, delay);
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
  }

  private detach(socket: WebSocket): void {
    socket.onopen = null;
    socket.onmessage = null;
    socket.onerror = null;
    socket.onclose = null;
  }

  private setStatus(status: ConnectionStatus): void {
    if (this.status === status) return;
    this.status = status;
    this.options.onStatusChange?.(status);
  }
}
