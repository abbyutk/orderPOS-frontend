import type { CSSProperties } from 'react';
import { cx } from '@/lib/cx';
import styles from './Icon.module.css';

export type IconName =
  | 'arrow-right'
  | 'back'
  | 'bag'
  | 'card'
  | 'check'
  | 'chevron-right'
  | 'dot'
  | 'flash'
  | 'fork'
  | 'help'
  | 'lock'
  | 'mail'
  | 'minus'
  | 'pin'
  | 'plus'
  | 'qr'
  | 'receipt'
  | 'ticket'
  | 'user';

interface IconProps {
  name: IconName;
  size: number;
  className?: string;
}

/**
 * Renders a Figma icon asset as a mask filled with `currentColor`, so icons
 * follow the active theme without editing the SVG files.
 */
export function Icon({ name, size, className }: IconProps) {
  const style = {
    width: size,
    height: size,
    '--icon-url': `url('/icons/${name}.svg')`,
  } as CSSProperties;
  return <span aria-hidden="true" className={cx(styles.icon, className)} style={style} />;
}
