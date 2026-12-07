'use client';

import { useMemo } from 'react';
import { useTripState } from '@/core/hooks/useTripState.hook';
import { useIsLeader } from '@/modules/member/hooks/useIsLeader.hook';
import { undoCompletion } from '@/core/store/trip.actions';
import type { Block } from '@/modules/schedule/schedule.type';
import { useTripMode } from '@/modules/schedule/hooks/useTripMode.hook';
import { dayLabel, dayNumbers, estimatePerPerson, isExplore, rangePerPerson, sortBlocks } from '@/modules/schedule/utils/schedule.utils';
import type { Completion } from '../completion.type';
import { participantsOf } from '../utils/participants.utils';
import { variance } from '../utils/variance.utils';

export interface CompletedRow {
  block: Block;
  completion: Completion;
  /** Mốc chung: những người cùng chia tiền (rỗng với mốc khám phá) */
  participants: string[];
  estimatePerPerson: number | null;
  actualPerPerson: number;
  diff: number | null;
}

export function useCompleted() {
  const state = useTripState();
  const isLeader = useIsLeader();
  const n = state.members.length;
  // Hiển thị theo chế độ như Lịch trình: Thư giãn ẩn điểm khám phá, Khám phá hiện cả hai
  const { mode, setMode, isExplore: exploring } = useTripMode();

  return useMemo(() => {
    const memberIds = state.members.map((m) => m.id);
    const rows: CompletedRow[] = sortBlocks(state.schedule)
      .filter((b) => state.completions[b.id])
      .map((block) => {
        const completion = state.completions[block.id];
        const est = estimatePerPerson(block, n);
        // Mốc khám phá: hiện giá tham khảo mỗi người, không so với dự tính quỹ
        const people = isExplore(block) ? [] : participantsOf(completion, memberIds);
        const actual = isExplore(block) ? completion.explorePerPerson ?? 0 : Math.round(completion.actualTotal / Math.max(1, people.length));
        return { block, completion, participants: people, estimatePerPerson: est, actualPerPerson: actual, diff: variance(est, actual).diff };
      });

    const groups = dayNumbers(state.schedule)
      // Giữ cả mốc khám phá trong danh sách; Thư giãn chỉ thu gọn lại (hidden) để không giật khi đổi chế độ
      .map((day) => {
        const dayRows = rows.filter((r) => r.block.day === day).map((r) => ({ ...r, hidden: !exploring && isExplore(r.block) }));
        return { day, label: dayLabel(day), rows: dayRows, hidden: dayRows.every((r) => r.hidden) };
      })
      .filter((g) => g.rows.length > 0);

    const groupRows = rows.filter((r) => !isExplore(r.block));
    const estimate = groupRows.reduce((s, r) => s + (r.estimatePerPerson ?? 0), 0);
    const actual = groupRows.reduce((s, r) => s + r.actualPerPerson, 0);
    // Còn lại theo chế độ: Khám phá cộng thêm các điểm khám phá chưa đi (mức cao)
    const remaining = state.schedule
      .filter((b) => !state.completions[b.id])
      .reduce((s, b) => s + (isExplore(b) ? (exploring ? rangePerPerson(b, n)?.[1] ?? 0 : 0) : estimatePerPerson(b, n) ?? 0), 0);

    return {
      groups,
      mode,
      setMode,
      /** Số mốc đang hiện theo chế độ */
      count: groups.reduce((s, g) => s + g.rows.filter((r) => !r.hidden).length, 0),
      /** Mốc chung (lịch chính) đã xong: dùng cho thẻ so sánh dự tính */
      groupCount: groupRows.length,
      /** Điểm khám phá đã đi: tự trả, không so với dự tính quỹ */
      checkinCount: rows.length - groupRows.length,
      estimate,
      actual,
      diff: actual - estimate,
      remaining,
      fundBalance: state.fund.balance,
      pendingCount: state.pendingCompletions.length,
      memberCount: n,
      members: state.members,
      isLeader,
      undo: undoCompletion,
    };
  }, [state, n, isLeader, mode, setMode, exploring]);
}
