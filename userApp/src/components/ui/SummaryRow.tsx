import { cx } from '@/lib/cx';
import styles from './SummaryRow.module.css';

interface SummaryRowProps {
  label: string;
  value: string;
  emphasis?: 'default' | 'total';
}

/** Label/amount row used in bills, receipts and order estimates. */
export function SummaryRow({ label, value, emphasis = 'default' }: SummaryRowProps) {
  return (
    <div className={cx(styles.row, emphasis === 'total' && styles.total)}>
      <span className={styles.label}>{label}</span>
      <span className={styles.value}>{value}</span>
    </div>
  );
}

interface CardHeaderProps {
  title: string;
  meta: string;
  metaVariant?: 'label' | 'mono';
}

/** "Your items · 3 items", "Baja Verde · #BV-0802" */
export function CardHeader({ title, meta, metaVariant = 'label' }: CardHeaderProps) {
  return (
    <div className={styles.header}>
      <h2 className={styles.headerTitle}>{title}</h2>
      <span className={cx(styles.meta, metaVariant === 'mono' && styles.metaMono)}>{meta}</span>
    </div>
  );
}
