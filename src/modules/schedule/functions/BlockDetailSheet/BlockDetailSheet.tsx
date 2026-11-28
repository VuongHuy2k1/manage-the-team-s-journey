'use client';

import { useEffect, useState } from 'react';
import { BottomSheet, Button, Chip, Icon } from '@/modules/ui-core';
import { CATEGORY_LABEL, costText, dayLabel, fillText, isExplore, timeRangeText } from '../../utils/schedule.utils';
import type { Block } from '../../schedule.type';
import styles from './BlockDetailSheet.module.scss';
import type { BlockDetailSheetProps } from './BlockDetailSheet.type';

/** Khung giờ hai mốc có chồng lên nhau không (mốc không có giờ kết thúc coi như một điểm) */
function overlaps(a: Block, b: Block) {
  const end = (x: Block) => x.endTime ?? x.time;
  return a.time <= end(b) && b.time <= end(a);
}

/** Popup chi tiết một mốc: giờ, địa chỉ, chi phí, ghi chú, mốc liên quan của nhóm kia */
export function BlockDetailSheet({ block, dayBlocks, memberCount, onClose, onDirections, onComplete, pending }: BlockDetailSheetProps) {
  // Giữ nội dung lúc sheet đang đóng để hiệu ứng trượt xuống không bị trống
  const [shown, setShown] = useState<Block | null>(block);
  useEffect(() => {
    if (block) setShown(block);
  }, [block]);

  const b = shown;
  const sub = b ? isExplore(b) : false;
  const related = b ? dayBlocks.filter((x) => x.id !== b.id && isExplore(x) !== sub && overlaps(x, b)) : [];

  return (
    <BottomSheet
      open={Boolean(block)}
      onClose={onClose}
      label={b ? `Chi tiết ${b.title}` : 'Chi tiết mốc'}
      header={
        b && (
          <span className={styles.tags}>
            {sub ? <span className={styles.subTag}>Nhóm khám phá</span> : <span className={styles.mainTag}>Lịch chính · cả nhóm</span>}
            <Chip tone={b.category}>{CATEGORY_LABEL[b.category]}</Chip>
          </span>
        )
      }
      footer={
        b && (
          <div className={styles.actions}>
            <Button size="lg" icon="navigate" onClick={() => onDirections(b)}>
              Chỉ đường
            </Button>
            <Button size="lg" variant="primary" icon="check" block disabled={pending} onClick={() => onComplete(b)}>
              {pending ? 'Đang chờ xác nhận' : 'Báo đã xong'}
            </Button>
          </div>
        )
      }
    >
      {b && (
        <div className={styles.body}>
          <div className={styles.when}>
            <span className={styles.time}>{timeRangeText(b) || '—'}</span>
            <span className={styles.day}>{dayLabel(b.day)}</span>
          </div>
          <h2 className={styles.title}>{fillText(b.title, memberCount)}</h2>

          <dl className={styles.rows}>
            {b.address && (
              <div className={styles.row}>
                <dt><Icon name="pin" size={16} /><span>Địa chỉ</span></dt>
                <dd>{b.address}</dd>
              </div>
            )}
            <div className={styles.row}>
              <dt><Icon name="coin" size={16} /><span>Chi phí</span></dt>
              <dd className={styles.mono}>{costText(b, memberCount)}</dd>
            </div>
          </dl>

          <div className={styles.note}>
            <span className={styles.noteLabel}><Icon name="info" size={14} /> Ghi chú</span>
            <p>{b.note ? fillText(b.note, memberCount) : 'Chưa có ghi chú cho mốc này.'}</p>
          </div>

          {related.length > 0 && (
            <div className={sub ? styles.relatedMain : styles.relatedSub}>
              <span className={styles.relatedLabel}>{sub ? 'Lúc này cả nhóm đang' : 'Cùng lúc, nhóm khám phá đi'}</span>
              {related.map((r) => (
                <span key={r.id} className={styles.relatedItem}>
                  <b>{timeRangeText(r)}</b> {fillText(r.title, memberCount)}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </BottomSheet>
  );
}
