'use client';

import { useEffect, useState } from 'react';
import { Icon } from '@/modules/ui-core';
import { BUILD_ID } from '../../data/version';
import styles from './UpdateBanner.module.scss';

const EVERY = 5 * 60 * 1000;

/** Đang mở app mà vừa có bản deploy mới: nhắc tải lại để dùng bản mới */
export function UpdateBanner() {
  const [hasNew, setHasNew] = useState(false);

  useEffect(() => {
    if (BUILD_ID === 'local') return; // chạy local không kiểm tra
    let stop = false;
    const check = async () => {
      try {
        const res = await fetch(`/api/version?t=${Date.now()}`, { cache: 'no-store' });
        const data = (await res.json()) as { build?: string };
        if (!stop && data.build && data.build !== BUILD_ID) setHasNew(true);
      } catch {
        // mất mạng: thử lại lần sau
      }
    };
    const onVisible = () => document.visibilityState === 'visible' && void check();
    const timer = window.setInterval(check, EVERY);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      stop = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  if (!hasNew) return null;
  return (
    <div className={styles.banner} role="status">
      <Icon name="refresh" size={16} />
      <span>Đã có phiên bản mới</span>
      <button type="button" onClick={() => window.location.reload()}>Tải lại</button>
    </div>
  );
}
