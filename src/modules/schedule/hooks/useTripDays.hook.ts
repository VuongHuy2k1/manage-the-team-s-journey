'use client';

import { useMemo } from 'react';
import { useTripState } from '@/core/hooks/useTripState.hook';
import { tripDays } from '../utils/schedule.utils';

/** Các ngày của chuyến (nhóm trưởng thêm được) */
export function useTripDays() {
  const { days, schedule } = useTripState();
  return useMemo(() => tripDays(days, schedule), [days, schedule]);
}
