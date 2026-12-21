import Head from 'next/head';
import { useRouter } from 'next/router';
import { useCallback } from 'react';
import { AppBar } from '@/components/ui/AppBar';
import { BottomNav } from '@/components/ui/BottomNav';
import { MobileShell } from '@/components/ui/MobileShell';
import { PageHeading, SectionTitle } from '@/components/ui/PageHeading';
import { useNotifications } from '@/features/notifications/NotificationProvider';
import { OfferCard } from '@/features/scan/OfferCard';
import { QrScannerCard } from '@/features/scan/QrScannerCard';
import { RestaurantDirectory } from '@/features/scan/RestaurantDirectory';

export default function ScanPage() {
  const router = useRouter();
  const { notify } = useNotifications();

  const handleToken = useCallback(
    (qrToken: string) => {
      void router.push(`/t/${encodeURIComponent(qrToken)}`);
    },
    [router],
  );

  const handleInvalid = useCallback(() => {
    notify({ title: 'Not a table code', message: 'Scan the QR code printed on your table.', tone: 'error', key: 'scan-invalid' });
  }, [notify]);

  return (
    <>
      <Head>
        <title>Scan your table · RestroPOS</title>
      </Head>
      <MobileShell
        gap={17}
        appBar={<AppBar title="Order at table" leading={{ kind: 'brand', icon: 'qr' }} />}
        footer={<BottomNav active="scan" />}
        footerVariant="nav"
      >
        <PageHeading eyebrow="DINE-IN" title="Scan your table" description="Point your camera at the QR code on your table." />
        <QrScannerCard onToken={handleToken} onInvalidCode={handleInvalid} />
        <SectionTitle>Offers</SectionTitle>
        <OfferCard title="Weekday lunch" description="Discover lunchtime offers nearby." />
        <SectionTitle>Restaurant directory</SectionTitle>
        <RestaurantDirectory />
      </MobileShell>
    </>
  );
}
