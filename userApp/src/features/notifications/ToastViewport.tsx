import { cx } from '@/lib/cx';
import { Icon } from '@/components/ui/Icon';
import type { Toast } from './NotificationProvider';
import styles from './ToastViewport.module.css';

interface ToastViewportProps {
  toasts: Toast[];
  onDismiss: (id: number) => void;
}

export function ToastViewport({ toasts, onDismiss }: ToastViewportProps) {
  return (
    <div className={styles.viewport} role="status" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => (
        <div key={toast.id} className={cx(styles.toast, styles[toast.tone])}>
          <span className={styles.accent} aria-hidden="true" />
          <div className={styles.text}>
            <p className={styles.title}>{toast.title}</p>
            {toast.message ? <p className={styles.message}>{toast.message}</p> : null}
          </div>
          <button type="button" className={styles.close} onClick={() => onDismiss(toast.id)} aria-label="Dismiss notification">
            <Icon name="plus" size={14} className={styles.closeIcon} />
          </button>
        </div>
      ))}
    </div>
  );
}
