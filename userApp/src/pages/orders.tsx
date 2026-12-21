import Head from 'next/head';
import { useMemo } from 'react';
import { AppBar } from '@/components/ui/AppBar';
import { BottomNav } from '@/components/ui/BottomNav';
import { MobileShell } from '@/components/ui/MobileShell';
import { PageHeading, SectionTitle } from '@/components/ui/PageHeading';
import { StatePanel } from '@/components/ui/StatePanel';
import { HistoryCard } from '@/features/history/HistoryCard';
import { sortByRecent, useHistory } from '@/features/history/historyStore';

export default function PastOrdersPage() {
  const history = useHistory();
  const entries = useMemo(() => sortByRecent(history), [history]);

  return (
    <>
      <Head>
        <title>Past orders · RestroPOS</title>
      </Head>
      <MobileShell
        gap={16}
        appBar={<AppBar title="Orders" leading={{ kind: 'tile', icon: 'receipt' }} />}
        footer={<BottomNav active="orders" />}
        footerVariant="nav"
      >
        <PageHeading eyebrow="DINING HISTORY" title="Past orders" description="Find previous table sessions and their receipts." />
        <SectionTitle>Recent sessions</SectionTitle>
        {entries.length === 0 ? (
          <StatePanel
            icon="receipt"
            title="No table sessions yet"
            message="Sessions you open on this device will show up here with their receipts."
            action={{ label: 'Scan a table', href: '/' }}
          />
        ) : (
          entries.map((entry) => <HistoryCard key={entry.sessionId} entry={entry} />)
        )}
      </MobileShell>
    </>
  );
}
