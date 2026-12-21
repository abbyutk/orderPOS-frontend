import '@/styles/tokens.css';
import '@/styles/themes/diwali.css';
import '@/styles/themes/christmas.css';
import '@/styles/globals.css';

import type { AppProps } from 'next/app';
import { Epilogue, Spline_Sans_Mono } from 'next/font/google';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useEffect } from 'react';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { MobileShell } from '@/components/ui/MobileShell';
import { PageSkeleton } from '@/components/ui/Skeleton';
import { validateConfig } from '@/config/env';
import { NotificationProvider } from '@/features/notifications/NotificationProvider';
import { SessionProvider } from '@/features/session/SessionProvider';
import { firstParam } from '@/lib/format';
import { installGlobalErrorHandlers, logger } from '@/lib/logger';

const epilogue = Epilogue({ subsets: ['latin'], weight: ['400', '600', '700'], display: 'swap' });
const splineMono = Spline_Sans_Mono({ subsets: ['latin'], weight: ['500'], display: 'swap' });

const fontVariables = `:root{--font-epilogue:${epilogue.style.fontFamily};--font-spline-mono:${splineMono.style.fontFamily};}`;

export default function App({ Component, pageProps }: AppProps) {
  const router = useRouter();
  const isSessionRoute = router.pathname.startsWith('/s/[sessionId]');
  const sessionId = isSessionRoute ? firstParam(router.query.sessionId) : undefined;

  useEffect(() => {
    const uninstall = installGlobalErrorHandlers();
    for (const problem of validateConfig()) logger.warn('Configuration problem', { problem });
    return uninstall;
  }, []);

  const page = <Component {...pageProps} />;

  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <title>RestroPOS</title>
      </Head>
      <style dangerouslySetInnerHTML={{ __html: fontVariables }} />
      <ErrorBoundary>
        <NotificationProvider>
          {!isSessionRoute ? (
            page
          ) : sessionId ? (
            <SessionProvider key={sessionId} sessionId={sessionId}>
              {page}
            </SessionProvider>
          ) : (
            <MobileShell>
              <PageSkeleton />
            </MobileShell>
          )}
        </NotificationProvider>
      </ErrorBoundary>
    </>
  );
}
