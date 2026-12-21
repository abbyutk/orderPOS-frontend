import Head from 'next/head';
import { useRouter } from 'next/router';
import { useCallback, useRef, useState } from 'react';
import { AppBar } from '@/components/ui/AppBar';
import { Button } from '@/components/ui/Button';
import { Card, Divider } from '@/components/ui/Card';
import { InfoNotice } from '@/components/ui/InfoNotice';
import { MobileShell } from '@/components/ui/MobileShell';
import { PageHeading } from '@/components/ui/PageHeading';
import { StatePanel } from '@/components/ui/StatePanel';
import { StatusPill } from '@/components/ui/StatusPill';
import { CardHeader, SummaryRow } from '@/components/ui/SummaryRow';
import { toOrderLines, useCart } from '@/features/cart/cartStore';
import { useNotifications } from '@/features/notifications/NotificationProvider';
import { SessionGate } from '@/features/session/SessionGate';
import type { SessionContextValue } from '@/features/session/SessionProvider';
import { useBack } from '@/hooks/useBack';
import { toUserMessage } from '@/lib/api/errors';
import { addOrder } from '@/lib/api/outlet';
import { formatTableNumber, padNumber, pluralize } from '@/lib/format';
import { logger } from '@/lib/logger';
import { estimateTaxCents, formatCents, formatTaxRate, resolveTaxBps } from '@/lib/money';
import type { Session } from '@/types/api';

const log = logger.child('page:review');

export default function ReviewPage() {
  return <SessionGate title="Order summary">{(context) => <ReviewOrder {...context} />}</SessionGate>;
}

function ReviewOrder({ sessionId, orders, outlet, history, tableNumber, applyOrder }: SessionContextValue & { session: Session }) {
  const router = useRouter();
  const { notify } = useNotifications();
  const onBack = useBack(`/s/${sessionId}/menu`);
  const cart = useCart(sessionId);
  const [placing, setPlacing] = useState(false);
  const placingRef = useRef(false);

  const currency = outlet?.currency ?? history?.currency;
  const taxBps = resolveTaxBps(outlet?.tax_rate_bps);
  const taxCents = estimateTaxCents(cart.subtotalCents, taxBps);
  const table = tableNumber ? formatTableNumber(tableNumber) : undefined;
  const round = orders.length + 1;
  const isFirstRound = round === 1;

  const placeOrder = useCallback(async () => {
    if (placingRef.current || cart.itemCount === 0) return;
    placingRef.current = true;
    setPlacing(true);
    try {
      const order = await addOrder({ sessionId, items: toOrderLines(cart.cart) });
      log.info('Order placed', { ticket: order.ticket_number, lines: cart.cart.lines.length });
      applyOrder(order);
      cart.clear();
      await router.replace(`/s/${sessionId}`);
    } catch (err) {
      log.warn('Placing order failed', { lines: cart.cart.lines.length }, err);
      notify({ title: 'Order not sent', message: toUserMessage(err), tone: 'error', key: 'order-add' });
      placingRef.current = false;
      setPlacing(false);
    }
  }, [cart, sessionId, applyOrder, router, notify]);

  const appBar = (
    <AppBar title="Order summary" leading={{ kind: 'back', onBack }} trailing={table ? <StatusPill label={`TABLE ${table}`} /> : undefined} />
  );

  if (cart.itemCount === 0 && !placing) {
    return (
      <MobileShell appBar={appBar}>
        <StatePanel
          icon="bag"
          title="Your cart is empty"
          message="Add a few dishes before sending this round to the kitchen."
          action={{ label: 'Back to menu', href: `/s/${sessionId}/menu` }}
        />
      </MobileShell>
    );
  }

  return (
    <>
      <Head>
        <title>Order summary · RestroPOS</title>
      </Head>
      <MobileShell
        gap={16}
        appBar={appBar}
        footer={<Button label="Place order" icon="check" onClick={placeOrder} loading={placing} loadingLabel="Sending to kitchen…" />}
      >
        <PageHeading
          eyebrow={`ROUND ${padNumber(round)} · NOT YET SENT`}
          title={isFirstRound ? 'Review your order' : 'Review another round'}
          description={
            isFirstRound
              ? 'Check your items before sending this round to the kitchen.'
              : `Your ${round === 2 ? 'first order is' : 'earlier orders are'} already with the kitchen. Only these new items will be sent.`
          }
        />
        <Card gap={12}>
          <CardHeader title="Your items" meta={pluralize(cart.itemCount, 'item')} />
          <Divider />
          {cart.cart.lines.map((line) => (
            <SummaryRow
              key={line.dishId}
              label={`${line.quantity} × ${line.name}`}
              value={formatCents(line.unitPriceCents * line.quantity, currency)}
            />
          ))}
        </Card>
        <Card gap={12}>
          <SummaryRow label="Subtotal" value={formatCents(cart.subtotalCents, currency)} />
          <SummaryRow label={`Estimated tax (${formatTaxRate(taxBps)})`} value={formatCents(taxCents, currency)} />
          <Divider />
          <SummaryRow label="Estimated round total" value={formatCents(cart.subtotalCents + taxCents, currency)} emphasis="total" />
        </Card>
        <InfoNotice
          icon="receipt"
          title="One bill for the table"
          message="This round will be added to your table bill. Pay when you’re done ordering."
        />
      </MobileShell>
    </>
  );
}
