import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import { BrandMark } from "@/components/BrandMark";
import { ApiError } from "@/lib/api/client";
import { addCategory, addDish, addRestaurant, addTable, listRestaurants } from "@/lib/api/restro";
import {
  getActiveRestaurantId,
  getToken,
  setActiveRestaurantId,
} from "@/lib/auth-storage";

const steps = [
  { id: 1, title: "Profile & Tax", subtitle: "Location & currency" },
  { id: 2, title: "Tables & QRs", subtitle: "Generate scan codes" },
  { id: 3, title: "First Dish", subtitle: "Publish live menu" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [restaurantId, setRestaurantId] = useState<string | null>(null);

  const [profile, setProfile] = useState({
    name: "imagineFoodPOS Demo Kitchen",
    phone: "8757201215",
    phone_country_code: "91",
    street_address_1: "12 Food Street",
    street_address_2: "",
    city: "Mumbai",
    province: "Maharashtra",
    country_code: "IN",
    zip_code: "400001",
    landmark: "Near Metro",
    sales_tax_percentage: "7.0",
  });

  const [tableNumber, setTableNumber] = useState("T1");
  const [dish, setDish] = useState({
    name: "House Special Thali",
    description: "Chef's daily plate with seasonal sides",
    price: "299",
    category: "Mains",
  });
  const [dishImage, setDishImage] = useState<File | null>(null);
  const [dishPreview, setDishPreview] = useState("");

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }
    const existing = getActiveRestaurantId();
    if (existing) setRestaurantId(existing);
  }, [router]);

  const progressLabel = useMemo(() => `Step ${step} of 3`, [step]);

  async function submitProfile(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await addRestaurant(profile);
      const list = await listRestaurants();
      const created =
        list.find((r) => r.name === profile.name) || list[0];
      if (!created) throw new ApiError("Restaurant created but not found in list");
      setActiveRestaurantId(created.id);
      setRestaurantId(created.id);
      setStep(2);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr.errorList?.join(" ") || apiErr.message);
    } finally {
      setLoading(false);
    }
  }

  async function submitTable(e: FormEvent) {
    e.preventDefault();
    if (!restaurantId) {
      setError("Create restaurant profile first");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const created = await addTable({
        restaurant_id: restaurantId,
        table_number: tableNumber,
        is_active: "true",
      });
      if (created?.qr_token) {
        const stored = JSON.parse(localStorage.getItem("ifp_tables") || "[]");
        const next = stored.filter(
          (t: { id?: string }) => t.id !== created.id
        );
        next.push(created);
        localStorage.setItem("ifp_tables", JSON.stringify(next));
      }
      setStep(3);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr.errorList?.join(" ") || apiErr.message);
    } finally {
      setLoading(false);
    }
  }

  async function submitDish(e: FormEvent) {
    e.preventDefault();
    if (!restaurantId) {
      setError("Create restaurant profile first");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await addCategory({
        restaurant_id: restaurantId,
        name: dish.category,
        sort_order: "1",
      });
      await addDish({
        restaurant_id: restaurantId,
        name: dish.name,
        description: dish.description,
        price: dish.price,
        dietary_tags: "Veg",
        is_available: "true",
        dish_image: dishImage,
      });
      router.push("/menu");
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr.errorList?.join(" ") || apiErr.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-cream">
      <div className="mx-auto max-w-4xl px-6 py-6">
        <div className="mb-8 flex items-center justify-between gap-4">
          <BrandMark subtitle="New Restaurant Onboarding" />
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand">
              {progressLabel}
            </span>
            <button type="button" className="btn-secondary" onClick={() => router.push("/menu")}>
              Save & Exit
            </button>
          </div>
        </div>

        <div className="mb-8 grid gap-3 md:grid-cols-3">
          {steps.map((s) => (
            <div
              key={s.id}
              className={`rounded-2xl border px-4 py-3 ${
                step === s.id
                  ? "border-brand bg-white shadow-card"
                  : "border-transparent bg-white/50"
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${
                    step === s.id ? "bg-brand text-white" : "bg-brand-soft text-brand"
                  }`}
                >
                  {s.id}
                </span>
                <div>
                  <div className="text-sm font-semibold text-ink">{s.title}</div>
                  <div className="text-xs text-ink-soft">{s.subtitle}</div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="card-surface p-8">
          {error && (
            <div className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}

          {step === 1 && (
            <form className="space-y-4" onSubmit={submitProfile}>
              <h1 className="font-display text-2xl font-semibold text-ink">
                Set up your restaurant profile
              </h1>
              <p className="text-sm text-ink-soft">
                Confirm your location, contact details, and sales tax rate before
                generating table QR codes.
              </p>
              <div className="grid gap-4 md:grid-cols-2">
                {(
                  [
                    ["name", "Restaurant name"],
                    ["phone", "Support phone"],
                    ["street_address_1", "Street address 1"],
                    ["street_address_2", "Street address 2 (optional)"],
                    ["city", "City"],
                    ["province", "Province / State"],
                    ["country_code", "Country code"],
                    ["zip_code", "Zip / Postal code"],
                    ["landmark", "Landmark"],
                    ["sales_tax_percentage", "Sales tax (%)"],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key} className={key.startsWith("street") ? "md:col-span-2" : ""}>
                    <label className="label-field">{label}</label>
                    <input
                      className="input-field"
                      value={profile[key]}
                      onChange={(e) =>
                        setProfile((p) => ({ ...p, [key]: e.target.value }))
                      }
                      required={key !== "street_address_2" && key !== "landmark"}
                    />
                  </div>
                ))}
              </div>
              <div className="flex justify-end pt-2">
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? "Saving…" : "Continue to Tables"}
                </button>
              </div>
            </form>
          )}

          {step === 2 && (
            <form className="space-y-4" onSubmit={submitTable}>
              <h1 className="font-display text-2xl font-semibold text-ink">
                Add your first table QR
              </h1>
              <p className="text-sm text-ink-soft">
                Guests scan this code to open a dine-in session — no login required.
              </p>
              <div>
                <label className="label-field">Table number</label>
                <input
                  className="input-field"
                  value={tableNumber}
                  onChange={(e) => setTableNumber(e.target.value)}
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" className="btn-secondary" onClick={() => setStep(1)}>
                  Back
                </button>
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? "Saving…" : "Continue to First Dish"}
                </button>
              </div>
            </form>
          )}

          {step === 3 && (
            <form className="space-y-4" onSubmit={submitDish}>
              <h1 className="font-display text-2xl font-semibold text-ink">
                Publish your first dish
              </h1>
              <p className="text-sm text-ink-soft">
                This goes live on every table QR menu for your restaurant.
              </p>
              <div>
                <label className="label-field">Category</label>
                <input
                  className="input-field"
                  value={dish.category}
                  onChange={(e) => setDish((d) => ({ ...d, category: e.target.value }))}
                  required
                />
              </div>
              <div>
                <label className="label-field">Dish name</label>
                <input
                  className="input-field"
                  value={dish.name}
                  onChange={(e) => setDish((d) => ({ ...d, name: e.target.value }))}
                  required
                />
              </div>
              <div>
                <label className="label-field">Price</label>
                <input
                  className="input-field"
                  value={dish.price}
                  onChange={(e) => setDish((d) => ({ ...d, price: e.target.value }))}
                  required
                />
              </div>
              <div>
                <label className="label-field">Description</label>
                <textarea
                  className="input-field min-h-[96px]"
                  value={dish.description}
                  onChange={(e) =>
                    setDish((d) => ({ ...d, description: e.target.value }))
                  }
                  required
                />
              </div>
              <div>
                <label className="label-field">Dish image</label>
                <input
                  className="input-field py-2 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-soft file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-brand"
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    if (dishPreview) URL.revokeObjectURL(dishPreview);
                    setDishImage(file);
                    setDishPreview(file ? URL.createObjectURL(file) : "");
                  }}
                />
                {dishPreview && (
                  <div className="mt-2 overflow-hidden rounded-xl border border-black/5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={dishPreview}
                      alt="Dish preview"
                      className="h-32 w-full object-cover"
                    />
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" className="btn-secondary" onClick={() => setStep(2)}>
                  Back
                </button>
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? "Publishing…" : "Finish & open menu"}
                </button>
              </div>
            </form>
          )}

          <div className="mt-8 flex items-center justify-between border-t border-black/5 pt-4 text-xs text-ink-soft">
            <span className="font-mono text-brand">
              Tenant Status: onboarding_step = {step === 1 ? "profile" : step === 2 ? "tables" : "menu"}
            </span>
            <span>Multi-tenant Restaurant Onboarding</span>
          </div>
        </div>
      </div>
    </div>
  );
}


export async function getServerSideProps() {
  return { props: {} };
}
