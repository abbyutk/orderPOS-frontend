import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import { MobileShell } from "@/components/MobileShell";
import { getMenu, type CustomerMenuDish } from "@/lib/api/customer";
import { ApiError } from "@/lib/api/client";
import { cacheMenu, getLocalSession } from "@/lib/session/store";
import { resolveMediaUrl } from "@/lib/media";
import { useCartStore } from "@/lib/store";

export default function BuildOrderPage() {
  const router = useRouter();
  const [dishes, setDishes] = useState<CustomerMenuDish[]>([]);
  const [error, setError] = useState<string | null>(null);
  const lines = useCartStore((s) => s.lines);
  const addDish = useCartStore((s) => s.addDish);
  const setQty = useCartStore((s) => s.setQty);
  const count = useCartStore((s) => s.count());
  const subtotal = useCartStore((s) => s.subtotal());

  useEffect(() => {
    const local = getLocalSession();
    if (!local?.sessionId || !local.qrToken) {
      router.replace("/");
      return;
    }
    if (local.menu?.dishes?.length) {
      setDishes(local.menu.dishes.filter((d) => d.is_available !== false));
      return;
    }
    (async () => {
      try {
        const menu = await getMenu(local.qrToken);
        cacheMenu(local.qrToken, menu);
        setDishes(menu.dishes.filter((d) => d.is_available !== false));
      } catch (err) {
        setError((err as ApiError).message);
      }
    })();
  }, [router]);

  const byId = useMemo(() => {
    const map: Record<string, number> = {};
    lines.forEach((l) => {
      map[l.dishId] = l.qty;
    });
    return map;
  }, [lines]);

  return (
    <MobileShell showNav={false}>
      <div className="px-5 pb-28 pt-6">
        <button
          type="button"
          className="text-sm font-semibold text-brand"
          onClick={() => router.back()}
        >
          ← Back
        </button>
        <h1 className="mt-4 font-display text-3xl font-semibold text-ink">
          Build your order
        </h1>
        <p className="mt-1 text-sm text-ink-soft">
          Cart stays local until you confirm on the next screen.
        </p>

        {error && (
          <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="mt-5 space-y-3">
          {dishes.map((dish) => {
            const qty = byId[dish.id] || 0;
            return (
              <article key={dish.id} className="card-surface p-4">
                <div className="flex gap-3">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-brand-soft">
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
                    <div className="flex justify-between gap-2">
                      <h3 className="font-semibold text-ink">{dish.name}</h3>
                      <span className="text-sm font-semibold text-brand">
                        ₹{Number(dish.price).toFixed(0)}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-ink-soft">
                      {dish.description}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-end gap-3">
                  {qty === 0 ? (
                    <button
                      type="button"
                      className="rounded-full bg-brand px-4 py-1.5 text-xs font-semibold text-white"
                      onClick={() =>
                        addDish({
                          id: dish.id,
                          restaurant_id: "",
                          category_id: dish.category_id || "",
                          name: dish.name,
                          description: dish.description || "",
                          price: Number(dish.price),
                          image_url: dish.image_url || "",
                          dietary_tags: dish.dietary_tags || [],
                          is_available: true,
                        })
                      }
                    >
                      Add
                    </button>
                  ) : (
                    <div className="flex items-center gap-3 rounded-full bg-brand-soft px-2 py-1">
                      <button
                        type="button"
                        className="h-7 w-7 rounded-full bg-white text-brand"
                        onClick={() => setQty(dish.id, qty - 1)}
                      >
                        −
                      </button>
                      <span className="min-w-[1.25rem] text-center text-sm font-semibold">
                        {qty}
                      </span>
                      <button
                        type="button"
                        className="h-7 w-7 rounded-full bg-brand text-white"
                        onClick={() => setQty(dish.id, qty + 1)}
                      >
                        +
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-black/5 bg-white/95 p-4 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center gap-3">
          <div className="flex-1">
            <div className="text-xs text-ink-soft">{count} items</div>
            <div className="font-semibold text-ink">₹{subtotal.toFixed(2)}</div>
          </div>
          <button
            type="button"
            className="btn-primary"
            disabled={!count}
            onClick={() => router.push("/review")}
          >
            Proceed to order
          </button>
        </div>
      </div>
    </MobileShell>
  );
}

export async function getServerSideProps() {
  return { props: {} };
}
