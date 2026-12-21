import Head from 'next/head';
import { useRouter } from 'next/router';
import { useEffect, useMemo } from 'react';
import { PageError, PageLoading } from '@/components/PageStatus';
import { AppBar } from '@/components/ui/AppBar';
import { Button } from '@/components/ui/Button';
import { Card, Divider } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { MobileShell } from '@/components/ui/MobileShell';
import { StatusPill } from '@/components/ui/StatusPill';
import { CardHeader, SummaryRow } from '@/components/ui/SummaryRow';
import { useSessionContext } from '@/features/session/SessionProvider';
import { useBack } from '@/hooks/useBack';
import { formatTableNumber, pluralize } from '@/lib/format';
import { formatCents } from '@/lib/money';
import { computeBill } from '@/lib/orderStatus';
import styles from '@/features/session/Receipt.module.css';

/** Until the backend issues receipt numbers, a short session reference is shown. */
function receiptReference(sessionId: string): string {
  return `#${sessionId.replace(/-/g, '').slice(0, 8).toUpperCase()}`;
}

export default function ReceiptPage() {
  const router = useRouter();
  const { sessionId, session, orders, outlet, history, tableNumber, loadState, error, refresh } = useSessionContext();
  const onBack = useBack('/orders');

  const isPaid = session ? session.payment_status === 'paid' : history?.status === 'paid';

  useEffect(() => {
    if (session && session.payment_status !== 'paid') void router.replace(`/s/${sessionId}`);
  }, [session, router, sessionId]);

  const totals = useMemo(() => {
    if (session) {
      const bill = computeBill(orders);
      return { ...bill, orderCount: bill.billableCount };
    }
    if (history) {
      return { subtotalCents: history.subtotalCents, taxCents: history.taxCents, totalCents: history.totalCents, orderCount: history.orderCount };
    }
    return undefined;
  }, [session, orders, history]);

  if (!totals || !isPaid) {
    if (loadState === 'error' && !history) {
      return (
        <PageError
          title="Receipt"
          backTo="/orders"
          error={error}
          notFound={{ icon: 'receipt', title: 'Receipt not found', message: 'We couldn’t find this table session.' }}
          onRetry={() => void refresh()}
        />
      );
    }
    return <PageLoading title="Receipt" backTo="/orders" />;
  }

  const restaurantName = outlet?.name ?? history?.restaurantName ?? 'Restaurant';
  const currency = outlet?.currency ?? history?.currency;
  const table = tableNumber ? formatTableNumber(tableNumber) : undefined;
  const subline = [table ? `Table ${table}` : 'Dine-in', pluralize(totals.orderCount, 'order')].join(' · ');

  return (
    <>
      <Head>
        <title>Receipt · RestroPOS</title>
      </Head>
      <MobileShell
        gap={16}
        appBar={<AppBar title="Receipt" leading={{ kind: 'back', onBack }} trailing={<StatusPill label="PAID" />} />}
        footer={<Button label="Back to home" icon="arrow-right" href="/" />}
      >
        <section className={styles.confirmation}>
          <span className={styles.successTile} aria-hidden="true">
            <Icon name="check" size={28} />
          </span>
          <StatusPill label="SESSION CLOSED" tone="success" dot />
          <h1 className={styles.title}>You’re all paid!</h1>
          <p className={styles.message}>{`Thanks for dining at ${restaurantName}.`}</p>
        </section>
        <Card gap={11}>
          <CardHeader title={restaurantName} meta={receiptReference(sessionId)} metaVariant="mono" />
          <p className={styles.subline}>{subline}</p>
          <Divider />
          <SummaryRow label="Subtotal" value={formatCents(totals.subtotalCents, currency)} />
          <SummaryRow label="Tax" value={formatCents(totals.taxCents, currency)} />
          <Divider />
          <SummaryRow label="Total paid" value={formatCents(totals.totalCents, currency)} emphasis="total" />
          <p className={styles.method}>Visa •••• 4242</p>
        </Card>
      </MobileShell>
    </>
  );
}
