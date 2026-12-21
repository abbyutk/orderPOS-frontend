import Link from 'next/link';
import { cx } from '@/lib/cx';
import { Icon, type IconName } from './Icon';
import styles from './BottomNav.module.css';

export type NavTab = 'scan' | 'orders' | 'account';

const TABS: { id: NavTab; label: string; href: string; icon: IconName }[] = [
  { id: 'scan', label: 'Scan', href: '/', icon: 'qr' },
  { id: 'orders', label: 'Orders', href: '/orders', icon: 'receipt' },
  { id: 'account', label: 'Account', href: '/account', icon: 'user' },
];

export function BottomNav({ active }: { active: NavTab }) {
  return (
    <nav className={styles.nav} aria-label="Primary">
      {TABS.map((tab) => {
        const isActive = tab.id === active;
        return (
          <Link
            key={tab.id}
            href={tab.href}
            className={cx(styles.tab, isActive && styles.active)}
            aria-current={isActive ? 'page' : undefined}
          >
            <span className={styles.iconTile}>
              <Icon name={tab.icon} size={19} />
            </span>
            <span className={styles.label}>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
