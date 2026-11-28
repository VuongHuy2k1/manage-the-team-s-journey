'use client';

import { useMemo } from 'react';
import { useTripState } from '@/core/hooks/useTripState.hook';
import type { Completion } from '@/modules/completion/completion.type';
import type { Member } from '@/modules/member/member.type';
import { indexMembers } from '@/modules/member/utils/role.utils';
import type { Block, DayNumber } from '@/modules/schedule/schedule.type';
import { blocksOfDay, isExplore, rangePerPerson, sumRangePerPerson } from '@/modules/schedule/utils/schedule.utils';

export interface CheckinRow {
  block: Block;
  /** Dự trù mỗi người [thấp, cao], null = chưa có giá */
  range: [number, number] | null;
  completion?: Completion;
  /** Thực tế mỗi người (tham khảo), chỉ có khi đã xong */
  actual?: number;
  payer?: Member;
  /** Những người có đi (gồm người trả) */
  participants: Member[];
  headcount?: number;
  /** Người đang xem có đi / có trả khoản này không */
  mine: boolean;
}

export interface CheckinDay {
  day: DayNumber;
  rows: CheckinRow[];
  range: [number, number];
  actual: number;
}

/** Một người trả trước và các khoản người khác cần chuyển lại */
export interface CheckinPayer {
  member: Member | undefined;
  memberId: string;
  /** Tổng tiền cần nhận lại / cần chuyển */
  owed: number;
  items: { blockId: string; title: string; perPerson: number; debtors: Member[] }[];
  qr: string | null;
}

const DAYS: DayNumber[] = [1, 2, 3];

/**
 * Chi phí riêng nhóm khám phá: chỉ để tham khảo cho người đi, không tính vào quỹ chung.
 * Dự trù ai cũng xem được; thực tế thì nhóm trưởng thấy hết, thành viên chỉ thấy khoản mình có đi.
 */
export function useCheckinCosts() {
  const { schedule, completions, members, removedMembers, fund, leaderIds, currentMemberId: me } = useTripState();
  const n = Math.max(1, members.length);
  const isLeader = leaderIds.includes(me);

  return useMemo(() => {
    const byId = indexMembers([...members, ...removedMembers]);
    const ghost = (id: string): Member => byId[id] ?? ({ id, name: 'Ai đó', color: '#A3AEC7', avatar: null } as Member);
    const qrOf = (id?: string) => (id ? fund.payerQrs?.[id] ?? null : null);

    const allDays: CheckinDay[] = DAYS.map((day) => {
      const rows: CheckinRow[] = blocksOfDay(schedule, day)
        .filter(isExplore)
        .map((block) => {
          const completion = completions[block.id];
          const ids = completion?.exploreMembers ?? [];
          const payerId = completion?.explorePaidBy;
          return {
            block,
            range: rangePerPerson(block, n),
            completion,
            actual: completion ? completion.explorePerPerson ?? 0 : undefined,
            payer: payerId ? ghost(payerId) : undefined,
            participants: ids.map(ghost),
            headcount: completion ? Math.max(ids.length, completion.exploreHeadcount ?? 1) : undefined,
            mine: Boolean(completion && (ids.includes(me) || payerId === me)),
          };
        });
      return { day, rows, range: sumRows(rows, (r) => r.range), actual: 0 };
    }).filter((d) => d.rows.length > 0);

    const all = allDays.flatMap((d) => d.rows);
    const done = all.filter((r) => r.completion);
    const extra = allDays.reduce<[number, number]>((a, d) => [a[0] + d.range[0], a[1] + d.range[1]], [0, 0]);
    const main = sumRangePerPerson(schedule, n);

    /** Thực tế: nhóm trưởng thấy hết, thành viên chỉ thấy khoản mình tham gia */
    const visible = (r: CheckinRow) => isLeader || r.mine;
    const actualDays = allDays
      .map((d) => {
        const rows = d.rows.filter((r) => r.completion && visible(r));
        return { ...d, rows, actual: rows.reduce((s, r) => s + (r.actual ?? 0), 0) };
      })
      .filter((d) => d.rows.length > 0);
    const shown = actualDays.flatMap((d) => d.rows);

    // Gom theo người trả: ai đi cùng (trừ người trả) chuyển lại phần của mình
    const groupByPayer = (rows: CheckinRow[], onlyDebtor?: string) => {
      const map: Record<string, CheckinPayer> = {};
      rows.forEach((r) => {
        const payerId = r.completion?.explorePaidBy;
        const per = r.actual ?? 0;
        if (!payerId || per <= 0) return;
        const debtors = r.participants.filter((p) => p.id !== payerId && (!onlyDebtor || p.id === onlyDebtor));
        if (debtors.length === 0) return;
        const entry = (map[payerId] ??= { member: byId[payerId], memberId: payerId, owed: 0, items: [], qr: qrOf(payerId) });
        entry.owed += per * debtors.length;
        entry.items.push({ blockId: r.block.id, title: r.block.title, perPerson: per, debtors });
      });
      return Object.values(map).sort((a, b) => b.owed - a.owed);
    };

    const myRows = done.filter((r) => r.mine);
    return {
      memberCount: n,
      isLeader,
      days: allDays,
      actualDays,
      count: all.length,
      doneCount: done.length,
      /** Chi thêm mỗi người nếu đi hết lịch khám phá */
      extra,
      /** Phần lịch chính mỗi người (quỹ chung) */
      main,
      /** Tổng dự trù cho một người đi khám phá = lịch chính + khám phá */
      total: [main[0] + extra[0], main[1] + extra[1]] as [number, number],
      /** Nhóm trưởng: tổng mỗi người nếu đi hết các điểm đã đi; thành viên: tổng phần của mình */
      actual: shown.reduce((s, r) => s + (r.actual ?? 0), 0),
      shownCount: shown.length,
      doneEstimate: shown.reduce((s, r) => s + (r.range?.[1] ?? 0), 0),
      /** Nhóm trưởng: tất cả người trả và tiền cần nhận lại */
      payers: groupByPayer(done),
      /** Thành viên: mình cần chuyển cho ai, mỗi người trả gom thành một mục */
      myDebts: groupByPayer(myRows.filter((r) => r.completion?.explorePaidBy !== me), me),
      /** Thành viên: mình đã trả trước, cần nhận lại từ ai */
      myCredits: groupByPayer(myRows.filter((r) => r.completion?.explorePaidBy === me)),
      qrOf,
      meId: me,
      nameOf: (id?: string) => (id ? byId[id]?.name : undefined),
      /** Tìm khoản theo mã mốc, để mở chi tiết */
      rowOf: (blockId: string | null) => (blockId ? all.find((r) => r.block.id === blockId) ?? null : null),
    };
  }, [schedule, completions, members, removedMembers, fund, n, me, isLeader]);
}

function sumRows<T>(rows: T[], pick: (r: T) => [number, number] | null): [number, number] {
  return rows.reduce<[number, number]>((a, r) => {
    const v = pick(r);
    return v ? [a[0] + v[0], a[1] + v[1]] : a;
  }, [0, 0]);
}
