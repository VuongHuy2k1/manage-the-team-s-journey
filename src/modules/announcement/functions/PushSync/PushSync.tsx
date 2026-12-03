'use client';

import { useEffect } from 'react';
import { refreshPush, syncAppBadge } from '@/core/api/push.api';
import { useSyncMeta, useTripState } from '@/core/hooks/useTripState.hook';
import { announceVersion } from '@/core/store/trip.actions';
import { APP_VERSION, BUILD_ID } from '@/modules/release/data/version';
import { useIsLeader } from '@/modules/member/hooks/useIsLeader.hook';
import { useAnnouncements } from '../../hooks/useAnnouncements.hook';

/** Chạy ngầm: giữ số trên icon đúng với số chưa đọc, báo cả nhóm khi web có phiên bản mới */
export function PushSync() {
  const { currentMemberId: uid, notifiedVersion } = useTripState();
  const { trip } = useSyncMeta();
  const isLeader = useIsLeader();
  const { unreadCount } = useAnnouncements();

  useEffect(() => {
    if (uid) refreshPush(uid).catch(() => undefined);
  }, [uid]);

  useEffect(() => {
    const sync = () => {
      if (document.visibilityState === 'visible') syncAppBadge(unreadCount).catch(() => undefined);
    };
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, [unreadCount]);

  // Nhóm trưởng đầu tiên mở bản mới sẽ báo cho cả nhóm. Chạy local thì không báo.
  useEffect(() => {
    if (isLeader && trip === 'ready' && BUILD_ID !== 'local' && notifiedVersion !== APP_VERSION) void announceVersion(APP_VERSION);
  }, [isLeader, trip, notifiedVersion]);

  return null;
}
