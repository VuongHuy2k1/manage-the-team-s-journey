export interface BillSheetProps {
  /** Mã thành viên đang xem hoá đơn, null = đóng */
  memberId: string | null;
  onClose: () => void;
}
