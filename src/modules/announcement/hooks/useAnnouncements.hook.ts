'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { useTripState } from '@/core/hooks/useTripState.hook';
import type { Announcement } from '../announcement.type';

/** Đã đọc / chưa đọc lưu trên máy từng người (theo tài khoản), không gửi lên server */
const key = (uid: string) => `dalat.readAnnouncements.${uid}`;
const listeners = new Set<() => void>();
const cache = new Map<string, { raw: string | null; ids: Set<string> }>();
const EMPTY = new Set<string>();

function readIds(uid: string): Set<string> {
  if (!uid || typeof window === 'undefined') return EMPTY;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key(uid));
  } catch {
    // bỏ qua
  }
  const hit = cache.get(uid);
  if (hit && hit.raw === raw) return hit.ids;
  let ids = EMPTY;
  try {
    ids = new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    ids = new Set();
  }
  cache.set(uid, { raw, ids });
  return ids;
}

function writeIds(uid: string, ids: Set<string>) {
  try {
    window.localStorage.setItem(key(uid), JSON.stringify([...ids]));
  } catch {
    // Trình duyệt chặn lưu trữ
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

export interface AnnouncementItem extends Announcement {
  read: boolean;
  mine: boolean;
  /** Tin gửi riêng có mình trong danh sách nhận */
  toMe: boolean;
}

export function useAnnouncements() {
  const state = useTripState();
  const uid = state.currentMemberId;
  const isLeader = state.leaderIds.includes(uid);
  const readSet = useSyncExternalStore(subscribe, () => readIds(uid), () => EMPTY);

  const items: AnnouncementItem[] = useMemo(
    () =>
      [...(state.announcements ?? [])]
        // Gửi riêng: chỉ người nhận (và nhóm trưởng, người gửi) thấy
        .filter((a) => !a.recipients || a.recipients.length === 0 || isLeader || a.createdBy === uid || a.recipients.includes(uid))
        .sort((a, b) => Number(Boolean(b.important)) - Number(Boolean(a.important)) || b.createdAt.localeCompare(a.createdAt))
        .map((a) => ({
          ...a,
          mine: a.createdBy === uid,
          // Nhóm trưởng không phải người nhận của tin riêng thì coi như đã đọc (không làm chuông rung)
          read: a.createdBy === uid || readSet.has(a.id) || Boolean(a.recipients?.length && !a.recipients.includes(uid)),
          toMe: Boolean(a.recipients?.includes(uid)),
        })),
    [state.announcements, readSet, uid, isLeader],
  );

  const markRead = useCallback(
    (id: string) => {
      const cur = readIds(uid);
      if (cur.has(id)) return;
      writeIds(uid, new Set([...cur, id]));
    },
    [uid],
  );

  const markAllRead = useCallback(() => {
    // Chỉ giữ id còn tồn tại để danh sách không phình mãi
    writeIds(uid, new Set((state.announcements ?? []).map((a) => a.id)));
  }, [uid, state.announcements]);

  return {
    items,
    unreadCount: items.filter((i) => !i.read).length,
    markRead,
    markAllRead,
  };
}
