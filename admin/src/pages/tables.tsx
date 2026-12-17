import { FormEvent, useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { AdminShell } from "@/components/AdminShell";
import { ApiError } from "@/lib/api/client";
import { addTable, listRestaurants } from "@/lib/api/restro";
import {
  getActiveRestaurantId,
  setActiveRestaurantId,
} from "@/lib/auth-storage";
import type { Restaurant, Table } from "@/lib/types";

function readStoredTables(restaurantId: string): Table[] {
  const all = JSON.parse(localStorage.getItem("ifp_tables") || "[]") as Table[];
  return all.filter((t) => t.restaurant_id === restaurantId && t.qr_token);
}

function writeStoredTable(table: Table) {
  const all = JSON.parse(localStorage.getItem("ifp_tables") || "[]") as Table[];
  const next = all.filter((t) => t.id !== table.id);
  next.push(table);
  localStorage.setItem("ifp_tables", JSON.stringify(next));
}

export default function TablesPage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [restaurantId, setRestaurantId] = useState("");
  const [tables, setTables] = useState<Table[]>([]);
  const [tableNumber, setTableNumber] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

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
          setTables(readStoredTables(rid));
        }
      } catch (err) {
        setError((err as ApiError).message);
      }
    })();
  }, []);

  async function onAdd(e: FormEvent) {
    e.preventDefault();
    if (!restaurantId) return;
    setSaving(true);
    setError(null);
    try {
      const created = await addTable({
        restaurant_id: restaurantId,
        table_number: tableNumber,
        is_active: "true",
      });
      if (!created?.qr_token) {
        throw new ApiError("Table created but qr_token missing in response");
      }
      writeStoredTable(created);
      setTables(readStoredTables(restaurantId));
      setTableNumber("");
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr.errorList?.join(" ") || apiErr.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminShell
      title="Table QRs"
      subtitle="Print these codes for dine-in guests. QR encodes the table qr_token."
      actions={
        <select
          className="input-field w-auto py-2"
          value={restaurantId}
          onChange={(e) => {
            const rid = e.target.value;
            setRestaurantId(rid);
            setActiveRestaurantId(rid);
            setTables(readStoredTables(rid));
          }}
        >
          {restaurants.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.3fr]">
        <form className="card-surface h-fit space-y-3 p-6" onSubmit={onAdd}>
          <h2 className="font-display text-xl font-semibold">Add table</h2>
          <p className="font-mono text-[11px] text-brand">POST /restro/table/add</p>
          {error && (
            <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}
          <div>
            <label className="label-field">Table number</label>
            <input
              className="input-field"
              value={tableNumber}
              onChange={(e) => setTableNumber(e.target.value)}
              placeholder="T1"
              required
            />
          </div>
          <button type="submit" className="btn-primary w-full" disabled={saving}>
            {saving ? "Creating…" : "Generate QR"}
          </button>
        </form>

        <div className="grid gap-4 sm:grid-cols-2">
          {tables.map((t) => (
            <article key={t.id || t.qr_token} className="card-surface p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-semibold text-ink">Table {t.table_number}</h3>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                  Active
                </span>
              </div>
              <div className="flex justify-center rounded-xl bg-cream p-4">
                <QRCodeSVG value={t.qr_token} size={140} />
              </div>
              <p className="mt-3 text-xs font-semibold text-ink">
                Table {t.table_number}
              </p>
              <p className="mt-1 break-all font-mono text-[10px] text-ink-soft">
                qr_token: {t.qr_token}
              </p>
            </article>
          ))}
          {!tables.length && (
            <p className="text-sm text-ink-soft">
              No tables with qr_token stored yet. Add one to generate a QR.
            </p>
          )}
        </div>
      </div>
    </AdminShell>
  );
}

export async function getServerSideProps() {
  return { props: {} };
}
