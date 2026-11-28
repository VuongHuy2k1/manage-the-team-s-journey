import { Icon, cx } from '@/modules/ui-core';
import styles from './ModeToggle.module.scss';
import type { ModeToggleProps } from './ModeToggle.type';

/** Nút gạt Thư giãn ⇄ Khám phá, núm tròn trượt trái / phải */
export function ModeToggle({ mode, onChange }: ModeToggleProps) {
  const on = mode === 'explore';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={`Chế độ ${on ? 'Khám phá' : 'Thư giãn'}, bấm để đổi`}
      className={cx(styles.toggle, on && styles.on)}
      onClick={() => onChange(on ? 'relax' : 'explore')}
    >
      <span className={styles.label}>{on ? 'Khám phá' : 'Thư giãn'}</span>
      <span className={styles.knob} aria-hidden>
        <Icon name={on ? 'camera' : 'coffee'} size={14} strokeWidth={2.2} />
      </span>
    </button>
  );
}
