import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';
import styles from './MobileShell.module.css';

interface MobileShellProps {
  appBar?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  /** Vertical gap between main content blocks, per Figma screen. */
  gap?: 13 | 16 | 17;
  footerVariant?: 'actions' | 'nav';
  mainClassName?: string;
}

/** Page frame: sticky app bar, scrollable content and sticky bottom actions. */
export function MobileShell({
  appBar,
  footer,
  children,
  gap = 16,
  footerVariant = 'actions',
  mainClassName,
}: MobileShellProps) {
  return (
    <div className={styles.shell}>
      {appBar ? <header className={styles.header}>{appBar}</header> : null}
      <main className={cx(styles.main, styles[`gap${gap}`], mainClassName)}>{children}</main>
      {footer ? (
        <footer className={cx(styles.footer, footerVariant === 'nav' ? styles.footerNav : styles.footerActions)}>
          {footer}
        </footer>
      ) : null}
    </div>
  );
}
