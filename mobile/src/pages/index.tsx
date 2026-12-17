import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/router";
import { MobileShell } from "@/components/MobileShell";
import { QrScanner } from "@/components/QrScanner";
import { ApiError } from "@/lib/api/client";
import { listRestaurants } from "@/lib/api/restro";
import type { Restaurant } from "@/lib/types";

function extractQrToken(text: string): string | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  try {
    const data = JSON.parse(trimmed) as { qr_token?: string };
    if (data.qr_token) return data.qr_token;
  } catch {
    // not JSON
  }

  try {
    const url = new URL(trimmed);
    const fromQuery = url.searchParams.get("qr_token");
    if (fromQuery) return fromQuery;
  } catch {
    // not URL
  }

  // Raw token from admin QR (hex-like) or any opaque string
  if (trimmed.length >= 16 && !trimmed.includes(" ")) return trimmed;
  return null;
}

export default function HomePage() {
  const router = useRouter();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const demoToken = process.env.NEXT_PUBLIC_DEMO_QR_TOKEN || "";

  useEffect(() => {
    (async () => {
      try {
        const list = await listRestaurants();
        setRestaurants(list);
      } catch (err) {
        setError((err as ApiError).message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const openWithToken = useCallback(
    (token: string) => {
      router.push(`/table?qr_token=${encodeURIComponent(token)}`);
    },
    [router]
  );

  const handleScan = useCallback(
    (text: string) => {
      const token = extractQrToken(text);
      if (!token) {
        setError("Unrecognized QR. Expect a table qr_token.");
        return;
      }
      openWithToken(token);
    },
    [openWithToken]
  );

  return (
    <MobileShell>
      <header className="flex items-center gap-3 px-5 pb-2 pt-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-white">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="4" y="4" width="6" height="6" rx="1" />
            <rect x="14" y="4" width="6" height="6" rx="1" />
            <rect x="4" y="14" width="6" height="6" rx="1" />
            <path d="M14 14h6v6h-6z" />
          </svg>
        </div>
        <div>
          <div className="font-display text-lg font-semibold text-ink">imagineFoodPOS</div>
          <div className="text-xs text-ink-soft">Order at table</div>
        </div>
      </header>

      <section className="px-5 pt-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">
          Dine-in
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink">
          Scan your table
        </h1>
        <p className="mt-1 text-sm text-ink-soft">
          Point your camera at the table QR. No login needed.
        </p>
        <div className="mt-4">
          <QrScanner onScan={handleScan} />
        </div>
        {error && (
          <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        {demoToken && (
          <button
            type="button"
            className="btn-secondary mt-3 w-full"
            onClick={() => openWithToken(demoToken)}
          >
            Use demo table QR
          </button>
        )}
      </section>

      <section className="mt-6 px-5">
        <h2 className="font-semibold text-ink">Offers</h2>
        <div className="mt-3 card-surface flex items-center gap-3 p-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand">
            %
          </div>
          <div>
            <div className="font-semibold text-ink">Weekday lunch</div>
            <div className="text-sm text-ink-soft">
              Discover lunchtime offers nearby.
            </div>
          </div>
        </div>
      </section>

      <section className="mt-6 px-5">
        <h2 className="font-semibold text-ink">Restaurant directory</h2>
        <p className="mt-1 text-xs text-ink-soft">
          Browse only — scan a table QR to start ordering.
        </p>
        <div className="mt-3 card-surface divide-y divide-black/5 overflow-hidden">
          {loading && (
            <p className="p-4 text-sm text-ink-soft">Loading restaurants…</p>
          )}
          {!loading &&
            restaurants.map((r) => (
              <div key={r.id} className="flex items-center gap-3 px-4 py-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-soft text-brand">
                  ✦
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold text-ink">{r.name}</div>
                  <div className="truncate text-sm text-ink-soft">
                    {r.city}
                    {r.landmark ? ` · ${r.landmark}` : ""}
                  </div>
                </div>
              </div>
            ))}
          {!loading && !restaurants.length && (
            <p className="p-4 text-sm text-ink-soft">No restaurants published yet.</p>
          )}
        </div>
      </section>
    </MobileShell>
  );
}

export async function getServerSideProps() {
  return { props: {} };
}
