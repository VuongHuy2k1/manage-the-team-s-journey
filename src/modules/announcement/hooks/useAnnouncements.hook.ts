'use client';

import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import { markReadRemote } from '@/core/api/reads.api';
import { useTripState } from '@/core/hooks/useTripState.hook';
import type { Announcement } from '../announcement.type';
import { useReadReceipts } from './useReadReceipts.hook';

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
  const localSet = useSyncExternalStore(subscribe, () => readIds(uid), () => EMPTY);
  const { reads, loaded } = useReadReceipts();
  const serverMine = reads[uid];
  // Đã đọc = trên máy này hoặc đã ghi trên server (đọc ở máy khác cũng tính)
  const readSet = useMemo(() => new Set([...localSet, ...Object.keys(serverMine ?? {})]), [localSet, serverMine]);

  // Đồng bộ những thông báo đã đọc trên máy mà server chưa có (kể cả đọc từ trước khi có tính năng này)
  useEffect(() => {
    if (!uid || !loaded) return;
    const ids = (state.announcements ?? []).map((a) => a.id);
    const missing = ids.filter((id) => localSet.has(id) && !serverMine?.[id]);
    if (missing.length) markReadRemote(uid, missing).catch(() => undefined);
  }, [uid, loaded, localSet, serverMine, state.announcements]);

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
      if (!cur.has(id)) writeIds(uid, new Set([...cur, id]));
      // Gửi lên server để nhóm trưởng biết; lỗi (chưa deploy rules, mất mạng) thì vẫn giữ trên máy
      if (!serverMine?.[id]) markReadRemote(uid, [id]).catch(() => undefined);
    },
    [uid, serverMine],
  );

  const markAllRead = useCallback(() => {
    // Chỉ giữ id còn tồn tại để danh sách không phình mãi
    const ids = (state.announcements ?? []).map((a) => a.id);
    writeIds(uid, new Set(ids));
    const missing = ids.filter((id) => !serverMine?.[id]);
    if (missing.length) markReadRemote(uid, missing).catch(() => undefined);
  }, [uid, state.announcements, serverMine]);

  return {
    items,
    unreadCount: items.filter((i) => !i.read).length,
    markRead,
    markAllRead,
  };
}
