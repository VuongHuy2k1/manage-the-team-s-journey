import type { TripMode } from '../../schedule.type';

export interface ModeToggleProps {
  mode: TripMode;
  onChange: (mode: TripMode) => void;
}
