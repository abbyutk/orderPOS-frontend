import type { CSSProperties } from 'react';
import styles from './Skeleton.module.css';

interface SkeletonProps {
  height: number;
  width?: number | string;
  radius?: number;
}

export function Skeleton({ height, width = '100%', radius = 17 }: SkeletonProps) {
  const style: CSSProperties = { height, width, borderRadius: radius };
  return <span className={styles.skeleton} style={style} aria-hidden="true" />;
}

/** Placeholder stack used while a page loads its first data. */
export function PageSkeleton() {
  return (
    <div className={styles.stack} aria-busy="true" aria-label="Loading">
      <Skeleton height={14} width={120} radius={4} />
      <Skeleton height={36} width="75%" radius={6} />
      <Skeleton height={20} width="90%" radius={4} />
      <Skeleton height={120} />
      <Skeleton height={180} />
    </div>
  );
}
