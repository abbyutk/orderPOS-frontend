import { buildSessionSocketUrl, computeBackoffDelay, EventSocket, type ConnectionStatus } from './eventSocket';
import { parseSessionEvent, type SessionEvent } from './events';

class FakeSocket {
  static instances: FakeSocket[] = [];
  readyState: number = WebSocket.CONNECTING;
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onerror: (() => void) | null = null;
  onclose: ((event: { code: number; reason: string }) => void) | null = null;
  closed = false;

  constructor(readonly url: string) {
    FakeSocket.instances.push(this);
  }

  open() {
    this.readyState = WebSocket.OPEN;
    this.onopen?.();
  }

  emit(data: unknown) {
    this.onmessage?.({ data });
  }

  drop(code = 1006) {
    this.readyState = WebSocket.CLOSED;
    this.onclose?.({ code, reason: '' });
  }

  close() {
    this.closed = true;
    this.readyState = WebSocket.CLOSED;
  }
}

function createSocket(onEvent = vi.fn<(event: SessionEvent) => void>(), statuses: ConnectionStatus[] = []) {
  const socket = new EventSocket({
    url: 'ws://pos/event?type=session&session_id=s1',
    onEvent,
    onStatusChange: (status) => statuses.push(status),
    createSocket: (url) => new FakeSocket(url) as unknown as WebSocket,
    random: () => 0,
  });
  return { socket, onEvent, statuses };
}

beforeEach(() => {
  FakeSocket.instances = [];
});

describe('parseSessionEvent', () => {
  it('reads the event name from event_type', () => {
    const event = parseSessionEvent(
      JSON.stringify({ event_type: 'order.update', message: 'Preparing', payload: { restro_id: 'r', session_id: 's1', order_id: 'o1' } }),
    );
    expect(event).toEqual({
      type: 'order.update',
      message: 'Preparing',
      timestamp: undefined,
      payload: { restaurantId: 'r', sessionId: 's1', orderId: 'o1', status: undefined },
    });
  });

  it('falls back to an event field when event_type is the room type', () => {
    expect(parseSessionEvent(JSON.stringify({ event_type: 'session', event: 'session.ended', payload: {} }))?.type).toBe('session.ended');
  });

  it('ignores malformed and unknown frames', () => {
    expect(parseSessionEvent('not json')).toBeNull();
    expect(parseSessionEvent('[]')).toBeNull();
    expect(parseSessionEvent(JSON.stringify({ event_type: 'something.else' }))).toBeNull();
  });
});

describe('EventSocket', () => {
  it('builds the session room URL', () => {
    expect(buildSessionSocketUrl('ws://172.18.0.1:8080/event', 'abc')).toBe(
      'ws://172.18.0.1:8080/event?type=session&session_id=abc&ngrok-skip-browser-warning=true',
    );
  });

  it('computes capped exponential backoff with jitter', () => {
    expect(computeBackoffDelay(0, { baseMs: 1000, maxMs: 30_000 }, () => 0)).toBe(500);
    expect(computeBackoffDelay(3, { baseMs: 1000, maxMs: 30_000 }, () => 1)).toBe(8000);
    expect(computeBackoffDelay(20, { baseMs: 1000, maxMs: 30_000 }, () => 1)).toBe(30_000);
  });

  it('delivers parsed events', () => {
    const { socket, onEvent } = createSocket();
    socket.connect();
    FakeSocket.instances[0]?.open();
    FakeSocket.instances[0]?.emit(JSON.stringify({ event_type: 'order.received', payload: { order_id: 'o1' } }));
    FakeSocket.instances[0]?.emit('garbage');
    expect(onEvent).toHaveBeenCalledTimes(1);
    expect(onEvent.mock.calls[0]?.[0].type).toBe('order.received');
  });

  it('reconnects after an unexpected close and stops after close()', () => {
    vi.useFakeTimers();
    const { socket, statuses } = createSocket();
    socket.connect();
    FakeSocket.instances[0]?.open();
    FakeSocket.instances[0]?.drop();
    expect(statuses.at(-1)).toBe('reconnecting');

    vi.advanceTimersByTime(500);
    expect(FakeSocket.instances).toHaveLength(2);

    socket.close();
    FakeSocket.instances[1]?.drop();
    vi.advanceTimersByTime(60_000);
    expect(FakeSocket.instances).toHaveLength(2);
    expect(statuses.at(-1)).toBe('closed');
  });

  it('reconnectNow skips the pending backoff', () => {
    vi.useFakeTimers();
    const { socket } = createSocket();
    socket.connect();
    FakeSocket.instances[0]?.drop();
    socket.reconnectNow();
    expect(FakeSocket.instances).toHaveLength(2);
    vi.advanceTimersByTime(60_000);
    expect(FakeSocket.instances).toHaveLength(2);
  });
});
