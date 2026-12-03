import { formatK, splitPerPerson } from '@/modules/ui-core/utils/money.utils';
import type { Block, Category, DayNumber, Estimate } from '../schedule.type';

/** Tên các ngày khi nhóm trưởng chưa thêm ngày nào */
const DEFAULT_DAY_TITLES = [
  'Hồ Xuân Hương, rừng thông, đồi chè Cầu Đất',
  'Langbiang và hoàng hôn Lululola',
  'Trả phòng, chơi quanh trung tâm',
];

export const MAX_TRIP_DAYS = 14;

export interface TripDay {
  value: DayNumber;
  label: string;
  title: string;
}

const lastDayOf = (blocks: Block[]) => blocks.reduce((max, b) => Math.max(max, b.day), 0);

/** Các ngày của chuyến. Không bao giờ ít hơn ngày lớn nhất đang có mốc, để mốc không bị ẩn mất. */
export function tripDays(titles: string[] | undefined, blocks: Block[]): TripDay[] {
  const names = titles ?? DEFAULT_DAY_TITLES;
  return Array.from({ length: Math.max(1, names.length, lastDayOf(blocks)) }, (_, i) => ({
    value: i + 1,
    label: dayLabel(i + 1),
    title: names[i] || dayLabel(i + 1),
  }));
}

/** Chỉ bỏ được ngày cuối khi chưa có mốc nào */
export function canRemoveLastDay(days: TripDay[], blocks: Block[]): boolean {
  return days.length > 1 && lastDayOf(blocks) < days.length;
}

/** Số thứ tự các ngày có thể có mốc: [0 (trước chuyến), 1, 2, …] */
export function dayNumbers(blocks: Block[]): DayNumber[] {
  return Array.from({ length: lastDayOf(blocks) + 1 }, (_, i) => i);
}

export const CATEGORY_LABEL: Record<Category, string> = {
  food: 'Ăn uống',
  place: 'Tham quan',
  move: 'Di chuyển',
  rest: 'Nghỉ ngơi',
};

export const CATEGORY_OPTIONS = (Object.keys(CATEGORY_LABEL) as Category[]).map((value) => ({
  value,
  label: CATEGORY_LABEL[value],
}));

export function dayLabel(day: DayNumber): string {
  return day === 0 ? 'Trước chuyến' : `Ngày ${day}`;
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  if (Number.isNaN(h)) return -1;
  return h * 60 + (m || 0);
}

export function isExplore(block: Block): boolean {
  return block.track === 'explore';
}

/** Cùng giờ thì lịch chính đứng trước lịch phụ */
export function sortBlocks(blocks: Block[]): Block[] {
  return [...blocks].sort(
    (a, b) => a.day - b.day || timeToMinutes(a.time) - timeToMinutes(b.time) || Number(isExplore(a)) - Number(isExplore(b)),
  );
}

/** Lịch chính, bỏ các mốc phụ của nhóm khám phá */
export function mainBlocks(blocks: Block[]): Block[] {
  return blocks.filter((b) => !isExplore(b));
}

export function timeRangeText(block: Block): string {
  return block.endTime ? `${block.time}–${block.endTime}` : block.time;
}

export function blocksOfDay(blocks: Block[], day: DayNumber): Block[] {
  return sortBlocks(blocks.filter((b) => b.day === day));
}

/** Số xe cần cho cả nhóm, vd 11 người, xe 2 chỗ → 6 xe */
export function vehiclesFor(memberCount: number, seats: number): number {
  return Math.max(1, Math.ceil(Math.max(1, memberCount) / seats));
}

/**
 * Thay biến theo số thành viên trong chữ: {n} số người, {bikes} số xe máy (2 người/xe), {jeeps} số xe jeep (6 người/xe).
 * Nhờ vậy tiêu đề, ghi chú tự đổi khi nhóm thêm / bớt người.
 */
