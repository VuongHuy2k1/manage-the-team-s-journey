import type { SheetData } from 'write-excel-file/browser';
import { createId } from '@/core/utils/id.utils';
import type { Block, Category, Estimate } from '../schedule.type';
import { CATEGORY_LABEL, dayLabel, sortBlocks } from './schedule.utils';

/** Tên cột trong file Excel. Khi nhập, cột được tìm theo tên nên đổi thứ tự cột vẫn đọc được. */
const COL = {
  day: 'Ngày',
  time: 'Giờ bắt đầu',
  endTime: 'Giờ kết thúc',
  track: 'Nhóm',
  title: 'Tên mốc',
  category: 'Loại',
  address: 'Địa chỉ',
  min: 'Giá thấp (đồng)',
  amount: 'Giá cao (đồng)',
  unit: 'Tính theo',
  seats: 'Số chỗ mỗi xe',
  costLabel: 'Chữ thay giá',
  note: 'Ghi chú',
  mapQuery: 'Từ khoá bản đồ',
  lat: 'Vĩ độ',
  lng: 'Kinh độ',
  id: 'Mã mốc (không sửa)',
} as const;
type ColKey = keyof typeof COL;

const COL_KEYS = Object.keys(COL) as ColKey[];
const WIDTHS: Record<ColKey, number> = {
  day: 13, time: 12, endTime: 12, track: 14, title: 42, category: 12, address: 34, min: 16, amount: 16,
  unit: 12, seats: 14, costLabel: 20, note: 60, mapQuery: 30, lat: 11, lng: 11, id: 20,
};
const TRACK_LABEL = { main: 'Lịch chính', explore: 'Nhóm khám phá' } as const;
const UNIT_LABEL = { person: 'Mỗi người', group: 'Cả nhóm' } as const;
const CATEGORIES = Object.keys(CATEGORY_LABEL) as Category[];
const MAX_ROWS = 300;

const HELP = [
  'Cách dùng',
  'Mỗi dòng ở trang "Lịch trình" là một mốc. Sửa, thêm hoặc xoá dòng rồi nhập lại file trong app.',
  'Nhập file sẽ tạo yêu cầu đổi lịch, nhóm trưởng duyệt thì lịch mới thay đổi.',
  'Mốc không còn trong file được coi là đề xuất xoá, trừ mốc đã đánh dấu hoàn thành.',
  `Ngày: ${dayLabel(0)}, ${dayLabel(1)}, ${dayLabel(2)}… Ngày mới phải được nhóm trưởng thêm trong app trước.`,
  'Giờ: dạng 07:30. Chỉ mốc "Trước chuyến" được để trống giờ bắt đầu.',
  `Nhóm: ${TRACK_LABEL.main} hoặc ${TRACK_LABEL.explore}. Để trống là ${TRACK_LABEL.main}.`,
  `Loại: ${CATEGORIES.map((c) => CATEGORY_LABEL[c]).join(', ')}.`,
  'Giá: ghi đủ số đồng, ví dụ 50000. Miễn phí ghi 0 ở Giá cao. Chưa có giá thì để trống. Giá cố định thì chỉ ghi Giá cao.',
  `Tính theo: ${UNIT_LABEL.person} hoặc ${UNIT_LABEL.group}. Nếu có Số chỗ mỗi xe thì giá là giá của một xe.`,
  'Mã mốc: giữ nguyên ở dòng cũ, để trống ở dòng mới. Mã giúp app giữ đúng mốc đã hoàn thành và chi phí.',
  'Trong chữ có thể dùng {n} (số người), {bikes} (số xe máy), {jeeps} (số xe jeep).',
];

function cellOf(block: Block, key: ColKey): string | number | undefined {
  switch (key) {
    case 'day': return dayLabel(block.day);
    case 'track': return TRACK_LABEL[block.track ?? 'main'];
    case 'category': return CATEGORY_LABEL[block.category];
    case 'min': return block.estimate?.min;
    case 'amount': return block.estimate?.amount;
    case 'unit': return block.estimate ? UNIT_LABEL[block.estimate.unit] : undefined;
    case 'seats': return block.estimate?.seats;
    default: return block[key];
  }
}

export function scheduleToSheet(blocks: Block[]): SheetData {
  return [
    COL_KEYS.map((key) => ({ value: COL[key], fontWeight: 'bold' as const, backgroundColor: '#E6F2FB', wrap: true })),
    ...sortBlocks(blocks).map((block) =>
      COL_KEYS.map((key) => {
        const value = cellOf(block, key);
        if (value === undefined || value === '') return null;
        if (typeof value === 'number') return { value, type: Number, format: key === 'min' || key === 'amount' ? '#,##0' : undefined, alignVertical: 'top' as const };
        return { value, type: String, wrap: true, alignVertical: 'top' as const };
      }),
    ),
  ];
}

