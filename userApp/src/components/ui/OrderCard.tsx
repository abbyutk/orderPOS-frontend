import { cx } from '@/lib/cx';
import { PROGRESS_STEPS, type OrderStatusView } from '@/lib/orderStatus';
import { Card } from './Card';
import { StatusPill } from './StatusPill';
import styles from './OrderCard.module.css';

interface OrderCardProps {
  title: string;
  total: string;
  itemsSummary: string;
  placedAt: string;
  status: OrderStatusView;
}

export function OrderCard({ title, total, itemsSummary, placedAt, status }: OrderCardProps) {
  return (
    <Card gap={7} as="article">
      <div className={styles.header}>
        <h3 className={styles.title}>{title}</h3>
        <span className={styles.total}>{total}</span>
      </div>
      <p className={styles.items}>{itemsSummary}</p>
      <div className={styles.meta}>
        <span className={styles.placed}>{placedAt}</span>
        <StatusPill label={status.label} tone={status.tone} variant="status" />
      </div>
      <ol className={styles.progress} aria-label={`Order progress: ${status.label}`}>
        {PROGRESS_STEPS.map((step, index) => {
          const state = status.steps[index] ?? 'upcoming';
          return (
            <li key={step} className={cx(styles.step, styles[state])} aria-current={state === 'current' ? 'step' : undefined}>
              <span className={styles.bar} />
              <span className={styles.stepLabel}>{step}</span>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
