'use client';

import { useTripState } from '@/core/hooks/useTripState.hook';
import { addExpense, deleteExpense, editExpenseParticipants, type AddExpenseInput } from '@/core/store/trip.actions';
import { useIsLeader } from '@/modules/member/hooks/useIsLeader.hook';
import { indexMembers } from '@/modules/member/utils/role.utils';

/** Khoản chi ngoài lịch trình */
export function useExpenses() {
  const { fund, members, removedMembers, currentMemberId } = useTripState();
  const isLeader = useIsLeader();
  const expenses = fund.expenses ?? [];
  return {
    expenses,
    total: expenses.reduce((s, e) => s + e.amount, 0),
    membersById: indexMembers([...members, ...removedMembers]),
    members,
    memberCount: members.length,
    memberIds: members.map((m) => m.id),
    meId: currentMemberId,
    isLeader,
    fundBalance: fund.balance,
    add: (input: AddExpenseInput) => addExpense(input),
    remove: (id: string) => deleteExpense(id),
    editParticipants: (id: string, memberIds: string[]) => editExpenseParticipants(id, memberIds),
  };
}
