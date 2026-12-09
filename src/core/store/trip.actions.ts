import { deleteDoc, doc, setDoc } from 'firebase/firestore';
import type { PayMethod } from '@/modules/completion/completion.type';
import type { ExpensePayMethod, Fund, FundRound, LedgerKind, MomoInfo } from '@/modules/fund/fund.type';
import { LEDGER_LIMIT, getRounds } from '@/modules/fund/utils/fund.utils';
import type { Change, Draft, VoteValue } from '@/modules/proposal/proposal.type';
import { diffSchedules } from '@/modules/proposal/utils/diff.utils';
import { applyChanges, currentVersionNumber } from '@/modules/proposal/utils/version.utils';
import { compareVersion } from '@/modules/release/data/version';
import type { Block, Estimate } from '@/modules/schedule/schedule.type';
import { MAX_TRIP_DAYS, canRemoveLastDay, tripDays } from '@/modules/schedule/utils/schedule.utils';
import { SEED_SCHEDULE, SEED_SCHEDULE_VERSION } from '../data/seed.data';
import { sendPush } from '../api/push.api';
import { ROUTES } from '../config/routes.config';
import { getFirebase } from '../firebase/firebase.client';
import { PATHS } from '../firebase/firebase.paths';
import { createId, nowISO } from '../utils/id.utils';
import { tripStore, type TripState } from './trip.store';

const update = tripStore.mutate;

/** Như update, và báo lên màn hình chính của cả nhóm nếu lịch chính thức thật sự đổi */
async function updateSchedule(updater: (s: TripState) => TripState): Promise<boolean> {
  const before = currentVersionNumber(tripStore.getState().versions);
  const ok = await update(updater);
  const { versions } = tripStore.getState();
  const number = currentVersionNumber(versions);
  if (ok && number > before) {
    const title = versions.find((v) => v.number === number)?.title;
    void sendPush({ title: 'Lịch trình đã cập nhật', body: title, url: ROUTES.schedule, tag: 'schedule' });
  }
  return ok;
}

/** Cộng / trừ số dư quỹ và ghi một dòng vào lịch sử */
function moveFund(s: TripState, fund: Fund, delta: number, kind: LedgerKind, label: string): Fund {
  if (delta === 0) return fund;
  const at = nowISO();
  const balance = fund.balance + delta;
  return {
    ...fund,
    balance,
    balanceUpdatedAt: at,
    balanceUpdatedBy: s.currentMemberId,
    ledger: [
      { id: createId('tx'), at, by: s.currentMemberId, amount: delta, kind, label, balanceAfter: balance },
      ...(fund.ledger ?? []),
    ].slice(0, LEDGER_LIMIT),
  };
}

const blockTitle = (s: TripState, blockId: string) => s.schedule.find((b) => b.id === blockId)?.title ?? 'mốc lịch trình';
const memberLabel = (s: TripState, id: string) => s.members.find((m) => m.id === id)?.name ?? 'thành viên';
/** Kiểm tra trên giao diện; quyền thật do Firestore rules quyết định */
const isLeader = (s: TripState) => s.leaderIds.includes(s.currentMemberId);

/* ---------- Bản nháp (lưu riêng từng người) ---------- */

export async function saveDraft(memberId: string, blocks: Block[]) {
  const fb = getFirebase();
  if (!fb) return;
  const s = tripStore.getState();
  try {
    await setDoc(doc(fb.db, PATHS.draft(memberId)), {
      blocks,
      baseVersion: s.drafts[memberId]?.baseVersion ?? currentVersionNumber(s.versions),
      updatedAt: nowISO(),
    });
  } catch {
    tripStore.reportError('Không lưu được bản nháp, kiểm tra mạng.');
  }
}

export async function discardDraft(memberId: string) {
  const fb = getFirebase();
  if (fb) await deleteDoc(doc(fb.db, PATHS.draft(memberId))).catch(() => undefined);
}

export interface SubmitRequestInput {
  title: string;
  reason: string;
  changes: Change[];
  costDeltaPerPerson: number;
}

