/** Thông báo nhóm trưởng gửi cho cả nhóm */
export interface Announcement {
  id: string;
  title: string;
  body: string;
  createdBy: string;
  createdAt: string;
  /** Ghim lên đầu, đánh dấu quan trọng */
  important?: boolean;
  /** Gửi riêng cho những thành viên này; không có = cả nhóm */
  recipients?: string[];
}
