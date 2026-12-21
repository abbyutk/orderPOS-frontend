import Head from 'next/head';
import { useRouter } from 'next/router';
import { useEffect, useMemo } from 'react';
import { AppBar } from '@/components/ui/AppBar';
import { Button } from '@/components/ui/Button';
import { MobileShell } from '@/components/ui/MobileShell';
import { OrderCard } from '@/components/ui/OrderCard';
import { PageHeading, SectionTitle } from '@/components/ui/PageHeading';
import { PageSkeleton } from '@/components/ui/Skeleton';
import { StatePanel } from '@/components/ui/StatePanel';
import { StatusPill } from '@/components/ui/StatusPill';
import { BillCard } from '@/features/session/BillCard';
import { SessionGate } from '@/features/session/SessionGate';
import type { SessionContextValue } from '@/features/session/SessionProvider';
import { useBack } from '@/hooks/useBack';
import { formatTableNumber, formatTime, padNumber, pluralize } from '@/lib/format';
import { formatCents } from '@/lib/money';
import { computeBill, getOrderStatusView, roundNumbers, summarizeItems } from '@/lib/orderStatus';
import type { Session } from '@/types/api';

export default function SessionPage() {
  return <SessionGate title="Your table">{(context) => <TableSession {...context} />}</SessionGate>;
}

function TableSession({ sessionId, session, orders, outlet, history, tableNumber }: SessionContextValue & { session: Session }) {
  const router = useRouter();
  const onBack = useBack('/');
  const isPaid = session.status === 'closed' && session.payment_status === 'paid';

  useEffect(() => {
    if (isPaid) void router.replace(`/s/${sessionId}/receipt`);
  }, [isPaid, router, sessionId]);

  const rounds = useMemo(() => roundNumbers(orders), [orders]);
  const sortedOrders = useMemo(() => [...orders].sort((a, b) => (rounds.get(b.id) ?? 0) - (rounds.get(a.id) ?? 0)), [orders, rounds]);
  const bill = useMemo(() => computeBill(orders), [orders]);

  const restaurantName = outlet?.name ?? history?.restaurantName;
  const currency = outlet?.currency ?? history?.currency;
  const table = tableNumber ? formatTableNumber(tableNumber) : undefined;
  const eyebrow = [restaurantName?.toUpperCase(), table ? `TABLE ${table}` : undefined].filter(Boolean).join(' · ');
  const isOpen = session.status === 'open';
  const justSentFirstOrder = orders.length === 1;

  const appBar = (
    <AppBar
      title="Your table"
      leading={{ kind: 'back', onBack }}
      trailing={
        isOpen ? <StatusPill label="SESSION OPEN" tone="success" dot /> : <StatusPill label="SESSION CLOSED" tone="muted" />
      }
    />
  );

  if (isPaid) {
    return (
      <MobileShell appBar={appBar}>
        <PageSkeleton />
      </MobileShell>
    );
  }

  if (!isOpen) {
    return (
      <MobileShell appBar={appBar}>
        <StatePanel
          icon="receipt"
          title="Session closed by the restaurant"
          message="This table session has ended. Please ask the staff if you still need help."
          action={{ label: 'Back to home', href: '/' }}
        />
      </MobileShell>
    );
  }

  return (
    <>
      <Head>
        <title>Your table · RestroPOS</title>
      </Head>
      <MobileShell
        gap={16}
        appBar={appBar}
        footer={
          <>
            <Button
              label="Pay bill"
              icon="card"
              disabled={bill.totalCents <= 0}
              onClick={() => void router.push(`/s/${sessionId}/pay`)}
            />
            <Button label="Order another round" icon="plus" variant="secondary" href={`/s/${sessionId}/menu`} />
          </>
        }
      >
        <PageHeading
          eyebrow={eyebrow || undefined}
          title={justSentFirstOrder ? 'Order sent' : 'Your table session'}
          description={
            justSentFirstOrder
              ? 'The kitchen has your first round. Keep ordering or pay when you’re ready.'
              : 'Order another round whenever you’re ready, or pay the full bill when you’re done.'
          }
        />
        <BillCard
          amount={formatCents(bill.totalCents, currency)}
          note={`${pluralize(bill.billableCount, 'order')} · includes estimated tax`}
        />
        {sortedOrders.length > 0 ? (
          <>
            <SectionTitle>Orders this session</SectionTitle>
            {sortedOrders.map((order) => (
              <OrderCard
                key={order.id}
                title={`Order ${padNumber(rounds.get(order.id) ?? order.ticket_number)}`}
                total={formatCents(order.total_cents, currency)}
                itemsSummary={summarizeItems(order)}
                placedAt={`Placed at ${formatTime(order.created_at)}`}
                status={getOrderStatusView(order.status)}
              />
            ))}
          </>
        ) : null}
      </MobileShell>
    </>
  );
}
