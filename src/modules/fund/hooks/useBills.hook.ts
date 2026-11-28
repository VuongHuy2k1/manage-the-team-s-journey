'use client';

import { useMemo } from 'react';
import { useTripState } from '@/core/hooks/useTripState.hook';
import { indexMembers } from '@/modules/member/utils/role.utils';
import { buildBills, FUND_ID } from '../utils/bill.utils';

/** Hoá đơn từng người: đã tiêu gì, cần thanh toán thêm gì */
export function useBills() {
  const { schedule, completions, members, removedMembers, fund, leaderIds, currentMemberId: me } = useTripState();
  return useMemo(() => {
    const bills = buildBills({ schedule, completions, members, fund });
    const byId = indexMembers([...members, ...removedMembers]);
    return {
      bills,
      me,
      myBill: bills[me] ?? null,
      isLeader: leaderIds.includes(me),
      members,
      byId,
      memberCount: Math.max(1, members.length),
      /** Tên hiển thị của đầu mối: thành viên hoặc quỹ */
      nameOf: (id: string) => (id === FUND_ID ? 'Quỹ nhóm' : byId[id]?.name ?? 'Ai đó'),
      /** QR nhận tiền: thành viên (đã lưu) hoặc QR MoMo của quỹ */
      qrOf: (id: string) => (id === FUND_ID ? fund.momo.qrDataUrl : fund.payerQrs?.[id] ?? null),
      phoneOf: (id: string) => (id === FUND_ID ? fund.momo.phone : byId[id]?.phone),
      momo: fund.momo,
    };
  }, [schedule, completions, members, removedMembers, fund, leaderIds, me]);
}
