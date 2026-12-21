import { Fragment, useCallback, useEffect, useState } from 'react';
import { Card, Divider } from '@/components/ui/Card';
import { ListRow } from '@/components/ui/ListRow';
import { Skeleton } from '@/components/ui/Skeleton';
import { listOutlets } from '@/lib/api/outlet';
import { isAbortError, toUserMessage } from '@/lib/api/errors';
import { GeoError, getCurrentPosition } from '@/lib/geo';
import { logger } from '@/lib/logger';
import type { Outlet } from '@/types/api';
import styles from './RestaurantDirectory.module.css';

const log = logger.child('directory');

type DirectoryState =
  | { kind: 'loading' }
  | { kind: 'ready'; outlets: Outlet[] }
  | { kind: 'error'; message: string };

const GEO_MESSAGES: Record<GeoError['reason'], string> = {
  denied: 'Allow location access to see restaurants near you.',
  unsupported: 'This browser can’t share your location.',
  unavailable: 'We couldn’t find your location.',
  timeout: 'Finding your location took too long.',
};

function describeOutlet(outlet: Outlet): string | undefined {
  if (outlet.cuisine) return outlet.cuisine;
  const locality = [outlet.city, outlet.province].filter(Boolean).join(', ');
  return locality || undefined;
}

export function RestaurantDirectory() {
  const [state, setState] = useState<DirectoryState>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const { lat, lng } = await getCurrentPosition();
        const outlets = await listOutlets(lat, lng, { signal: controller.signal });
        if (!controller.signal.aborted) setState({ kind: 'ready', outlets });
      } catch (err) {
        if (controller.signal.aborted || isAbortError(err)) return;
        const message = err instanceof GeoError ? GEO_MESSAGES[err.reason] : toUserMessage(err);
        if (!(err instanceof GeoError)) log.error('Restaurant directory failed to load', undefined, err);
        setState({ kind: 'error', message });
      }
    })();
    return () => controller.abort();
  }, [attempt]);

  const retry = useCallback(() => {
    setState({ kind: 'loading' });
    setAttempt((value) => value + 1);
  }, []);

  return (
    <Card gap={0}>
      {state.kind === 'loading' ? (
        <div className={styles.loading} aria-label="Finding restaurants near you">
          <Skeleton height={32} radius={12} />
          <Skeleton height={32} radius={12} />
        </div>
      ) : null}

      {state.kind === 'error' ? (
        <div className={styles.message} role="alert">
          <p>{state.message}</p>
          <button type="button" className={styles.retry} onClick={retry}>
            Try again
          </button>
        </div>
      ) : null}

      {state.kind === 'ready' && state.outlets.length === 0 ? (
        <p className={styles.message}>No restaurants nearby yet.</p>
      ) : null}

      {state.kind === 'ready'
        ? state.outlets.map((outlet, index) => (
            <Fragment key={outlet.id}>
              {index > 0 ? <Divider /> : null}
              <ListRow
                size="compact"
                icon="fork"
                tileTone={index % 2 === 0 ? 'primary' : 'success'}
                title={outlet.name}
                subtitle={describeOutlet(outlet)}
                href={`/outlet/${encodeURIComponent(outlet.id)}`}
              />
            </Fragment>
          ))
        : null}
    </Card>
  );
}
