import { Chip, cx } from '@/modules/ui-core';
import { CATEGORY_LABEL, costText, fillText, isExplore, timeRangeText } from '../../utils/schedule.utils';
import styles from './ScheduleBlock.module.scss';
import type { ScheduleBlockProps } from './ScheduleBlock.type';

export function ScheduleBlock({ block, memberCount, leading, trailing, badge, oldTime, tone = 'default', status, onSelect }: ScheduleBlockProps) {
  const cost = costText(block, memberCount);
  const noPrice = !block.estimate && !block.costLabel;
  const sub = isExplore(block);
  const body = (
    <>
      <span className={styles.meta}>
        {block.time && <span className={styles.time}>{timeRangeText(block)}</span>}
        {oldTime && <span className={styles.oldTime}>{oldTime}</span>}
        {sub ? <span className={styles.subTag}>Nhóm khám phá</span> : <Chip tone={block.category}>{CATEGORY_LABEL[block.category]}</Chip>}
      </span>
      <span className={styles.title}>{fillText(block.title, memberCount)}</span>
      {block.address && <span className={styles.address}>{block.address}</span>}
      <span className={cx(styles.cost, noPrice && styles.noPrice)}>{cost}</span>
      {sub && block.note && <span className={cx(styles.subNote, onSelect && styles.subNoteShort)}>{fillText(block.note, memberCount)}</span>}
      {status && <span className={styles.status}>{status}</span>}
    </>
  );

  return (
    <div className={cx(styles.block, sub && styles.sub, styles[tone])}>
      {leading}
      {onSelect ? (
        <button type="button" className={cx(styles.body, styles.clickable)} onClick={onSelect}>
          {body}
        </button>
      ) : (
        <div className={styles.body}>{body}</div>
      )}
      {badge && <span className={styles.badge}>{badge}</span>}
      {trailing}
    </div>
  );
}
