import type { TripState } from '@/core/store/trip.store';
import type { PayMethod } from '@/modules/completion/completion.type';
import { participantsOf } from '@/modules/completion/utils/participants.utils';
import { isExplore, sortBlocks } from '@/modules/schedule/utils/schedule.utils';
import type { DayNumber } from '@/modules/schedule/schedule.type';
import type { Settlement } from '../fund.type';
import { getRounds } from './fund.utils';

export interface BillItem {
  id: string;
  title: string;
  day: DayNumber | null;
  /** Phần của người này */
  share: number;
  payMethod: PayMethod;
  /** Người trả hộ */
  paidBy?: string;
  kind: 'group' | 'extra' | 'checkin';
}

/** Một khoản người này đã bỏ tiền túi trả hộ cả nhóm: quỹ ghi có cho họ */
export interface BillAdvance {
  id: string;
  title: string;
  amount: number;
}

export interface Bill {
  memberId: string;
  /** Phần chi phí chung (chia người tham gia / người chịu) */
  groupItems: BillItem[];
  groupTotal: number;
  /** Khoản khám phá có đi */
  checkinItems: BillItem[];
  checkinTotal: number;
  /** Tổng đã tiêu = phần chung + khám phá */
  total: number;
  /** Phần đã tiêu nhưng tự trả tại chỗ (ai nấy trả), không đi qua quỹ */
  selfPaid: number;
  /** Đã nộp các lần thu quỹ */
  contributed: number;
  /** Đã trả hộ cả nhóm bằng tiền túi */
  advances: BillAdvance[];
  advanced: number;
  /** Những lần thu quỹ chưa nộp (nhắc) */
  roundsDue: { id: string; title: string; amount: number }[];
  /** Các lần đã nộp thêm (dương) / đã rút (âm) khi chốt */
  settlements: Settlement[];
  settled: number;
  /**
   * Số dư của người này trong quỹ = đã nộp + đã trả hộ + đã chốt − phần qua quỹ đã tiêu.
   * Dương = được rút về, âm = cần nộp thêm.
   */
  net: number;
  toDeposit: number;
  toWithdraw: number;
}

/**
 * Hoá đơn từng người, quỹ là tài khoản trung tâm: không ai chuyển tiền cho ai,
 * mỗi người chỉ nộp thêm vào quỹ hoặc rút tiền thừa từ quỹ.
 * - Mốc / khoản chi chỉ chia cho người tham gia (người chịu); mặc định cả nhóm.
 * - Trả bằng quỹ: trừ vào số dư của người tham gia.
 * - Có người trả hộ: người trả được quỹ ghi có cả khoản, người tham gia bị trừ phần mình.
 * - Ai nấy trả: tự trả tại chỗ, không ảnh hưởng số dư.
 * - Khám phá có người trả: như trả hộ; không có người trả: như ai nấy trả.
 */
export function buildBills(state: Pick<TripState, 'schedule' | 'completions' | 'members' | 'fund'>): Record<string, Bill> {
  const ids = state.members.map((m) => m.id);
  const bills: Record<string, Bill> = {};

  ids.forEach((id) => {
    bills[id] = {
      memberId: id,
      groupItems: [],
      groupTotal: 0,
      checkinItems: [],
      checkinTotal: 0,
      total: 0,
      selfPaid: 0,
      contributed: 0,
      advances: [],
      advanced: 0,
      roundsDue: [],
      settlements: [],
      settled: 0,
      net: 0,
      toDeposit: 0,
      toWithdraw: 0,
    };
  });

  const advance = (id: string | undefined, itemId: string, title: string, amount: number) => {
    if (!id || !bills[id] || amount <= 0) return;
    bills[id].advances.push({ id: itemId, title, amount });
    bills[id].advanced += amount;
  };
  const consume = (id: string, item: BillItem) => {
    const b = bills[id];
    if (!b) return;
    if (item.kind === 'checkin') {
      b.checkinItems.push(item);
      b.checkinTotal += item.share;
    } else {
      b.groupItems.push(item);
      b.groupTotal += item.share;
    }
    if (item.payMethod === 'self') b.selfPaid += item.share;
  };

  sortBlocks(state.schedule).forEach((b) => {
    const done = state.completions[b.id];
    if (!done) return;
    if (isExplore(b)) {
      const per = done.explorePerPerson ?? 0;
      const payer = done.explorePaidBy;
      const goers = [...new Set([...(done.exploreMembers ?? []), ...(payer ? [payer] : [])])];
      goers.forEach((id) => consume(id, { id: b.id, title: b.title, day: b.day, share: per, payMethod: payer ? 'advance' : 'self', paidBy: payer, kind: 'checkin' }));
      if (payer) advance(payer, b.id, b.title, per * goers.length);
      return;
    }
    const people = participantsOf(done, ids);
    const share = Math.round(done.actualTotal / people.length);
    people.forEach((id) => consume(id, { id: b.id, title: b.title, day: b.day, share, payMethod: done.payMethod, paidBy: done.paidBy, kind: 'group' }));
    if (done.payMethod === 'advance') advance(done.paidBy, b.id, b.title, done.actualTotal);
  });

  (state.fund.expenses ?? []).forEach((e) => {
    const people = participantsOf(e, ids);
    const share = Math.round(e.amount / people.length);
    people.forEach((id) => consume(id, { id: e.id, title: e.title, day: null, share, payMethod: e.payMethod, paidBy: e.paidBy, kind: 'extra' }));
    if (e.payMethod === 'advance') advance(e.paidBy, e.id, e.title, e.amount);
  });

  getRounds(state.fund).forEach((r) => {
    ids.forEach((id) => {
      const p = r.payments[id];
      if (p?.paid) bills[id].contributed += p.amount;
      else if (r.amount > 0) bills[id].roundsDue.push({ id: r.id, title: r.title, amount: r.amount });
    });
  });

  (state.fund.settlements ?? []).forEach((s) => {
    const b = bills[s.memberId];
    if (!b) return;
    b.settlements.push(s);
    b.settled += s.amount;
  });

  ids.forEach((id) => {
    const b = bills[id];
    b.total = b.groupTotal + b.checkinTotal;
    b.net = b.contributed + b.advanced + b.settled + b.selfPaid - b.total;
    b.toDeposit = Math.max(0, -b.net);
    b.toWithdraw = Math.max(0, b.net);
  });

  return bills;
}
