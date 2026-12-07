'use client';

import { useState } from 'react';
import { memberName } from '@/modules/member';
import { indexMembers } from '@/modules/member/utils/role.utils';
import { Button, cx, formatK } from '@/modules/ui-core';
import { CompletedItem } from '../../components/CompletedItem/CompletedItem';
import type { CompletedRow } from '../../hooks/useCompleted.hook';
import { useCompleted } from '../../hooks/useCompleted.hook';
import { fillText, isExplore } from '@/modules/schedule/utils/schedule.utils';
import { ParticipantsSheet } from '../ParticipantsSheet/ParticipantsSheet';
import styles from './CompletedList.module.scss';
import type { CompletedListProps } from './CompletedList.type';

export function CompletedList({ emptyHref }: CompletedListProps) {
  const data = useCompleted();
  const byId = indexMembers(data.members);
  const [editing, setEditing] = useState<CompletedRow | null>(null);

  const payText = (row: CompletedRow) => {
    if (isExplore(row.block)) {
      const c = row.completion;
      const goers = c.exploreMembers?.length ?? c.exploreHeadcount ?? 0;
      return `Khám phá · ${c.explorePaidBy ? `${memberName(byId, c.explorePaidBy)} trả` : 'tự trả'}${goers ? ` · ${goers} người đi` : ''}`;
    }
    const total = formatK(row.completion.actualTotal);
    // Chỉ một phần nhóm tham gia: hiện số người chia
    const who = row.participants.length < data.memberCount ? ` · ${row.participants.length}/${data.memberCount} người` : '';
    if (row.completion.payMethod === 'fund') return `Trừ quỹ ${total}${who}`;
    if (row.completion.payMethod === 'advance') return `${memberName(byId, row.completion.paidBy)} đại diện trả ${total}${who}`;
    return `Ai nấy trả${who}`;
  };

  if (data.count === 0) {
    return (
      <div className={styles.empty}>
        <p>Chưa có mốc nào hoàn thành. Tick vòng tròn bên phải mỗi mốc trong lịch trình khi xong.</p>
        <Button href={emptyHref} variant="primary">Xem lịch trình</Button>
      </div>
    );
  }

  return (
    <div className={styles.list}>
      {data.groups.map((group) => (
        <section key={group.day} className={cx(styles.group, group.hidden && styles.collapsed)} aria-label={group.label} aria-hidden={group.hidden || undefined}>
          <div className={styles.fold}>
          <h2 className={styles.groupTitle}>{group.label}</h2>
          {group.rows.map((row) => (
            <div key={row.block.id} className={cx(styles.row, row.hidden && styles.collapsed)} aria-hidden={row.hidden || undefined}>
            <div className={styles.fold}>
            <CompletedItem
              title={fillText(row.block.title, data.memberCount)}
              meta={[row.block.time, payText(row)].filter(Boolean).join(' · ')}
              actualPerPerson={row.actualPerPerson}
              estimatePerPerson={row.estimatePerPerson}
              checkin={isExplore(row.block)}
              diff={row.diff}
              trailing={
                data.isLeader ? (
                  <span className={styles.actions}>
                    <Button variant="ghost" size="sm" icon="edit" aria-label={`Sửa tiền và người tham gia ${row.block.title}`} onClick={() => setEditing(row)} />
                    <Button variant="ghost" size="sm" icon="refresh" aria-label={`Hoàn tác ${row.block.title}`} onClick={() => data.undo(row.block.id)} />
                  </span>
                ) : undefined
              }
            />
            </div>
            </div>
          ))}
          </div>
        </section>
      ))}
      <ParticipantsSheet row={editing} onClose={() => setEditing(null)} />
    </div>
  );
}
