/** 0 = chi phí chung trước chuyến (xe khứ hồi, tiền nhà), từ 1 là các ngày của chuyến */
export type DayNumber = number;

export type Category = 'food' | 'place' | 'move' | 'rest';

/** Chi phí nhập theo mỗi người hay cả nhóm (cả nhóm sẽ tự chia đầu người) */
/** Chế độ xem lịch: thư giãn chỉ thấy lịch chính, khám phá thấy thêm lịch phụ khám phá */
export type TripMode = 'relax' | 'explore';

/** main: cả nhóm / nhóm nghỉ · explore: lịch phụ của nhóm khám phá */
export type Track = 'main' | 'explore';

export type CostUnit = 'person' | 'group';

export interface Estimate {
  /** Mức dự tính (mức cao nếu là khoảng giá), dùng để tính quỹ */
  amount: number;
  unit: CostUnit;
  /** Mức thấp nếu giá là một khoảng, vd 40–50k */
  min?: number;
  /** Tính theo xe: amount là giá mỗi xe, số xe = ⌈số người / seats⌉ (vd xe máy 2 người) */
  seats?: number;
}

export interface Block {
  id: string;
  day: DayNumber;
  /** HH:mm, rỗng với chi phí chung */
  time: string;
  /** HH:mm giờ kết thúc, dùng cho khung tách nhóm (vd 13:15–14:15) */
  endTime?: string;
  /** Không có = lịch chính */
  track?: Track;
  title: string;
  category: Category;
  address: string;
  /** Từ khoá tìm trên Google Maps khi địa chỉ chưa rõ */
  mapQuery?: string;
  /** Toạ độ ghim trên bản đồ (chính xác hơn địa chỉ chữ) */
  lat?: number;
  lng?: number;
  note?: string;
  /** null = chưa có giá */
  estimate: Estimate | null;
  /** Nhãn thay cho số tiền, ví dụ "Đã tính tiền nhà", "Tự túc" */
  costLabel?: string;
}
