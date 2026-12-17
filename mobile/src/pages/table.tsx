import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { MobileShell } from "@/components/MobileShell";
import { ApiError } from "@/lib/api/client";
import { getMenu, startSession } from "@/lib/api/customer";
import {
  cacheMenu,
  getLocalSession,
  upsertLocalSession,
} from "@/lib/session/store";
import { resolveMediaUrl } from "@/lib/media";
import { useCartStore } from "@/lib/store";

export default function TablePage() {
  const router = useRouter();
  const qrToken = String(router.query.qr_token || "");
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [menu, setMenu] = useState<ReturnType<typeof cacheMenu>["menu"]>();
  const clearCart = useCartStore((s) => s.clear);

  useEffect(() => {
    if (!router.isReady) return;
    if (!qrToken) {
      router.replace("/");
      return;
    }
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getMenu(qrToken);
        const local = cacheMenu(qrToken, data);
        setMenu(local.menu);
      } catch (err) {
        setError((err as ApiError).message);
      } finally {
        setLoading(false);
      }
    })();
  }, [router, qrToken]);

  async function onStartOrdering() {
    if (!qrToken) return;
    setStarting(true);
    setError(null);
    try {
      clearCart();
      const session = await startSession(qrToken);
      upsertLocalSession({
        qrToken,
        sessionId: session.id,
        session,
        menu,
      });
      router.push("/order");
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setStarting(false);
    }
  }

  const existing = getLocalSession();
  const canContinue =
    existing?.qrToken === qrToken && !!existing.sessionId;

  return (
    <MobileShell showNav={false}>
      <div className="px-5 pb-10 pt-6">
        <button
          type="button"
          className="text-sm font-semibold text-brand"
          onClick={() => router.push("/")}
        >
          ← Back
        </button>

        {loading && <p className="mt-8 text-ink-soft">Loading menu…</p>}
        {error && (
          <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        {menu && (
          <>
            <div className="mt-5 overflow-hidden rounded-3xl bg-gradient-to-br from-brand to-brand-dark p-6 text-white">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">
                Table {menu.tableNumber}
              </p>
              <h1 className="mt-2 font-display text-3xl font-semibold">
                {menu.restaurantName}
              </h1>
              <p className="mt-2 text-sm text-white/80">
                {menu.restaurant?.street_address_1 || ""}
                {menu.restaurant?.city ? `, ${menu.restaurant.city}` : ""}
              </p>
            </div>

            <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
              {menu.categories.map((c) => (
                <span
                  key={c.id}
                  className="whitespace-nowrap rounded-full bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand"
                >
                  {c.name}
                </span>
              ))}
            </div>

            <div className="mt-4 space-y-3">
              {menu.dishes.map((dish) => (
                <article key={dish.id} className="card-surface flex gap-3 p-3">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-brand-soft">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolveMediaUrl(
                        dish.image_url,
                        "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200"
                      )}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-ink">{dish.name}</h3>
                      <span className="text-sm font-semibold text-brand">
                        ₹{Number(dish.price).toFixed(0)}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-ink-soft">
                      {dish.description}
                    </p>
                  </div>
                </article>
              ))}
              {!menu.dishes.length && (
                <p className="text-sm text-ink-soft">No dishes on this menu yet.</p>
              )}
            </div>

            <button
              type="button"
              className="btn-primary mt-8 w-full"
              disabled={starting}
              onClick={onStartOrdering}
            >
              {starting
                ? "Starting session…"
                : canContinue
                  ? "Start / continue ordering"
                  : "Start ordering"}
            </button>
            <p className="mt-2 text-center text-xs text-ink-soft">
              Opens a guest table session via /outlet/session/start
            </p>
          </>
        )}
      </div>
    </MobileShell>
  );
}

export async function getServerSideProps() {
  return { props: {} };
}
