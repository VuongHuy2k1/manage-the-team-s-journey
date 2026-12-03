'use client';

import { useEffect, useState } from 'react';
import { disablePush, enablePush, getPushStatus, type PushStatus } from '@/core/api/push.api';
import { useTripState } from '@/core/hooks/useTripState.hook';
import { Button, Icon, notify } from '@/modules/ui-core';
import styles from './PushToggle.module.scss';

const TEXT: Record<Exclude<PushStatus, 'unsupported'>, string> = {
  off: 'Báo trên icon khi có thông báo, lịch đổi hoặc web có bản mới',
  on: 'Máy này đang nhận thông báo, kể cả khi đóng app',
  denied: 'Đang bị chặn. Mở cài đặt trình duyệt, cho phép thông báo cho trang này rồi tải lại',
  install: 'iPhone: bấm Chia sẻ → Thêm vào MH chính, rồi mở app từ icon đó để bật',
};

/** Bật / tắt thông báo đẩy trên máy đang dùng */
export function PushToggle() {
  const { currentMemberId: uid } = useTripState();
  const [status, setStatus] = useState<PushStatus>('unsupported');

  useEffect(() => {
    getPushStatus().then(setStatus).catch(() => undefined);
  }, []);

  if (status === 'unsupported') return null;

  const enable = async () => {
    try {
      const next = await enablePush(uid);
      setStatus(next);
      if (next === 'on') notify('Đã bật thông báo trên máy này');
    } catch (e) {
      console.error('[push]', e);
      notify('Chưa bật được thông báo, thử lại sau', 'error');
    }
  };

  const disable = async () => {
    await disablePush(uid).catch(() => undefined);
    setStatus(await getPushStatus());
  };

  return (
    <section className={styles.card} aria-label="Thông báo trên màn hình chính">
      <span className={styles.icon}><Icon name="bell" size={18} /></span>
      <span className={styles.text}>
        <b>Thông báo trên màn hình chính</b>
        <span>{TEXT[status]}</span>
      </span>
      {status === 'off' && <Button size="sm" variant="primary" onClick={enable} loadingText="Đang bật…">Bật</Button>}
      {status === 'on' && <Button size="sm" onClick={disable}>Tắt</Button>}
    </section>
  );
}
