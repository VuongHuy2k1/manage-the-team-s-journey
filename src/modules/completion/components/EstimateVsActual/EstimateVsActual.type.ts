export interface EstimateVsActualProps {
  /** Tổng dự tính mỗi người của các mục đã xong */
  estimate: number;
  /** Tổng thực tế mỗi người */
  actual: number;
  /** Dự tính còn lại mỗi người */
  remaining: number;
  /** Số mốc chung đã xong */
  count: number;
  /** Số điểm khám phá đã đi (không tính vào thẻ này) */
  checkinCount?: number;
  /** Đang ẩn điểm khám phá (chế độ Thư giãn): bấm để chuyển sang Khám phá */
  onShowCheckin?: () => void;
  /** Phần đang tính của "còn lại dự tính" */
  scope?: string;
}
