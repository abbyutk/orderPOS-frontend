import type { NextPageContext } from 'next';
import Head from 'next/head';
import { useEffect } from 'react';
import { StatePanel } from '@/components/ui/StatePanel';
import { logger } from '@/lib/logger';

interface ErrorPageProps {
  statusCode?: number;
}

function ErrorPage({ statusCode }: ErrorPageProps) {
  useEffect(() => {
    logger.child('error-page').error('Error page shown', { statusCode });
  }, [statusCode]);

  return (
    <>
      <Head>
        <title>Something went wrong · RestroPOS</title>
      </Head>
      <StatePanel
        fullPage
        icon="help"
        title="Something went wrong"
        message="We hit an unexpected problem. Please try again in a moment."
        action={{ label: 'Back to home', href: '/' }}
      />
    </>
  );
}

ErrorPage.getInitialProps = ({ res, err }: NextPageContext): ErrorPageProps => {
  const statusCode = res?.statusCode ?? err?.statusCode ?? 404;
  return { statusCode };
};

export default ErrorPage;
