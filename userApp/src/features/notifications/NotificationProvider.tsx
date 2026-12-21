import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ToastViewport } from './ToastViewport';
import { showSystemNotification, vibrate } from './browserNotifications';

export type ToastTone = 'info' | 'success' | 'error';

export interface ToastInput {
  title: string;
  message?: string;
  tone?: ToastTone;
  /** Also raise an OS notification when the page is in the background. */
  system?: boolean;
  /** Toasts with the same key replace each other instead of stacking. */
  key?: string;
  durationMs?: number;
}

export interface Toast extends Required<Pick<ToastInput, 'title' | 'tone'>> {
  id: number;
  message?: string;
  key?: string;
}

interface NotificationContextValue {
  notify: (input: ToastInput) => void;
  dismiss: (id: number) => void;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

const MAX_TOASTS = 3;
const DEFAULT_DURATION_MS = 5000;

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: number) => {
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const notify = useCallback(
    (input: ToastInput) => {
      const id = nextId.current++;
      const toast: Toast = { id, title: input.title, message: input.message, tone: input.tone ?? 'info', key: input.key };
      setToasts((current) => {
        const withoutDuplicate = input.key ? current.filter((item) => item.key !== input.key) : current;
        return [...withoutDuplicate, toast].slice(-MAX_TOASTS);
      });
      timers.current.set(id, setTimeout(() => dismiss(id), input.durationMs ?? DEFAULT_DURATION_MS));
      if (input.system) {
        showSystemNotification(input.title, input.message ?? '', input.key);
        vibrate();
      }
    },
    [dismiss],
  );

  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach((timer) => clearTimeout(timer));
      pending.clear();
    };
  }, []);

  const value = useMemo(() => ({ notify, dismiss }), [notify, dismiss]);

  return (
    <NotificationContext.Provider value={value}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismiss} />
    </NotificationContext.Provider>
  );
}

export function useNotifications(): NotificationContextValue {
  const context = useContext(NotificationContext);
  if (!context) throw new Error('useNotifications must be used inside NotificationProvider');
  return context;
}
