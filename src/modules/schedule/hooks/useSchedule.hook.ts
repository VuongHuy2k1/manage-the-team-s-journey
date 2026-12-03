'use client';

import { useMemo, useState } from 'react';
import { SEED_SCHEDULE_VERSION } from '@/core/data/seed.data';
import { useTripState } from '@/core/hooks/useTripState.hook';
import { currentVersionNumber } from '@/modules/proposal/utils/version.utils';
import type { DayNumber } from '../schedule.type';
import { blocksOfDay, isExplore, mainBlocks, sumPerPerson, sumRangeForMode } from '../utils/schedule.utils';
import { useTripDays } from './useTripDays.hook';
import { useTripMode } from './useTripMode.hook';

export function useSchedule(initialDay: DayNumber = 1) {
  const state = useTripState();
  const memberCount = state.members.length;
  const days = useTripDays();
  const [pickedDay, setDay] = useState<DayNumber>(initialDay);
  // Ngày đang xem có thể vừa bị bỏ
  const day = Math.min(pickedDay, days.length);

  const { mode, setMode, isExplore: exploring } = useTripMode();
  const allDayBlocks = useMemo(() => blocksOfDay(state.schedule, day), [state.schedule, day]);
  /** Thư giãn: chỉ lịch chính · Khám phá: lịch chính + lịch phụ khám phá */
  const dayBlocks = useMemo(() => (exploring ? allDayBlocks : mainBlocks(allDayBlocks)), [allDayBlocks, exploring]);
  const remaining = useMemo(() => dayBlocks.filter((b) => !state.completions[b.id]), [dayBlocks, state.completions]);
  /** Danh sách hiển thị luôn có mốc khám phá; ở Thư giãn chỉ thu gọn lại để đổi chế độ không bị giật */
  const listBlocks = useMemo(() => allDayBlocks.filter((b) => !state.completions[b.id]), [allDayBlocks, state.completions]);
  const pendingIds = useMemo(() => new Set(state.pendingCompletions.map((p) => p.blockId)), [state.pendingCompletions]);

  const dayMeta = days[day - 1];
  const pendingRequestCount = state.requests.filter((r) => r.status === 'pending').length;
  const hasDraft = Boolean(state.drafts[state.currentMemberId]);

  return {
    mode,
    setMode,
    exploreCount: allDayBlocks.filter(isExplore).length,
    /** Lịch trên Firebase cũ hơn lịch mẫu trong code: nhóm trưởng cần nạp lại */
    needsNewSchedule: state.schedule.length > 0 && (state.scheduleSeed ?? 0) < SEED_SCHEDULE_VERSION,
    day,
    setDay,
    dayMeta,
    days,
    memberCount,
    remaining,
    listBlocks,
    exploring,
    doneCount: dayBlocks.length - remaining.length,
    pendingIds,
    pendingCompletionCount: state.pendingCompletions.length,
    dayEstimatePerPerson: sumPerPerson(dayBlocks, memberCount),
    /** Dự tính theo chế độ đang xem */
    dayRangePerPerson: sumRangeForMode(dayBlocks, memberCount, exploring),
    tripRangePerPerson: sumRangeForMode(state.schedule, memberCount, exploring),
    tripEstimatePerPerson: sumPerPerson(state.schedule, memberCount),
    fundBalance: state.fund.balance,
    versionNumber: currentVersionNumber(state.versions),
    pendingRequestCount,
    hasDraft,
  };
}
