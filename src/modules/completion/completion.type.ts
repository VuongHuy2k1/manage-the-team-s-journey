export type PayMethod = 'fund' | 'advance' | 'self';

export interface Completion {
  blockId: string;
  /** Tổng thực tế cả nhóm (VNĐ) */
  actualTotal: number;
  payMethod: PayMethod;
  /** Người ứng trước khi payMethod = advance */
  paidBy?: string;
  /** Mốc nhóm khám phá: chi phí thực tế mỗi người, chỉ để tham khảo (không tính quỹ, actualTotal = 0) */
  explorePerPerson?: number;
  /** Mốc nhóm khám phá: người trả trước cho cả nhóm đi */
  explorePaidBy?: string;
  /** Mốc nhóm khám phá: số người đi (để tính mỗi người chuyển lại bao nhiêu) */
  exploreHeadcount?: number;
  /** Mốc nhóm khám phá: những thành viên có đi (gồm cả người trả) */
  exploreMembers?: string[];
  /** Mốc chung: những thành viên có tham gia (chia tiền cho họ). Không có = cả nhóm */
  participants?: string[];
  confirmedBy: string;
  at: string;
}

export interface PendingCompletion {
  blockId: string;
  requestedBy: string;
  /** Thành viên báo xong có thể chọn trước ai tham gia (không có = cả nhóm) */
  participants?: string[];
  at: string;
}
