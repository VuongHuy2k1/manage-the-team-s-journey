'use client';

import { useEffect, useRef } from 'react';
import { useMouseScroll } from '../../hooks/useMouseScroll.hook';
import { cx } from '../../utils/classNames.utils';
import styles from './DayTabs.module.scss';
import type { DayTabsProps } from './DayTabs.type';

export function DayTabs({ options, value, onChange, tone = 'onBrand', trailing }: DayTabsProps) {
  const listRef = useRef<HTMLDivElement>(null);
  useMouseScroll(listRef);
  // Nhiều ngày thì hàng này cuộn ngang: luôn kéo ngày đang chọn vào tầm nhìn
  useEffect(() => {
    const list = listRef.current;
    const tab = list?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (list && tab) list.scrollLeft = tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2;
  }, [value, options.length]);

  return (
    <div className={cx(styles.row, styles[tone])}>
    <div ref={listRef} className={styles.tabs} role="tablist" aria-label="Chọn ngày">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={o.value === value}
          className={cx(styles.tab, o.value === value && styles.on)}
          onClick={() => onChange(o.value)}
        >
          {o.label}
          {o.dot && <span className={styles.dot} aria-label="có thay đổi" />}
        </button>
      ))}
    </div>
    {trailing}
    </div>
  );
}
