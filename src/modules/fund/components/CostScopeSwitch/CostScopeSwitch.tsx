import { Icon, cx } from '@/modules/ui-core';
import styles from './CostScopeSwitch.module.scss';
import type { CostScope, CostScopeSwitchProps } from './CostScopeSwitch.type';

const OPTIONS: { value: CostScope; label: string; icon: 'users' | 'camera' }[] = [
  { value: 'group', label: 'Quỹ chung', icon: 'users' },
  { value: 'checkin', label: 'Nhóm khám phá', icon: 'camera' },
];

/** Chọn xem chi phí của quỹ chung hay chi phí tham khảo của nhóm khám phá */
export function CostScopeSwitch({ value, onChange }: CostScopeSwitchProps) {
  return (
    <div className={styles.group} role="tablist" aria-label="Xem chi phí của">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          className={cx(styles.option, value === o.value && styles.on, o.value === 'checkin' && styles.checkin)}
          onClick={() => onChange(o.value)}
        >
          <Icon name={o.icon} size={16} />
          {o.label}
        </button>
      ))}
    </div>
  );
}
