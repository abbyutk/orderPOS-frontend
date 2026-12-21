import { useRouter } from "next/router";
import { ReactNode, useEffect, useRef } from "react";
import { listRestaurants } from "@/lib/api/restro";
import { webEvent } from "@/lib/api/web-event";
import { getToken } from "@/lib/auth-storage";
import { useNotifications } from "@/lib/notifications";
import type { EventType } from "@/lib/types";

const SILENT_EVENTS: EventType[] = ["ping", "pong", "subscribe"];

const EVENT_LABELS: Partial<Record<EventType, string>> = {
  "order.received": "New order",
  "session.started": "Session started",
  "order.updated": "Order updated",
};

function payloadMessage(payload: unknown): string | undefined {
  if (payload && typeof payload === "object" && "message" in payload) {
    const value = (payload as { message?: unknown }).message;
    if (typeof value === "string" && value.trim()) return value;
  }
  return undefined;
}

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const lastToken = useRef<string | null | undefined>(undefined);
  const restaurantNames = useRef<Record<string, string>>({});

  useEffect(() => {
    const push = useNotifications.getState().push;
    return webEvent.on("*", (event, restaurantId) => {
      if (SILENT_EVENTS.includes(event.event_type)) return;
      const label = EVENT_LABELS[event.event_type] || event.event_type;
      const name = restaurantNames.current[restaurantId];
      push({
        title: name ? `${name} · ${label}` : label,
        message: payloadMessage(event.payload) || event.message || "",
      });
    });
  }, []);

  useEffect(() => {
    let cancelled = false;

    const check = async () => {
      const token = getToken();
      if (token === lastToken.current) return;
      lastToken.current = token;

      if (!token) {
        restaurantNames.current = {};
        webEvent.disconnectAll();
        return;
      }

      try {
        const list = await listRestaurants();
        if (cancelled || getToken() !== token) return;
        const published = list.filter((r) => r.is_published);
        restaurantNames.current = Object.fromEntries(
          published.map((r) => [r.id, r.name])
        );
        webEvent.sync(
          token,
          published.map((r) => r.id)
        );
      } catch (err) {
        console.warn("[web-event] failed to load restaurants for sockets", err);
        lastToken.current = undefined;
      }
    };

    check();
    router.events.on("routeChangeComplete", check);
    return () => {
      cancelled = true;
      router.events.off("routeChangeComplete", check);
    };
  }, [router.events]);

  useEffect(() => () => webEvent.disconnectAll(), []);

  return <>{children}</>;
}
