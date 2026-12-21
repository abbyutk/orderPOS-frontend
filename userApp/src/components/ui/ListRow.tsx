import Link from 'next/link';
import { cx } from '@/lib/cx';
import { Icon, type IconName } from './Icon';
import styles from './ListRow.module.css';

interface ListRowProps {
  icon: IconName;
  title: string;
  subtitle?: string;
  href?: string;
  /** "compact" = restaurant directory, "regular" = account settings. */
  size?: 'compact' | 'regular';
  tileTone?: 'primary' | 'success';
}

export function ListRow({ icon, title, subtitle, href, size = 'regular', tileTone = 'primary' }: ListRowProps) {
  const content = (
    <>
      <span className={cx(styles.tile, styles[tileTone])} aria-hidden="true">
        <Icon name={icon} size={18} />
      </span>
      <span className={styles.text}>
        <span className={styles.title}>{title}</span>
        {subtitle ? <span className={styles.subtitle}>{subtitle}</span> : null}
      </span>
      <Icon name="chevron-right" size={size === 'compact' ? 15 : 16} className={styles.chevron} />
    </>
  );
  const className = cx(styles.row, styles[size]);
  if (href) {
    return (
      <Link href={href} className={className}>
        {content}
      </Link>
    );
  }
  return <div className={className}>{content}</div>;
}
