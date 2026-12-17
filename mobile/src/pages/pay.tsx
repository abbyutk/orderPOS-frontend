import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { MobileShell } from "@/components/MobileShell";
import { ApiError } from "@/lib/api/client";
import { getSession, paySession } from "@/lib/api/customer";
import {
  cacheSession,
  getLocalSession,
  rememberPaidSession,
} from "@/lib/session/store";

export default function PayPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [session, setSession] = useState<ReturnType<typeof cacheSession>["session"]>();

  useEffect(() => {
    const local = getLocalSession();
    if (!local?.sessionId) {
      router.replace("/");
      return;
    }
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

  async function onPay() {
    const local = getLocalSession();
    if (!local?.sessionId) return;
    setPaying(true);
    setError(null);
    try {
      const paid = await paySession(local.sessionId);
      rememberPaidSession(paid);
      cacheSession(paid);
      router.push("/complete");
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setPaying(false);
    }
  }

  if (!session) {
    return (
      <MobileShell showNav={false}>
        <p className="p-6 text-ink-soft">Loading bill…</p>
      </MobileShell>
    );
  }

  return (
    <MobileShell showNav={false}>
      <div className="px-5 pb-10 pt-6">
        <button
          type="button"
          className="text-sm font-semibold text-brand"
          onClick={() => router.push("/ordered")}
        >
          ← Back
        </button>
        <h1 className="mt-4 font-display text-3xl font-semibold text-ink">
          Pay the bill
        </h1>
        <p className="mt-1 text-sm text-ink-soft">
          Paying closes this guest session for table {session.tableNumber}.
        </p>

        <div className="card-surface mt-5 space-y-3 p-5">
          {(session.orders || []).map((order, idx) => (
            <div key={order.id || idx} className="border-b border-black/5 pb-3 last:border-0">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-brand">
                Round {idx + 1}
              </div>
              {(order.items || []).map((l, i) => (
                <div key={i} className="flex justify-between text-sm">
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
                </div>
              ))}
            </div>
          ))}
          <div className="flex justify-between text-sm text-ink-soft">
            <span>Subtotal</span>
            <span>₹{Number(session.subtotal || 0).toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-sm text-ink-soft">
            <span>Tax</span>
            <span>₹{Number(session.tax || 0).toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-lg font-semibold text-ink">
            <span>Total</span>
            <span>₹{Number(session.total || 0).toFixed(2)}</span>
          </div>
        </div>

        {error && (
          <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <button
          type="button"
          className="btn-primary mt-6 w-full"
          disabled={paying}
          onClick={onPay}
        >
          {paying ? "Processing…" : "Pay & close session"}
        </button>
      </div>
    </MobileShell>
  );
}

export async function getServerSideProps() {
  return { props: {} };
}
