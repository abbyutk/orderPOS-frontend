import { Button } from '@/components/ui/Button';
import { Card, Divider } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { StatusPill } from '@/components/ui/StatusPill';
import { formatDate, formatTableNumber, pluralize } from '@/lib/format';
import { formatCents } from '@/lib/money';
import type { HistoryEntry } from './historyStore';
import styles from './HistoryCard.module.css';

const STATUS = {
  paid: { label: 'PAID', tone: 'success', action: 'View receipt', path: 'receipt' },
  open: { label: 'OPEN', tone: 'primary', action: 'Back to your table', path: '' },
  closed: { label: 'CLOSED', tone: 'muted', action: 'View session', path: '' },
} as const;

export function HistoryCard({ entry }: { entry: HistoryEntry }) {
  const status = STATUS[entry.status];
  const details = [entry.tableNumber ? `Table ${formatTableNumber(entry.tableNumber)}` : 'Dine-in', pluralize(entry.orderCount, 'order')].join(' · ');
  const href = `/s/${entry.sessionId}${status.path ? `/${status.path}` : ''}`;

  return (
    <Card gap={12} as="article">
      <div className={styles.visit}>
        <span className={styles.tile} aria-hidden="true">
          <Icon name="fork" size={18} />
        </span>
        <div className={styles.text}>
          <h3 className={styles.name}>{entry.restaurantName ?? 'Restaurant'}</h3>
          <p className={styles.details}>{details}</p>
        </div>
        <StatusPill label={status.label} tone={status.tone} dot={entry.status !== 'closed'} />
      </div>
      <Divider />
      <div className={styles.summary}>
        <p className={styles.date}>{formatDate(entry.closedAt ?? entry.openedAt)}</p>
        <p className={styles.total}>{formatCents(entry.totalCents, entry.currency)}</p>
      </div>
      <Button label={status.action} icon="chevron-right" variant="secondary" href={href} />
    </Card>
  );
}
