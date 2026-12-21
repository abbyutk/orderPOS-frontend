import Head from 'next/head';
import { AppBar } from '@/components/ui/AppBar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { InfoNotice } from '@/components/ui/InfoNotice';
import { MobileShell } from '@/components/ui/MobileShell';
import { PageHeading, SectionTitle } from '@/components/ui/PageHeading';
import { StatusPill } from '@/components/ui/StatusPill';
import { useBack } from '@/hooks/useBack';
import { formatTableNumber } from '@/lib/format';
import type { Outlet } from '@/types/api';
import styles from './RestaurantDetailsView.module.css';

interface RestaurantDetailsViewProps {
  outlet: Outlet;
  /** "table" = opened from a table QR; "outlet" = opened from the directory. */
  mode: 'table' | 'outlet';
  tableNumber?: string;
  ctaHref: string;
}

export function RestaurantDetailsView({ outlet, mode, tableNumber, ctaHref }: RestaurantDetailsViewProps) {
  const onBack = useBack('/');
  const table = tableNumber ? formatTableNumber(tableNumber) : undefined;
  const isTable = mode === 'table';

  return (
    <>
      <Head>
        <title>{`${outlet.name} · RestroPOS`}</title>
      </Head>
      <MobileShell
        gap={16}
        appBar={
          <AppBar
            title="Restaurant details"
            leading={{ kind: 'back', onBack }}
            trailing={isTable ? <StatusPill label="QR SCANNED" /> : undefined}
          />
        }
        footer={<Button label={isTable ? 'View menu' : 'Scan table QR'} href={ctaHref} icon="arrow-right" />}
      >
        <PageHeading eyebrow="WELCOME TO" title={outlet.name} description={outlet.cuisine} />

        <div className={styles.hero}>
          <p className={styles.heroEyebrow}>{outlet.name.toUpperCase()}</p>
          <p className={styles.heroTitle}>{table ? `TABLE ${table}` : 'DINE-IN'}</p>
        </div>

        <Card>
          <div className={styles.location}>
            <span className={styles.locationTile} aria-hidden="true">
              <Icon name="pin" size={18} />
            </span>
            <div className={styles.locationText}>
              <p className={styles.locationTitle}>{table ? `Dine-in · Table ${table}` : 'Dine-in'}</p>
              <p className={styles.locationSubtitle}>
                {isTable ? 'Table identified from your QR code.' : 'Scan the QR code on your table to order.'}
              </p>
            </div>
          </div>
        </Card>

        {outlet.description ? (
          <>
            <SectionTitle>About the kitchen</SectionTitle>
            <p className={styles.about}>{outlet.description}</p>
          </>
        ) : null}

        {isTable ? (
          <InfoNotice icon="fork" title="Browse before you order" message="You can explore the full menu before opening a table session." />
        ) : null}
      </MobileShell>
    </>
  );
}
