import styles from './DayHeader.module.scss';
import type { DayHeaderProps } from './DayHeader.type';

export function DayHeader({ title, totalText, scope }: DayHeaderProps) {
  return (
    <div className={styles.head}>
      <h2 className={styles.title}>{title}</h2>
      <span className={styles.total}>
        Dự tính {totalText} / người
        {scope && <span className={styles.scope}>{scope}</span>}
      </span>
    </div>
  );
}
