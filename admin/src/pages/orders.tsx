import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { ApiError } from "@/lib/api/client";
import {
  closeSession,
  getSessionDetail,
  listActiveOrders,
  listRestaurants,
  listSessions,
  updateOrderStatus,
} from "@/lib/api/restro";
import { webEvent } from "@/lib/api/web-event";
import {
  getActiveRestaurantId,
  getToken,
  setActiveRestaurantId,
} from "@/lib/auth-storage";
import type { AdminOrder, AdminSession, Restaurant } from "@/lib/types";

const ORDER_STATUSES = ["pending", "new", "preparing", "ready", "served"] as const;

type Tab = "ongoing" | "paid" | "completed";

const TABS: { id: Tab; label: string; status: string }[] = [
  { id: "ongoing", label: "Ongoing", status: "open" },
  { id: "paid", label: "Paid", status: "paid" },
  { id: "completed", label: "Completed", status: "closed" },
];

function tabStatus(tab: Tab) {
  return TABS.find((t) => t.id === tab)?.status || "open";
}

function itemLabel(item: NonNullable<AdminOrder["items"]>[number]) {
  const name = item.name || item.dish_name || item.dish_id || "Item";
  const qty = item.quantity ?? item.qty ?? 1;
  return `${qty}× ${name}`;
}

function minutesAgo(iso?: string) {
  if (!iso) return "";
  const mins = Math.max(
    0,
    Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  );
  return `${mins}m ago`;
}

function newestFirst(list: AdminOrder[]) {
  return [...list].sort(
    (a, b) =>
      new Date(b.created_at || 0).getTime() -
      new Date(a.created_at || 0).getTime()
  );
}

