import type { HelpTopic } from '../functions/HelpSheet/HelpSheet.type';

/** Giải thích từng tab của Bảng dự tính */
export const ESTIMATE_HELP: HelpTopic[] = [
  {
    id: 'group',
    icon: 'users',
    title: 'Quỹ chung',
    items: [
      'Dự tính chi phí cả chuyến của lịch chính: mọi người đi chung, tiền chia đều.',
      'Ô trên cùng: tổng cả nhóm và mỗi người. Giá theo khoảng lấy mức cao để thu quỹ an toàn.',
      '“Còn phải chi”: phần dự tính của những mốc chưa hoàn thành.',
      'Khoản thêm ngoài lịch: tiền nhà, xe khứ hồi, thuê xe… cũng nằm trong tổng.',
      'Từng ngày: mỗi mốc có tổng cả nhóm và / người; mốc đã xong có dấu tick và số thực chi.',
    ],
    leaderItems: [
      'Bấm vào một mốc để sửa tên, chi phí hoặc xoá. Thay đổi được ghi vào lịch sử.',
      'Thêm / sửa khoản ngoài lịch ở mục Khoản thêm; khi chi thật thì bấm để ghi đã trả.',
    ],
  },
  {
    id: 'checkin',
    icon: 'camera',
    title: 'Nhóm khám phá',
    items: [
      'Chi phí riêng của các điểm khám phá: chỉ để tham khảo, ai đi người nấy trả, không tính vào quỹ chung.',
      'Tick những hoạt động bạn định đi; số tiền ở trên tự tính theo các ô đã tick. Lựa chọn lưu riêng trên máy bạn.',
      '“Tổng / người” = lịch chính (quỹ) + các hoạt động khám phá bạn chọn.',
      'Miễn phí và Điểm hẹn vẫn tick được để đánh dấu chỗ bạn sẽ ghé.',
      '“Đã đi” nghĩa là nhóm trưởng đã ghi chi phí thực tế cho điểm đó.',
    ],
  },
];

/** Giải thích từng tab của Tổng kết thực chi */
export const ACTUAL_HELP: HelpTopic[] = [
  {
    id: 'bill',
    icon: 'list',
    title: 'Hoá đơn',
    items: [
      'Hoá đơn của bạn: “Đã tiêu” = phần chi phí chung các mốc bạn có tham gia + các khoản khám phá bạn có đi.',
      '“Cần trả thêm”: số tiền bạn cần chuyển cho người đã đại diện trả, hoặc tiền nộp quỹ còn thiếu.',
      'Các khoản cùng trả cho một người được gom lại và tự bù trừ hai chiều, nên chỉ cần chuyển một lần.',
      'Bấm “Xem chi tiết” để thấy từng khoản và nút QR chuyển tiền.',
      'Khoản trả bằng quỹ đã nằm trong tiền nộp quỹ, không phải trả thêm.',
    ],
    leaderItems: [
      'Danh sách hoá đơn từng người: Trả (cam) = còn phải chuyển, Nhận (xanh) = được chuyển lại, Xong = không còn gì.',
      'Bấm vào một người để xem hoá đơn chi tiết của họ.',
    ],
  },
  {
    id: 'fund',
    icon: 'coin',
    title: 'Quỹ chung',
    items: [
      'Quỹ còn bao nhiêu, đã thu bao nhiêu, đã chi từ quỹ bao nhiêu.',
      'Danh sách từng khoản trừ vào quỹ, kèm số mỗi người và so với dự tính.',
      'Xem mọi lần cộng / trừ tiền ở “Lịch sử cộng / trừ quỹ”.',
    ],
  },
  {
    id: 'group',
    icon: 'users',
    title: 'Chi chung',
    items: [
      'Tổng chi phí chung cả nhóm và mỗi người, so với dự tính các mục đã chi.',
      'Theo cách trả: trừ quỹ, người đại diện trả, ai nấy tự trả.',
      'Ai đại diện trả: những người đã trả trước cho cả nhóm (số cụ thể từng người phải chuyển xem ở tab Hoá đơn).',
      'Chi ngoài lịch và từng ngày: mỗi khoản ghi cách trả và chênh lệch với dự tính.',
    ],
  },
  {
    id: 'checkin',
    icon: 'camera',
    title: 'Khám phá',
    items: [
      'Các khoản của nhóm khám phá, tính mỗi người đi; không tính vào quỹ chung.',
      'Thành viên chỉ thấy khoản mình có đi. “Bạn cần chuyển” gom theo người trả, bấm QR để chuyển.',
      'Bấm vào một khoản để xem ai đi, ai trả, ai cần chuyển bao nhiêu.',
    ],
    leaderItems: [
      'Nhóm trưởng thấy tất cả khoản và mục “Ai đã trả trước”.',
      'Ghi khoản mới: ở Lịch trình (chế độ Khám phá) bấm tick một mốc khám phá, chọn người đại diện trả hoặc ai nấy trả, chọn ai có đi.',
    ],
  },
];
