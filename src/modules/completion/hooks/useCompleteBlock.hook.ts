'use client';

import { useEffect, useMemo, useState } from 'react';
import { useTripState } from '@/core/hooks/useTripState.hook';
import { useIsLeader } from '@/modules/member/hooks/useIsLeader.hook';
import { confirmCompletion, requestCompletion, setPayerQr } from '@/core/store/trip.actions';
import { readImageAsDataUrl } from '@/core/utils/image.utils';
import type { Block } from '@/modules/schedule/schedule.type';
import { estimateGroup, estimatePerPerson, isExplore, rangePerPerson } from '@/modules/schedule/utils/schedule.utils';
import type { AmountUnit } from '@/modules/ui-core';
import type { PayMethod } from '../completion.type';
import { variance } from '../utils/variance.utils';

export function useCompleteBlock(block: Block | null) {
  const state = useTripState();
  const n = state.members.length;
  const isLeader = useIsLeader();

  const [amount, setAmount] = useState(0);
  const [unit, setUnit] = useState<AmountUnit>('group');
  const [payMethod, setPayMethod] = useState<PayMethod>('fund');
  const [paidBy, setPaidBy] = useState(state.currentMemberId);
  const [exploreAmount, setExploreAmount] = useState(0);
  const [exploreUnit, setExploreUnit] = useState<AmountUnit>('person');
  const [explorePaidBy, setExplorePaidBy] = useState(state.currentMemberId);
  const [exploreMembers, setExploreMembers] = useState<string[]>([]);
  const [explorePayMode, setExplorePayMode] = useState<'advance' | 'self'>('advance');
  /** Mốc chung: ai có tham gia, mặc định cả nhóm */
  const [participants, setParticipants] = useState<string[]>([]);
  const pending = block ? state.pendingCompletions.find((p) => p.blockId === block.id) : undefined;
  const allIds = state.members.map((m) => m.id);
  const going = participants.filter((id) => allIds.includes(id));
  const p = Math.max(1, going.length);
  const headcount = Math.max(1, exploreMembers.length);
  /** Nhập tổng thì chia đều cho số người đi */
  const explorePerPerson = exploreUnit === 'person' ? exploreAmount : Math.round(exploreAmount / headcount);
  const exploreTotal = exploreUnit === 'group' ? exploreAmount : exploreAmount * headcount;
  const explore = block ? isExplore(block) : false;
  const exploreRange = block && explore ? rangePerPerson(block, n) : null;

  // Mỗi lần mở cho một mốc mới: điền sẵn số dự tính cả nhóm
  useEffect(() => {
    if (!block) return;
    setAmount(estimateGroup(block, n) ?? 0);
    setUnit('group');
    setPayMethod('fund');
    setPaidBy(state.currentMemberId);
    setExploreAmount(isExplore(block) ? rangePerPerson(block, n)?.[1] ?? 0 : 0);
    setExploreUnit('person');
    setExplorePaidBy(state.currentMemberId);
    setExploreMembers([state.currentMemberId]);
    setExplorePayMode('advance');
    // Thành viên đã chọn trước khi báo xong thì dùng lại, không thì cả nhóm
    setParticipants(pending?.participants ?? state.members.map((m) => m.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [block?.id]);

  const derived = useMemo(() => {
    const estPerPerson = block ? estimatePerPerson(block, n) : null;
    const estGroup = block ? estimateGroup(block, n) : null;
    const actualTotal = unit === 'group' ? amount : amount * p;
    const actualPerPerson = Math.round(actualTotal / p);
    const fromFund = payMethod === 'fund';
    return {
      estPerPerson,
      estGroup,
      actualTotal,
      actualPerPerson,
      variance: variance(estPerPerson, actualPerPerson),
      fundBefore: state.fund.balance,
      fundAfter: fromFund ? state.fund.balance - actualTotal : state.fund.balance,
      fromFund,
    };
  }, [block, n, p, unit, amount, payMethod, state.fund.balance]);

  return {
    isLeader,
    memberCount: n,
    members: state.members,
    amount,
    setAmount,
    unit,
    setUnit,
    payMethod,
    setPayMethod,
    paidBy,
    setPaidBy,
    pending,
    explore,
    exploreRange,
    exploreAmount,
    setExploreAmount,
    exploreUnit,
    setExploreUnit,
    explorePerPerson,
    exploreTotal,
    explorePaidBy,
    /** Chọn người trả: tự thêm người đó vào danh sách người đi */
    setExplorePaidBy: (id: string) => {
      setExplorePaidBy(id);
      setExploreMembers((cur) => (cur.includes(id) ? cur : [...cur, id]));
    },
    exploreMembers,
    /** Mốc chung: người tham gia */
    participants: going,
    toggleParticipant: (id: string) =>
      setParticipants((cur) => (cur.includes(id) ? (cur.length > 1 ? cur.filter((x) => x !== id) : cur) : [...cur, id])),
    selectAllParticipants: () => setParticipants(allIds),
    explorePayMode,
    setExplorePayMode,
    /** Bật / tắt một người đi; không bỏ được người trả */
    toggleExploreMember: (id: string) =>
      setExploreMembers((cur) =>
        cur.includes(id) ? (explorePayMode === 'advance' && id === explorePaidBy ? cur : cur.filter((x) => x !== id)) : [...cur, id],
      ),
    exploreHeadcount: exploreMembers.length,
    /** Những người còn lại chuyển cho người trả */
    exploreOwedTotal: explorePerPerson * Math.max(0, exploreMembers.length - 1),
    payerQr: state.fund.payerQrs?.[explorePaidBy] ?? null,
    /** Ai đã có QR đã lưu */
    hasQr: (id: string) => Boolean(state.fund.payerQrs?.[id]),
    uploadPayerQr: async (file: File) => setPayerQr(explorePaidBy, await readImageAsDataUrl(file, 500)),
    ...derived,
    confirm: () => {
      if (!block || !isLeader) return Promise.resolve(false);
      return confirmCompletion(block.id, {
        actualTotal: explore ? 0 : derived.actualTotal,
        payMethod: explore ? 'self' : payMethod,
        paidBy: !explore && payMethod === 'advance' ? paidBy : undefined,
        explorePerPerson: explore ? explorePerPerson : undefined,
        explorePaidBy: explore ? explorePaidBy : undefined,
        exploreMembers: explore ? exploreMembers : undefined,
        explorePayMode: explore ? explorePayMode : undefined,
        participants: explore ? undefined : going,
      });
    },
    request: () => block && requestCompletion(block.id, state.currentMemberId, explore ? undefined : going),
  };
}
