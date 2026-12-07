import type { TripState } from '@/core/store/trip.store';
import type { PayMethod } from '@/modules/completion/completion.type';
import { participantsOf } from '@/modules/completion/utils/participants.utils';
import { isExplore, sortBlocks } from '@/modules/schedule/utils/schedule.utils';
import type { DayNumber } from '@/modules/schedule/schedule.type';
import { getRounds } from './fund.utils';

/** Người nhận tiền: một thành viên, hoặc quỹ nhóm */
export const FUND_ID = '__fund__';

export interface BillItem {
  id: string;
  title: string;
  day: DayNumber | null;
  /** Phần của người này */
  share: number;
  payMethod: PayMethod;
  /** Người trả trước (đại diện) */
  paidBy?: string;
  kind: 'group' | 'extra' | 'checkin' | 'round';
}

/** Một đầu mối thanh toán: dương = mình cần chuyển cho họ, âm = họ cần chuyển cho mình */
export interface BillCounterpart {
  id: string;
  net: number;
  items: { title: string; amount: number; direction: 'owe' | 'receive' }[];
}

export interface Bill {
  memberId: string;
  /** Phần chi phí chung (chia đều cả nhóm) */
  groupItems: BillItem[];
  groupTotal: number;
  /** Khoản khám phá có đi */
  checkinItems: BillItem[];
  checkinTotal: number;
  /** Tổng đã tiêu = phần chung + khám phá */
  total: number;
  /** Lần thu quỹ chưa nộp */
  fundDue: BillItem[];
  /** Gom theo người nhận / người trả, đã bù trừ hai chiều */
  counterparts: BillCounterpart[];
  /** Tổng còn phải chuyển (gồm nộp quỹ) */
  toPay: number;
  /** Tổng được người khác chuyển lại */
  toReceive: number;
}

/**
 * Hoá đơn từng người:
 * - Chi phí chung (mốc lịch chính + khoản ngoài lịch) chia đều cả nhóm;
 *   mốc lịch chính nhóm trưởng đã chọn người tham gia thì chỉ chia cho những người đó.
 *   Mốc trả bằng quỹ có người vắng: quỹ hoàn phần đã góp cho người vắng; chỉ khi quỹ không đủ tiền
 *   hoàn thì người tham gia mới nộp bù phần thiếu.
 *   Trả bằng quỹ / ai nấy trả: không phải chuyển thêm. Người đại diện trả: chuyển phần mình cho người đó.
 * - Khoản khám phá: chỉ người có đi; người đại diện trả thì người đi cùng chuyển lại.
 * - Lần thu quỹ chưa nộp: chuyển vào quỹ.
 */
