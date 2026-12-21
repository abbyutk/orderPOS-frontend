import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';
import { Icon, type IconName } from './Icon';
import styles from './AppBar.module.css';

type Leading =
  | { kind: 'back'; onBack: () => void; label?: string }
  | { kind: 'brand'; icon: IconName }
  | { kind: 'tile'; icon: IconName };

interface AppBarProps {
  title: string;
  leading: Leading;
  trailing?: ReactNode;
}

export function AppBar({ title, leading, trailing }: AppBarProps) {
  const isBrand = leading.kind === 'brand';
  return (
    <div className={styles.bar}>
      <div className={styles.title}>
        {leading.kind === 'back' ? (
          <button type="button" className={styles.tile} onClick={leading.onBack} aria-label={leading.label ?? 'Go back'}>
            <Icon name="back" size={18} />
          </button>
        ) : (
          <span className={cx(styles.tile, isBrand && styles.brand)} aria-hidden="true">
            <Icon name={leading.icon} size={18} />
          </span>
        )}
        <p className={cx(styles.text, isBrand && styles.brandText)}>{title}</p>
      </div>
      {trailing}
    </div>
  );
}
