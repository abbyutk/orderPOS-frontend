import { useNotifications } from "@/lib/notifications";

export function Toaster() {
  const items = useNotifications((s) => s.items);
  const dismiss = useNotifications((s) => s.dismiss);

  if (!items.length) return null;

  return (
    <div className="fixed right-4 top-4 z-50 flex w-80 flex-col gap-2">
      {items.map((n) => (
        <div key={n.id} className="card-surface flex items-start gap-3 p-4 shadow-lg">
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold uppercase tracking-wide text-brand">
              {n.title}
            </div>
            {n.message && <p className="mt-1 text-sm text-ink">{n.message}</p>}
          </div>
          <button
            type="button"
            className="text-sm text-ink-soft hover:text-ink"
            aria-label="Dismiss"
            onClick={() => dismiss(n.id)}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
