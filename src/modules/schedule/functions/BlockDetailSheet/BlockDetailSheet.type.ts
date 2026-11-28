import type { Block } from '../../schedule.type';

export interface BlockDetailSheetProps {
  block: Block | null;
  /** Các mốc cùng ngày, để tìm mốc chính / lịch phụ cùng khung giờ */
  dayBlocks: Block[];
  memberCount: number;
  onClose: () => void;
  onDirections: (block: Block) => void;
  onComplete: (block: Block) => void;
  /** Đang chờ nhóm trưởng xác nhận hoàn thành */
  pending?: boolean;
}
