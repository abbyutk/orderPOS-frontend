import { Icon } from '@/components/ui/Icon';
import styles from './OfferCard.module.css';

interface OfferCardProps {
  title: string;
  description: string;
}

export function OfferCard({ title, description }: OfferCardProps) {
  return (
    <article className={styles.offer}>
      <span className={styles.tile} aria-hidden="true">
        <Icon name="ticket" size={18} />
      </span>
      <div className={styles.text}>
        <p className={styles.title}>{title}</p>
        <p className={styles.description}>{description}</p>
      </div>
    </article>
  );
}
