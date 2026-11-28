export type AmountUnit = 'person' | 'group';

export interface AmountInputProps {
  id: string;
  value: number;
  unit: AmountUnit;
  onValueChange: (value: number) => void;
  onUnitChange?: (unit: AmountUnit) => void;
  /** Khoá đơn vị, chỉ hiện nhãn thay cho nút chọn */
  fixedUnit?: boolean;
  /** Chữ cho đơn vị cả nhóm, mặc định "Cả nhóm" (vd "Tổng") */
  groupLabel?: string;
  large?: boolean;
  placeholder?: string;
}
