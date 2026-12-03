'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

/** Tăng số này khi hướng dẫn có nội dung mới để nút rung lại cho mọi người */
export const GUIDE_VERSION = 5;

/** Đổi số trong các khoá này thì hướng dẫn trở về chưa xem cho mọi người, kể cả ai đã tắt nhắc (đã đổi ngày 03/12/2026) */
const key = (uid: string) => `dalat.guideSeen2.${uid}`;
const muteKey = (uid: string) => `dalat.guideMute2.${uid}`;
const SESSION_KEY = 'dalat.guideNudged2';
const listeners = new Set<() => void>();

function readSeen(uid: string): number {
  if (!uid || typeof window === 'undefined') return GUIDE_VERSION;
  try {
    return Number(window.localStorage.getItem(key(uid)) ?? 0);
  } catch {
    return GUIDE_VERSION;
  }
}

function readMuted(uid: string): boolean {
  if (!uid || typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(muteKey(uid)) === '1';
  } catch {
    return false;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

/**
 * Trạng thái nút Hướng dẫn:
 * - unseen: chưa mở bản hướng dẫn hiện tại → rung liên tục + chấm đỏ
 * - nudge: đã xem, nhưng vừa đăng nhập / mở app → rung vài nhịp rồi thôi
 */
export function useGuideSeen(uid: string) {
  const seen = useSyncExternalStore(subscribe, () => readSeen(uid), () => GUIDE_VERSION);
  const muted = useSyncExternalStore(subscribe, () => readMuted(uid), () => false);
  const unseen = Boolean(uid) && seen < GUIDE_VERSION;
  const [nudge, setNudge] = useState(false);

  useEffect(() => {
    if (!uid || unseen || muted) return;
    try {
      if (window.sessionStorage.getItem(SESSION_KEY)) return;
      window.sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      return;
    }
    setNudge(true);
    const t = window.setTimeout(() => setNudge(false), 3200);
    return () => window.clearTimeout(t);
  }, [uid, unseen, muted]);

  const markSeen = useCallback(() => {
    if (!uid) return;
    try {
      window.localStorage.setItem(key(uid), String(GUIDE_VERSION));
    } catch {
      // bỏ qua
    }
    listeners.forEach((l) => l());
  }, [uid]);

  /** Không nhắc lại: tắt hẳn hiệu ứng rung của nút Hướng dẫn */
  const setMuted = useCallback(
    (value: boolean) => {
      if (!uid) return;
      try {
        if (value) window.localStorage.setItem(muteKey(uid), '1');
        else window.localStorage.removeItem(muteKey(uid));
      } catch {
        // bỏ qua
      }
      listeners.forEach((l) => l());
    },
    [uid],
  );

  return { unseen, nudge: nudge && !muted, muted, setMuted, markSeen };
}
