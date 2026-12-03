import type { ReactNode } from 'react';

export interface DayTabOption {
  value: number;
  label: string;
  /** Chấm cam báo có thay đổi */
  dot?: boolean;
}

export interface DayTabsProps {
  options: DayTabOption[];
  value: number;
  onChange: (value: number) => void;
  /** onBrand: trên nền xanh · onLight: trên nền trắng */
  tone?: 'onBrand' | 'onLight';
  /** Nút phụ sau các ngày, ví dụ thêm ngày */
  trailing?: ReactNode;
}
