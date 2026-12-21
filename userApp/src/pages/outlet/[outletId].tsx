import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import { PageError, PageLoading } from '@/components/PageStatus';
import { loadOutlet } from '@/features/menu/useTableMenu';
import { RestaurantDetailsView } from '@/features/restaurant/RestaurantDetailsView';
import { isAbortError } from '@/lib/api/errors';
import { firstParam } from '@/lib/format';
import { logger } from '@/lib/logger';
import type { Outlet } from '@/types/api';

const log = logger.child('page:outlet');
const TITLE = 'Restaurant details';

type State = { status: 'loading' } | { status: 'error'; error: unknown } | { status: 'ready'; outlet: Outlet };

export default function OutletPage() {
  const router = useRouter();
  const outletId = firstParam(router.query.outletId);
  const [state, setState] = useState<State>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!outletId) return;
    const controller = new AbortController();
    loadOutlet(outletId, controller.signal)
      .then((outlet) => setState({ status: 'ready', outlet }))
      .catch((err: unknown) => {
        if (isAbortError(err)) return;
        log.warn('Outlet details failed', { outletId }, err);
        setState({ status: 'error', error: err });
      });
    return () => controller.abort();
  }, [outletId, attempt]);

  if (!router.isReady || state.status === 'loading') return <PageLoading title={TITLE} />;
  if (state.status === 'error') {
    return (
      <PageError
        title={TITLE}
        error={state.error}
        notFound={{ icon: 'fork', title: 'Restaurant not found', message: 'This restaurant is no longer listed.' }}
        onRetry={() => {
          setState({ status: 'loading' });
          setAttempt((value) => value + 1);
        }}
      />
    );
  }
  return <RestaurantDetailsView mode="outlet" outlet={state.outlet} ctaHref="/" />;
}