/** Thêm một yêu cầu đổi lịch chờ duyệt, người gửi tự tính là đã đồng ý */
async function addRequest(memberId: string, input: SubmitRequestInput, draft: Pick<Draft, 'blocks' | 'baseVersion'>): Promise<string | null> {
  if (input.changes.length === 0) return null;
  const id = createId('req');
  const ok = await update((s) => ({
    ...s,
    requests: [
      {
        id,
        authorId: memberId,
        createdAt: nowISO(),
        title: input.title,
        reason: input.reason.trim(),
        baseVersion: draft.baseVersion,
        changes: input.changes,
        draft: draft.blocks,
        costDeltaPerPerson: input.costDeltaPerPerson,
        status: 'pending',
        votes: { [memberId]: 'up' },
      },
      ...s.requests,
    ],
  }));
  return ok ? id : null;
}

export async function submitRequest(memberId: string, input: SubmitRequestInput): Promise<string | null> {
  const draft = tripStore.getState().drafts[memberId];
  if (!draft) return null;
  const id = await addRequest(memberId, input, draft);
  if (id) await discardDraft(memberId);
  return id;
}

/** Gửi lịch nhập từ Excel thành yêu cầu chờ duyệt. Bản nháp riêng đang có được giữ nguyên. */
export function submitImportedSchedule(input: SubmitRequestInput, blocks: Block[]): Promise<string | null> {
  const s = tripStore.getState();
  return addRequest(s.currentMemberId, input, { blocks, baseVersion: currentVersionNumber(s.versions) });
}

export function voteRequest(requestId: string, memberId: string, value: VoteValue) {
  return update((s) => ({
    ...s,
    requests: s.requests.map((r) =>
      r.id === requestId && r.status === 'pending' ? { ...r, votes: { ...r.votes, [memberId]: value } } : r,
    ),
  }));
}

export function approveRequest(requestId: string) {
  return updateSchedule((s) => {
    const request = s.requests.find((r) => r.id === requestId);
    if (!isLeader(s) || !request || request.status !== 'pending') return s;
    // Mốc có thể đã hoàn thành sau lúc gửi yêu cầu: không xoá, để chi phí thực tế không mất mốc
    const changes = request.changes.filter((c) => c.kind !== 'deleted' || !s.completions[c.blockId]);
    const schedule = applyChanges(s.schedule, changes, request.draft);
    const ids = new Set(schedule.map((b) => b.id));
    const at = nowISO();
    return {
      ...s,
      schedule,
      versions: [
        {
          number: currentVersionNumber(s.versions) + 1,
          type: 'approve',
          at,
          title: request.title,
          proposedBy: request.authorId,
          decidedBy: s.currentMemberId,
          requestId,
          changes,
          schedule,
        },
        ...s.versions,
      ],
      pendingCompletions: s.pendingCompletions.filter((p) => ids.has(p.blockId)),
      requests: s.requests.map((r) =>
        r.id === requestId ? { ...r, status: 'approved', decidedBy: s.currentMemberId, decidedAt: at } : r,
      ),
    };
  });
}

export function rejectRequest(requestId: string, reason: string) {
  return update((s) => {
    if (!isLeader(s)) return s;
    return {
      ...s,
      requests: s.requests.map((r) =>
        r.id === requestId && r.status === 'pending'
          ? { ...r, status: 'rejected', decidedBy: s.currentMemberId, decidedAt: nowISO(), rejectReason: reason.trim() }
          : r,
      ),
    };
  });
}

export function restoreVersion(versionNumber: number) {
  return updateSchedule((s) => {
    const target = s.versions.find((v) => v.number === versionNumber);
    if (!isLeader(s) || !target) return s;
    const changes = diffSchedules(s.schedule, target.schedule, s.members.length);
    if (changes.length === 0) return s;
    return {
      ...s,
      schedule: target.schedule,
      versions: [
        {
          number: currentVersionNumber(s.versions) + 1,
          type: 'restore',
          at: nowISO(),
          title: `Khôi phục về v${versionNumber}`,
          proposedBy: s.currentMemberId,
          decidedBy: s.currentMemberId,
          changes,
          schedule: target.schedule,
        },
        ...s.versions,
      ],
    };
  });
}

export interface BlockCostInput {
  title: string;
  estimate: Estimate | null;
  costLabel?: string;
}

