'use client';

import { useState } from 'react';
import { undoCompletion } from '@/core/store/trip.actions';
import { ConfirmCompleteDialog } from '@/modules/completion';
import { useIsLeader } from '@/modules/member';
import { Button, TickButton, Toast, cx, useToast } from '@/modules/ui-core';
import { ScheduleBlock } from '../../components/ScheduleBlock/ScheduleBlock';
import { useDirections } from '../../hooks/useDirections.hook';
import type { Block } from '../../schedule.type';
import { isExplore } from '../../utils/schedule.utils';
import { BlockDetailSheet } from '../BlockDetailSheet/BlockDetailSheet';
import { DirectionsDialog } from '../DirectionsDialog/DirectionsDialog';
import styles from './ScheduleList.module.scss';
import type { ScheduleListProps } from './ScheduleList.type';

export function ScheduleList({ blocks, memberCount, pendingIds, showExplore = true, emptyText = 'Đã xong hết các mốc trong ngày này.' }: ScheduleListProps) {
  const directions = useDirections();
  const isLeader = useIsLeader();
  const [completing, setCompleting] = useState<Block | null>(null);
  const [detail, setDetail] = useState<Block | null>(null);
  const { toast, show } = useToast();

  if (blocks.filter((b) => showExplore || !isExplore(b)).length === 0) {
    return <p className={styles.empty}>{emptyText}</p>;
  }

  return (
    <>
      <ul className={styles.list}>
        {blocks.map((block) => {
          const pending = pendingIds.has(block.id);
          return (
            <li
              key={block.id}
              className={cx(isExplore(block) && styles.subItem, isExplore(block) && !showExplore && styles.collapsed)}
              aria-hidden={isExplore(block) && !showExplore ? true : undefined}
              // Thu gọn thì không bấm / tab tới được (React 18 cần inert dạng chuỗi)
              {...(isExplore(block) && !showExplore ? ({ inert: '' } as Record<string, string>) : {})}
            >
              <div className={styles.fold}>
              <ScheduleBlock
                block={block}
                memberCount={memberCount}
                onSelect={() => setDetail(block)}
                status={pending ? (isLeader ? 'Có người báo xong · chờ bạn xác nhận' : 'Chờ nhóm trưởng xác nhận') : undefined}
                trailing={
                  <>
                    <Button variant="ghost" size="md" icon="navigate" aria-label={`Chỉ đường tới ${block.title}`} onClick={() => directions.open(block)} className={styles.navBtn} />
                    <TickButton label={`Hoàn thành ${block.title}`} pending={pending} onClick={() => setCompleting(block)} />
                  </>
                }
              />
              </div>
            </li>
          );
        })}
      </ul>

      <BlockDetailSheet
        block={detail}
        dayBlocks={blocks}
        memberCount={memberCount}
        pending={detail ? pendingIds.has(detail.id) : false}
        onClose={() => setDetail(null)}
        onDirections={(b) => { setDetail(null); directions.open(b); }}
        onComplete={(b) => { setDetail(null); setCompleting(b); }}
      />
      <DirectionsDialog block={directions.target} url={directions.url} onClose={directions.close} />
      <ConfirmCompleteDialog
        block={completing}
        onClose={() => setCompleting(null)}
        onDone={({ block, confirmed }) =>
          show(
            confirmed
              ? { message: `Đã chuyển "${block.title}" sang Đã hoàn thành`, actionLabel: 'Hoàn tác', onAction: () => undoCompletion(block.id) }
              : { message: `Đã gửi nhóm trưởng xác nhận "${block.title}"` },
          )
        }
      />
      <Toast open={Boolean(toast)} message={toast?.message ?? ''} actionLabel={toast?.actionLabel} onAction={toast?.onAction} />
    </>
  );
}
