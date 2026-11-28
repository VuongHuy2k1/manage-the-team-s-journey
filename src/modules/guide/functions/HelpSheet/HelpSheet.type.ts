import type { IconName } from '@/modules/ui-core';

export interface HelpTopic {
  id: string;
  icon: IconName;
  title: string;
  /** Mỗi dòng một ý */
  items: string[];
  /** Thêm cho nhóm trưởng */
  leaderItems?: string[];
}

export interface HelpSheetProps {
  /** Tiêu đề bảng hướng dẫn */
  title: string;
  /** Một dòng giới thiệu */
  intro?: string;
  topics: HelpTopic[];
  /** Tab đang xem: mở sẵn mục này */
  activeId?: string;
  isLeader?: boolean;
}