export function buildBills(state: Pick<TripState, 'schedule' | 'completions' | 'members' | 'fund'>): Record<string, Bill> {
  const ids = state.members.map((m) => m.id);
  const n = Math.max(1, ids.length);
  const bills: Record<string, Bill> = {};
  const ledger: Record<string, Record<string, BillCounterpart>> = {};

  ids.forEach((id) => {
    bills[id] = { memberId: id, groupItems: [], groupTotal: 0, checkinItems: [], checkinTotal: 0, total: 0, fundDue: [], counterparts: [], toPay: 0, toReceive: 0 };
    ledger[id] = {};
  });

  const counter = (me: string, other: string) => (ledger[me][other] ??= { id: other, net: 0, items: [] });
  /** debtor nợ creditor một khoản */
  const owe = (debtor: string, creditor: string, title: string, amount: number) => {
    if (debtor === creditor || amount <= 0) return;
    if (ledger[debtor]) {
      const c = counter(debtor, creditor);
      c.net += amount;
      c.items.push({ title, amount, direction: 'owe' });
    }
    if (ledger[creditor]) {
      const c = counter(creditor, debtor);
      c.net -= amount;
      c.items.push({ title, amount, direction: 'receive' });
    }
  };

  /** Quỹ hoàn cho người vắng mốc trả bằng quỹ */
  const refunds: { id: string; title: string; amount: number }[] = [];
  /** Phần người tham gia chịu thêm, chỉ thu khi quỹ không đủ tiền hoàn */
  const topUps: { id: string; title: string; amount: number }[] = [];

  // Chi phí chung: mốc lịch chính đã xong
  sortBlocks(state.schedule).forEach((b) => {
    const done = state.completions[b.id];
    if (!done) return;
    if (isExplore(b)) {
      const per = done.explorePerPerson ?? 0;
      const goers = new Set([...(done.exploreMembers ?? []), ...(done.explorePaidBy ? [done.explorePaidBy] : [])]);
      goers.forEach((id) => {
        if (!bills[id]) return;
        const item: BillItem = { id: b.id, title: b.title, day: b.day, share: per, payMethod: done.explorePaidBy ? 'advance' : 'self', paidBy: done.explorePaidBy, kind: 'checkin' };
        bills[id].checkinItems.push(item);
        bills[id].checkinTotal += per;
        if (done.explorePaidBy) owe(id, done.explorePaidBy, b.title, per);
      });
      return;
    }
    // Chỉ chia cho người có tham gia mốc này (nhóm trưởng chỉnh sau khi xong)
    const people = participantsOf(done, ids);
    const share = Math.round(done.actualTotal / people.length);
    people.forEach((id) => {
      bills[id].groupItems.push({ id: b.id, title: b.title, day: b.day, share, payMethod: done.payMethod, paidBy: done.paidBy, kind: 'group' });
      bills[id].groupTotal += share;
      if (done.payMethod === 'advance' && done.paidBy) owe(id, done.paidBy, b.title, share);
    });
    // Trả bằng quỹ mà có người vắng: quỹ vốn do cả nhóm góp đều (mỗi người T/n) → người vắng được hoàn T/n.
    // Ghi lại phần lẽ ra người tham gia phải chịu thêm (T/p − T/n), chỉ dùng khi quỹ không đủ tiền hoàn.
    if (done.payMethod === 'fund' && people.length < ids.length && done.actualTotal > 0) {
      const even = Math.round(done.actualTotal / n);
      const going = new Set(people);
      ids.forEach((id) => {
        if (going.has(id)) topUps.push({ id, title: b.title, amount: share - even });
        else refunds.push({ id, title: b.title, amount: even });
      });
    }
  });

  // Hoàn tiền người vắng: lấy từ tiền quỹ còn lại. Quỹ không đủ thì người tham gia
  // bù phần thiếu, chia theo tỉ lệ phần họ lẽ ra phải chịu thêm.
  const refundTotal = refunds.reduce((s, r) => s + r.amount, 0);
  if (refundTotal > 0) {
    refunds.forEach((r) => owe(FUND_ID, r.id, `Hoàn: ${r.title} (không tham gia)`, r.amount));
    const shortage = Math.max(0, refundTotal - Math.max(0, state.fund.balance));
    const topUpTotal = topUps.reduce((s, t) => s + t.amount, 0);
    if (shortage > 0 && topUpTotal > 0) {
      const ratio = Math.min(1, shortage / topUpTotal);
      topUps.forEach((t) => owe(t.id, FUND_ID, `${t.title} (quỹ thiếu, bù hoàn người vắng)`, Math.round(t.amount * ratio)));
    }
  }

  // Khoản chi ngoài lịch trình
  (state.fund.expenses ?? []).forEach((e) => {
    const share = Math.round(e.amount / n);
    ids.forEach((id) => {
      bills[id].groupItems.push({ id: e.id, title: e.title, day: null, share, payMethod: e.payMethod, paidBy: e.paidBy, kind: 'extra' });
      bills[id].groupTotal += share;
      if (e.payMethod === 'advance' && e.paidBy) owe(id, e.paidBy, e.title, share);
    });
  });

  // Lần thu quỹ chưa nộp
  getRounds(state.fund).forEach((r) => {
    if (!r.amount) return;
    ids.forEach((id) => {
      if (r.payments[id]?.paid) return;
      bills[id].fundDue.push({ id: r.id, title: `Nộp quỹ: ${r.title}`, day: null, share: r.amount, payMethod: 'fund', kind: 'round' });
      const c = counter(id, FUND_ID);
      c.net += r.amount;
      c.items.push({ title: r.title, amount: r.amount, direction: 'owe' });
    });
  });

  ids.forEach((id) => {
    const b = bills[id];
    b.total = b.groupTotal + b.checkinTotal;
    b.counterparts = Object.values(ledger[id])
      .filter((c) => c.net !== 0)
      .sort((a, z) => z.net - a.net);
    b.toPay = b.counterparts.filter((c) => c.net > 0).reduce((s, c) => s + c.net, 0);
    b.toReceive = b.counterparts.filter((c) => c.net < 0).reduce((s, c) => s - c.net, 0);
  });

  return bills;
}
