import { AppBar } from '@/components/ui/AppBar';
import { MobileShell } from '@/components/ui/MobileShell';
import { PageSkeleton } from '@/components/ui/Skeleton';
import { StatePanel } from '@/components/ui/StatePanel';
import type { IconName } from '@/components/ui/Icon';
import { useBack } from '@/hooks/useBack';
import { ApiError, toUserMessage } from '@/lib/api/errors';

interface PageLoadingProps {
  title: string;
  backTo?: string;
}

function BackBar({ title, backTo = '/' }: PageLoadingProps) {
  const onBack = useBack(backTo);
  return <AppBar title={title} leading={{ kind: 'back', onBack }} />;
}

export function PageLoading({ title, backTo }: PageLoadingProps) {
  return (
    <MobileShell appBar={<BackBar title={title} backTo={backTo} />}>
      <PageSkeleton />
    </MobileShell>
  );
}

interface PageErrorProps extends PageLoadingProps {
  error: unknown;
  /** Copy for a 4xx (e.g. unknown QR token); network and 5xx errors get a retry. */
  notFound: { icon: IconName; title: string; message: string };
  onRetry?: () => void;
}

export function PageError({ title, backTo, error, notFound, onRetry }: PageErrorProps) {
  const isClientError = error instanceof ApiError && error.status >= 400 && error.status < 500;
  return (
    <MobileShell appBar={<BackBar title={title} backTo={backTo} />}>
      {isClientError ? (
        <StatePanel icon={notFound.icon} title={notFound.title} message={notFound.message} action={{ label: 'Back to home', href: '/' }} />
      ) : (
        <StatePanel
          icon="help"
          title="Couldn’t load this page"
          message={toUserMessage(error)}
          action={onRetry ? { label: 'Try again', onClick: onRetry } : { label: 'Back to home', href: '/' }}
        />
      )}
    </MobileShell>
  );
}