/** Nhóm trưởng sửa nhanh tên / chi phí một mục (ghi vào lịch sử thay đổi) */
export function editBlockCost(blockId: string, input: BlockCostInput) {
  return updateSchedule((s) => {
    const block = s.schedule.find((b) => b.id === blockId);
    if (!isLeader(s) || !block || !input.title.trim()) return s;
    const schedule = s.schedule.map((b) =>
      b.id === blockId ? { ...b, title: input.title.trim(), estimate: input.estimate, costLabel: input.costLabel?.trim() || undefined } : b,
    );
    const changes = diffSchedules(s.schedule, schedule, s.members.length);
    if (changes.length === 0) return s;
    return {
      ...s,
      schedule,
      versions: [
        {
          number: currentVersionNumber(s.versions) + 1,
          type: 'edit',
          at: nowISO(),
          title: `Sửa chi phí: ${input.title.trim()}`,
          proposedBy: s.currentMemberId,
          decidedBy: s.currentMemberId,
          changes,
          schedule,
        },
        ...s.versions,
      ],
    };
  });
}

/** Nhóm trưởng xoá một mục khỏi lịch trình (ghi vào lịch sử, khôi phục lại được) */
export function deleteBlock(blockId: string) {
  return updateSchedule((s) => {
    const block = s.schedule.find((b) => b.id === blockId);
    if (!isLeader(s) || !block || s.completions[blockId]) return s;
    const schedule = s.schedule.filter((b) => b.id !== blockId);
    const changes = diffSchedules(s.schedule, schedule, s.members.length);
    const pendingCompletions = s.pendingCompletions.filter((p) => p.blockId !== blockId);
    return {
      ...s,
      schedule,
      pendingCompletions,
      versions: [
        {
          number: currentVersionNumber(s.versions) + 1,
          type: 'edit',
          at: nowISO(),
          title: `Xoá mục: ${block.title}`,
          proposedBy: s.currentMemberId,
          decidedBy: s.currentMemberId,
          changes,
          schedule,
        },
        ...s.versions,
      ],
    };
  });
}

/* ---------- Hoàn thành mốc ---------- */

/** Giữ lại những người còn trong nhóm; đủ cả nhóm (hoặc không còn ai) thì trả undefined = cả nhóm */
function pickParticipants(s: TripState, memberIds?: string[]): string[] | undefined {
  if (!memberIds) return undefined;
  const active = new Set(s.members.map((m) => m.id));
  const picked = [...new Set(memberIds)].filter((id) => active.has(id));
  return picked.length === 0 || picked.length === active.size ? undefined : picked;
}

export function requestCompletion(blockId: string, memberId: string, participants?: string[]) {
  return update((s) => {
    if (s.completions[blockId] || s.pendingCompletions.some((p) => p.blockId === blockId)) return s;
    const picked = pickParticipants(s, participants);
    return {
      ...s,
      pendingCompletions: [...s.pendingCompletions, { blockId, requestedBy: memberId, ...(picked ? { participants: picked } : {}), at: nowISO() }],
    };
  });
}

export interface ConfirmCompletionInput {
  actualTotal: number;
  payMethod: PayMethod;
  paidBy?: string;
  /** Chỉ dùng cho mốc nhóm khám phá */
  explorePerPerson?: number;
  explorePaidBy?: string;
  exploreHeadcount?: number;
  exploreMembers?: string[];
  /** advance: một người trả hộ (quỹ ghi có cho họ) · self: ai nấy tự trả phần mình */
  explorePayMode?: 'advance' | 'self';
  /** Mốc chung: những người có tham gia (không có = cả nhóm) */
  participants?: string[];
}

export function confirmCompletion(blockId: string, input: ConfirmCompletionInput) {
  return update((s) => {
    if (!isLeader(s) || s.completions[blockId]) return s;
    const at = nowISO();
    // Mốc nhóm khám phá: chỉ ghi chi phí tham khảo mỗi người, không bao giờ trừ quỹ
    const explore = s.schedule.find((b) => b.id === blockId)?.track === 'explore';
    const paidBy = explore && input.explorePayMode !== 'self' ? input.explorePaidBy : undefined;
    const data: ConfirmCompletionInput = explore
      ? {
          actualTotal: 0,
          payMethod: 'self',
          explorePerPerson: Math.max(0, input.explorePerPerson ?? 0),
          explorePaidBy: paidBy,
          // Người trả luôn nằm trong danh sách người đi
          exploreMembers: [...new Set([...(input.exploreMembers ?? []), ...(paidBy ? [paidBy] : [])])],
          exploreHeadcount: Math.max(1, new Set([...(input.exploreMembers ?? []), ...(paidBy ? [paidBy] : [])]).size),
        }
      : (() => {
          const picked = pickParticipants(s, input.participants);
          return { actualTotal: input.actualTotal, payMethod: input.payMethod, paidBy: input.paidBy, ...(picked ? { participants: picked } : {}) };
        })();
    const fromFund = data.payMethod === 'fund';
    return {
      ...s,
      completions: {
        ...s.completions,
        [blockId]: { blockId, ...data, confirmedBy: s.currentMemberId, at },
      },
      pendingCompletions: s.pendingCompletions.filter((p) => p.blockId !== blockId),
      fund: fromFund ? moveFund(s, s.fund, -data.actualTotal, 'completion', `Chi: ${blockTitle(s, blockId)}`) : s.fund,
    };
  });
}

