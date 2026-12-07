import type { Fund } from '@/modules/fund/fund.type';
import type { Block } from '@/modules/schedule/schedule.type';
import type { TripDoc, TripState } from '../store/trip.store';

export const MEMBER_COLORS = ['#FFA31A', '#7FB2FF', '#5DDBB4', '#FFC9A3', '#C9B8FF', '#FFE08A', '#A8D8FF', '#F7B2C4', '#B8E07A', '#9EE0D0', '#FFB38A', '#D4C2FF'];

/** Màu cố định theo uid để mỗi người luôn một màu */
export function colorForId(id: string): string {
  let hash = 0;
  for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return MEMBER_COLORS[hash % MEMBER_COLORS.length];
}

const p = (amount: number) => ({ amount, unit: 'person' as const });
const g = (amount: number) => ({ amount, unit: 'group' as const });
const HOTEL = '[Địa chỉ khách sạn]';
/** Giá mỗi người theo khoảng (nghìn đồng → đồng), amount là mức cao để thu quỹ an toàn */
const r = (min: number, max: number) => ({ amount: max * 1000, min: min * 1000, unit: 'person' as const });
const free = () => p(0);
/** Lịch phụ nhóm khám phá: tự túc, không tính vào quỹ chung */
const EXPLORE = { track: 'explore' as const };
const MEET = { track: 'explore' as const, estimate: null, costLabel: 'Điểm hẹn' };

/** Tăng số này mỗi khi sửa lịch mẫu để nhóm trưởng thấy nút nạp lịch mới */
export const SEED_SCHEDULE_VERSION = 5;

/**
 * Lịch 3N2Đ – Nhóm nghỉ & Nhóm khám phá.
 * Cả nhóm đi toàn bộ lịch chính; trong các khung nghỉ, nhóm khám phá tách ra đi lịch phụ rồi quay lại mốc kế tiếp.
 * Trong chữ có thể dùng {n} (số người), {bikes} (số xe máy), {jeeps} (số xe jeep): app tự thay theo số thành viên.
 */
