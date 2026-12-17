import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartLine, Dish } from "@/lib/types";

type CartState = {
  lines: CartLine[];
  addDish: (dish: Dish) => void;
  removeDish: (dishId: string) => void;
  setQty: (dishId: string, qty: number) => void;
  clear: () => void;
  count: () => number;
  subtotal: () => number;
};

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      addDish: (dish) => {
        const existing = get().lines.find((l) => l.dishId === dish.id);
        if (existing) {
          set({
            lines: get().lines.map((l) =>
              l.dishId === dish.id ? { ...l, qty: l.qty + 1 } : l
            ),
          });
          return;
        }
        set({
          lines: [
            ...get().lines,
            {
              dishId: dish.id,
              name: dish.name,
              price: Number(dish.price),
              qty: 1,
              image_url: dish.image_url,
            },
          ],
        });
      },
      removeDish: (dishId) =>
        set({ lines: get().lines.filter((l) => l.dishId !== dishId) }),
      setQty: (dishId, qty) => {
        if (qty <= 0) {
          get().removeDish(dishId);
          return;
        }
        set({
          lines: get().lines.map((l) =>
            l.dishId === dishId ? { ...l, qty } : l
          ),
        });
      },
      clear: () => set({ lines: [] }),
      count: () => get().lines.reduce((n, l) => n + l.qty, 0),
      subtotal: () =>
        get().lines.reduce((sum, l) => sum + l.price * l.qty, 0),
    }),
    { name: "ifp_cart" }
  )
);
