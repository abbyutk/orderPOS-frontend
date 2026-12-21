import type {
  EventModel,
  EventType,
  SubscribePayload,
} from "@/lib/types";

export type AdminWebEventConnectOpts = {
  token: string;
  restaurantId: string;
};

type EventHandler = (event: EventModel) => void;

const EVENT_PATH = "/event";
const MAX_BACKOFF_MS = 30000;
const PING_INTERVAL_MS = 25000;

function wsBaseUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_POS_WS_URL || "").replace(/\/$/, "");
  return raw;
}

function buildUrl(opts: AdminWebEventConnectOpts): string | null {
  const base = wsBaseUrl();
  if (!base) return null;
  const url = new URL(`${base}${EVENT_PATH}`);
  url.searchParams.set("type", "restaurant");
  url.searchParams.set("token", opts.token);
  url.searchParams.set("restaurant_id", opts.restaurantId);
  return url.toString();
}

function nowIso() {
  return new Date().toISOString();
}

class WebEventService {
  private socket: WebSocket | null = null;
  private opts: AdminWebEventConnectOpts | null = null;
  private listeners = new Map<EventType | "*", Set<EventHandler>>();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private backoffMs = 1000;
  private intentionalClose = false;
  private connectGeneration = 0;

  connect(opts: AdminWebEventConnectOpts) {
    if (typeof window === "undefined") return;
    this.opts = opts;
    this.intentionalClose = false;
    this.openSocket();
  }

  disconnect() {
    this.intentionalClose = true;
    this.connectGeneration += 1;
    this.clearReconnect();
    this.clearPing();
    if (this.socket) {
      this.socket.onopen = null;
      this.socket.onmessage = null;
      this.socket.onerror = null;
      this.socket.onclose = null;
      if (
        this.socket.readyState === WebSocket.OPEN ||
        this.socket.readyState === WebSocket.CONNECTING
      ) {
        this.socket.close();
      }
      this.socket = null;
    }
    this.opts = null;
    this.backoffMs = 1000;
  }

  send(event: EventModel) {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) return false;
    this.socket.send(JSON.stringify(event));
    return true;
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

  get connected() {
    return this.socket?.readyState === WebSocket.OPEN;
  }

  private openSocket() {
    if (!this.opts || this.intentionalClose) return;
    const url = buildUrl(this.opts);
    if (!url) {
      console.warn(
        "[web-event] NEXT_PUBLIC_POS_WS_URL is not set; skipping connect"
      );
      return;
    }

    this.clearReconnect();
    this.clearPing();
    if (this.socket) {
      this.socket.onopen = null;
      this.socket.onmessage = null;
      this.socket.onerror = null;
      this.socket.onclose = null;
      try {
        this.socket.close();
      } catch {
        /* ignore */
      }
      this.socket = null;
    }

    const generation = ++this.connectGeneration;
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
      if (generation !== this.connectGeneration) return;
      this.backoffMs = 1000;
      const restaurantId = this.opts?.restaurantId;
      console.log("IMAGINE_DEBUG :: Opening connection :: ", {
        type: "subscribe",
        message: "admin",
        payload: {
          type: "restaurant",
          role: "admin",
          restaurant_id: restaurantId,
        } satisfies SubscribePayload,
        timeStamp: nowIso(),
      });
      if (restaurantId) {
        this.send({
          type: "subscribe",
          message: "admin",
          payload: {
            type: "restaurant",
            role: "admin",
            restaurant_id: restaurantId,
          } satisfies SubscribePayload,
          timeStamp: nowIso(),
        });
      }
      this.startPing();
    };

    socket.onmessage = (msg) => {
      if (generation !== this.connectGeneration) return;
      let parsed: unknown;
      try {
        parsed = JSON.parse(String(msg.data));
      } catch {
        return;
      }
      if (
        !parsed ||
        typeof parsed !== "object" ||
        !("type" in parsed) ||
        typeof (parsed as EventModel).type !== "string"
      ) {
        console.log("IMAGINE_DEBUG :: Error parsing response :: ", String(msg.data));
        return;
      }
      const event = parsed as EventModel;
      this.emit(event.type, event);
      this.emit("*", event);
    };

    socket.onerror = () => {
      /* onclose handles reconnect */
    };

    socket.onclose = () => {
      if (generation !== this.connectGeneration) return;
      this.clearPing();
      this.socket = null;
      if (!this.intentionalClose) this.scheduleReconnect();
    };
  }

  private emit(type: EventType | "*", event: EventModel) {
    const set = this.listeners.get(type);
    if (!set) return;
    set.forEach((handler) => {
      try {
        handler(event);
      } catch (err) {
        console.warn("[web-event] listener error", err);
      }
    });
  }

  private scheduleReconnect() {
    this.clearReconnect();
    if (this.intentionalClose || !this.opts) return;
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
        type: "ping",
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

export const webEvent = new WebEventService();
