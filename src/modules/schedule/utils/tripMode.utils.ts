import type { TripMode } from '../schedule.type';

/** Mỗi người tự chọn chế độ trên máy mình, không đồng bộ lên nhóm */
export const TRIP_MODE_KEY = 'dalat.tripMode';
export const DEFAULT_MODE: TripMode = 'relax';

export const TRIP_MODE_OPTIONS: { value: TripMode; label: string }[] = [
  { value: 'relax', label: 'Thư giãn' },
  { value: 'explore', label: 'Khám phá' },
];

/** Chạy trước khi React vẽ để không nháy màu sai lúc tải trang */
export const TRIP_MODE_BOOT_SCRIPT = `try{document.documentElement.dataset.mode=localStorage.getItem('${TRIP_MODE_KEY}')==='explore'?'explore':'relax'}catch(e){document.documentElement.dataset.mode='relax'}`;
