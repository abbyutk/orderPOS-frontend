import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/router";
import { MobileShell } from "@/components/MobileShell";
import { ApiError } from "@/lib/api/client";
import { addOrder, getSession } from "@/lib/api/customer";
import { cacheSession, getLocalSession } from "@/lib/session/store";
import { useCartStore } from "@/lib/store";

export default function ReviewOrderPage() {
  const router = useRouter();
  const lines = useCartStore((s) => s.lines);
  const clear = useCartStore((s) => s.clear);
  const subtotal = useCartStore((s) => s.subtotal());
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const local = getLocalSession();
    if (!local?.sessionId) router.replace("/");
  }, [router]);

  async function confirmOrder(e: FormEvent) {
    e.preventDefault();
    const local = getLocalSession();
    if (!local?.sessionId) return;
    setSubmitting(true);
    setError(null);
    try {
      await addOrder(
        local.sessionId,
        lines.map((l) => ({ dish_id: l.dishId, quantity: l.qty })),
        notes.trim() || undefined
      );
      const session = await getSession(local.sessionId);
      cacheSession(session);
      clear();
      router.push("/ordered");
    } catch (err) {
      setError((err as ApiError).message || "Could not place order");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <MobileShell showNav={false}>
      <form className="px-5 pb-10 pt-6" onSubmit={confirmOrder}>
        <button
          type="button"
          className="text-sm font-semibold text-brand"
          onClick={() => router.push("/order")}
        >
          ← Edit cart
        </button>
        <h1 className="mt-4 font-display text-3xl font-semibold text-ink">
          Review order
        </h1>
        <p className="mt-1 text-sm text-ink-soft">
          Confirm this round. You can order again in the same session.
        </p>

        <div className="card-surface mt-5 divide-y divide-black/5">
          {lines.map((line) => (
            <div
              key={line.dishId}
              className="flex items-center justify-between px-4 py-3"
            >
              <div className="font-semibold text-ink">
                {line.qty}× {line.name}
              </div>
              <div className="font-semibold text-brand">
                ₹{(line.price * line.qty).toFixed(2)}
              </div>
            </div>
          ))}
          {!lines.length && (
            <p className="p-4 text-sm text-ink-soft">Cart is empty.</p>
          )}
        </div>

        <div className="mt-4">
          <label className="mb-1.5 block text-sm font-medium text-ink">
            Notes (optional)
          </label>
          <input
            className="input-field"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. less spicy"
          />
        </div>

        <div className="mt-4 flex items-center justify-between px-1">
          <span className="text-ink-soft">Subtotal</span>
          <span className="font-semibold text-ink">₹{subtotal.toFixed(2)}</span>
        </div>

        {error && (
          <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="btn-primary mt-6 w-full"
          disabled={!lines.length || submitting}
        >
          {submitting ? "Placing order…" : "Place order"}
        </button>
      </form>
    </MobileShell>
  );
}

export async function getServerSideProps() {
  return { props: {} };
}