export default function OrdersPage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [restaurantId, setRestaurantId] = useState("");
  const [tab, setTab] = useState<Tab>("ongoing");
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [sessions, setSessions] = useState<AdminSession[]>([]);
  const [loadedOrders, setLoadedOrders] = useState<Record<string, AdminOrder[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const tabRef = useRef<Tab>(tab);
  tabRef.current = tab;

  const load = useCallback(async (rid: string, t: Tab) => {
    if (!rid) return;
    setError(null);
    try {
      if (t === "ongoing") {
        const [orderList, sessionList] = await Promise.all([
          listActiveOrders(rid),
          listSessions(rid, tabStatus(t)),
        ]);
        setOrders(orderList);
        setSessions(sessionList);
      } else {
        const sessionList = await listSessions(rid, tabStatus(t));
        setOrders([]);
        setSessions(sessionList);
      }
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const list = await listRestaurants();
        setRestaurants(list);
        const saved = getActiveRestaurantId();
        const rid =
          saved && list.some((r) => r.id === saved) ? saved : list[0]?.id || "";
        if (rid) {
          setRestaurantId(rid);
          setActiveRestaurantId(rid);
          await load(rid, tabRef.current);
        } else {
          setLoading(false);
        }
      } catch (err) {
        setError((err as ApiError).message);
        setLoading(false);
      }
    })();
  }, [load]);

  useEffect(() => {
    if (!restaurantId) return;
    const token = getToken();
    if (!token) return;

    webEvent.connect({ token, restaurantId });
    const offStarted = webEvent.on("session.started", () => {
      load(restaurantId, tabRef.current);
    });
    const offReceived = webEvent.on("order.received", () => {
      load(restaurantId, tabRef.current);
    });

    return () => {
      offStarted();
      offReceived();
      webEvent.disconnect();
    };
  }, [restaurantId, load]);

  const ordersBySession = useMemo(() => {
    const map = new Map<string, AdminOrder[]>();
    orders.forEach((order) => {
      if (!order.session_id) return;
      const list = map.get(order.session_id) || [];
      list.push(order);
      map.set(order.session_id, list);
    });
    return map;
  }, [orders]);

  const unassignedOrders = useMemo(() => {
    if (tab !== "ongoing") return [];
    const ids = new Set(sessions.map((s) => s.id));
    return newestFirst(
      orders.filter((o) => !o.session_id || !ids.has(o.session_id))
    );
  }, [orders, sessions, tab]);

  function sessionOrders(session: AdminSession): AdminOrder[] | null {
    if (tab === "ongoing") {
      const active = ordersBySession.get(session.id);
      return newestFirst(active?.length ? active : session.orders || []);
    }
    const list = session.orders ?? loadedOrders[session.id];
    return list ? newestFirst(list) : null;
  }

  async function switchTab(next: Tab) {
    if (next === tab) return;
    setTab(next);
    setLoadedOrders({});
    setSessions([]);
    setOrders([]);
    setLoading(true);
    await load(restaurantId, next);
  }

  async function onStatus(orderId: string, status: string) {
    setBusyId(orderId);
    try {
      await updateOrderStatus(orderId, status);
      await load(restaurantId, tab);
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setBusyId(null);
    }
  }

  async function onLoadOrders(sessionId: string) {
    setBusyId(sessionId);
    try {
      const data = await getSessionDetail(sessionId);
      setLoadedOrders((prev) => ({ ...prev, [sessionId]: data.orders || [] }));
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setBusyId(null);
    }
  }

  async function onCloseSession(sessionId: string) {
    setBusyId(sessionId);
    try {
      await closeSession(sessionId);
      await load(restaurantId, tab);
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setBusyId(null);
    }
  }

  function renderOrder(order: AdminOrder, editable: boolean) {
    return (
      <li key={order.id} className="rounded-xl border border-black/5 p-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-ink">
              Order {order.id.slice(0, 8)}…
            </div>
            {order.created_at && (
              <p className="text-xs text-ink-soft">{minutesAgo(order.created_at)}</p>
            )}
          </div>
          <span className="rounded-full bg-cream px-2.5 py-1 text-xs font-semibold capitalize text-ink">
            {order.status}
          </span>
        </div>
        <ul className="mt-2 space-y-1 text-sm text-ink">
          {(order.items || []).map((item, idx) => (
            <li key={`${order.id}-${idx}`}>{itemLabel(item)}</li>
          ))}
          {!order.items?.length && (
            <li className="text-ink-soft">No line items in payload</li>
          )}
        </ul>
        {order.notes && (
          <p className="mt-2 text-xs text-ink-soft">Notes: {order.notes}</p>
        )}
        {editable && (
          <div className="mt-3 flex flex-wrap gap-2">
            {ORDER_STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${
                  order.status === status
                    ? "bg-brand text-white"
                    : "bg-brand-soft text-brand"
                }`}
                disabled={busyId === order.id}
                onClick={() => onStatus(order.id, status)}
              >
                {status}
              </button>
            ))}
          </div>
        )}
      </li>
    );
  }

  const editable = tab === "ongoing";

  return (
    <AdminShell
      title="Live Orders"
      subtitle="Sessions and their orders, grouped by status."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <select
            className="input-field w-auto py-2"
            value={restaurantId}
            onChange={async (e) => {
              const rid = e.target.value;
              setRestaurantId(rid);
              setActiveRestaurantId(rid);
              setLoadedOrders({});
              setLoading(true);
              await load(rid, tab);
            }}
          >
            {restaurants.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => load(restaurantId, tab)}
          >
            Refresh
          </button>
        </div>
      }
    >
      {error && (
        <div className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="mb-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`rounded-full px-4 py-2 text-sm font-semibold ${
              tab === t.id ? "bg-brand text-white" : "bg-brand-soft text-brand"
            }`}
            onClick={() => switchTab(t.id)}
          >
            {t.label}
            {tab === t.id && !loading ? ` (${sessions.length})` : ""}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-ink-soft">Loading…</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {sessions.map((session) => {
            const list = sessionOrders(session);
            return (
              <article key={session.id} className="card-surface p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wide text-brand">
                      Table {session.table_number || "—"}
                    </div>
                    <h3 className="mt-1 font-semibold text-ink">
                      Session {session.id.slice(0, 8)}…
                    </h3>
                    <p className="text-xs capitalize text-ink-soft">
                      {session.status}
                      {session.created_at ? ` · ${minutesAgo(session.created_at)}` : ""}
                      {list ? ` · ${list.length} order${list.length === 1 ? "" : "s"}` : ""}
                    </p>
                  </div>
                  {session.total != null && (
                    <span className="text-sm font-semibold text-brand">
                      {Number(session.total).toFixed(2)}
                    </span>
                  )}
                </div>

                <div className="mt-4 border-t border-black/5 pt-3">
                  {list === null ? (
                    <button
                      type="button"
                      className="btn-secondary w-full py-2 text-xs"
                      disabled={busyId === session.id}
                      onClick={() => onLoadOrders(session.id)}
                    >
                      Load orders
                    </button>
                  ) : list.length ? (
                    <ul className="space-y-3">
                      {list.map((order) => renderOrder(order, editable))}
                    </ul>
                  ) : (
                    <p className="text-sm text-ink-soft">No orders yet.</p>
                  )}
                </div>

                {editable && (
                  <button
                    type="button"
                    className="btn-primary mt-4 w-full py-2 text-xs"
                    disabled={busyId === session.id}
                    onClick={() => onCloseSession(session.id)}
                  >
                    Close session
                  </button>
                )}
              </article>
            );
          })}

          {editable && unassignedOrders.length > 0 && (
            <article className="card-surface p-5">
              <div className="text-xs font-semibold uppercase tracking-wide text-brand">
                Unassigned
              </div>
              <p className="text-xs text-ink-soft">
                Active orders without a matching open session
              </p>
              <ul className="mt-4 space-y-3 border-t border-black/5 pt-3">
                {unassignedOrders.map((order) => renderOrder(order, true))}
              </ul>
            </article>
          )}

          {!sessions.length && !unassignedOrders.length && (
            <p className="text-sm text-ink-soft">
              No {TABS.find((t) => t.id === tab)?.label.toLowerCase()} sessions.
            </p>
          )}
        </div>
      )}
    </AdminShell>
  );
}

export async function getServerSideProps() {
  return { props: {} };
}
