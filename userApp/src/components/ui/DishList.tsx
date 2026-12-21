import { Fragment, type ReactNode } from 'react';
import { cx } from '@/lib/cx';
import styles from './DishList.module.css';

interface DishListProps<T> {
  items: T[];
  getKey: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  label: string;
}

/** White card with divided rows, used by both menu variants. */
export function DishList<T>({ items, getKey, renderItem, label }: DishListProps<T>) {
  return (
    <ul className={styles.list} aria-label={label}>
      {items.map((item, index) => (
        <Fragment key={getKey(item)}>
          {index > 0 ? <li aria-hidden="true" className={styles.divider} /> : null}
          <li>{renderItem(item)}</li>
        </Fragment>
      ))}
    </ul>
  );
}

interface DishRowProps {
  name: string;
  description?: string;
  /** Shown above the name in the read-only preview. */
  eyebrow?: string;
  price: string;
  /** "preview" = price on the right; "order" = price under the text with a control. */
  variant: 'preview' | 'order';
  control?: ReactNode;
}

export function DishRow({ name, description, eyebrow, price, variant, control }: DishRowProps) {
  return (
    <div className={styles.row}>
      <div className={styles.info}>
        {eyebrow ? <p className={styles.eyebrow}>{eyebrow}</p> : null}
        <p className={styles.name}>{name}</p>
        {description ? <p className={styles.description}>{description}</p> : null}
        {variant === 'order' ? <p className={cx(styles.price, styles.priceInline)}>{price}</p> : null}
      </div>
      {variant === 'preview' ? <p className={cx(styles.price, styles.priceSide)}>{price}</p> : control}
    </div>
  );
}
