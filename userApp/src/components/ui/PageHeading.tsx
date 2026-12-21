import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';
import typo from '@/styles/typography.module.css';
import styles from './PageHeading.module.css';

interface PageHeadingProps {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  align?: 'start' | 'center';
}

export function PageHeading({ eyebrow, title, description, align = 'start' }: PageHeadingProps) {
  return (
    <div className={cx(styles.heading, align === 'center' && styles.center)}>
      {eyebrow ? <p className={typo.eyebrow}>{eyebrow}</p> : null}
      <h1 className={typo.display}>{title}</h1>
      {description ? <p className={typo.lead}>{description}</p> : null}
    </div>
  );
}

interface SectionTitleProps {
  children: ReactNode;
  trailing?: ReactNode;
}

export function SectionTitle({ children, trailing }: SectionTitleProps) {
  return (
    <div className={styles.section}>
      <h2 className={typo.sectionTitle}>{children}</h2>
      {trailing}
    </div>
  );
}