export function fillText(text: string, memberCount: number): string {
  const n = Math.max(1, memberCount);
  return text
    .replace(/\{n\}/g, String(n))
    .replace(/\{bikes\}/g, String(vehiclesFor(n, 2)))
    .replace(/\{jeeps\}/g, String(vehiclesFor(n, 6)));
}

/** Tổng cả nhóm theo một mức giá (amount hoặc min) */
function groupOf(est: Estimate, value: number, memberCount: number): number {
  if (est.seats) return value * vehiclesFor(memberCount, est.seats);
  return est.unit === 'group' ? value : value * memberCount;
}

function perPersonOf(est: Estimate, value: number, memberCount: number): number {
  if (est.seats) return splitPerPerson(groupOf(est, value, memberCount), memberCount);
  return est.unit === 'person' ? value : splitPerPerson(value, memberCount);
}

/**
 * Dự tính mỗi người (mức cao), null nếu chưa có giá.
 * Mốc của nhóm khám phá là tự túc nên không tính vào dự tính / quỹ chung.
 */
export function estimatePerPerson(block: Block, memberCount: number): number | null {
  if (!block.estimate || isExplore(block)) return null;
  return perPersonOf(block.estimate, block.estimate.amount, memberCount);
}

/** Dự tính cả nhóm (mức cao), null nếu chưa có giá */
export function estimateGroup(block: Block, memberCount: number): number | null {
  if (!block.estimate || isExplore(block)) return null;
  return groupOf(block.estimate, block.estimate.amount, memberCount);
}

/** Khoảng giá mỗi người [thấp, cao], tính cả mốc khám phá */
export function rangePerPerson(block: Block, memberCount: number): [number, number] | null {
  const est = block.estimate;
  if (!est) return null;
  const hi = perPersonOf(est, est.amount, memberCount);
  const lo = perPersonOf(est, est.min ?? est.amount, memberCount);
  return [lo, hi];
}

export function sumPerPerson(blocks: Block[], memberCount: number): number {
  return blocks.reduce((sum, b) => sum + (estimatePerPerson(b, memberCount) ?? 0), 0);
}

/** Tổng khoảng giá mỗi người của lịch chính */
export function sumRangePerPerson(blocks: Block[], memberCount: number): [number, number] {
  return blocks.reduce<[number, number]>(
    (acc, b) => {
      if (isExplore(b)) return acc;
      const r = rangePerPerson(b, memberCount);
      return r ? [acc[0] + r[0], acc[1] + r[1]] : acc;
    },
    [0, 0],
  );
}

/**
 * Dự tính mỗi người theo chế độ:
 * Thư giãn = lịch chính; Khám phá = lịch chính + các điểm khám phá (tự trả).
 */
export function sumRangeForMode(blocks: Block[], memberCount: number, explore: boolean): [number, number] {
  const main = sumRangePerPerson(blocks, memberCount);
  if (!explore) return main;
  return blocks.filter(isExplore).reduce<[number, number]>((acc, b) => {
    const r = rangePerPerson(b, memberCount);
    return r ? [acc[0] + r[0], acc[1] + r[1]] : acc;
  }, main);
}

/** Nhãn ngắn cho biết con số dự tính đang tính phần nào */
export function modeScopeLabel(explore: boolean): string {
  return explore ? 'gồm khám phá' : 'lịch chính';
}

export function rangeText([lo, hi]: [number, number]): string {
  return lo === hi ? formatK(hi) : `${formatK(lo).replace(/k$/, '')}–${formatK(hi)}`;
}

export function costText(block: Block, memberCount: number): string {
  if (block.costLabel) return block.costLabel;
  const range = rangePerPerson(block, memberCount);
  if (range === null) return 'Chưa có giá';
  if (range[1] === 0) return 'Miễn phí';
  return `${rangeText(range)} / người${isExplore(block) ? ' · tự túc' : ''}`;
}

export function positionText(block: Block): string {
  return block.day === 0 ? dayLabel(0) : `${dayLabel(block.day)} · ${block.time}`;
}
