import { ROUTES } from '@/core/config/routes.config';
import type { IconName } from '@/modules/ui-core';

export interface GuideSection {
  id: string;
  icon: IconName;
  title: string;
  /** Một dòng tóm tắt hiện khi chưa mở */
  summary: string;
  /** Các bước / mô tả, mỗi dòng một ý */
  steps: string[];
  /** Mẹo nhỏ, hiện trong ô vàng */
  tip?: string;
  /** Nút mở màn tương ứng */
  link?: { href: string; label: string };
  /** Chỉ nhóm trưởng mới thấy */
  leaderOnly?: boolean;
}

/** Nội dung hướng dẫn. Sửa nhiều thì tăng GUIDE_VERSION để nút rung lại cho mọi người. */
export const GUIDE_SECTIONS: GuideSection[] = [
  {
    id: 'start',
    icon: 'info',
    title: 'Bắt đầu nhanh',
    summary: 'App dùng để làm gì, xem gì trước',
    steps: [
      'App là sổ tay chung của cả nhóm: lịch trình, chỉ đường, đề xuất đổi lịch, quỹ, chi phí và vị trí.',
      'Thanh dưới cùng có 5 mục: Lịch trình · Đã xong · Yêu cầu · Vị trí · Quỹ.',
      'Góc phải trên cùng: nút gạt chế độ, chuông thông báo và avatar (vào Tài khoản của tôi).',
      'Dữ liệu cập nhật trực tiếp: ai sửa gì thì cả nhóm thấy ngay, không cần tải lại trang.',
    ],
    tip: 'Mở bằng Chrome hoặc Safari. Trình duyệt trong Zalo/Messenger chặn đăng nhập Google.',
  },
  {
    id: 'mode',
    icon: 'coffee',
    title: 'Chế độ Thư giãn và Khám phá',
    summary: 'Nhóm nghỉ và nhóm khám phá xem lịch khác nhau',
    steps: [
      'Cả nhóm đi chung lịch chính. Trong các khung nghỉ (cafe, ngủ trưa), ai muốn chụp ảnh thì tách ra đi lịch phụ rồi quay lại mốc kế tiếp.',
      'Thư giãn (xanh rừng thông): chỉ hiện lịch chính, gọn và dễ nhìn.',
      'Khám phá (xanh da trời): hiện thêm các điểm khám phá. Mốc phụ nhỏ hơn, thụt vào, viền nét đứt và có nhãn “Nhóm khám phá”.',
      'Bấm nút gạt ☕ / 📷 ở góc trên để đổi. Mỗi người tự chọn trên máy mình.',
    ],
    link: { href: ROUTES.schedule, label: 'Mở Lịch trình' },
  },
  {
    id: 'schedule',
    icon: 'calendar',
    title: 'Lịch trình và chi tiết mốc',
    summary: 'Xem theo ngày, bấm vào mốc để xem ghi chú',
    steps: [
      'Chọn ngày ở đầu trang (nhiều ngày thì vuốt ngang). Mỗi ngày có tổng dự tính mỗi người.',
      'Bấm vào một mốc để mở chi tiết: giờ, địa chỉ, chi phí, ghi chú lưu ý (đặt bàn, giờ mở cửa, mặc gì…).',
      'Ở chế độ Khám phá, chi tiết còn cho biết lúc đó nhóm kia đang ở đâu.',
      'Nút mũi tên xanh: chỉ đường Google Maps tới mốc đó.',
    ],
    link: { href: ROUTES.schedule, label: 'Mở Lịch trình' },
  },
  {
    id: 'complete',
    icon: 'check-circle',
    title: 'Báo hoàn thành mốc',
    summary: 'Tick khi đã đi xong để ghi chi phí thực tế',
    steps: [
      'Đi xong một mốc thì bấm ô tick bên phải.',
      'Thành viên: gửi để nhóm trưởng xác nhận. Nhóm trưởng: nhập số tiền thực tế và chọn Quỹ chung, Người đại diện trả hoặc Ai nấy trả.',
      'Khi báo xong mốc chung, chọn ai có tham gia (mặc định cả nhóm); người vắng không bị tính tiền mốc đó. Sau khi xong chỉ nhóm trưởng sửa lại được.',
      'Mốc đã xong chuyển sang màn Đã xong, có so sánh dự tính và thực tế.',
    ],
    link: { href: ROUTES.completed, label: 'Mở Đã xong' },
  },
  {
    id: 'checkin',
    icon: 'camera',
    title: 'Chi phí nhóm khám phá',
    summary: 'Tự trả, không tính vào quỹ, có QR chuyển lại',
    steps: [
      'Các điểm khám phá là chi phí riêng: ai đi người nấy trả, không trừ quỹ chung.',
      'Khi đi xong, nhóm trưởng ghi: chi phí (nhập theo / người hoặc Tổng), người đại diện trả hay ai nấy trả, ai có đi.',
      'Mã QR nhận tiền được lưu theo người trả. Lần sau chọn người đó là có QR sẵn (avatar có chấm “QR”).',
      'Vào Quỹ → Bảng dự tính hoặc Thực chi → tab “Nhóm khám phá”.',
      'Dự trù: tick những hoạt động bạn định đi để biết cần chuẩn bị bao nhiêu.',
      'Thực chi: thành viên chỉ thấy khoản mình có đi; các khoản cùng trả cho một người được gom lại, bấm QR để chuyển.',
    ],
    tip: 'Bấm vào từng khoản để xem chi tiết: ai đi, ai đã trả, ai cần chuyển bao nhiêu.',
    link: { href: ROUTES.estimate, label: 'Mở Bảng dự tính' },
  },
  {
    id: 'proposal',
    icon: 'edit',
    title: 'Đề xuất đổi lịch',
    summary: 'Sửa trong bản nháp rồi gửi nhóm trưởng duyệt',
    steps: [
      'Bấm “Đề xuất đổi lịch” ở màn Lịch trình để mở bản nháp riêng của bạn.',
      'Kéo thả để đổi thứ tự, bấm vào mốc để sửa giờ, tên, giá, ghi chú, hoặc thêm mốc mới (chọn thuộc Lịch chính hay Nhóm khám phá).',
      'Xem So sánh trước / sau rồi gửi yêu cầu. Cả nhóm có thể bình chọn 👍 / 👎.',
      'Hoặc sửa bằng Excel: ở đầu màn Yêu cầu, Xuất Excel, sửa file rồi Nhập Excel. File nhập vào thành một yêu cầu để cả nhóm bình chọn và nhóm trưởng duyệt.',
      'Lịch chỉ đổi khi nhóm trưởng duyệt. Mọi phiên bản cũ được lưu trong Lịch sử.',
    ],
    link: { href: ROUTES.requests, label: 'Mở Yêu cầu' },
  },
  {
    id: 'fund',
    icon: 'coin',
    title: 'Quỹ nhóm',
    summary: 'Góp quỹ qua MoMo, theo dõi số dư',
    steps: [
      'Màn Quỹ hiện số dư, các lần thu và ai đã nộp.',
      'Bấm “Tải QR” để mở mã MoMo toàn màn hình, tải về máy rồi quét trong app MoMo; “Chép SĐT” để chuyển bằng số điện thoại.',
      'Bảng dự tính: tổng chi phí dự kiến cả chuyến và mỗi người (lấy mức cao của khoảng giá để thu quỹ an toàn).',
      'Tổng kết thực chi có 4 mục: Hoá đơn · Quỹ chung · Chi chung · Khám phá.',
      'Hoá đơn của bạn: đã tiêu bao nhiêu (phần chung chia đều + khám phá có đi), cần chuyển cho ai, được nhận lại bao nhiêu; các khoản cùng một người được gom và bù trừ, bấm QR để chuyển.',
      'Quỹ chung: đã thu, đã chi từ quỹ, còn lại. Chi chung: toàn bộ chi phí của cả nhóm theo ngày và theo cách trả.',
      'Lịch sử quỹ: mọi lần cộng / trừ tiền.',
    ],
    link: { href: ROUTES.fund, label: 'Mở Quỹ' },
  },
  {
    id: 'notify',
    icon: 'bell',
    title: 'Thông báo',
    summary: 'Tin nhắn từ nhóm trưởng',
    steps: [
      'Chuông vàng rung và có số đỏ nghĩa là có thông báo chưa đọc.',
      'Bấm vào chuông để xem. Bấm vào từng thông báo để đánh dấu đã đọc, hoặc “Đánh dấu đã đọc hết”.',
      'Thông báo quan trọng được ghim lên đầu, viền đỏ.',
      'Muốn thấy báo ngay trên icon: thêm web vào màn hình chính, mở từ icon đó, vào Thông báo rồi bấm Bật.',
    ],
    link: { href: ROUTES.notifications, label: 'Mở Thông báo' },
  },
  {
    id: 'location',
    icon: 'pin',
    title: 'Vị trí cả nhóm',
    summary: 'Biết mọi người đang ở đâu khi tách nhóm',
    steps: [
      'Bật chia sẻ để cả nhóm thấy bạn trên bản đồ, kèm khoảng cách.',
      'Bấm nút chỉ đường để tới chỗ một người, hoặc gọi điện nhanh.',
      'Vị trí chỉ cập nhật khi web đang mở. Tắt chia sẻ bất cứ lúc nào.',
    ],
    tip: 'Rất có ích khi nhóm khám phá tách ra và cần quay lại điểm hẹn.',
    link: { href: ROUTES.location, label: 'Mở Vị trí' },
  },
  {
    id: 'account',
    icon: 'user',
    title: 'Tài khoản và thành viên',
    summary: 'Đổi tên, ảnh, số điện thoại',
    steps: [
      'Bấm avatar ở góc phải để vào Tài khoản của tôi.',
      'Đổi tên hiển thị, ảnh đại diện, số điện thoại (để bạn bè gọi và chuyển khoản).',
      'Xem danh sách thành viên và nhóm trưởng.',
    ],
    link: { href: ROUTES.account, label: 'Mở Tài khoản' },
  },
  {
    id: 'leader',
    icon: 'lock',
    title: 'Dành cho nhóm trưởng',
    summary: 'Những việc chỉ nhóm trưởng làm được',
    leaderOnly: true,
    steps: [
      'Duyệt / từ chối đề xuất đổi lịch, khôi phục phiên bản cũ.',
      'Xác nhận hoàn thành mốc, nhập chi phí thực tế, trừ quỹ. Với mốc khám phá: ghi ai trả, ai đi, lưu QR của người trả.',
      'Sửa lại khi tổng kết: ở màn Đã xong bấm nút bút chì cạnh mốc để sửa số tiền thực chi (trả bằng quỹ thì quỹ tự cộng / trừ phần chênh) và bỏ chọn người không tham gia. Hoá đơn chỉ chia tiền mốc đó cho người có tham gia; mốc trả bằng quỹ thì người vắng được quỹ hoàn lại phần đã góp; quỹ không đủ tiền hoàn thì người tham gia mới nộp bù.',
      'Gửi thông báo cho cả nhóm từ màn Thông báo (có thể đánh dấu quan trọng).',
      'Nạp lịch mới khi có dải thông báo “Lịch mới… chưa được nạp” ở màn Lịch trình.',
      'Thêm ngày: bấm nút + cạnh các ngày ở màn Lịch trình. Ngày cuối chưa có mốc thì bỏ được ở cùng chỗ đó.',
      'Xem hoá đơn của từng thành viên ở Tổng kết thực chi → Hoá đơn: ai còn phải trả, ai được nhận lại.',
      'Sửa quỹ, tạo lần thu, đổi QR MoMo; quản lý thành viên; dọn dữ liệu chạy thử ở trang Dọn dữ liệu.',
    ],
    tip: 'Nạp lịch mới sẽ bỏ các đánh dấu hoàn thành cũ. Lịch cũ vẫn xem lại được trong Lịch sử.',
  },
];
