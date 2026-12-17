import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { MobileShell } from "@/components/MobileShell";
import { clearLocalSession, getLocalSession } from "@/lib/session/store";

export default function CompletePage() {
  const router = useRouter();
  const [summary, setSummary] = useState<{
    tableNumber?: string;
    restaurantName?: string;
    total?: number;
  } | null>(null);

  useEffect(() => {
    const local = getLocalSession();
    if (!local?.session) {
      router.replace("/");
      return;
    }
    setSummary({
      tableNumber: local.session.tableNumber,
      restaurantName: local.session.restaurantName || local.menu?.restaurantName,
      total: local.session.total,
    });
  }, [router]);

  if (!summary) return null;

  return (
    <MobileShell>
      <div className="px-5 pb-10 pt-10 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-2xl text-emerald-700">
          ✓
        </div>
        <h1 className="mt-5 font-display text-3xl font-semibold text-ink">
          Payment complete
        </h1>
        <p className="mt-2 text-sm text-ink-soft">
          Thanks for dining
          {summary.restaurantName ? ` at ${summary.restaurantName}` : ""}. Session
          closed.
        </p>
        <div className="card-surface mt-6 p-5 text-left">
          <div className="flex justify-between text-sm">
            <span className="text-ink-soft">Table</span>
            <span className="font-semibold">{summary.tableNumber}</span>
          </div>
          <div className="mt-2 flex justify-between text-sm">
            <span className="text-ink-soft">Paid</span>
            <span className="font-semibold text-brand">
              ₹{Number(summary.total || 0).toFixed(2)}
            </span>
          </div>
        </div>
        <button
          type="button"
          className="btn-primary mt-8 w-full"
          onClick={() => {
            clearLocalSession();
            router.push("/");
          }}
        >
          Back to scan
        </button>
      </div>
    </MobileShell>
  );
}

export async function getServerSideProps() {
  return { props: {} };
}
