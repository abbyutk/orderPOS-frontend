import { MobileShell } from "@/components/MobileShell";

export default function AccountPage() {
  return (
    <MobileShell>
      <div className="px-5 pb-8 pt-6">
        <h1 className="font-display text-3xl font-semibold text-ink">Account</h1>
        <p className="mt-1 text-sm text-ink-soft">
          Optional profile shell. Ordering uses your table session only — no
          login required.
        </p>

        <div className="card-surface mt-6 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-lg font-semibold text-brand">
              G
            </div>
            <div>
              <div className="font-semibold text-ink">Guest diner</div>
              <div className="text-sm text-ink-soft">Session-based access</div>
            </div>
          </div>
          <ul className="mt-5 space-y-3 text-sm text-ink">
            <li className="flex justify-between border-b border-black/5 pb-3">
              <span>Notifications</span>
              <span className="text-ink-soft">Off</span>
            </li>
            <li className="flex justify-between border-b border-black/5 pb-3">
              <span>Language</span>
              <span className="text-ink-soft">English</span>
            </li>
            <li className="flex justify-between">
              <span>App</span>
              <span className="text-ink-soft">imagineFoodPOS</span>
            </li>
          </ul>
        </div>

        <p className="mt-4 text-center text-xs text-ink-soft">
          Dummy account UI — wire optional auth later if needed.
        </p>
      </div>
    </MobileShell>
  );
}


export async function getServerSideProps() {
  return { props: {} };
}
