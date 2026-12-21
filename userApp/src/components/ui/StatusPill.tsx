import type { PillTone } from '@/lib/orderStatus';
import { cx } from '@/lib/cx';
import { Icon } from './Icon';
import styles from './StatusPill.module.css';

interface StatusPillProps {
  label: string;
  tone?: PillTone;
  /** "badge" = app bar / uppercase chips, "status" = order status chips. */
  variant?: 'badge' | 'status';
  dot?: boolean;
  className?: string;
}

export function StatusPill({ label, tone = 'primary', variant = 'badge', dot = false, className }: StatusPillProps) {
  return (
    <span className={cx(styles.pill, styles[variant], styles[tone], className)}>
      {dot ? <Icon name="dot" size={6} /> : null}
      <span>{label}</span>
    </span>
  );
}
