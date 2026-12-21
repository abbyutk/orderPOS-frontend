import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import styles from './StatePanel.module.css';

type Action = { label: string; onClick: () => void; href?: never } | { label: string; href: string; onClick?: never };

interface StatePanelProps {
  icon: IconName;
  title: string;
  message: string;
  action?: Action;
  /** Renders as a centered standalone page (used outside MobileShell). */
  fullPage?: boolean;
}

/** Empty, error and "nothing here yet" states. */
export function StatePanel({ icon, title, message, action, fullPage = false }: StatePanelProps) {
  const panel = (
    <div className={styles.panel} role={fullPage ? 'alert' : undefined}>
      <span className={styles.tile} aria-hidden="true">
        <Icon name={icon} size={18} />
      </span>
      <p className={styles.title}>{title}</p>
      <p className={styles.message}>{message}</p>
      {action ? (
        <div className={styles.action}>
          {action.href !== undefined ? (
            <Button label={action.label} href={action.href} variant="secondary" icon="arrow-right" />
          ) : (
            <Button label={action.label} onClick={action.onClick} variant="secondary" icon="arrow-right" />
          )}
        </div>
      ) : null}
    </div>
  );
  return fullPage ? <div className={styles.page}>{panel}</div> : panel;
}
