import type { Member } from '@/modules/member/member.type';
import type { ExtraExpense } from '../../fund.type';

export interface ExpenseParticipantsSheetProps {
  /** Khoản đang sửa, null = đóng */
  expense: ExtraExpense | null;
  onClose: () => void;
  onSave: (expenseId: string, memberIds: string[]) => Promise<boolean>;
  members: Member[];
  /** Tên người trả hộ (khi có người trả hộ) */
  payerName?: string;
}
