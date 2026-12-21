import { useRouter } from 'next/router';
import { useCallback } from 'react';

/** Goes back within the app, or to `fallback` when the page was opened directly (e.g. from a QR). */
export function useBack(fallback: string): () => void {
  const router = useRouter();
  return useCallback(() => {
    const cameFromApp = typeof window !== 'undefined' && window.history.length > 1 && document.referrer.startsWith(window.location.origin);
    if (cameFromApp) router.back();
    else void router.replace(fallback);
  }, [router, fallback]);
}
