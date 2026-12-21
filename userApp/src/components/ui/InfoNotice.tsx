import { cx } from '@/lib/cx';
import { Icon, type IconName } from './Icon';
import styles from './InfoNotice.module.css';

interface InfoNoticeProps {
  icon: IconName;
  title: string;
  message: string;
  tone?: 'primary' | 'success';
  role?: 'status' | 'alert';
}

export function InfoNotice({ icon, title, message, tone = 'primary', role }: InfoNoticeProps) {
  return (
    <div className={cx(styles.notice, styles[tone])} role={role}>
      <Icon name={icon} size={20} className={styles.icon} />
      <div className={styles.message}>
        <p className={styles.title}>{title}</p>
        <p className={styles.body}>{message}</p>
      </div>
    </div>
  );
}
