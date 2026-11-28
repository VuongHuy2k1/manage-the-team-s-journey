export type CostScope = 'group' | 'checkin';

export interface CostScopeSwitchProps {
  value: CostScope;
  onChange: (value: CostScope) => void;
}