export interface EditCompletionInput {
  /** Những người có tham gia (mốc khám phá: người đi) */
  memberIds: string[];
  /** Mốc chung: tổng thực chi cả nhóm. Mốc khám phá: chi phí mỗi người đi */
  amount: number;
}

/**
 * Nhóm trưởng chỉnh lại một mốc đã xong khi tổng kết: số tiền thực chi và ai có tham gia
 * (đến sớm / muộn, vắng mặt…).
 * Mốc chung: chỉ chia tiền cho người tham gia; trả bằng quỹ thì quỹ được cộng / trừ phần chênh lệch.
 * Mốc khám phá: sửa giá mỗi người và danh sách người đi, luôn giữ người trả.
 */
export function editCompletion(blockId: string, input: EditCompletionInput) {
  return update((s) => {
    const done = s.completions[blockId];
    if (!isLeader(s) || !done) return s;
    const amount = Math.max(0, Math.round(input.amount));
    const active = new Set(s.members.map((m) => m.id));
    const picked = [...new Set(input.memberIds)].filter((id) => active.has(id));
    const explore = s.schedule.find((b) => b.id === blockId)?.track === 'explore';
    if (explore) {
      const goers = [...new Set([...picked, ...(done.explorePaidBy ? [done.explorePaidBy] : [])])];
      const next = { ...done, explorePerPerson: amount, exploreMembers: goers, exploreHeadcount: Math.max(1, goers.length) };
      return { ...s, completions: { ...s.completions, [blockId]: next } };
    }
    if (picked.length === 0) return s;
    // Đủ cả nhóm thì bỏ trường đi để người mới vào nhóm sau vẫn được tính như cũ
    const { participants: _old, ...rest } = done;
    const base = { ...rest, actualTotal: amount };
    const next = picked.length === active.size ? base : { ...base, participants: picked };
    // Trả bằng quỹ: hoàn lại / trừ thêm phần chênh lệch, ghi vào lịch sử quỹ
    const delta = done.actualTotal - amount;
    const fund =
      done.payMethod === 'fund' && delta !== 0
        ? moveFund(s, s.fund, delta, 'completion', `Sửa chi: ${blockTitle(s, blockId)}`)
        : s.fund;
    return { ...s, completions: { ...s.completions, [blockId]: next }, fund };
  });
}

export function undoCompletion(blockId: string) {
  return update((s) => {
    const done = s.completions[blockId];
    if (!isLeader(s) || !done) return s;
    const { [blockId]: _removed, ...rest } = s.completions;
    return {
      ...s,
      completions: rest,
      fund: done.payMethod === 'fund' ? moveFund(s, s.fund, done.actualTotal, 'completion-undo', `Hoàn tác chi: ${blockTitle(s, blockId)}`) : s.fund,
    };
  });
}

/* ---------- Quỹ ---------- */

/** Nhóm trưởng nhập lại số dư thật: phần chênh lệch được ghi vào lịch sử */
export function setFundBalance(amount: number, reason = '') {
  return update((s) =>
    isLeader(s) ? { ...s, fund: moveFund(s, s.fund, amount - s.fund.balance, 'adjust', reason.trim() || 'Điều chỉnh số dư') } : s,
  );
}

/* ---------- Khoản chi ngoài lịch trình ---------- */

export interface AddExpenseInput {
  title: string;
  /** Tổng cả nhóm */
  amount: number;
  payMethod: ExpensePayMethod;
  paidBy?: string;
  note?: string;
  /** Chi cho khoản dự tính nào */
  plannedId?: string;
  /** Ai chịu khoản này. Không có / cả nhóm = chia đều cả nhóm */
  participants?: string[];
}

