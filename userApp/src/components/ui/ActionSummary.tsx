import styles from './ActionSummary.module.css';

interface ActionSummaryProps {
  label: string;
  value: string;
}

/** "3 items · subtotal   $27.00" row above a bottom action. */
export function ActionSummary({ label, value }: ActionSummaryProps) {
  return (
    <div className={styles.summary} aria-live="polite">
      <p className={styles.label}>{label}</p>
      <p className={styles.value}>{value}</p>
    </div>
  );
}
