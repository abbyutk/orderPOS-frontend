import Head from 'next/head';
import { StatePanel } from '@/components/ui/StatePanel';

export default function NotFoundPage() {
  return (
    <>
      <Head>
        <title>Page not found · RestroPOS</title>
      </Head>
      <StatePanel
        fullPage
        icon="qr"
        title="Page not found"
        message="This link doesn’t lead anywhere. Scan the QR code on your table to start ordering."
        action={{ label: 'Back to home', href: '/' }}
      />
    </>
  );
}
