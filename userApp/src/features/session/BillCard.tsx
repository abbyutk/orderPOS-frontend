import styles from './BillCard.module.css';

interface BillCardProps {
  amount: string;
  note: string;
}

export function BillCard({ amount, note }: BillCardProps) {
  return (
    <section className={styles.card} aria-label="Current table bill">
      <p className={styles.label}>CURRENT TABLE BILL</p>
      <p className={styles.amount}>{amount}</p>
      <p className={styles.note}>{note}</p>
    </section>
  );
}
