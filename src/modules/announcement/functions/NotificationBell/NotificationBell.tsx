'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { ROUTES } from '@/core/config/routes.config';
import { Icon, cx, notify } from '@/modules/ui-core';
import { useAnnouncements } from '../../hooks/useAnnouncements.hook';
import styles from './NotificationBell.module.scss';
import type { NotificationBellProps } from './NotificationBell.type';

/** Chuông thông báo: chấm đỏ đếm số chưa đọc, rung nhẹ khi có thông báo mới */
export function NotificationBell({ tone = 'onBrand' }: NotificationBellProps) {
  const { items, unreadCount } = useAnnouncements();
  const newest = items.find((i) => !i.read);
  const seen = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    // Lần đầu chỉ ghi nhớ, không báo; sau đó có thông báo chưa đọc mới thì hiện toast
    if (seen.current === undefined) {
      seen.current = newest?.id ?? null;
      return;
    }
    if (newest && newest.id !== seen.current) notify(`Thông báo mới: ${newest.title}`, 'info', 4000);
    seen.current = newest?.id ?? null;
  }, [newest]);

  return (
    <Link
      href={ROUTES.notifications}
      className={cx(styles.bell, styles[tone], unreadCount > 0 && styles.hasUnread)}
      aria-label={unreadCount > 0 ? `Thông báo, ${unreadCount} chưa đọc` : 'Thông báo'}
      data-tip={unreadCount > 0 ? `Thông báo · ${unreadCount} chưa đọc` : 'Thông báo'}
    >
      <span className={styles.icon}>
        <Icon name="bell" size={19} strokeWidth={2.3} />
      </span>
      {unreadCount > 0 && <span key={unreadCount} className={styles.badge} aria-hidden>{unreadCount > 9 ? '9+' : unreadCount}</span>}
    </Link>
  );
}
