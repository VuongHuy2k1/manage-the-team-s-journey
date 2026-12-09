'use client';

import { useMemo } from 'react';
import { useTripState } from '@/core/hooks/useTripState.hook';
import { deleteSettlement, recordSettlement } from '@/core/store/trip.actions';
import { indexMembers } from '@/modules/member/utils/role.utils';
import { buildBills } from '../utils/bill.utils';

/** Hoá đơn từng người, chốt qua quỹ: mỗi người chỉ nộp thêm hoặc rút tiền thừa */
export function useBills() {
  const { schedule, completions, members, removedMembers, fund, leaderIds, currentMemberId: me } = useTripState();
  return useMemo(() => {
    const bills = buildBills({ schedule, completions, members, fund });
    const byId = indexMembers([...members, ...removedMembers]);
    const list = Object.values(bills);
    const totalDeposit = list.reduce((s, b) => s + b.toDeposit, 0);
    const totalWithdraw = list.reduce((s, b) => s + b.toWithdraw, 0);
    return {
      bills,
      me,
      myBill: bills[me] ?? null,
      isLeader: leaderIds.includes(me),
      members,
      byId,
      memberCount: Math.max(1, members.length),
      nameOf: (id: string) => byId[id]?.name ?? 'Ai đó',
      momo: fund.momo,
      fundBalance: fund.balance,
      totalDeposit,
      totalWithdraw,
      /** Quỹ còn bao nhiêu sau khi mọi người nộp / rút xong (lệch 0 là do điều chỉnh số dư tay hoặc làm tròn) */
      balanceAfterSettle: fund.balance + totalDeposit - totalWithdraw,
      settle: recordSettlement,
      undoSettle: deleteSettlement,
    };
  }, [schedule, completions, members, removedMembers, fund, leaderIds, me]);
}
