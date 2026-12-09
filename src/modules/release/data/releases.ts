import type { IconName } from '@/modules/ui-core';
import { compareVersion } from './version';

export interface ReleaseNote {
  version: string;
  date: string;
  title: string;
  items: { icon: IconName; title: string; text: string }[];
}

/**
 * Có gì mới theo từng phiên bản (mới nhất đầu tiên).
 * Mỗi lần ra tính năng: tăng "version" trong package.json và thêm một mục ở đây.
 * Mô tả mỗi dòng tối đa khoảng 30 ký tự để vừa một dòng trên điện thoại.
 */
export const RELEASES: ReleaseNote[] = [
  {
    version: '0.6.0',
    date: '2026-12-09',
    title: 'Chốt mọi thứ qua quỹ nhóm',
    items: [
      { icon: 'coin', title: 'Quỹ là tài khoản chung', text: 'Chỉ nộp thêm hoặc rút tiền thừa.' },
      { icon: 'users', title: 'Ai chịu khoản chi?', text: 'Chọn khi thêm, sửa bằng bút chì.' },
      { icon: 'list', title: 'Hoá đơn = số dư quỹ', text: 'Không còn chuyển cho từng người.' },
      { icon: 'check', title: 'Nhóm trưởng ghi nộp / rút', text: 'Trong hoá đơn từng người.' },
    ],
  },
  {
    version: '0.5.0',
    date: '2026-12-07',
    title: 'Sửa tiền & người tham gia',
    items: [
      { icon: 'edit', title: 'Sửa mốc đã xong', text: 'Đã xong → nút bút chì cạnh mốc.' },
      { icon: 'coin', title: 'Sửa lại số tiền', text: 'Quỹ tự cộng / trừ phần chênh.' },
      { icon: 'users', title: 'Chọn ai có tham gia', text: 'Ngay lúc tick xong, mặc định cả nhóm.' },
      { icon: 'arrow-down-right', title: 'Vắng thì được hoàn quỹ', text: 'Xem ở Hoá đơn → Được nhận lại.' },
    ],
  },
  {
    version: '0.4.0',
    date: '2026-12-03',
    title: 'Thông báo trên màn hình chính',
    items: [
      { icon: 'plus', title: 'Cài web như app', text: 'Xoá lối tắt cũ rồi thêm lại.' },
      { icon: 'bell', title: 'Báo ngay trên icon', text: 'Vào Thông báo, bấm Bật.' },
      { icon: 'calendar', title: 'Biết khi lịch đổi', text: 'Lịch hoặc web đổi là có báo.' },
    ],
  },
  {
    version: '0.3.1',
    date: '2026-12-03',
    title: 'Nhập Excel và duyệt chung',
    items: [
      { icon: 'arrow-up-right', title: 'Nhập Excel thành đề xuất', text: 'Màn Yêu cầu, ai cũng nhập được.' },
      { icon: 'thumb-up', title: 'Cả nhóm xem và bình chọn', text: 'Nhóm trưởng duyệt mới đổi lịch.' },
      { icon: 'book', title: 'Cuộn bằng chuột', text: 'Dải ngày và mục lục Hướng dẫn.' },
    ],
  },
  {
    version: '0.3.0',
    date: '2026-12-03',
    title: 'Thêm ngày và xuất Excel',
    items: [
      { icon: 'plus', title: 'Thêm ngày cho chuyến', text: 'Nhóm trưởng bấm + cạnh ngày.' },
      { icon: 'arrow-down-right', title: 'Xuất Excel', text: 'Đầu màn Yêu cầu, tải cả lịch.' },
      { icon: 'calendar', title: 'Lịch gọn trên điện thoại', text: 'Bấm vào ghi chú để xem đủ.' },
      { icon: 'globe', title: 'Tên và icon mới', text: 'Web tên là Sổ tay hành trình.' },
    ],
  },
  {
    version: '0.2.0',
    date: '2026-11-28',
    title: 'Lịch Nhóm nghỉ & Nhóm khám phá',
    items: [
      { icon: 'coffee', title: 'Chế độ Thư giãn / Khám phá', text: 'Gạt nút ở góc trên để đổi.' },
      { icon: 'calendar', title: 'Lịch trình mới + chi tiết mốc', text: 'Bấm vào mốc để xem chi tiết.' },
      { icon: 'camera', title: 'Chi phí nhóm khám phá', text: 'Tính riêng, có QR chuyển lại.' },
      { icon: 'list', title: 'Hoá đơn cá nhân', text: 'Quỹ → Tổng kết thực chi.' },
      { icon: 'bell', title: 'Thông báo từ nhóm trưởng', text: 'Chuông rung khi có tin mới.' },
      { icon: 'check-circle', title: 'Ai đã đọc thông báo', text: 'Nhóm trưởng xem được từng tin.' },
      { icon: 'book', title: 'Hướng dẫn sử dụng', text: 'Nút quyển sách ở góc trên.' },
      { icon: 'users', title: 'Giao diện gọn hơn', text: 'Màu đổi theo từng chế độ.' },
    ],
  },
];

/** Các bản ra sau bản đã xem (null = chưa xem bản nào), không tính bản mới hơn bản đang chạy */
export function releasesSince(seen: string | null, current: string): ReleaseNote[] {
  return RELEASES.filter((r) => compareVersion(r.version, current) <= 0 && (!seen || compareVersion(r.version, seen) > 0));
}