export function addExpense(input: AddExpenseInput) {
  return update((s) => {
    if (!isLeader(s) || input.amount <= 0 || !input.title.trim()) return s;
    const picked = pickParticipants(s, input.participants);
    const expense = {
      id: createId('exp'),
      title: input.title.trim(),
      amount: input.amount,
      payMethod: input.payMethod,
      paidBy: input.payMethod === 'advance' ? input.paidBy : undefined,
      note: input.note?.trim() || undefined,
      at: nowISO(),
      by: s.currentMemberId,
      plannedId: input.plannedId || undefined,
      ...(picked ? { participants: picked } : {}),
    };
    const planned = (s.fund.planned ?? []).map((p) => (p.id === input.plannedId ? { ...p, expenseId: expense.id } : p));
    const fund = { ...s.fund, planned, expenses: [expense, ...(s.fund.expenses ?? [])] };
    return {
      ...s,
      fund: input.payMethod === 'fund' ? moveFund(s, fund, -input.amount, 'expense', `Chi ngoài lịch: ${expense.title}`) : fund,
    };
  });
}

/* ---------- Chốt hoá đơn qua quỹ ---------- */

/** Nhóm trưởng ghi một thành viên đã nộp thêm vào quỹ (amount > 0) hoặc đã rút tiền thừa (amount < 0) */
export function recordSettlement(memberId: string, amount: number) {
  return update((s) => {
    const value = Math.round(amount);
    if (!isLeader(s) || value === 0) return s;
    const name = s.members.find((m) => m.id === memberId)?.name ?? 'Thành viên';
    const settlement = { id: createId('stl'), memberId, amount: value, at: nowISO(), by: s.currentMemberId };
    const fund = { ...s.fund, settlements: [settlement, ...(s.fund.settlements ?? [])] };
    return { ...s, fund: moveFund(s, fund, value, 'settle', value > 0 ? `${name} nộp thêm vào quỹ` : `${name} rút tiền thừa`) };
  });
}

export function deleteSettlement(settlementId: string) {
  return update((s) => {
    const settlement = (s.fund.settlements ?? []).find((x) => x.id === settlementId);
    if (!isLeader(s) || !settlement) return s;
    const name = s.members.find((m) => m.id === settlement.memberId)?.name ?? 'Thành viên';
    const fund = { ...s.fund, settlements: (s.fund.settlements ?? []).filter((x) => x.id !== settlementId) };
    return { ...s, fund: moveFund(s, fund, -settlement.amount, 'settle-undo', `Huỷ ghi ${settlement.amount > 0 ? 'nộp' : 'rút'}: ${name}`) };
  });
}

/** Nhóm trưởng sửa lại ai chịu khoản chi ngoài lịch đã lưu */
export function editExpenseParticipants(expenseId: string, memberIds: string[]) {
  return update((s) => {
    if (!isLeader(s)) return s;
    const active = new Set(s.members.map((m) => m.id));
    if (![...new Set(memberIds)].some((id) => active.has(id))) return s;
    const picked = pickParticipants(s, memberIds);
    const expenses = (s.fund.expenses ?? []).map((e) => {
      if (e.id !== expenseId) return e;
      // Đủ cả nhóm thì bỏ trường đi để người mới vào nhóm sau vẫn được tính như cũ
      const { participants: _old, ...rest } = e;
      return picked ? { ...rest, participants: picked } : rest;
    });
    return { ...s, fund: { ...s.fund, expenses } };
  });
}

export function deleteExpense(expenseId: string) {
  return update((s) => {
    if (!isLeader(s)) return s;
    const expense = (s.fund.expenses ?? []).find((e) => e.id === expenseId);
    if (!expense) return s;
    const planned = (s.fund.planned ?? []).map((p) => (p.expenseId === expenseId ? { ...p, expenseId: undefined } : p));
    const fund = { ...s.fund, planned, expenses: (s.fund.expenses ?? []).filter((e) => e.id !== expenseId) };
    return {
      ...s,
      fund: expense.payMethod === 'fund' ? moveFund(s, fund, expense.amount, 'expense-undo', `Xoá khoản chi: ${expense.title}`) : fund,
    };
  });
}

/* ---------- Chi phí dự tính ngoài lịch trình ---------- */

export interface PlannedCostInput {
  title: string;
  /** Dự tính cả nhóm */
  amount: number;
  note?: string;
}