export const SEED_SCHEDULE: Block[] = [
  { id: 'b-bus', day: 0, time: '', title: 'Xe khứ hồi An Sương ⇄ Đà Lạt', category: 'move', address: 'Bến xe An Sương', estimate: p(600000) },
  { id: 'b-house', day: 0, time: '', title: 'Khách sạn 2 đêm', category: 'rest', address: HOTEL, note: 'Hỏi nhận phòng sớm lúc 13:00 ngày 1 và giữ đồ tới 19:30 ngày 3', estimate: g(4500000) },
  { id: 'b-bike', day: 0, time: '', title: 'Thuê {bikes} xe máy × 3 ngày', category: 'move', address: 'Đà Lạt', note: '{bikes} xe cho {n} người, gồm xăng và gửi xe. Thuê xe 80–180k/ngày. Mỗi xe để sẵn áo mưa, mỗi người một áo khoác: mùa này hay mưa chiều, sáng tối lạnh.', estimate: { amount: 780000, min: 450000, unit: 'group', seats: 2 } },

  // Ngày 1 – Hồ Xuân Hương, rừng thông, đồi chè Cầu Đất
  { id: 'b-101', day: 1, time: '07:00', title: 'Tới Đà Lạt, gửi đồ khách sạn, nhận xe máy', category: 'move', address: HOTEL, note: 'Nhận {bikes} xe máy. Mùa này hay mưa chiều, sáng tối lạnh: mỗi xe có áo mưa, mỗi người một áo khoác.', estimate: null, costLabel: 'Đã tính tiền phòng' },
  { id: 'b-102', day: 1, time: '07:45', title: 'Bánh căn Nhà Chung', category: 'food', address: 'Nhà Chung, Đà Lạt', mapQuery: 'Bánh căn Nhà Chung Đà Lạt', estimate: r(40, 50) },
  { id: 'b-103', day: 1, time: '09:00', endTime: '10:45', title: 'Ngồi nghỉ ở Xuân Hương Garden Coffee', category: 'food', address: 'Hồ Xuân Hương, Đà Lạt', mapQuery: 'Xuân Hương Garden Coffee Đà Lạt', estimate: r(40, 70) },
  { id: 'b-104', day: 1, time: '10:45', title: 'Dạo hồ Xuân Hương', category: 'place', address: 'Hồ Xuân Hương, Đà Lạt', mapQuery: 'Hồ Xuân Hương Đà Lạt', estimate: free() },
  { id: 'b-105', day: 1, time: '11:15', title: 'Quảng trường Lâm Viên, chụp nụ hoa Atiso kính', category: 'place', address: 'Trần Quốc Toản, Đà Lạt', mapQuery: 'Quảng trường Lâm Viên Đà Lạt', note: 'Vào cửa miễn phí, đẹp nhất sáng sớm hoặc chiều muộn. Trong nụ hoa Atiso có quán Doha Coffee để ngồi nghỉ nếu mưa.', estimate: free() },
  { id: 'b-106', day: 1, time: '12:00', title: 'Lẩu gà lá é Tao Ngộ', category: 'food', address: '[Địa chỉ quán Tao Ngộ]', mapQuery: 'Lẩu gà lá é Tao Ngộ Đà Lạt', note: 'Có nhiều chi nhánh, chọn một quán và đặt bàn trước cho {n} người. Quán có phần lớn và nhỏ, nhóm {n} người gọi nhiều nồi lớn. Cuối tuần rất đông.', estimate: r(75, 130) },
  { id: 'b-107', day: 1, time: '13:15', endTime: '14:15', title: 'Nhận phòng, ngủ trưa', category: 'rest', address: HOTEL, estimate: null, costLabel: 'Đã tính tiền phòng' },
  { id: 'b-107x', day: 1, time: '13:15', endTime: '14:15', title: 'Nhà thờ Con Gà + Ga Đà Lạt', category: 'place', address: 'Trần Phú, Đà Lạt', mapQuery: 'Nhà thờ Con Gà Đà Lạt', ...EXPLORE, estimate: free() },
  { id: 'b-108', day: 1, time: '14:30', title: 'Xuất phát từ khách sạn', category: 'move', address: HOTEL, estimate: null },
  { id: 'b-108x', day: 1, time: '14:30', title: 'Về khách sạn trước 14:30', category: 'move', address: HOTEL, note: 'Hẹn cả nhóm xuất phát tại khách sạn', ...MEET },
  { id: 'b-109', day: 1, time: '14:50', endTime: '15:15', title: 'Rừng thông đường đi Trại Mát', category: 'place', address: 'Đường đi Trại Mát, Đà Lạt', mapQuery: 'Rừng thông Trại Mát Đà Lạt', note: 'Dừng xe sát lề, không đậu giữa đường để chụp.', estimate: free() },
  { id: 'b-110', day: 1, time: '15:15', endTime: '16:30', title: 'Đi thẳng lên Cầu Đất, ngồi nghỉ ở Cầu Đất Farm Coffee', category: 'food', address: 'Cầu Đất Farm, Xuân Trường, Đà Lạt', mapQuery: 'Cầu Đất Farm Coffee', note: 'Cách trung tâm khoảng 25km, chạy xe tầm 30 phút. Khoảng 50k/ly. Gọi quán hỏi giờ đóng cửa.', estimate: r(40, 60) },
  { id: 'b-110x', day: 1, time: '15:20', endTime: '15:50', title: 'Chùa Linh Phước, rồi chạy lên Cầu Đất', category: 'place', address: 'Trại Mát, Đà Lạt', mapQuery: 'Chùa Linh Phước Đà Lạt', note: 'Mặc đồ kín vai, kín gối; nói nhỏ trong chánh điện. Tới Cầu Đất Farm trước 16:30.', ...EXPLORE, estimate: free() },
  { id: 'b-111', day: 1, time: '16:30', endTime: '17:30', title: 'Dạo đồi chè, ngắm hoàng hôn từ khu sân sau quán', category: 'place', address: 'Cầu Đất Farm, Xuân Trường, Đà Lạt', mapQuery: 'Cầu Đất Farm Coffee', note: 'Trên đồi gió rất lạnh, mặc áo khoác. Về sau hoàng hôn: đèo tối, có sương, chạy chậm, đi theo đoàn.', estimate: free() },
  { id: 'b-112', day: 1, time: '18:45', title: 'Ăn tối cơm hoặc phở gần chợ Đà Lạt', category: 'food', address: 'Gần chợ Đà Lạt', mapQuery: 'Chợ Đà Lạt', estimate: r(40, 60) },
  { id: 'b-113', day: 1, time: '19:45', title: 'Dạo chợ đêm Đà Lạt', category: 'food', address: 'Nguyễn Thị Minh Khai, Đà Lạt', mapQuery: 'Chợ đêm Đà Lạt', note: 'Hỏi giá trước khi gọi món. Muốn mua đặc sản giá niêm yết thì vào siêu thị Go! bên dưới Quảng trường Lâm Viên.', estimate: r(50, 100) },
  { id: 'b-114', day: 1, time: '21:00', title: 'Về homestay, BBQ tự túc', category: 'food', address: HOTEL, note: 'Hỏi trước homestay có cho nướng không, có bếp, than không, giờ yên tĩnh là mấy giờ. Giá tùy đồ mua.', estimate: r(150, 200) },

  // Ngày 2 – Langbiang và hoàng hôn Lululola
  { id: 'b-200x', day: 2, time: '04:45', endTime: '07:15', title: 'Săn mây ở đồi Đa Phú', category: 'place', address: 'Đồi Đa Phú, phường Langbiang, Đà Lạt', mapQuery: 'Đồi Đa Phú Đà Lạt', note: 'Xuất phát 4:45, có mặt trước 5:30, 6:45 chạy về. Trời rất lạnh, mặc ấm.', ...EXPLORE, estimate: null, costLabel: 'Tự túc' },
  { id: 'b-200', day: 2, time: '04:45', endTime: '07:15', title: 'Ngủ', category: 'rest', address: HOTEL, estimate: null, costLabel: 'Đã tính tiền phòng' },
  { id: 'b-201', day: 2, time: '07:30', title: 'Bánh mì xíu mại Hoàng Diệu', category: 'food', address: 'Hoàng Diệu, Đà Lạt', mapQuery: 'Bánh mì xíu mại Hoàng Diệu Đà Lạt', estimate: r(20, 30) },
  { id: 'b-202', day: 2, time: '08:15', title: 'Chạy xe máy lên Langbiang, gửi xe ở cổng', category: 'move', address: 'Khu du lịch Langbiang, Lạc Dương', mapQuery: 'Khu du lịch Langbiang', note: 'Vé vào 50.000đ/người, gửi xe máy 5.000đ/xe ({bikes} xe).', estimate: p(50000) },
  { id: 'b-203', day: 2, time: '08:45', endTime: '10:00', title: 'Xe jeep lên đỉnh Radar', category: 'place', address: 'Khu du lịch Langbiang, Lạc Dương', mapQuery: 'Đỉnh Radar Langbiang', note: 'Jeep tối đa 6 người/xe, nhóm {n} người cần {jeeps} xe. Trên đỉnh Radar gió mạnh, mang áo khoác.', estimate: r(100, 120) },
  { id: 'b-204', day: 2, time: '10:15', endTime: '12:15', title: 'Ngồi nghỉ ở khu cafe trong Langbiang Land', category: 'food', address: 'Langbiang Land, Lạc Dương', mapQuery: 'Langbiang Land', estimate: null },
  { id: 'b-204x', day: 2, time: '10:15', endTime: '12:15', title: 'Cầu trượt cầu vồng, trượt hơi, trượt phao', category: 'place', address: 'Langbiang Land, Lạc Dương', mapQuery: 'Langbiang Land', note: 'Vé combo 115–300k. Cầu trượt chỉ mở tới 16:00. Có khách gặp nhiều trò bảo trì, xe trượt dốc có lúc chờ 2 tiếng: gọi hỏi trước khi mua combo.', ...EXPLORE, estimate: r(115, 300) },
  { id: 'b-205', day: 2, time: '12:30', title: 'Gà nướng cơm lam Lạc Dương', category: 'food', address: 'Lạc Dương, Lâm Đồng', mapQuery: 'Gà nướng cơm lam Lạc Dương', estimate: r(100, 150) },
  { id: 'b-206', day: 2, time: '14:00', endTime: '15:30', title: 'Về khách sạn ngủ trưa', category: 'rest', address: HOTEL, estimate: null, costLabel: 'Đã tính tiền phòng' },
  { id: 'b-206x', day: 2, time: '14:00', endTime: '15:30', title: 'Rừng thông đường Khởi Nghĩa Bắc Sơn', category: 'place', address: 'Khởi Nghĩa Bắc Sơn, Đà Lạt', mapQuery: 'Rừng thông Khởi Nghĩa Bắc Sơn Đà Lạt', note: 'Hoặc ngủ bù nếu đã đi săn mây sáng nay.', ...EXPLORE, estimate: free() },
  { id: 'b-207', day: 2, time: '16:00', title: 'Lululola Coffee, ngắm hoàng hôn', category: 'food', address: 'Lululola Coffee, Đà Lạt', mapQuery: 'Lululola Coffee Đà Lạt', note: 'Quán bán vé vào, nhiều khách mua trước, hỏi giá trước; có đánh giá chê phục vụ. Nên tới trước 17:00 để có chỗ ngắm hoàng hôn.', estimate: r(50, 80) },
  { id: 'b-207x', day: 2, time: '16:00', title: 'Gặp lại cả nhóm tại Lululola', category: 'move', address: 'Lululola Coffee, Đà Lạt', mapQuery: 'Lululola Coffee Đà Lạt', ...MEET },
  { id: 'b-208', day: 2, time: '18:30', title: 'Nướng ngói tối', category: 'food', address: '[Địa chỉ quán nướng ngói]', mapQuery: 'Nướng ngói Đà Lạt', note: 'Đặt bàn trước cho {n} người.', estimate: r(150, 200) },
  { id: 'b-209', day: 2, time: '20:00', title: 'Tháp Bưu điện Đà Lạt, chụp ảnh đêm', category: 'place', address: '8 Trần Phú, Đà Lạt', mapQuery: 'Tháp Bưu điện Đà Lạt', note: 'Gần Nhà thờ Con Gà. Không cần tới sát chân: chụp từ đường Trần Quốc Toản và hồ Xuân Hương sẽ lấy được cả mặt hồ.', estimate: free() },

  // Ngày 3 – Trả phòng, chơi quanh trung tâm
  { id: 'b-301', day: 3, time: '07:30', title: 'Bánh ướt lòng gà', category: 'food', address: '[Địa chỉ quán]', mapQuery: 'Bánh ướt lòng gà Đà Lạt', estimate: r(40, 50) },
  { id: 'b-302', day: 3, time: '09:00', title: 'Trả phòng, gửi đồ khách sạn', category: 'rest', address: HOTEL, note: 'Hỏi khách sạn giữ đồ tới 19:30 được không. Mang theo giấy tờ, sạc, tiền mặt bên người.', estimate: null, costLabel: 'Đã tính tiền phòng' },
  { id: 'b-303', day: 3, time: '09:30', endTime: '12:00', title: 'Ngồi nghỉ ở La Viet Coffee', category: 'food', address: 'La Viet Coffee, Đà Lạt', mapQuery: 'La Viet Coffee Đà Lạt', estimate: r(40, 70) },
  { id: 'b-303y', day: 3, time: '09:40', endTime: '10:10', title: 'Sân vận động Đà Lạt', category: 'place', address: 'Sân vận động Đà Lạt', mapQuery: 'Sân vận động Đà Lạt', note: 'Ghé ngay sau khi trả phòng, gần hồ Xuân Hương. Chụp xong chạy thẳng lên Bảo tàng Sinh học.', ...EXPLORE, estimate: free() },
  { id: 'b-303x', day: 3, time: '10:25', endTime: '11:30', title: 'Bảo tàng Sinh học Đà Lạt', category: 'place', address: '116 Xô Viết Nghệ Tĩnh, phường Lang Biang, Đà Lạt', mapQuery: 'Bảo tàng Sinh học Đà Lạt 116 Xô Viết Nghệ Tĩnh', note: 'Trong Viện Sinh học Tây Nguyên, cách trung tâm khoảng 5km, vừa mở lại sau sửa chữa (hơn 10.000 tiêu bản). Vé khoảng 15–20k. Có nguồn ghi mở 7:30–11:30, 13:30–17:00 và nghỉ Thứ 7, Chủ nhật: gọi hỏi trước. Xong chạy về Bà Hùng lúc 12:00.', ...EXPLORE, estimate: p(20000) },
  { id: 'b-304', day: 3, time: '12:00', title: 'Nem nướng Bà Hùng', category: 'food', address: '[Địa chỉ quán Bà Hùng]', mapQuery: 'Nem nướng Bà Hùng Đà Lạt', estimate: r(50, 70) },
  { id: 'b-305', day: 3, time: '13:30', endTime: '15:00', title: 'Dinh Bảo Đại I, dạo rừng thông quanh dinh', category: 'place', address: 'Đà Lạt', mapQuery: 'Dinh Bảo Đại I Đà Lạt', note: 'Các nguồn nói khác nhau về việc dinh còn mở cửa, kiểm tra trước. Nếu đóng thì đổi sang Dinh 3 (30k, mở 7:00–17:30); đường lên Dinh 3 dốc cao, nên đi xe số.', estimate: p(90000) },
  { id: 'b-306', day: 3, time: '15:15', endTime: '16:00', title: 'Ngồi nghỉ ở Túi Mơ To', category: 'food', address: 'Túi Mơ To, Đà Lạt', mapQuery: 'Túi Mơ To Đà Lạt', note: 'Cách trung tâm khoảng 6–8km, đi hướng Trại Mát. Mở 7:45–21:45.', estimate: null, costLabel: 'Tính ở mốc 16:00' },
  { id: 'b-306x', day: 3, time: '15:15', endTime: '16:00', title: 'Ga Trại Mát, chụp nhà ga cổ rồi quay lại quán', category: 'place', address: 'Ga Trại Mát, Đà Lạt', mapQuery: 'Ga Trại Mát', note: 'Nhà ga mô phỏng đỉnh Langbiang, trạm dừng duy nhất của tuyến xe lửa cổ Đà Lạt. Chỉ chụp bên ngoài, đi về khoảng 45 phút.', ...EXPLORE, estimate: free() },
  { id: 'b-307', day: 3, time: '16:00', endTime: '17:30', title: 'Túi Mơ To, chụp mai anh đào và ngắm hoàng hôn', category: 'place', address: 'Túi Mơ To, Đà Lạt', mapQuery: 'Túi Mơ To Đà Lạt', note: 'Mai anh đào trong quán thường nở cuối tháng 12 đến đầu tháng 2.', estimate: r(30, 65) },
  { id: 'b-308', day: 3, time: '17:30', title: 'Về chợ Đà Lạt mua quà, 18:30 ăn tối cơm niêu gần chợ', category: 'food', address: 'Nguyễn Thị Minh Khai, Đà Lạt', mapQuery: 'Chợ Đà Lạt', note: 'Mua đặc sản giá niêm yết ở siêu thị Go! dưới Quảng trường Lâm Viên.', estimate: r(80, 120) },
  { id: 'b-309', day: 3, time: '19:30', title: 'Về khách sạn lấy đồ, lên đường', category: 'move', address: HOTEL, note: 'Chốt giờ xe về để chỉnh mốc này.', estimate: null },
];

