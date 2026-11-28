import type { CheckinRow } from '../../hooks/useCheckinCosts.hook';

export interface CheckinExpenseSheetProps {
  row: CheckinRow | null;
  memberCount: number;
  meId: string;
  /** Tên người ghi khoản (nhóm trưởng xác nhận) */
  recordedBy?: string;
  qr: string | null;
  onClose: () => void;
  onOpenQr: (row: CheckinRow) => void;
}
