import { Icon } from './Icon';
import styles from './QuantityStepper.module.css';

interface QuantityStepperProps {
  itemName: string;
  quantity: number;
  onIncrement: () => void;
  onDecrement: () => void;
  max?: number;
}

export function QuantityStepper({ itemName, quantity, onIncrement, onDecrement, max = 99 }: QuantityStepperProps) {
  if (quantity <= 0) {
    return (
      <div className={styles.control}>
        <button type="button" className={styles.add} onClick={onIncrement} aria-label={`Add ${itemName}`}>
          <Icon name="plus" size={14} />
          <span className={styles.addLabel}>Add</span>
        </button>
      </div>
    );
  }

  return (
    <div className={styles.control} role="group" aria-label={`${itemName} quantity`}>
      <button type="button" className={styles.step} onClick={onDecrement} aria-label={`Remove one ${itemName}`}>
        <Icon name="minus" size={15} />
      </button>
      <span className={styles.count} aria-live="polite">
        {quantity}
      </span>
      <button
        type="button"
        className={styles.step}
        onClick={onIncrement}
        disabled={quantity >= max}
        aria-label={`Add one ${itemName}`}
      >
        <Icon name="plus" size={14} />
      </button>
    </div>
  );
}
