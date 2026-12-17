import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";
import { ApiError } from "@/lib/api/client";
import {
  addCategory,
  addDish,
  listCategories,
  listDishes,
  listRestaurants,
  updateDish,
} from "@/lib/api/restro";
import {
  getActiveRestaurantId,
  setActiveRestaurantId,
} from "@/lib/auth-storage";
import { resolveMediaUrl } from "@/lib/media";
import type { Category, Dish, Restaurant } from "@/lib/types";

const emptyForm = {
  name: "",
  category_id: "",
  new_category: "",
  price: "",
  description: "",
  dietary_tags: "Veg",
  is_available: true,
};

export default function MenuPage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [restaurantId, setRestaurantId] = useState<string>("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [filter, setFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"add" | "edit">("add");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [existingImageUrl, setExistingImageUrl] = useState<string>("");
  const [dishImage, setDishImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState(emptyForm);

  const load = useCallback(async (rid: string) => {
    setLoading(true);
    setError(null);
    try {
      const [cats, dishList] = await Promise.all([
        listCategories(rid),
        listDishes(rid),
      ]);
      setCategories(cats);
      setDishes(dishList);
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
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const filtered = useMemo(() => {
    if (filter === "all") return dishes;
    return dishes.filter((d) => d.category_id === filter);
  }, [dishes, filter]);

  function resetForm() {
    setMode("add");
    setEditingId(null);
    setExistingImageUrl("");
    setDishImage(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl("");
    setForm(emptyForm);
    if (fileRef.current) fileRef.current.value = "";
  }

  function onPickImage(file: File | null) {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setDishImage(file);
    setPreviewUrl(file ? URL.createObjectURL(file) : "");
  }

  function startEdit(dish: Dish) {
    setMode("edit");
    setEditingId(dish.id);
    setExistingImageUrl(dish.image_url || "");
    setDishImage(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl("");
    if (fileRef.current) fileRef.current.value = "";
    setForm({
      name: dish.name,
      category_id: dish.category_id || "",
      new_category: "",
      price: String(dish.price),
      description: dish.description || "",
      dietary_tags: (dish.dietary_tags || []).join(","),
      is_available: dish.is_available,
    });
  }

  async function resolveCategoryId(): Promise<string> {
    let categoryId = form.category_id;
    if (form.new_category.trim()) {
      await addCategory({
        restaurant_id: restaurantId,
        name: form.new_category.trim(),
        sort_order: String(categories.length + 1),
      });
      const cats = await listCategories(restaurantId);
      setCategories(cats);
      categoryId =
        cats.find((c) => c.name === form.new_category.trim())?.id || "";
    }
    return categoryId;
  }

  async function onSubmitDish(e: FormEvent) {
    e.preventDefault();
    if (!restaurantId) return;
    setSaving(true);
    setError(null);
    try {
      const categoryId = await resolveCategoryId();
      const payload = {
        restaurant_id: restaurantId,
        category_id: categoryId || undefined,
        name: form.name,
        description: form.description,
        price: form.price,
        dietary_tags: form.dietary_tags,
        is_available: form.is_available ? "true" : "false",
        dish_image: dishImage,
      };
      if (mode === "edit" && editingId) {
        await updateDish({ ...payload, id: editingId });
      } else {
        await addDish(payload);
      }
      resetForm();
      await load(restaurantId);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr.errorList?.join(" ") || apiErr.message);
    } finally {
      setSaving(false);
    }
  }

  async function onToggleAvailability(dish: Dish) {
    if (!restaurantId) return;
    const next = !(dish.is_available);
    setTogglingId(dish.id);
    setError(null);
    try {
      await updateDish({
        id: dish.id,
        restaurant_id: restaurantId,
        category_id: dish.category_id || undefined,
        name: dish.name,
        description: dish.description || "",
        price: String(dish.price),
        dietary_tags: (dish.dietary_tags || []).join(","),
        is_available: next ? "true" : "false",
      });
      await load(restaurantId);
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setTogglingId(null);
    }
  }

  const imagePreview = previewUrl || resolveMediaUrl(existingImageUrl, "");

  return (
    <AdminShell
      title="Menu & Dish Catalog"
      subtitle="Changes sync immediately to every scanned table QR menu."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <select
            className="input-field w-auto py-2"
            value={restaurantId}
            onChange={async (e) => {
              const rid = e.target.value;
              setRestaurantId(rid);
              setActiveRestaurantId(rid);
              resetForm();
              await load(rid);
            }}
          >
            {restaurants.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          <Link href="/onboarding" className="btn-secondary">
            Onboarding
          </Link>
        </div>
      }
    >
      {!restaurants.length && !loading ? (
        <div className="card-surface p-8 text-center">
          <p className="text-ink-soft">No restaurants yet.</p>
          <Link href="/onboarding" className="btn-primary mt-4 inline-flex">
            Start onboarding
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.4fr_0.9fr]">
          <section>
            <div className="mb-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setFilter("all")}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                  filter === "all" ? "bg-brand text-white" : "bg-brand-soft text-brand"
                }`}
              >
                All Dishes ({dishes.length})
              </button>
              {categories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setFilter(c.id)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                    filter === c.id ? "bg-brand text-white" : "bg-brand-soft text-brand"
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>

            {error && (
              <div className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            )}

            {loading ? (
              <p className="text-ink-soft">Loading menu…</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {filtered.map((dish) => (
                  <article key={dish.id} className="card-surface overflow-hidden">
                    <div className="aspect-[16/10] bg-brand-soft">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={resolveMediaUrl(dish.image_url)}
                        alt={dish.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold text-ink">{dish.name}</h3>
                        <span className="text-sm font-semibold text-brand">
                          ₹{Number(dish.price).toFixed(2)}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-sm text-ink-soft">
                        {dish.description}
                      </p>
                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-black/5 pt-3">
                        <label className="flex items-center gap-2 text-xs font-medium text-ink-soft">
                          <input
                            type="checkbox"
                            checked={dish.is_available}
                            disabled={togglingId === dish.id}
                            onChange={() => onToggleAvailability(dish)}
                          />
                          In Stock
                        </label>
                        <button
                          type="button"
                          className="text-xs font-semibold text-brand hover:underline"
                          onClick={() => startEdit(dish)}
                        >
                          Edit Dish
                        </button>
                      </div>
                      <p className="mt-2 text-xs text-brand">
                        {(dish.dietary_tags || []).join(" · ")}
                      </p>
                    </div>
                  </article>
                ))}
                {!filtered.length && (
                  <p className="text-sm text-ink-soft">No dishes in this filter.</p>
                )}
              </div>
            )}
          </section>

          <aside className="card-surface h-fit p-6">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-semibold text-ink">
                  {mode === "edit" ? "Edit Dish" : "Add New Dish"}
                </h2>
                <p className="mt-1 font-mono text-[11px] text-brand">
                  {mode === "edit"
                    ? "POST /restro/dish/update"
                    : "POST /restro/dish/add"}
                </p>
              </div>
              {mode === "edit" && (
                <button
                  type="button"
                  className="btn-secondary py-1.5 text-xs"
                  onClick={resetForm}
                >
                  Cancel
                </button>
              )}
            </div>
            <form className="mt-4 space-y-3" onSubmit={onSubmitDish}>
              <div>
                <label className="label-field">Dish name</label>
                <input
                  className="input-field"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  required
                />
              </div>
              <div>
                <label className="label-field">Existing category</label>
                <select
                  className="input-field"
                  value={form.category_id}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, category_id: e.target.value }))
                  }
                >
                  <option value="">None</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label-field">Or create category</label>
                <input
                  className="input-field"
                  value={form.new_category}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, new_category: e.target.value }))
                  }
                  placeholder="e.g. Starters"
                />
              </div>
              <div>
                <label className="label-field">Price</label>
                <input
                  className="input-field"
                  value={form.price}
                  onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                  required
                />
              </div>
              <div>
                <label className="label-field">Description</label>
                <textarea
                  className="input-field min-h-[88px]"
                  value={form.description}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, description: e.target.value }))
                  }
                  required
                />
              </div>
              <div>
                <label className="label-field">Dietary tags</label>
                <input
                  className="input-field"
                  value={form.dietary_tags}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, dietary_tags: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="label-field">Dish image</label>
                <input
                  ref={fileRef}
                  className="input-field py-2 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-soft file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-brand"
                  type="file"
                  accept="image/*"
                  onChange={(e) => onPickImage(e.target.files?.[0] || null)}
                />
                {imagePreview && (
                  <div className="mt-2 overflow-hidden rounded-xl border border-black/5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imagePreview}
                      alt="Dish preview"
                      className="h-32 w-full object-cover"
                    />
                  </div>
                )}
                {mode === "edit" && !dishImage && existingImageUrl && (
                  <p className="mt-1 text-[11px] text-ink-soft">
                    Leave empty to keep the current image.
                  </p>
                )}
              </div>
              {mode === "edit" && (
                <label className="flex items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={form.is_available}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, is_available: e.target.checked }))
                    }
                  />
                  Available / in stock
                </label>
              )}
              <button type="submit" className="btn-primary w-full" disabled={saving}>
                {saving
                  ? "Saving…"
                  : mode === "edit"
                    ? "Update Dish"
                    : "Save & Publish Dish"}
              </button>
            </form>
          </aside>
        </div>
      )}
    </AdminShell>
  );
}

export async function getServerSideProps() {
  return { props: {} };
}
