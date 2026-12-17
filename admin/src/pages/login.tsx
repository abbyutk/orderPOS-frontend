import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/router";
import { BrandMark } from "@/components/BrandMark";
import { login, register } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { getToken, setToken } from "@/lib/auth-storage";
import { listRestaurants } from "@/lib/api/restro";
import { setActiveRestaurantId } from "@/lib/auth-storage";

type Mode = "signin" | "register";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("utkarsh.gupta@homebazaar.com");
  const [phone, setPhone] = useState("8757201215");
  const [password, setPassword] = useState("admin123");

  useEffect(() => {
    if (getToken()) router.replace("/menu");
  }, [router]);

  async function afterAuth(token: string) {
    setToken(token);
    try {
      const restaurants = await listRestaurants();
      if (restaurants[0]?.id) setActiveRestaurantId(restaurants[0].id);
      if (!restaurants.length) {
        router.push("/onboarding");
        return;
      }
      router.push("/menu");
    } catch {
      router.push("/onboarding");
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === "signin") {
        const data = await login(email, password);
        await afterAuth(data.token);
      } else {
        await register({ name, email, phone, password });
        const data = await login(email, password);
        await afterAuth(data.token);
      }
    } catch (err) {
      const apiErr = err as ApiError;
      setError(
        apiErr.errorList?.join(" ") || apiErr.message || "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-cream">
      <div className="mx-auto flex max-w-5xl flex-col px-6 py-6">
        <div className="mb-10 flex items-center justify-between gap-4">
          <BrandMark />
          <span className="rounded-full bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand">
            Restaurant Partner Access
          </span>
        </div>

        <div className="mx-auto w-full max-w-md">
          <div className="card-surface p-8">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">
              Manage your QR menu
            </h1>
            <p className="mt-2 text-sm text-ink-soft">
              Sign in to update dishes and prices, or register a new restaurant
              location.
            </p>

            <div className="mt-6 grid grid-cols-2 rounded-xl bg-brand-soft p-1">
              <button
                type="button"
                className={`rounded-lg py-2.5 text-sm font-semibold transition ${
                  mode === "signin" ? "bg-brand text-white" : "text-brand"
                }`}
                onClick={() => setMode("signin")}
              >
                Sign In
              </button>
              <button
                type="button"
                className={`rounded-lg py-2.5 text-sm font-semibold transition ${
                  mode === "register" ? "bg-brand text-white" : "text-brand"
                }`}
                onClick={() => setMode("register")}
              >
                Register
              </button>
            </div>

            <form className="mt-6 space-y-4" onSubmit={onSubmit}>
              {mode === "register" && (
                <>
                  <div>
                    <label className="label-field">Owner name</label>
                    <input
                      className="input-field"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      minLength={3}
                    />
                  </div>
                  <div>
                    <label className="label-field">Phone</label>
                    <input
                      className="input-field"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                    />
                  </div>
                </>
              )}
              <div>
                <label className="label-field">Owner email</label>
                <input
                  className="input-field"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-sm font-medium text-ink">Password</label>
                </div>
                <div className="relative">
                  <input
                    className="input-field pr-12"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-brand"
                    onClick={() => setShowPassword((v) => !v)}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {error && (
                <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
                  {error}
                </div>
              )}

              <button type="submit" className="btn-primary w-full" disabled={loading}>
                {loading
                  ? "Please wait…"
                  : mode === "signin"
                    ? "Sign In to Kitchen Portal"
                    : "Create partner account"}
              </button>
            </form>
          </div>

          <div className="mt-6 flex items-center justify-between text-xs text-ink-soft">
            <span>API · /auth/*</span>
            <span>Encrypted JWT Session · Multi-tenant Menu Sync</span>
          </div>
        </div>
      </div>
    </div>
  );
}


export async function getServerSideProps() {
  return { props: {} };
}
