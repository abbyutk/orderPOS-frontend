import type {
  EventModel,
  EventType,
  SubscribePayload,
} from "@/lib/types";

type EventHandler = (event: EventModel, restaurantId: string) => void;

const EVENT_PATH = "/event";
const MAX_BACKOFF_MS = 30000;
const PING_INTERVAL_MS = 25000;

function wsBaseUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_POS_WS_URL || "").replace(/\/$/, "");
  return raw;
}

function buildUrl(token: string, restaurantId: string): string | null {
  const base = wsBaseUrl();
  if (!base) return null;
  const url = new URL(`${base}${EVENT_PATH}`);
  url.searchParams.set("type", "restaurant");
  url.searchParams.set("token", token);
  url.searchParams.set("restaurant_id", restaurantId);
  return url.toString();
}

function nowIso() {
  return new Date().toISOString();
}

class RestaurantSocket {
  private socket: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private backoffMs = 1000;
  private closed = false;
  private generation = 0;

  constructor(
    readonly restaurantId: string,
    private token: string,
    private onEvent: (event: EventModel, restaurantId: string) => void
  ) {}

  get currentToken() {
    return this.token;
  }

  open() {
    this.closed = false;
    this.openSocket();
  }

  close() {
    this.closed = true;
    this.generation += 1;
    this.clearReconnect();
    this.clearPing();
    this.detachSocket(true);
    this.backoffMs = 1000;
  }

  send(event: EventModel) {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) return false;
    this.socket.send(JSON.stringify(event));
    return true;
  }

  get connected() {
    return this.socket?.readyState === WebSocket.OPEN;
  }

  private detachSocket(closeIt: boolean) {
    if (!this.socket) return;
    this.socket.onopen = null;
    this.socket.onmessage = null;
    this.socket.onerror = null;
    this.socket.onclose = null;
    if (
      closeIt &&
      (this.socket.readyState === WebSocket.OPEN ||
        this.socket.readyState === WebSocket.CONNECTING)
    ) {
      try {
        this.socket.close();
      } catch {
        /* ignore */
      }
    }
    this.socket = null;
  }

  private openSocket() {
    if (this.closed) return;
    const url = buildUrl(this.token, this.restaurantId);
    if (!url) {
      console.warn(
        "[web-event] NEXT_PUBLIC_POS_WS_URL is not set; skipping connect"
      );
      return;
    }

    this.clearReconnect();
    this.clearPing();
    this.detachSocket(true);

    const generation = ++this.generation;
    let socket: WebSocket;
    try {
      socket = new WebSocket(url);
    } catch (err) {
      console.warn("[web-event] failed to construct WebSocket", err);
      this.scheduleReconnect();
      return;
    }
    this.socket = socket;

    socket.onopen = () => {
      if (generation !== this.generation) return;
      this.backoffMs = 1000;
      const subscribe: EventModel = {
        event_type: "subscribe",
        message: "admin",
        payload: {
          type: "restaurant",
          role: "admin",
          restaurant_id: this.restaurantId,
        } satisfies SubscribePayload,
        timeStamp: nowIso(),
      };
      console.log("IMAGINE_DEBUG :: Opening connection :: ", subscribe);
      this.send(subscribe);
      this.startPing();
    };

    socket.onmessage = (msg) => {
      if (generation !== this.generation) return;
      let parsed: unknown;
      try {
        parsed = JSON.parse(String(msg.data));
      } catch (error) {
        console.log("IMAGINE_DEBUG :: Error parsing response :: ", error);
        return;
      }
      if (
        !parsed ||
        typeof parsed !== "object" ||
        !("event_type" in parsed) ||
        typeof (parsed as EventModel).event_type !== "string"
      ) {
        console.log("IMAGINE_DEBUG :: Error parsing response :: ", String(msg.data));
        return;
      }
      this.onEvent(parsed as EventModel, this.restaurantId);
    };

    socket.onerror = (error) => {
      console.log("IMAGINE_DEBUG :: Socketn error :: ", error);
    };

    socket.onclose = () => {
      if (generation !== this.generation) return;
      this.clearPing();
      this.socket = null;
      if (!this.closed) this.scheduleReconnect();
    };
  }

  private scheduleReconnect() {
    this.clearReconnect();
    if (this.closed) return;
    const delay = this.backoffMs;
    this.backoffMs = Math.min(this.backoffMs * 2, MAX_BACKOFF_MS);
    this.reconnectTimer = setTimeout(() => this.openSocket(), delay);
  }

  private clearReconnect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private startPing() {
    this.clearPing();
    this.pingTimer = setInterval(() => {
      this.send({
        event_type: "ping",
        message: "ping",
        payload: {},
        timeStamp: nowIso(),
      });
    }, PING_INTERVAL_MS);
  }

  private clearPing() {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }
}

class WebEventService {
  private sockets = new Map<string, RestaurantSocket>();
  private listeners = new Map<EventType | "*", Set<EventHandler>>();

  sync(token: string, restaurantIds: string[]) {
    if (typeof window === "undefined") return;
    const wanted = new Set(restaurantIds);

    this.sockets.forEach((socket, id) => {
      if (!wanted.has(id) || socket.currentToken !== token) {
        socket.close();
        this.sockets.delete(id);
      }
    });

    wanted.forEach((id) => {
      if (this.sockets.has(id)) return;
      const socket = new RestaurantSocket(id, token, (event, rid) =>
        this.dispatch(event, rid)
      );
      this.sockets.set(id, socket);
      socket.open();
    });
  }

  disconnectAll() {
    this.sockets.forEach((socket) => socket.close());
    this.sockets.clear();
  }

  on(type: EventType | "*", handler: EventHandler) {
    let set = this.listeners.get(type);
    if (!set) {
      set = new Set();
      this.listeners.set(type, set);
    }
    set.add(handler);
    return () => this.off(type, handler);
  }

  off(type: EventType | "*", handler: EventHandler) {
    this.listeners.get(type)?.delete(handler);
  }

  isConnected(restaurantId: string) {
    return this.sockets.get(restaurantId)?.connected ?? false;
  }

  private dispatch(event: EventModel, restaurantId: string) {
    this.emit(event.event_type, event, restaurantId);
    this.emit("*", event, restaurantId);
  }

  private emit(type: EventType | "*", event: EventModel, restaurantId: string) {
    const set = this.listeners.get(type);
    if (!set) return;
    set.forEach((handler) => {
      try {
        handler(event, restaurantId);
      } catch (err) {
        console.warn("[web-event] listener error", err);
      }
    });
  }
}

export const webEvent = new WebEventService();
