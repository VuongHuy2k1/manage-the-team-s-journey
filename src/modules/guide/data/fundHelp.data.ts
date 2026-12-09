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
      'Hoá đơn của bạn: “Đã tiêu” = phần chi phí chung các mốc bạn có tham gia + khoản chi ngoài lịch bạn có chịu + các khoản khám phá bạn có đi.',
      'Quỹ nhóm là tài khoản trung tâm: không ai chuyển tiền cho ai, mỗi người chỉ nộp thêm vào quỹ hoặc rút tiền thừa về.',
      '“Chi phí chuyến” = tổng bạn đã tiêu cả chuyến, gồm cả khoản “Tự trả” (ai nấy trả).',
      'Số dư của bạn trong quỹ = đã nộp các lần thu + đã trả hộ cả nhóm − phần đã tiêu qua quỹ / người trả hộ. Khoản tự trả không cộng / trừ. Âm thì cần nộp thêm, dương thì được rút về.',
      'Ai trả hộ cả nhóm (trả tiền túi) thì quỹ ghi có cho người đó, người tham gia bị trừ phần mình.',
      'Bấm “Xem chi tiết” để thấy từng khoản và nút QR nộp quỹ.',
    ],
    leaderItems: [
      'Danh sách hoá đơn từng người: Nộp (cam) = cần nộp thêm vào quỹ, Rút (xanh) = được rút tiền thừa về, Xong = đã khớp.',
      'Bấm vào một người để xem chi tiết và ghi đã nộp / đã rút; quỹ tự cộng / trừ và ghi vào lịch sử. Ghi nhầm thì bấm thùng rác để huỷ.',
      '“Quỹ còn sau khi chốt” khác 0 là do có lần điều chỉnh số dư tay hoặc làm tròn.',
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
      'Theo cách trả: trừ quỹ, có người trả hộ, ai nấy tự trả.',
      'Ai trả hộ: những người đã trả tiền túi cho cả nhóm; quỹ ghi có cho họ, xem ở tab Hoá đơn.',
      'Chi ngoài lịch và từng ngày: mỗi khoản ghi cách trả và chênh lệch với dự tính.',
    ],
  },
  {
    id: 'checkin',
    icon: 'camera',
    title: 'Khám phá',
    items: [
      'Các khoản của nhóm khám phá, chỉ tính cho người có đi; chốt qua quỹ trong tab Hoá đơn.',
      'Thành viên chỉ thấy khoản mình có đi và ai đã trả hộ mình.',
      'Bấm vào một khoản để xem ai đi, ai trả hộ, mỗi người chịu bao nhiêu.',
    ],
    leaderItems: [
      'Nhóm trưởng thấy tất cả khoản và mục “Ai trả hộ”.',
      'Ghi khoản mới: ở Lịch trình (chế độ Khám phá) bấm tick một mốc khám phá, chọn có người trả hộ hoặc ai nấy trả, chọn ai có đi.',
    ],
  },
];
