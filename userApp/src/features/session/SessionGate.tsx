import type { ReactNode } from 'react';
import { PageError, PageLoading } from '@/components/PageStatus';
import type { Session } from '@/types/api';
import { useSessionContext, type SessionContextValue } from './SessionProvider';

interface SessionGateProps {
  title: string;
  children: (context: SessionContextValue & { session: Session }) => ReactNode;
}

/** Shows loading / not-found states until the session snapshot is available. */
export function SessionGate({ title, children }: SessionGateProps) {
  const context = useSessionContext();
  const { session, loadState, error, refresh } = context;

  if (!session) {
    if (loadState === 'error') {
      return (
        <PageError
          title={title}
          error={error}
          notFound={{ icon: 'receipt', title: 'Session not found', message: 'This table session doesn’t exist or has expired.' }}
          onRetry={() => void refresh()}
        />
      );
    }
    return <PageLoading title={title} />;
  }
  return <>{children({ ...context, session })}</>;
}
