import Link from 'next/link';
import type { MouseEventHandler } from 'react';
import { cx } from '@/lib/cx';
import { Icon, type IconName } from './Icon';
import styles from './Button.module.css';

interface BaseProps {
  label: string;
  icon?: IconName;
  variant?: 'primary' | 'secondary';
  className?: string;
}

interface ActionProps extends BaseProps {
  onClick: MouseEventHandler<HTMLButtonElement>;
  disabled?: boolean;
  loading?: boolean;
  loadingLabel?: string;
  href?: never;
}

interface LinkProps extends BaseProps {
  href: string;
  onClick?: never;
  disabled?: never;
  loading?: never;
  loadingLabel?: never;
}

export type ButtonProps = ActionProps | LinkProps;

export function Button(props: ButtonProps) {
  const { label, icon, variant = 'primary', className } = props;
  const classes = cx(styles.button, styles[variant], className);
  const content = (busy: boolean, text: string) => (
    <>
      <span className={styles.label}>{text}</span>
      {busy ? <span className={styles.spinner} aria-hidden="true" /> : icon ? <Icon name={icon} size={20} /> : null}
    </>
  );

  if (props.href !== undefined) {
    return (
      <Link href={props.href} className={classes}>
        {content(false, label)}
      </Link>
    );
  }

  const busy = Boolean(props.loading);
  return (
    <button
      type="button"
      className={classes}
      onClick={props.onClick}
      disabled={props.disabled || busy}
      aria-busy={busy || undefined}
    >
      {content(busy, busy && props.loadingLabel ? props.loadingLabel : label)}
    </button>
  );
}
