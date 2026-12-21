import Head from 'next/head';
import { AppBar } from '@/components/ui/AppBar';
import { BottomNav } from '@/components/ui/BottomNav';
import { Card, Divider } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { ListRow } from '@/components/ui/ListRow';
import { MobileShell } from '@/components/ui/MobileShell';
import { PageHeading, SectionTitle } from '@/components/ui/PageHeading';
import styles from '@/features/account/Account.module.css';

/** Static per Figma until customer accounts exist in the backend. */
export default function AccountPage() {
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
              <p className={styles.name}>Alex Morgan</p>
              <p className={styles.email}>alex.morgan@example.com</p>
            </div>
          </div>
        </Card>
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
    </>
  );
}