export function addPlannedCost(input: PlannedCostInput) {
  return update((s) => {
    if (!isLeader(s) || input.amount < 0 || !input.title.trim()) return s;
    const item = {
      id: createId('plan'),
      title: input.title.trim(),
      amount: input.amount,
      note: input.note?.trim() || undefined,
      createdAt: nowISO(),
      by: s.currentMemberId,
    };
    return { ...s, fund: { ...s.fund, planned: [...(s.fund.planned ?? []), item] } };
  });
}

export function updatePlannedCost(id: string, input: PlannedCostInput) {
  return update((s) => {
    if (!isLeader(s) || input.amount < 0 || !input.title.trim()) return s;
    const planned = (s.fund.planned ?? []).map((p) =>
      p.id === id ? { ...p, title: input.title.trim(), amount: input.amount, note: input.note?.trim() || undefined } : p,
    );
    return { ...s, fund: { ...s.fund, planned } };
  });
}

/** Xoá khoản dự tính (khoản chi thật đã ghi, nếu có, vẫn giữ nguyên) */
export function deletePlannedCost(id: string) {
  return update((s) => {
    if (!isLeader(s)) return s;
    const expenses = (s.fund.expenses ?? []).map((e) => (e.plannedId === id ? { ...e, plannedId: undefined } : e));
    return { ...s, fund: { ...s.fund, expenses, planned: (s.fund.planned ?? []).filter((p) => p.id !== id) } };
  });
}

/* ---------- Các lần thu quỹ ---------- */

function roundsOf(s: TripState): FundRound[] {
  return getRounds(s.fund).map((r) => ({ ...r, payments: { ...r.payments } }));
}

export interface CreateRoundInput {
  title: string;
  amount: number;
  note?: string;
}

/** Nhóm trưởng tạo lần thu mới (ví dụ nộp bổ sung) */
export function createFundRound(input: CreateRoundInput) {
  return update((s) => {
    if (!isLeader(s) || input.amount <= 0) return s;
    const rounds = roundsOf(s);
    rounds.push({
      id: createId('round'),
      title: input.title.trim() || `Lần ${rounds.length + 1}`,
      amount: input.amount,
      note: input.note?.trim() || undefined,
      createdAt: nowISO(),
      createdBy: s.currentMemberId,
      payments: {},
    });
    return { ...s, fund: { ...s.fund, rounds } };
  });
}

/** Sửa tên / mức nộp của lần thu (chỉ đổi mức khi chưa ai nộp) */
export function updateFundRound(roundId: string, patch: Partial<CreateRoundInput>) {
  return update((s) => {
    if (!isLeader(s)) return s;
    const rounds = roundsOf(s);
    const round = rounds.find((r) => r.id === roundId);
    if (!round) return s;
    const anyPaid = Object.values(round.payments).some((p) => p.paid);
    if (patch.title !== undefined) round.title = patch.title.trim() || round.title;
    if (patch.note !== undefined) round.note = patch.note.trim() || undefined;
    if (patch.amount !== undefined && patch.amount > 0 && !anyPaid) round.amount = patch.amount;
    return { ...s, fund: { ...s.fund, rounds } };
  });
}

/** Xoá lần thu chưa ai nộp */
export function deleteFundRound(roundId: string) {
  return update((s) => {
    if (!isLeader(s)) return s;
    const rounds = roundsOf(s);
    const round = rounds.find((r) => r.id === roundId);
    if (!round || Object.values(round.payments).some((p) => p.paid) || rounds.length <= 1) return s;
    return { ...s, fund: { ...s.fund, rounds: rounds.filter((r) => r.id !== roundId) } };
  });
}

/** Đánh dấu một người đã / chưa nộp trong một lần thu: cộng / trừ vào số dư quỹ */
export function setRoundPaid(roundId: string, memberId: string, paid: boolean) {
  return update((s) => {
    if (!isLeader(s)) return s;
    const rounds = roundsOf(s);
    const round = rounds.find((r) => r.id === roundId);
    if (!round) return s;
    const prev = round.payments[memberId];
    if (Boolean(prev?.paid) === paid) return s;
    const amount = prev?.paid ? prev.amount : round.amount;
    const at = nowISO();
    round.payments[memberId] = { paid, amount, at, by: s.currentMemberId };
    const who = memberLabel(s, memberId);
    return {
      ...s,
      fund: moveFund(
        s,
        { ...s.fund, rounds },
        paid ? amount : -amount,
        paid ? 'round' : 'round-undo',
        paid ? `${who} nộp ${round.title}` : `Bỏ đánh dấu ${who} nộp ${round.title}`,
      ),
    };
  });
}


