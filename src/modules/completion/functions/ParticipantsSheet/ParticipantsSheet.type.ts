import type { CompletedRow } from '../../hooks/useCompleted.hook';

export interface ParticipantsSheetProps {
  /** Mốc đang chỉnh, null = đóng */
  row: CompletedRow | null;
  onClose: () => void;
}
