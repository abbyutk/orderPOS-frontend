import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { MobileShell } from "@/components/MobileShell";
import { getSession } from "@/lib/api/customer";
import { webEvent } from "@/lib/api/web-event";
import {
  cacheSession,
  getLocalSession,
  getPastSessions,
} from "@/lib/session/store";

export default function PastOrdersPage() {
  const [past, setPast] = useState<ReturnType<typeof getPastSessions>>([]);
  const [current, setCurrent] = useState<ReturnType<typeof getLocalSession>>(null);

  const refreshOpenSession = useCallback(async () => {
    const local = getLocalSession();
    if (!local?.sessionId || local.session?.status === "paid") {
      setCurrent(local);
      return;
    }
    try {
      const data = await getSession(local.sessionId);
      setCurrent(cacheSession(data));
    } catch {
      setCurrent(local);
    }
  }, []);

  useEffect(() => {
    setPast(getPastSessions());
    setCurrent(getLocalSession());
  }, []);

  useEffect(() => {
    const sessionId = current?.sessionId;
    if (!sessionId || current?.session?.status === "paid") return;

    webEvent.connect({ sessionId });
    const offUpdated = webEvent.on("order.updated", () => {
      refreshOpenSession();
    });
    return () => {
      offUpdated();
      webEvent.disconnect();
    };
  }, [current?.sessionId, current?.session?.status, refreshOpenSession]);

  return (
    <MobileShell>
      <div className="px-5 pb-8 pt-6">
        <h1 className="font-display text-3xl font-semibold text-ink">Orders</h1>
        <p className="mt-1 text-sm text-ink-soft">
          Session history on this device. Dine-in never requires login.
        </p>

        {current?.sessionId && current.session?.status !== "paid" && (
          <div className="card-surface mt-5 border-brand/20 p-4">
            <div className="text-xs font-semibold uppercase tracking-wide text-brand">
              Open session
            </div>
            <div className="mt-1 font-semibold text-ink">
              {current.menu?.restaurantName || "Restaurant"} · Table{" "}
              {current.session?.tableNumber || current.menu?.tableNumber}
            </div>
            <div className="mt-1 text-sm text-ink-soft">
              {(current.session?.orders || []).length} rounds · ₹
              {Number(current.session?.total || 0).toFixed(2)}
            </div>
            <Link href="/ordered" className="btn-secondary mt-3 inline-flex">
              View session
            </Link>
          </div>
        )}

        <div className="mt-6 space-y-3">
          {past.map((s) => (
            <article key={s.id} className="card-surface p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-ink">
                    {s.restaurantName || "Restaurant"}
                  </h3>
                  <p className="text-xs text-ink-soft">
                    Table {s.tableNumber}
                    {s.created_at
                      ? ` · ${new Date(s.created_at).toLocaleDateString()}`
                      : ""}
                  </p>
                </div>
                <span className="text-sm font-semibold text-brand">
                  ₹{Number(s.total || 0).toFixed(2)}
                </span>
              </div>
              <p className="mt-2 text-xs capitalize text-ink-soft">
                {s.status} · {(s.orders || []).length} order
                {(s.orders || []).length === 1 ? "" : "s"}
              </p>
            </article>
          ))}
          {!past.length && (
            <p className="text-sm text-ink-soft">No past paid sessions yet.</p>
          )}
        </div>
      </div>
    </MobileShell>
  );
}

export async function getServerSideProps() {
  return { props: {} };
}
