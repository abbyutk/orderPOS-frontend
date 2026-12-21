import { useRouter } from 'next/router';
import { PageError, PageLoading } from '@/components/PageStatus';
import { StatePanel } from '@/components/ui/StatePanel';
import { MobileShell } from '@/components/ui/MobileShell';
import { useTableMenu } from '@/features/menu/useTableMenu';
import { RestaurantDetailsView } from '@/features/restaurant/RestaurantDetailsView';
import { firstParam } from '@/lib/format';

const TITLE = 'Restaurant details';
const QR_NOT_FOUND = {
  icon: 'qr',
  title: 'QR code not recognised',
  message: 'This table code isn’t active. Ask the staff for help or scan again.',
} as const;

export default function TableLandingPage() {
  const router = useRouter();
  const qrToken = firstParam(router.query.qrToken);
  const state = useTableMenu(qrToken);

  if (!router.isReady || state.status === 'loading') return <PageLoading title={TITLE} />;
  if (state.status === 'error') return <PageError title={TITLE} error={state.error} notFound={QR_NOT_FOUND} onRetry={() => router.reload()} />;
  if (!state.outlet || !qrToken) {
    return (
      <MobileShell>
        <StatePanel
          icon="fork"
          title="Menu not available yet"
          message="This restaurant hasn’t published its menu. Please ask the staff for help."
          action={{ label: 'Back to home', href: '/' }}
        />
      </MobileShell>
    );
  }

  return (
    <RestaurantDetailsView
      mode="table"
      outlet={state.outlet}
      tableNumber={state.menu.table?.table_number}
      ctaHref={`/t/${encodeURIComponent(qrToken)}/menu`}
    />
  );
}
