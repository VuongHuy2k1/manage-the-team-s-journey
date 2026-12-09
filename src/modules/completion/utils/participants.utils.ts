import type { Completion } from '../completion.type';

/**
 * Những người cùng chia tiền một mốc chung đã xong (hoặc một khoản chi ngoài lịch).
 * Chưa chọn (hoặc chọn toàn người đã rời nhóm) thì tính cả nhóm hiện tại.
 */
export function participantsOf(done: Pick<Completion, 'participants'>, memberIds: string[]): string[] {
  if (!done.participants) return memberIds;
  const picked = memberIds.filter((id) => done.participants!.includes(id));
  return picked.length > 0 ? picked : memberIds;
}

/** Có đủ cả nhóm tham gia không */
export function isWholeGroup(done: Completion, memberIds: string[]): boolean {
  return participantsOf(done, memberIds).length === memberIds.length;
}