export async function downloadSchedule(blocks: Block[]): Promise<void> {
  const { default: writeExcelFile } = await import('write-excel-file/browser');
  const now = new Date();
  const two = (n: number) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}${two(now.getMonth() + 1)}${two(now.getDate())}-${two(now.getHours())}${two(now.getMinutes())}`;
  await writeExcelFile([
    { data: scheduleToSheet(blocks), sheet: 'Lịch trình', columns: COL_KEYS.map((k) => ({ width: WIDTHS[k] })), stickyRowsCount: 1 },
    { data: HELP.map((value, i) => [{ value, wrap: true, fontWeight: i === 0 ? ('bold' as const) : undefined }]), sheet: 'Hướng dẫn', columns: [{ width: 100 }] },
  ]).toFile(`lich-trinh-${stamp}.xlsx`);
}

/* ---------- Đọc file ---------- */

const norm = (v: unknown) => String(v ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();
const text = (v: unknown) => String(v ?? '').normalize('NFC').trim();
const isBlank = (v: unknown) => text(v) === '';

function parseDay(v: unknown, dayCount: number): Block['day'] | null {
  const t = norm(v);
  if (t === norm(dayLabel(0))) return 0;
  const m = /^(?:ngày )?(\d{1,2})$/.exec(t);
  return m && Number(m[1]) <= dayCount ? Number(m[1]) : null;
}

/** Excel có thể tự đổi 07:30 thành kiểu giờ (Date hoặc phần lẻ của ngày). Trả null nếu sai. */
function parseTime(v: unknown): string | null {
  if (isBlank(v)) return '';
  let minutes: number;
  if (v instanceof Date) minutes = Math.round(v.getTime() / 60000);
  else if (typeof v === 'number') {
    if (v < 0 || v >= 1) return null;
    minutes = Math.round(v * 1440);
  } else {
    const m = /^([01]?\d|2[0-3])[:h]([0-5]\d)(?::00)?$/i.exec(text(v));
    if (!m) return null;
    minutes = Number(m[1]) * 60 + Number(m[2]);
  }
  minutes = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

/** 50000, "50.000", "50.000đ", "50k". undefined = để trống, null = sai */
function parsePrice(v: unknown): number | null | undefined {
  if (isBlank(v)) return undefined;
  if (typeof v === 'number') return v >= 0 ? Math.round(v) : null;
  const t = norm(v).replace(/\s/g, '');
  const k = /^(\d+)k$/.exec(t);
  if (k) return Number(k[1]) * 1000;
  return /^(\d+|\d{1,3}([.,]\d{3})+)đ?$/.test(t) ? Number(t.replace(/\D/g, '')) : null;
}

/** undefined = để trống, null = sai */
function parseNumber(v: unknown): number | null | undefined {
  if (isBlank(v)) return undefined;
  const n = typeof v === 'number' ? v : Number(text(v).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

/** Tìm nhãn khớp. undefined = để trống, null = sai */
function parseLabel<T extends string>(v: unknown, labels: Record<T, string>): T | null | undefined {
  if (isBlank(v)) return undefined;
  return (Object.keys(labels) as T[]).find((k) => norm(labels[k]) === norm(v)) ?? null;
}

export interface ParsedSchedule {
  blocks: Block[];
  /** Có lỗi thì không được nhập */
  errors: string[];
}

export function sheetToSchedule(rows: readonly (readonly unknown[])[], current: Block[], dayCount: number): ParsedSchedule {
  const header = (rows[0] ?? []).map(norm);
  const index = Object.fromEntries(COL_KEYS.map((k) => [k, header.indexOf(norm(COL[k]))])) as Record<ColKey, number>;
  // Thiếu bất kỳ cột nào cũng dừng: nhập tiếp sẽ làm mất dữ liệu của cột đó
  const missing = COL_KEYS.filter((k) => index[k] < 0).map((k) => COL[k]);
  if (missing.length > 0) return { blocks: [], errors: [`Thiếu cột: ${missing.join(', ')}. Hãy dùng file xuất từ app.`] };
  if (rows.length - 1 > MAX_ROWS) return { blocks: [], errors: [`File có quá ${MAX_ROWS} dòng.`] };

  const currentById = new Map(current.map((b) => [b.id, b]));
  const usedIds = new Set<string>();
  const errors: string[] = [];
  const blocks: Block[] = [];

  rows.slice(1).forEach((row, i) => {
    if (row.every(isBlank)) return;
    const get = (k: ColKey) => row[index[k]];
    const before = errors.length;
    const fail = (message: string) => errors.push(`Dòng ${i + 2}: ${message}`);

    const day = parseDay(get('day'), dayCount);
    if (day === null) fail(`Ngày phải là Trước chuyến hoặc Ngày 1 đến Ngày ${dayCount}. Cần ngày mới thì thêm ở màn Lịch trình trước`);
    const time = parseTime(get('time'));
    const endTime = parseTime(get('endTime'));
    if (time === null || (time === '' && day !== 0)) fail('Giờ bắt đầu phải có dạng 07:30');
    if (endTime === null) fail('Giờ kết thúc phải có dạng 07:30');
    const title = text(get('title'));
    if (!title) fail('Chưa có tên mốc');
    const category = parseLabel(get('category'), CATEGORY_LABEL);
    if (!category) fail(`Loại phải là ${CATEGORIES.map((c) => CATEGORY_LABEL[c]).join(', ')}`);
    const track = parseLabel(get('track'), TRACK_LABEL);
    if (track === null) fail(`Nhóm phải là ${TRACK_LABEL.main} hoặc ${TRACK_LABEL.explore}`);

    const min = parsePrice(get('min'));
    const amount = parsePrice(get('amount'));
    const unit = parseLabel(get('unit'), UNIT_LABEL);
    const seats = parseNumber(get('seats'));
    if (min === null || amount === null) fail('Giá không đọc được, ghi số đồng như 50000');
    else if ([min, amount].some((n) => n !== undefined && n > 0 && n < 1000)) fail('Giá nhỏ hơn 1.000đ, hãy ghi đủ số đồng như 50000');
    else if (min !== undefined && amount === undefined) fail('Có Giá thấp thì phải có Giá cao');
    else if (min !== undefined && amount !== undefined && min > amount) fail('Giá thấp lớn hơn Giá cao');
    if (unit === null) fail(`Tính theo phải là ${UNIT_LABEL.person} hoặc ${UNIT_LABEL.group}`);
    if (seats === null || (seats !== undefined && (seats < 1 || !Number.isInteger(seats)))) fail('Số chỗ mỗi xe phải là số nguyên từ 1');

    const lat = parseNumber(get('lat'));
    const lng = parseNumber(get('lng'));
    if (lat === null || lng === null || (lat === undefined) !== (lng === undefined) || Math.abs(lat ?? 0) > 90 || Math.abs(lng ?? 0) > 180) {
      fail('Vĩ độ, kinh độ không đúng (điền cả hai hoặc để trống cả hai)');
    }
    if (errors.length > before) return;

    // Dòng chép từ dòng khác mang mã trùng: coi là mốc mới
    const rawId = text(get('id'));
    const id = rawId && !usedIds.has(rawId) ? rawId : createId('b');
    usedIds.add(id);

    const address = text(get('address'));
    const mapQuery = text(get('mapQuery')) || undefined;
    // Đổi địa chỉ mà quên sửa ghim / từ khoá cũ thì bỏ đi, tránh chỉ đường sai chỗ
    const prev = currentById.get(id);
    const moved = prev !== undefined && text(prev.address) !== address;
    const stalePin = moved && prev.lat === lat && prev.lng === lng;
    const staleQuery = moved && prev.mapQuery === mapQuery;

    const estimate: Estimate | null =
      typeof amount === 'number'
        ? { amount, unit: unit ?? (seats ? 'group' : 'person'), min: min ?? undefined, seats: seats ?? undefined }
        : null;
    blocks.push({
      id,
      day: day as Block['day'],
      time: time as string,
      endTime: endTime || undefined,
      track: track === 'explore' ? 'explore' : undefined,
      title,
      category: category as Category,
      address,
      mapQuery: staleQuery ? undefined : mapQuery,
      lat: stalePin ? undefined : lat ?? undefined,
      lng: stalePin ? undefined : lng ?? undefined,
      note: text(get('note')) || undefined,
      estimate,
      costLabel: text(get('costLabel')) || undefined,
    });
  });

  if (blocks.length === 0 && errors.length === 0) errors.push('File không có mốc nào.');
  return { blocks: sortBlocks(blocks), errors };
}

export async function readScheduleFile(file: File, current: Block[], dayCount: number): Promise<ParsedSchedule> {
  try {
    const { readSheet } = await import('read-excel-file/browser');
    return sheetToSchedule(await readSheet(file), current, dayCount);
  } catch (e) {
    console.error('[excel]', e);
    return { blocks: [], errors: ['Không đọc được file. Hãy chọn file .xlsx xuất từ app.'] };
  }
}

/** Mốc đã hoàn thành luôn được giữ lại dù file không còn, để chi phí thực tế không mất mốc */
export function mergeImported(current: Block[], imported: Block[], completedIds: Set<string>): Block[] {
  const ids = new Set(imported.map((b) => b.id));
  return sortBlocks([...imported, ...current.filter((b) => completedIds.has(b.id) && !ids.has(b.id))]);
}
