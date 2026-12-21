import type { ElementType, ReactNode } from 'react';
import { cx } from '@/lib/cx';
import styles from './Card.module.css';

interface CardProps {
  children: ReactNode;
  /** Vertical gap between children, per Figma card. */
  gap?: 0 | 7 | 8 | 11 | 12;
  as?: ElementType;
  className?: string;
}

export function Card({ children, gap = 0, as: Component = 'section', className }: CardProps) {
  return <Component className={cx(styles.card, styles[`gap${gap}`], className)}>{children}</Component>;
}

export function Divider() {
  return <hr className={styles.divider} />;
}
