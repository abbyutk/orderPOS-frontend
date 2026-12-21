import Head from 'next/head';
import { useRouter } from 'next/router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { AppBar } from '@/components/ui/AppBar';
import { Button } from '@/components/ui/Button';
import { Card, Divider } from '@/components/ui/Card';
import { InfoNotice } from '@/components/ui/InfoNotice';
import { MobileShell } from '@/components/ui/MobileShell';
import { PageHeading, SectionTitle } from '@/components/ui/PageHeading';
import { StatePanel } from '@/components/ui/StatePanel';
import { StatusPill } from '@/components/ui/StatusPill';
import { CardHeader, SummaryRow } from '@/components/ui/SummaryRow';
import { clearCart } from '@/features/cart/cartStore';
import { useNotifications } from '@/features/notifications/NotificationProvider';
import { PaymentMethodCard } from '@/features/payment/PaymentMethodCard';
import { SessionGate } from '@/features/session/SessionGate';
import type { SessionContextValue } from '@/features/session/SessionProvider';
import { useBack } from '@/hooks/useBack';
import { ApiError, toUserMessage } from '@/lib/api/errors';
import { getSession, paySession } from '@/lib/api/outlet';
import { formatTableNumber, padNumber, pluralize } from '@/lib/format';
import { logger } from '@/lib/logger';
import { formatCents, formatTaxRate } from '@/lib/money';
import { computeBill, isBillable, roundNumbers } from '@/lib/orderStatus';
import type { Session } from '@/types/api';

const log = logger.child('page:pay');

export default function PayPage() {
  return <SessionGate title="Payment">{(context) => <PayBill {...context} />}</SessionGate>;
}

function coverageCopy(count: number): string {
  if (count === 1) return 'One payment covers your order and closes your table session.';
  if (count === 2) return 'One payment covers both orders and closes your table session.';
  return `One payment covers all ${count} orders and closes your table session.`;
}

function PayBill({ sessionId, orders, outlet, history, tableNumber, applySession }: SessionContextValue & { session: Session }) {
  const router = useRouter();
  const { notify } = useNotifications();
  const onBack = useBack(`/s/${sessionId}`);
  const [paying, setPaying] = useState(false);
  const payingRef = useRef(false);

  const currency = outlet?.currency ?? history?.currency;
  const restaurantName = outlet?.name ?? history?.restaurantName;
  const table = tableNumber ? formatTableNumber(tableNumber) : undefined;
  const bill = useMemo(() => computeBill(orders), [orders]);
  const rounds = useMemo(() => roundNumbers(orders), [orders]);
  const billable = useMemo(
    () => orders.filter(isBillable).sort((a, b) => (rounds.get(a.id) ?? 0) - (rounds.get(b.id) ?? 0)),
    [orders, rounds],
  );
  const amount = formatCents(bill.totalCents, currency);

  const finish = useCallback(
    async (paid: Session) => {
      applySession(paid);
      clearCart(sessionId);
      await router.replace(`/s/${sessionId}/receipt`);
    },
    [applySession, sessionId, router],
  );

  const pay = useCallback(async () => {
    if (payingRef.current || bill.totalCents <= 0) return;
    payingRef.current = true;
    setPaying(true);
    try {
      const paid = await paySession(sessionId);
      log.info('Bill paid', { totalCents: bill.totalCents });
      await finish(paid);
    } catch (err) {
      // A retry after a lost response (or another diner paying) closes the session first.
      if (err instanceof ApiError && err.status < 500) {
        try {
          const { session: latest } = await getSession(sessionId);
          if (latest.payment_status === 'paid') {
            log.info('Bill was already paid; showing receipt');
            await finish(latest);
            return;
          }
        } catch (refreshErr) {
          log.warn('Could not re-check session after payment error', undefined, refreshErr);
        }
      }
      log.warn('Payment failed', undefined, err);
      notify({ title: 'Payment didn’t go through', message: toUserMessage(err), tone: 'error', key: 'pay' });
      payingRef.current = false;
      setPaying(false);
    }
  }, [bill.totalCents, sessionId, finish, notify]);

  const appBar = (
    <AppBar title="Payment" leading={{ kind: 'back', onBack }} trailing={table ? <StatusPill label={`TABLE ${table}`} /> : undefined} />
  );

  if (bill.totalCents <= 0 && !paying) {
    return (
      <MobileShell appBar={appBar}>
        <StatePanel
          icon="receipt"
          title="Nothing to pay yet"
          message="Your table bill is empty. Place an order first."
          action={{ label: 'Back to your table', href: `/s/${sessionId}` }}
        />
      </MobileShell>
    );
  }

  const eyebrow = [restaurantName?.toUpperCase(), 'FINAL BILL'].filter(Boolean).join(' · ');

  return (
    <>
      <Head>
        <title>Payment · RestroPOS</title>
      </Head>
      <MobileShell
        gap={16}
        appBar={appBar}
        footer={<Button label={`Pay ${amount}`} icon="lock" onClick={pay} loading={paying} loadingLabel="Processing payment…" />}
      >
        <PageHeading eyebrow={eyebrow} title="Pay the full bill" description={coverageCopy(bill.billableCount)} />
        <Card gap={12}>
          <CardHeader title="Bill breakdown" meta={pluralize(bill.billableCount, 'order')} />
          <Divider />
          {billable.map((order) => (
            <SummaryRow
              key={order.id}
              label={`Order ${padNumber(rounds.get(order.id) ?? order.ticket_number)}`}
              value={formatCents(order.subtotal_cents, currency)}
            />
          ))}
          <SummaryRow
            label={typeof outlet?.tax_rate_bps === 'number' ? `Tax (${formatTaxRate(outlet.tax_rate_bps)})` : 'Tax'}
            value={formatCents(bill.taxCents, currency)}
          />
          <Divider />
          <SummaryRow label="Total due" value={amount} emphasis="total" />
        </Card>
        <SectionTitle>Payment method</SectionTitle>
        <PaymentMethodCard />
        <InfoNotice icon="lock" title="Your session closes after payment" message="You’ll find the receipt in Past orders." />
      </MobileShell>
    </>
  );
}
