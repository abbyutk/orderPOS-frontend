import Head from 'next/head';
import { useState } from 'react';
import { AppBar } from '@/components/ui/AppBar';
import { BottomNav } from '@/components/ui/BottomNav';
import { Button } from '@/components/ui/Button';
import { Card, Divider } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { ListRow } from '@/components/ui/ListRow';
import { MobileShell } from '@/components/ui/MobileShell';
import { PageHeading, SectionTitle } from '@/components/ui/PageHeading';
import styles from '@/features/account/Account.module.css';
import { clearCustomer, useCustomer } from '@/features/auth/customerStore';
import { LoginSheet } from '@/features/auth/LoginSheet';

export default function AccountPage() {
  const customer = useCustomer();
  const [loginOpen, setLoginOpen] = useState(false);

  return (
    <>
      <Head>
        <title>Account · RestroPOS</title>
      </Head>
      <MobileShell
        gap={16}
        appBar={<AppBar title="Account" leading={{ kind: 'tile', icon: 'user' }} />}
        footer={<BottomNav active="account" />}
        footerVariant="nav"
      >
        <PageHeading eyebrow="YOUR PROFILE" title="Account" description="Manage your details and payment methods." />
        <Card>
          <div className={styles.profile}>
            <span className={styles.avatar} aria-hidden="true">
              <Icon name="user" size={18} />
            </span>
            <div className={styles.details}>
              <p className={styles.name}>{customer ? customer.name : 'Guest diner'}</p>
              <p className={styles.email}>
                {customer ? `+${customer.countryCode} ${customer.phone}` : 'Log in to save orders and get 10% off your second order'}
              </p>
            </div>
          </div>
        </Card>
        {customer ? (
          <Button label="Log out" icon="lock" variant="secondary" onClick={clearCustomer} />
        ) : (
          <Button label="Log in" icon="arrow-right" onClick={() => setLoginOpen(true)} />
        )}
        <SectionTitle>Manage account</SectionTitle>
        <Card>
          <ListRow icon="user" title="Personal details" subtitle="Name and contact information" />
          <Divider />
          <ListRow icon="card" title="Payment methods" subtitle="Manage saved cards" />
          <Divider />
          <ListRow icon="mail" title="Receipt preferences" subtitle="Choose where receipts are sent" />
        </Card>
        <SectionTitle>Support</SectionTitle>
        <Card>
          <ListRow icon="help" title="Help center" subtitle="Get help with an order or payment" />
        </Card>
      </MobileShell>
      <LoginSheet open={loginOpen && !customer} onDismiss={() => setLoginOpen(false)} onSuccess={() => setLoginOpen(false)} />
    </>
  );
}
