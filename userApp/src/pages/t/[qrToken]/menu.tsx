import Head from 'next/head';
import { useRouter } from 'next/router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { PageError, PageLoading } from '@/components/PageStatus';
import { AppBar } from '@/components/ui/AppBar';
import { Button } from '@/components/ui/Button';
import { DishRow } from '@/components/ui/DishList';
import { InfoNotice } from '@/components/ui/InfoNotice';
import { MobileShell } from '@/components/ui/MobileShell';
import { PageHeading } from '@/components/ui/PageHeading';
import { StatusPill } from '@/components/ui/StatusPill';
import { upsertHistory } from '@/features/history/historyStore';
import { MenuSection } from '@/features/menu/MenuSection';
import { categoryNameLookup } from '@/features/menu/menuView';
import { useTableMenu } from '@/features/menu/useTableMenu';
import { requestSystemNotificationPermission } from '@/features/notifications/browserNotifications';
import { useNotifications } from '@/features/notifications/NotificationProvider';
import { useBack } from '@/hooks/useBack';
import { toUserMessage } from '@/lib/api/errors';
import { getSession, startSession } from '@/lib/api/outlet';
import { firstParam, formatTableNumber } from '@/lib/format';
import { logger } from '@/lib/logger';
import { formatCents, toCents } from '@/lib/money';

const log = logger.child('page:menu-preview');
const EXISTING_SESSION = /already open/i;

export default function MenuPreviewPage() {
  const router = useRouter();
  const qrToken = firstParam(router.query.qrToken);
  const state = useTableMenu(qrToken);
  const { notify } = useNotifications();
  const onBack = useBack(qrToken ? `/t/${encodeURIComponent(qrToken)}` : '/');
  const [starting, setStarting] = useState(false);
  const startingRef = useRef(false);

  const outlet = state.status === 'ready' ? state.outlet : undefined;
  const menu = state.status === 'ready' ? state.menu : undefined;
  const tableNumber = menu?.table?.table_number;
  const table = tableNumber ? formatTableNumber(tableNumber) : undefined;
  const categoryName = useMemo(() => (menu ? categoryNameLookup(menu) : () => undefined), [menu]);

  const startOrdering = useCallback(async () => {
    if (!qrToken || startingRef.current) return;
    startingRef.current = true;
    setStarting(true);
    void requestSystemNotificationPermission();
    try {
      const { session, message } = await startSession(qrToken);
      upsertHistory({
        sessionId: session.id,
        restaurantId: session.restaurant_id,
        restaurantName: outlet?.name,
        currency: outlet?.currency,
        tableNumber: session.table_number ?? tableNumber,
        qrToken,
        status: 'open',
        openedAt: session.opened_at,
      });

      let target = `/s/${session.id}/menu`;
      if (EXISTING_SESSION.test(message)) {
        const { orders } = await getSession(session.id);
        log.info('Joined an existing table session', { orderCount: orders.length });
        notify({ title: 'Joined your table', message, key: 'session-join' });
        if (orders.length > 0) target = `/s/${session.id}`;
      }
      await router.push(target);
    } catch (err) {
      log.warn('Could not start a table session', undefined, err);
      notify({ title: 'Couldn’t start ordering', message: toUserMessage(err), tone: 'error', key: 'session-start' });
      startingRef.current = false;
      setStarting(false);
    }
  }, [qrToken, outlet, tableNumber, notify, router]);

  if (!router.isReady || state.status === 'loading') return <PageLoading title="Menu" />;
  if (state.status === 'error') {
    return (
      <PageError
        title="Menu"
        error={state.error}
        notFound={{ icon: 'qr', title: 'QR code not recognised', message: 'This table code isn’t active. Ask the staff for help.' }}
        onRetry={() => router.reload()}
      />
    );
  }

  const currency = outlet?.currency;
  const restaurantName = outlet?.name ?? 'Menu';
  const eyebrow = [outlet?.name.toUpperCase(), table ? `TABLE ${table}` : undefined].filter(Boolean).join(' · ');

  return (
    <>
      <Head>
        <title>{`Menu · ${restaurantName}`}</title>
      </Head>
      <MobileShell
        gap={13}
        appBar={
          <AppBar
            title={restaurantName}
            leading={{ kind: 'back', onBack }}
            trailing={table ? <StatusPill label={`TABLE ${table}`} /> : undefined}
          />
        }
        footer={
          <Button label="Start ordering" icon="arrow-right" onClick={startOrdering} loading={starting} loadingLabel="Opening your table…" />
        }
      >
        <PageHeading eyebrow={eyebrow || undefined} title="Explore the menu" description="Take a look around before starting your table session." />
        {menu ? (
          <MenuSection
            menu={menu}
            renderDish={(dish) => (
              <DishRow
                variant="preview"
                eyebrow={categoryName(dish.category_id)?.toUpperCase()}
                name={dish.name}
                description={dish.description}
                price={formatCents(toCents(dish.price), currency)}
              />
            )}
          />
        ) : null}
        <InfoNotice
          icon="bag"
          title="Ready when you are"
          message="Start ordering to open your session and let the restaurant know you’ve arrived."
        />
      </MobileShell>
    </>
  );
}