export function setMomo(info: Partial<MomoInfo>) {
  return update((s) => (isLeader(s) ? { ...s, fund: { ...s.fund, momo: { ...s.fund.momo, ...info } } } : s));
}

/* ---------- Dọn dữ liệu chạy thử trước khi dùng thật ---------- */

export interface ResetOptions {
  /** Lịch sử thay đổi lịch trình + các yêu cầu đổi lịch (giữ nguyên lịch hiện tại làm v1) */
  history: boolean;
  /** Lịch sử cộng / trừ quỹ */
  ledger: boolean;
  /** Đánh dấu hoàn thành, khoản chi ngoài lịch (giữ các khoản dự tính) */
  spending: boolean;
  /** Bỏ tick đã nộp ở mọi lần thu, đưa số dư quỹ về 0 */
  fund: boolean;
  /** Thay lịch hiện tại bằng lịch mẫu mới (Nhóm nghỉ & Nhóm khám phá), bỏ các đánh dấu hoàn thành cũ */
  schedule?: boolean;
}

export function resetTripData(options: ResetOptions) {
  return updateSchedule((s) => {
    if (!isLeader(s)) return s;
    const at = nowISO();
    let next: TripState = { ...s };
    if (options.schedule) {
      // Mã mốc mới trùng mã cũ, nên phải bỏ hoàn thành cũ để không đánh dấu nhầm
      next = {
        ...next,
        schedule: SEED_SCHEDULE,
        scheduleSeed: SEED_SCHEDULE_VERSION,
        completions: {},
        pendingCompletions: [],
        versions: [
          ...next.versions,
          {
            number: currentVersionNumber(next.versions) + 1,
            type: 'edit',
            at,
            title: 'Nạp lịch Nhóm nghỉ & Nhóm khám phá',
            proposedBy: s.currentMemberId,
            decidedBy: s.currentMemberId,
            changes: diffSchedules(s.schedule, SEED_SCHEDULE, s.members.length),
            schedule: SEED_SCHEDULE,
          },
        ],
      };
    }
    if (options.history) {
      next = {
        ...next,
        requests: [],
        versions: [
          {
            number: 1,
            type: 'create',
            at,
            title: 'Lịch chính thức',
            proposedBy: s.currentMemberId,
            decidedBy: s.currentMemberId,
            changes: [],
            schedule: next.schedule,
          },
        ],
      };
    }
    let fund: Fund = { ...next.fund };
    if (options.ledger) fund = { ...fund, ledger: [] };
    if (options.spending) {
      next = { ...next, completions: {}, pendingCompletions: [] };
      fund = { ...fund, expenses: [], planned: (fund.planned ?? []).map((p) => ({ ...p, expenseId: undefined })) };
    }
    if (options.fund) {
      fund = {
        ...fund,
        balance: 0,
        balanceUpdatedAt: at,
        balanceUpdatedBy: s.currentMemberId,
        contributions: {},
        settlements: [],
        rounds: getRounds(fund).map((r) => ({ ...r, payments: {} })),
      };
    }
    return { ...next, fund };
  });
}

/* ---------- Thông tin chuyến ---------- */

/** Nhóm trưởng sửa tên chuyến và dòng mô tả */
export function updateTripInfo(info: { name: string; subtitle: string }) {
  return update((s) => {
    const name = info.name.trim().slice(0, 40);
    if (!isLeader(s) || !name) return s;
    return { ...s, info: { name, subtitle: info.subtitle.trim().slice(0, 80) } };
  });
}

/** Nhóm trưởng thêm một ngày vào cuối chuyến. day là số ngày mới, để hai người bấm cùng lúc không thêm hai ngày. */
export async function addTripDay(title: string, day: number) {
  const ok = await update((s) => {
    const days = tripDays(s.days, s.schedule);
    if (!isLeader(s) || day !== days.length + 1 || day > MAX_TRIP_DAYS) return s;
    return { ...s, days: [...days.map((d) => d.title), title.trim().slice(0, 60)] };
  });
  if (ok) void sendPush({ title: 'Lịch trình đã cập nhật', body: `Thêm Ngày ${day}`, url: ROUTES.schedule, tag: 'schedule' });
  return ok;
}

