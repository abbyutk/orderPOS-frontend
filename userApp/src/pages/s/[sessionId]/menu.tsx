import Head from 'next/head';
import { useRouter } from 'next/router';
import { useMemo } from 'react';
import { PageError, PageLoading } from '@/components/PageStatus';
import { ActionSummary } from '@/components/ui/ActionSummary';
import { AppBar } from '@/components/ui/AppBar';
import { Button } from '@/components/ui/Button';
import { DishRow } from '@/components/ui/DishList';
import { InfoNotice } from '@/components/ui/InfoNotice';
import { MobileShell } from '@/components/ui/MobileShell';
import { PageHeading } from '@/components/ui/PageHeading';
import { QuantityStepper } from '@/components/ui/QuantityStepper';
import { StatePanel } from '@/components/ui/StatePanel';
import { StatusPill } from '@/components/ui/StatusPill';
import { dismissLoginPrompt, useCustomer, useLoginPromptDismissed } from '@/features/auth/customerStore';
import { LoginSheet } from '@/features/auth/LoginSheet';
import { useCart } from '@/features/cart/cartStore';
import { MenuSection } from '@/features/menu/MenuSection';
import { useTableMenu } from '@/features/menu/useTableMenu';
import { SessionGate } from '@/features/session/SessionGate';
import type { SessionContextValue } from '@/features/session/SessionProvider';
import { useBack } from '@/hooks/useBack';
import { formatTableNumber, padNumber, pluralize } from '@/lib/format';
import { formatCents, toCents } from '@/lib/money';
import type { Session } from '@/types/api';

const TITLE = 'Build your order';

export default function BuildOrderPage() {
  return <SessionGate title={TITLE}>{(context) => <BuildOrder {...context} />}</SessionGate>;
}

function BuildOrder({ sessionId, session, orders, outlet, history, tableNumber }: SessionContextValue & { session: Session }) {
  const router = useRouter();
  const onBack = useBack(`/s/${sessionId}`);
  const qrToken = history?.qrToken;
  const menuState = useTableMenu(qrToken, session.restaurant_id);
  const cart = useCart(sessionId);
  const customer = useCustomer();
  const promptDismissed = useLoginPromptDismissed(sessionId);

  const restaurant = outlet ?? (menuState.status === 'ready' ? menuState.outlet : undefined);
  const restaurantName = restaurant?.name ?? history?.restaurantName ?? 'Your table';
  const currency = restaurant?.currency ?? history?.currency;
  const table = tableNumber ? formatTableNumber(tableNumber) : undefined;
  const round = orders.length + 1;
  const eyebrow = [table ? `TABLE ${table}` : undefined, `ORDER ${padNumber(round)}`].filter(Boolean).join(' · ');

  const appBar = useMemo(
    () => (
      <AppBar title={restaurantName} leading={{ kind: 'back', onBack }} trailing={table ? <StatusPill label={`TABLE ${table}`} /> : undefined} />
    ),
    [restaurantName, onBack, table],
  );

  if (!qrToken) {
    return (
      <MobileShell appBar={appBar}>
        <StatePanel
          icon="qr"
          title="Scan your table to order"
          message="We couldn’t find this table’s menu on this device. Scan the QR code on your table to continue."
          action={{ label: 'Scan table QR', href: '/' }}
        />
      </MobileShell>
    );
  }
  if (menuState.status === 'loading') return <PageLoading title={TITLE} backTo={`/s/${sessionId}`} />;
  if (menuState.status === 'error') {
    return (
      <PageError
        title={TITLE}
        backTo={`/s/${sessionId}`}
        error={menuState.error}
        notFound={{ icon: 'qr', title: 'Menu unavailable', message: 'This table’s menu is no longer available. Please ask the staff.' }}
        onRetry={() => router.reload()}
      />
    );
  }

  return (
    <>
      <Head>
        <title>{`${TITLE} · ${restaurantName}`}</title>
      </Head>
      <MobileShell
        gap={13}
        appBar={appBar}
        footer={
          <>
            <ActionSummary label={`${pluralize(cart.itemCount, 'item')} · subtotal`} value={formatCents(cart.subtotalCents, currency)} />
            <Button
              label="Proceed to order"
              icon="arrow-right"
              disabled={cart.itemCount === 0}
              onClick={() => void router.push(`/s/${sessionId}/review`)}
            />
          </>
        }
      >
        <PageHeading eyebrow={eyebrow} title={TITLE} description="Your cart stays on this device until you place the order." />
        {round === 1 ? (
          <InfoNotice
            tone="success"
            icon="check"
            title="Table session started"
            message={`${restaurant?.name ?? 'The restaurant'} has been notified that you’ve arrived.`}
          />
        ) : null}
        <MenuSection
          menu={menuState.menu}
          renderDish={(dish) => {
            const priceCents = toCents(dish.price);
            const line = { dishId: dish.id, name: dish.name, description: dish.description, unitPriceCents: priceCents };
            const quantity = cart.quantityOf(dish.id);
            return (
              <DishRow
                variant="order"
                name={dish.name}
                description={dish.description}
                price={formatCents(priceCents, currency)}
                control={
                  <QuantityStepper
                    itemName={dish.name}
                    quantity={quantity}
                    onIncrement={() => cart.setQuantity(line, quantity + 1)}
                    onDecrement={() => cart.setQuantity(line, quantity - 1)}
                  />
                }
              />
            );
          }}
        />
      </MobileShell>
      <LoginSheet
        open={round === 1 && !customer && !promptDismissed}
        onDismiss={() => dismissLoginPrompt(sessionId)}
      />
    </>
  );
}
