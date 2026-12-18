import { useCallback, useEffect, useState } from "react";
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

export default function OrdersPage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [restaurantId, setRestaurantId] = useState("");
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [sessions, setSessions] = useState<AdminSession[]>([]);
  const [detail, setDetail] = useState<AdminSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async (rid: string) => {
    if (!rid) return;
    setError(null);
    try {
      const [orderList, sessionList] = await Promise.all([
        listActiveOrders(rid),
        listSessions(rid, "open"),
      ]);
      setOrders(orderList);
      setSessions(sessionList);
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
          await load(rid);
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
      load(restaurantId);
    });
    const offReceived = webEvent.on("order.received", () => {
      load(restaurantId);
    });

    return () => {
      offStarted();
      offReceived();
      webEvent.disconnect();
    };
  }, [restaurantId, load]);

  async function onStatus(orderId: string, status: string) {
    setBusyId(orderId);
    try {
      await updateOrderStatus(orderId, status);
      await load(restaurantId);
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setBusyId(null);
    }
  }

  async function onOpenDetail(sessionId: string) {
    setBusyId(sessionId);
    try {
      const data = await getSessionDetail(sessionId);
      setDetail(data);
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
      setDetail(null);
      await load(restaurantId);
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <AdminShell
      title="Live Orders"
      subtitle="Kitchen board from open sessions and active orders."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <select
            className="input-field w-auto py-2"
            value={restaurantId}
            onChange={async (e) => {
              const rid = e.target.value;
              setRestaurantId(rid);
              setActiveRestaurantId(rid);
              setLoading(true);
              await load(rid);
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
            onClick={() => load(restaurantId)}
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

      <section className="mb-8">
        <h2 className="mb-3 font-display text-xl font-semibold text-ink">
          Open sessions
        </h2>
        {loading ? (
          <p className="text-sm text-ink-soft">Loading…</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {sessions.map((session) => (
              <article key={session.id} className="card-surface p-4">
                <div className="text-xs font-semibold uppercase tracking-wide text-brand">
                  Table {session.table_number || "—"}
                </div>
                <h3 className="mt-1 truncate font-semibold text-ink">
                  {session.id}
                </h3>
                <p className="text-xs capitalize text-ink-soft">
                  {session.status}
                  {session.created_at ? ` · ${minutesAgo(session.created_at)}` : ""}
                </p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    className="btn-secondary flex-1 py-2 text-xs"
                    disabled={busyId === session.id}
                    onClick={() => onOpenDetail(session.id)}
                  >
                    Detail
                  </button>
                  <button
                    type="button"
                    className="btn-primary flex-1 py-2 text-xs"
                    disabled={busyId === session.id}
                    onClick={() => onCloseSession(session.id)}
                  >
                    Close
                  </button>
                </div>
              </article>
            ))}
            {!sessions.length && (
              <p className="text-sm text-ink-soft">No open sessions.</p>
            )}
          </div>
        )}
      </section>

      {detail && (
        <section className="card-surface mb-8 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-ink">
                Session detail
              </h2>
              <p className="font-mono text-xs text-ink-soft">{detail.id}</p>
            </div>
            <button
              type="button"
              className="btn-secondary py-2 text-xs"
              onClick={() => setDetail(null)}
            >
              Dismiss
            </button>
          </div>
          <pre className="mt-3 max-h-64 overflow-auto rounded-xl bg-cream p-3 text-[11px] text-ink">
            {JSON.stringify(detail, null, 2)}
          </pre>
        </section>
      )}

      <section>
        <h2 className="mb-3 font-display text-xl font-semibold text-ink">
          Active orders
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {orders.map((order) => (
            <article key={order.id} className="card-surface p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-brand">
                    Table {order.table_number || "—"}
                  </div>
                  <h3 className="mt-1 font-semibold text-ink">
                    Order {order.id.slice(0, 8)}…
                  </h3>
                  <p className="text-xs text-ink-soft">
                    {order.session_id
                      ? `Session ${order.session_id.slice(0, 8)}…`
                      : ""}
                    {order.created_at ? ` · ${minutesAgo(order.created_at)}` : ""}
                  </p>
                </div>
                <span className="rounded-full bg-cream px-2.5 py-1 text-xs font-semibold capitalize text-ink">
                  {order.status}
                </span>
              </div>
              <ul className="mt-4 space-y-1 border-t border-black/5 pt-3 text-sm text-ink">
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
            </article>
          ))}
          {!loading && !orders.length && (
            <p className="text-sm text-ink-soft">No active orders right now.</p>
          )}
        </div>
      </section>
    </AdminShell>
  );
}

export async function getServerSideProps() {
  return { props: {} };
}
