import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import styles from './PaymentMethodCard.module.css';

/** Static until a payment-method API exists. */
export function PaymentMethodCard() {
  return (
    <Card>
      <div className={styles.method}>
        <span className={styles.tile} aria-hidden="true">
          <Icon name="card" size={18} />
        </span>
        <div className={styles.text}>
          <p className={styles.title}>Visa ending in 4242</p>
          <p className={styles.subtitle}>Saved payment method</p>
        </div>
        <Icon name="check" size={19} className={styles.check} />
      </div>
    </Card>
  );
}
