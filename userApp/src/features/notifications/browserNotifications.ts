import { logger } from '@/lib/logger';

const log = logger.child('notifications');

/** False on iOS Safari tabs (only installed PWAs expose Notification). */
export function isSystemNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

/** Must be called from a user gesture (e.g. "Start ordering"). Never throws. */
export async function requestSystemNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!isSystemNotificationSupported()) return 'unsupported';
  if (Notification.permission !== 'default') return Notification.permission;
  try {
    const result = await Notification.requestPermission();
    log.info('Notification permission resolved', { result });
    return result;
  } catch (err) {
    log.warn('Notification permission request failed', undefined, err);
    return 'denied';
  }
}

/** Shows an OS notification only while the page is hidden; the in-app toast covers the visible case. */
export function showSystemNotification(title: string, body: string, tag?: string): boolean {
  if (!isSystemNotificationSupported() || Notification.permission !== 'granted') return false;
  if (typeof document !== 'undefined' && !document.hidden) return false;
  try {
    const notification = new Notification(title, { body, tag, icon: '/icons/receipt.svg' });
    notification.onclick = () => {
      window.focus();
      notification.close();
    };
    return true;
  } catch (err) {
    // Android Chrome throws here and requires a service worker registration.
    log.warn('System notification failed', { tag }, err);
    return false;
  }
}

export function vibrate(pattern: number | number[] = 60): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(pattern);
  } catch {
    // Vibration is best-effort.
  }
}
