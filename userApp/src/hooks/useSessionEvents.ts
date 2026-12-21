import { useEffect, useRef, useState } from 'react';
import { config } from '@/config/env';
import { logger } from '@/lib/logger';
import { buildSessionSocketUrl, EventSocket, type ConnectionStatus } from '@/lib/realtime/eventSocket';
import type { SessionEvent } from '@/lib/realtime/events';

const log = logger.child('ws:hook');

/** While the socket is down we poll so diners still see kitchen updates. */
const FALLBACK_POLL_MS = 15_000;

interface UseSessionEventsOptions {
  sessionId: string | undefined;
  enabled: boolean;
  onEvent: (event: SessionEvent) => void;
  /** Called on wake, on reconnect and while polling. */
  onResync: () => void;
}

export function useSessionEvents({ sessionId, enabled, onEvent, onResync }: UseSessionEventsOptions): ConnectionStatus {
  const [status, setStatus] = useState<ConnectionStatus>('idle');
  const onEventRef = useRef(onEvent);
  const onResyncRef = useRef(onResync);

  useEffect(() => {
    onEventRef.current = onEvent;
    onResyncRef.current = onResync;
  });

  useEffect(() => {
    if (!sessionId || !enabled) return;

    let socket: EventSocket | null = null;
    let wasOpen = false;
    if (config.wsUrl) {
      try {
        socket = new EventSocket({
          url: buildSessionSocketUrl(config.wsUrl, sessionId),
          onEvent: (event) => onEventRef.current(event),
          onStatusChange: (next) => {
            setStatus(next);
            if (next === 'open') {
              if (wasOpen) onResyncRef.current();
              wasOpen = true;
            }
          },
        });
        socket.connect();
      } catch (err) {
        log.error('Invalid WebSocket URL; using polling only', { wsUrl: config.wsUrl }, err);
        socket = null;
      }
    } else {
      log.warn('NEXT_PUBLIC_WS_URL is not configured; using polling only');
    }

    const wake = () => {
      if (document.visibilityState !== 'visible') return;
      socket?.reconnectNow();
      onResyncRef.current();
    };
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('online', wake);
    window.addEventListener('focus', wake);

    const poll = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      if (socket?.connectionStatus === 'open') return;
      onResyncRef.current();
    }, FALLBACK_POLL_MS);

    return () => {
      clearInterval(poll);
      document.removeEventListener('visibilitychange', wake);
      window.removeEventListener('online', wake);
      window.removeEventListener('focus', wake);
      socket?.close();
      setStatus('idle');
    };
  }, [sessionId, enabled]);

  return status;
}