/** Link quỹ nhóm MoMo (nhóm trưởng sửa được trong app) */
export const DEFAULT_MOMO_FUND_LINK = 'https://quy.momo.vn/v2/AXn5HpzCnC?cover=a9c4';

const SEED_FUND: Fund = {
  balance: 0,
  balanceUpdatedAt: null,
  balanceUpdatedBy: null,
  target: 3000000,
  contributions: {},
  momo: { accountName: '', phone: '', note: 'DALAT + tên bạn', qrDataUrl: null, fundLink: DEFAULT_MOMO_FUND_LINK },
};

/** Dữ liệu chuyến đi ban đầu, nhóm trưởng đầu tiên tạo khi vào lần đầu */
export function createSeedTripDoc(creatorId: string, at: string): TripDoc {
  return {
    schemaVersion: 1,
    schedule: SEED_SCHEDULE,
    scheduleSeed: SEED_SCHEDULE_VERSION,
    versions: [
      { number: 1, type: 'create', at, title: 'Tạo lịch 3 ngày 2 đêm', proposedBy: creatorId, decidedBy: creatorId, changes: [], schedule: SEED_SCHEDULE },
    ],
    requests: [],
    completions: {},
    pendingCompletions: [],
    fund: SEED_FUND,
  };
}

/** Trạng thái rỗng trước khi tải xong dữ liệu */
export function createEmptyState(): TripState {
  return {
    schemaVersion: 1,
    members: [],
    removedMembers: [],
    leaderIds: [],
    currentMemberId: '',
    schedule: [],
    versions: [],
    drafts: {},
    requests: [],
    completions: {},
    pendingCompletions: [],
    fund: SEED_FUND,
  };
}
