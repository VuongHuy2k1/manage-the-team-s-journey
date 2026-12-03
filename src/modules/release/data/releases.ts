import type { IconName } from '@/modules/ui-core';

export interface ReleaseNote {
  version: string;
  date: string;
  title: string;
  items: { icon: IconName; title: string; text: string }[];
}

/**
 * Có gì mới theo từng phiên bản (mới nhất đầu tiên).
 * Mỗi lần ra tính năng: tăng "version" trong package.json và thêm một mục ở đây, ngắn gọn thôi.
 */
export const RELEASES: ReleaseNote[] = [
  {
    version: '0.3.1',
    date: '2026-12-03',
    title: 'Ai cũng nhập được Excel',
    items: [
      { icon: 'arrow-up-right', title: 'Nhập Excel thành đề xuất', text: 'Màn Yêu cầu: xuất lịch, sửa file rồi nhập lại. Không cần là nhóm trưởng.' },
      { icon: 'thumb-up', title: 'Cả nhóm xem và bình chọn', text: 'Lịch chỉ đổi sau khi nhóm trưởng duyệt yêu cầu.' },
      { icon: 'plus', title: 'Thêm ngày cho chuyến', text: 'Nhóm trưởng bấm nút + cạnh các ngày ở màn Lịch trình.' },
    ],
  },
  {
    version: '0.3.0',
    date: '2026-12-03',
    title: 'Thêm ngày, xuất và nhập Excel',
    items: [
      { icon: 'plus', title: 'Thêm ngày cho chuyến', text: 'Nhóm trưởng bấm nút + cạnh các ngày ở màn Lịch trình.' },
      { icon: 'arrow-down-right', title: 'Xuất Excel', text: 'Đầu màn Yêu cầu: tải cả lịch về máy để xem hoặc chỉnh sửa.' },
      { icon: 'arrow-up-right', title: 'Nhập Excel', text: 'Nhập file đã sửa để gửi yêu cầu đổi lịch, nhóm trưởng duyệt.' },
      { icon: 'calendar', title: 'Lịch gọn trên điện thoại', text: 'Sửa lỗi thẻ mốc bị tràn ra ngoài màn hình.' },
    ],
  },
  {
    version: '0.2.0',
    date: '2026-11-28',
    title: 'Lịch Nhóm nghỉ & Nhóm khám phá',
    items: [
      { icon: 'coffee', title: 'Chế độ Thư giãn / Khám phá', text: 'Gạt nút ☕/📷 góc trên: Khám phá hiện thêm điểm chụp ảnh cho ai muốn tách nhóm lúc nghỉ.' },
      { icon: 'calendar', title: 'Lịch trình mới + chi tiết mốc', text: 'Bấm vào mốc để xem ghi chú, giờ mở cửa, lưu ý từng địa điểm.' },
      { icon: 'camera', title: 'Chi phí nhóm khám phá', text: 'Ghi ai trả, ai đi; có QR để chuyển lại. Không tính vào quỹ chung.' },
      { icon: 'list', title: 'Hoá đơn cá nhân', text: 'Quỹ → Tổng kết thực chi → Hoá đơn: xem mình đã tiêu gì, cần trả ai.' },
      { icon: 'bell', title: 'Thông báo từ nhóm trưởng', text: 'Chuông rung khi có tin mới; nhóm trưởng gửi cả nhóm hoặc riêng từng người.' },
      { icon: 'book', title: 'Hướng dẫn sử dụng', text: 'Nút 📖 góc trên giải thích từng chức năng; nút ? ở Dự tính và Thực chi giải thích từng tab.' },
      { icon: 'users', title: 'Giao diện gọn hơn', text: 'Hai bảng màu theo chế độ, cụm nút góc phải giống nhau ở mọi màn, nút và ô tick mềm mại hơn.' },
    ],
  },
];
