import { useRouter } from 'next/router';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { getOutletDetails, getSession, type SessionSnapshot } from '@/lib/api/outlet';
import { isAbortError } from '@/lib/api/errors';
import { logger } from '@/lib/logger';
import { computeBill, roundNumbers } from '@/lib/orderStatus';
import type { ConnectionStatus } from '@/lib/realtime/eventSocket';
import type { SessionEvent } from '@/lib/realtime/events';
import { useSessionEvents } from '@/hooks/useSessionEvents';
import { useNotifications } from '@/features/notifications/NotificationProvider';
import { clearCart } from '@/features/cart/cartStore';
import { getHistoryEntry, upsertHistory, useHistory, type HistoryEntry } from '@/features/history/historyStore';
import type { Order, Outlet, Session } from '@/types/api';
import { describeChange, describeEvent, diffSnapshot, memoize, type SnapshotMemo } from './changes';

const log = logger.child('session');

/** Routes that only make sense while the session is open. */
const OPEN_ONLY_ROUTES = new Set(['/s/[sessionId]/menu', '/s/[sessionId]/review', '/s/[sessionId]/pay']);

export type SessionLoadState = 'loading' | 'ready' | 'error';

export interface SessionContextValue {
  sessionId: string;
  loadState: SessionLoadState;
  error: unknown;
  session: Session | undefined;
  orders: Order[];
  outlet: Outlet | undefined;
  history: HistoryEntry | undefined;
  tableNumber: string | undefined;
  connection: ConnectionStatus;
  refresh: () => Promise<void>;
  /** Merge results of our own actions so they don't come back as "new" notifications. */
  applyOrder: (order: Order) => void;
  applySession: (session: Session) => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

function historyStatus(session: Session): HistoryEntry['status'] {
  if (session.status === 'open') return 'open';
  return session.payment_status === 'paid' ? 'paid' : 'closed';
}

interface SessionProviderProps {
  sessionId: string;
  children: ReactNode;
}

export function SessionProvider({ sessionId, children }: SessionProviderProps) {
  const router = useRouter();
  const { notify } = useNotifications();
  const [loadState, setLoadState] = useState<SessionLoadState>('loading');
  const [error, setError] = useState<unknown>(null);
  const [session, setSession] = useState<Session>();
  const [orders, setOrders] = useState<Order[]>([]);
  const [outlet, setOutlet] = useState<Outlet>();

  const memoRef = useRef<SnapshotMemo | null>(null);
  const inFlightRef = useRef<Promise<SessionSnapshot | null> | null>(null);
  const outletRequestedRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const redirectingRef = useRef(false);

  const historyList = useHistory();
  const history = useMemo(() => historyList.find((entry) => entry.sessionId === sessionId), [historyList, sessionId]);

  const persist = useCallback(
    (nextSession: Session, nextOrders: Order[], nextOutlet: Outlet | undefined) => {
      const bill = computeBill(nextOrders);
      upsertHistory({
        sessionId,
        restaurantId: nextSession.restaurant_id,
        restaurantName: nextOutlet?.name,
        currency: nextOutlet?.currency,
        tableNumber: nextSession.table_number,
        status: historyStatus(nextSession),
        orderCount: nextOrders.length,
        subtotalCents: bill.subtotalCents,
        taxCents: bill.taxCents,
        totalCents: bill.totalCents,
        openedAt: nextSession.opened_at,
        closedAt: nextSession.closed_at,
      });
    },
    [sessionId],
  );

  const outletRef = useRef<Outlet | undefined>(undefined);
  useEffect(() => {
    outletRef.current = outlet;
  }, [outlet]);

  const loadOutlet = useCallback(
    (restaurantId: string, signal: AbortSignal) => {
      if (outletRequestedRef.current) return;
      outletRequestedRef.current = true;
      getOutletDetails(restaurantId, { signal })
        .then((details) => {
          setOutlet(details);
          const entry = getHistoryEntry(sessionId);
          if (entry) upsertHistory({ sessionId, restaurantId, restaurantName: details.name, currency: details.currency });
        })
        .catch((err: unknown) => {
          outletRequestedRef.current = false;
          if (isAbortError(err)) return;
          log.warn('Outlet details unavailable; using cached name and default currency', { restaurantId }, err);
        });
    },
    [sessionId],
  );

  /** Fetches the snapshot; concurrent callers share one request. */
  const fetchSnapshot = useCallback((): Promise<SessionSnapshot | null> => {
    if (inFlightRef.current) return inFlightRef.current;
    const controller = abortRef.current ?? new AbortController();
    abortRef.current = controller;
    const request = getSession(sessionId, { signal: controller.signal })
      .then((snapshot) => {
        setSession(snapshot.session);
        setOrders(snapshot.orders);
        setLoadState('ready');
        setError(null);
        persist(snapshot.session, snapshot.orders, outletRef.current);
        loadOutlet(snapshot.session.restaurant_id, controller.signal);
        return snapshot;
      })
      .catch((err: unknown) => {
        if (isAbortError(err)) return null;
        log.warn('Session refresh failed', { sessionId }, err);
        setError(err);
        setLoadState((current) => (current === 'ready' ? 'ready' : 'error'));
        return null;
      })
      .finally(() => {
        inFlightRef.current = null;
      });
    inFlightRef.current = request;
    return request;
  }, [sessionId, persist, loadOutlet]);

  /** Refreshes and notifies about anything that changed since the last snapshot. */
  const sync = useCallback(
    async (eventMessages?: Map<string, string>): Promise<number> => {
      const snapshot = await fetchSnapshot();
      if (!snapshot) return 0;
      const previous = memoRef.current;
      memoRef.current = memoize(snapshot.session, snapshot.orders);
      if (!previous) return 0;
      const changes = diffSnapshot(previous, snapshot.session, snapshot.orders);
      const rounds = roundNumbers(snapshot.orders);
      for (const change of changes) {
        const messageKey = change.kind === 'session-closed' ? 'session' : change.order.id;
        const round = change.kind === 'session-closed' ? undefined : rounds.get(change.order.id);
        const copy = describeChange(change, eventMessages?.get(messageKey), round);
        notify({ ...copy, system: true });
      }
      if (changes.length > 0) log.info('Session changed', { kinds: changes.map((change) => change.kind) });
      return changes.length;
    },
    [fetchSnapshot, notify],
  );

  const refresh = useCallback(async () => {
    await sync();
  }, [sync]);

  useEffect(() => {
    abortRef.current = new AbortController();
    void sync();
    return () => {
      abortRef.current?.abort();
      abortRef.current = null;
      inFlightRef.current = null;
    };
  }, [sync]);

  const handleEvent = useCallback(
    (event: SessionEvent) => {
      if (event.payload.sessionId && event.payload.sessionId !== sessionId) {
        log.warn('Ignored event for another session', { type: event.type, eventSessionId: event.payload.sessionId });
        return;
      }
      const messages = new Map<string, string>();
      if (event.message) messages.set(event.type.startsWith('session.') ? 'session' : (event.payload.orderId ?? ''), event.message);
      void sync(messages).then((changed) => {
        if (changed === 0) notify({ ...describeEvent(event.type, event.message), system: true });
      });
    },
    [sessionId, sync, notify],
  );

  const isOpen = session?.status !== 'closed';
  const connection = useSessionEvents({ sessionId, enabled: isOpen, onEvent: handleEvent, onResync: refresh });

  const applyOrder = useCallback(
    (order: Order) => {
      memoRef.current?.orderStatuses.set(order.id, order.status);
      setOrders((current) => {
        const next = [...current.filter((item) => item.id !== order.id), order];
        if (session) persist(session, next, outletRef.current);
        return next;
      });
    },
    [session, persist],
  );

  const applySession = useCallback(
    (next: Session) => {
      if (memoRef.current) memoRef.current.sessionStatus = next.status;
      setSession(next);
      persist(next, orders, outletRef.current);
    },
    [orders, persist],
  );

  useEffect(() => {
    if (!session || session.status !== 'closed' || redirectingRef.current) return;
    if (!OPEN_ONLY_ROUTES.has(router.pathname)) return;
    redirectingRef.current = true;
    clearCart(sessionId);
    const paid = session.payment_status === 'paid';
    log.info('Leaving checkout because the session is closed', { paid, route: router.pathname });
    void router.replace(paid ? `/s/${sessionId}/receipt` : '/').finally(() => {
      redirectingRef.current = false;
    });
  }, [session, router, sessionId]);

  const value = useMemo<SessionContextValue>(
    () => ({
      sessionId,
      loadState,
      error,
      session,
      orders,
      outlet,
      history,
      tableNumber: session?.table_number ?? history?.tableNumber,
      connection,
      refresh,
      applyOrder,
      applySession,
    }),
    [sessionId, loadState, error, session, orders, outlet, history, connection, refresh, applyOrder, applySession],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSessionContext(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) throw new Error('useSessionContext must be used on /s/[sessionId] routes');
  return context;
}
