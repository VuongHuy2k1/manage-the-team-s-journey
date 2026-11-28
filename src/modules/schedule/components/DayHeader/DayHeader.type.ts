export interface DayHeaderProps {
  title: string;
  /** Dự tính mỗi người, dạng khoảng: "435–700k" */
  totalText: string;
  /** Đang tính phần nào: "lịch chính" / "gồm khám phá" */
  scope?: string;
}
