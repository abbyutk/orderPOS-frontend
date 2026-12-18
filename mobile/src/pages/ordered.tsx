import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/router";
import { MobileShell } from "@/components/MobileShell";
import { ApiError } from "@/lib/api/client";
import { getSession } from "@/lib/api/customer";
import { webEvent } from "@/lib/api/web-event";
import { cacheSession, getLocalSession } from "@/lib/session/store";

export default function OrderedPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [session, setSession] = useState<ReturnType<typeof getLocalSession> extends infer T
    ? T extends { session?: infer S }
      ? S
      : never
    : never>();
  const [sessionId, setSessionId] = useState("");

  const refreshSession = useCallback(async (id: string) => {
    if (!id) return;
    try {
      const data = await getSession(id);
      cacheSession(data);
      setSession(data);
      setError(null);
    } catch (err) {
      setError((err as ApiError).message);
    }
  }, []);

  useEffect(() => {
    const local = getLocalSession();
    if (!local?.sessionId) {
      router.replace("/");
      return;
    }
    setSessionId(local.sessionId);
    (async () => {
      try {
        const data = await getSession(local.sessionId);
        cacheSession(data);
        setSession(data);
      } catch (err) {
        setError((err as ApiError).message);
        setSession(local.session);
      }
    })();
  }, [router]);

  useEffect(() => {
    if (!sessionId) return;
    webEvent.connect({ sessionId });
    const offUpdated = webEvent.on("order.updated", () => {
      refreshSession(sessionId);
    });
    return () => {
      offUpdated();
      webEvent.disconnect();
    };
  }, [sessionId, refreshSession]);

  if (!session && !error) {
    return (
      <MobileShell showNav={false}>
        <p className="p-6 text-ink-soft">Loading session…</p>
      </MobileShell>
    );
  }

  const last = session?.orders?.[session.orders.length - 1];

  return (
    <MobileShell showNav={false}>
      <div className="px-5 pb-10 pt-6">
        <div className="rounded-3xl bg-brand p-6 text-white">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">
            Order sent
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold">
            Kitchen notified
          </h1>
          <p className="mt-2 text-sm text-white/80">
            Round #{session?.orders?.length || 0} for table {session?.tableNumber}.
          </p>
        </div>

        {error && (
          <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        {last && (
          <div className="card-surface mt-5 p-4">
            <h2 className="font-semibold text-ink">This round</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {(last.items || []).map((l, idx) => (
                <li key={idx} className="flex justify-between">
                  <span>
                    {l.quantity ?? l.qty ?? 1}× {l.name || l.dish_name || l.dish_id}
                  </span>
                  {l.price != null && (
                    <span>
                      ₹
                      {(
                        Number(l.price) * Number(l.quantity ?? l.qty ?? 1)
                      ).toFixed(2)}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-4 rounded-2xl bg-brand-soft px-4 py-3 text-sm text-brand">
          Session total: ₹{Number(session?.total || 0).toFixed(2)}
          {session?.tax ? ` (tax ₹${Number(session.tax).toFixed(2)})` : ""}
        </div>

        <div className="mt-6 grid gap-3">
          <button
            type="button"
            className="btn-primary w-full"
            onClick={() => router.push("/order")}
          >
            Order another round
          </button>
          <button
            type="button"
            className="btn-secondary w-full"
            onClick={() => router.push("/pay")}
          >
            Pay the bill
          </button>
        </div>
      </div>
    </MobileShell>
  );
}

export async function getServerSideProps() {
  return { props: {} };
}