/** Nhóm trưởng bỏ ngày cuối khi ngày đó chưa có mốc */
export function removeLastTripDay(day: number) {
  return update((s) => {
    const days = tripDays(s.days, s.schedule);
    if (!isLeader(s) || day !== days.length || !canRemoveLastDay(days, s.schedule)) return s;
    return { ...s, days: days.slice(0, -1).map((d) => d.title) };
  });
}

/** Nhóm trưởng nạp lịch Nhóm nghỉ & Nhóm khám phá thay cho lịch hiện tại (giữ lịch sử, quỹ, chi tiêu) */
export function loadNewSchedule() {
  return resetTripData({ schedule: true, history: false, ledger: false, spending: false, fund: false });
}

/**
 * Vá vài mốc trên lịch đang dùng theo lịch mẫu mới, không cần nạp lại cả lịch (giữ hoàn thành, quỹ).
 * Chỉ vá khi mốc còn đúng nội dung cũ (nhóm trưởng chưa tự sửa) và chưa hoàn thành; chạy lại không đổi gì.
 */
const SEED_PATCHES: { title: string; when: (s: TripState) => boolean; ids: string[] }[] = [
  {
    title: 'Ngày 3: đổi Bảo tàng Lâm Đồng sang Bảo tàng Sinh học, sắp lại đường đi',
    when: (s) => s.schedule.some((b) => b.id === 'b-303x' && b.title === 'Bảo tàng Lâm Đồng'),
    ids: ['b-303x', 'b-303y'],
  },
];

export function applySeedPatches() {
  const s0 = tripStore.getState();
  if (!isLeader(s0) || !SEED_PATCHES.some((p) => p.when(s0))) return Promise.resolve(false);
  return updateSchedule((s) => {
    if (!isLeader(s)) return s;
    let next = s;
    for (const patch of SEED_PATCHES) {
      if (!patch.when(next)) continue;
      const fresh = new Map(SEED_SCHEDULE.filter((b) => patch.ids.includes(b.id)).map((b) => [b.id, b]));
      const schedule = next.schedule.map((b) => (fresh.has(b.id) && !next.completions[b.id] ? fresh.get(b.id)! : b));
      const changes = diffSchedules(next.schedule, schedule, next.members.length);
      if (changes.length === 0) continue;
      next = {
        ...next,
        schedule,
        versions: [
          {
            number: currentVersionNumber(next.versions) + 1,
            type: 'edit',
            at: nowISO(),
            title: patch.title,
            proposedBy: s.currentMemberId,
            decidedBy: s.currentMemberId,
            changes,
            schedule,
          },
          ...next.versions,
        ],
      };
    }
    return next;
  });
}

/* ---------- Thông báo của nhóm trưởng ---------- */

/** Giữ tối đa chừng này thông báo để document không phình to */
const ANNOUNCEMENT_LIMIT = 50;

export async function postAnnouncement(input: { title: string; body: string; important?: boolean; recipients?: string[] }) {
  const id = createId('an');
  const recipients = input.recipients && input.recipients.length > 0 ? input.recipients : undefined;
  const ok = await update((s) => {
    if (!isLeader(s)) return s;
    const item = {
      id,
      title: input.title.trim(),
      body: input.body.trim(),
      createdBy: s.currentMemberId,
      createdAt: nowISO(),
      important: input.important || undefined,
      recipients,
    };
    return { ...s, announcements: [item, ...(s.announcements ?? [])].slice(0, ANNOUNCEMENT_LIMIT) };
  });
  if (ok) void sendPush({ title: input.title.trim(), body: input.body.trim().slice(0, 300), url: ROUTES.notifications, tag: id, recipients });
  return ok;
}

/** Ghi nhận phiên bản web mới; chỉ người ghi được đầu tiên mới gửi thông báo, nên cả nhóm không bị báo trùng */
export async function announceVersion(version: string) {
  let first = false;
  const ok = await update((s) => {
    first = isLeader(s) && compareVersion(version, s.notifiedVersion ?? '0') > 0;
    return first ? { ...s, notifiedVersion: version } : s;
  });
  if (ok && first) void sendPush({ title: 'Web có phiên bản mới', body: `Bản ${version}. Mở app để dùng.`, url: ROUTES.schedule, tag: 'version' });
}

export function deleteAnnouncement(id: string) {
  return update((s) => (isLeader(s) ? { ...s, announcements: (s.announcements ?? []).filter((a) => a.id !== id) } : s));
}
