import type { MomoInfo } from '../../fund.type';

export interface QrViewerProps {
  open: boolean;
  onClose: () => void;
  momo: MomoInfo;
  target: number;
  /** Dòng nhỏ phía trên QR, mặc định "Quỹ nhóm · MoMo" */
  brand?: string;
  /** Chữ trước số tiền, mặc định "Mỗi người góp" */
  amountLabel?: string;
  /** Tên file khi tải QR */
  fileName?: string;
}
