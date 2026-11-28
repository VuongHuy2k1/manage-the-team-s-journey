'use client';

import { useCallback, useSyncExternalStore } from 'react';

/**
 * Những hoạt động khám phá một người KHÔNG định đi (lưu trên máy, theo tài khoản).
 * Lưu danh sách bỏ chọn để mốc mới thêm vào lịch tự được tính.
 */
const key = (uid: string) => `dalat.checkinSkip.${uid}`;
const listeners = new Set<() => void>();
const cache = new Map<string, { raw: string | null; ids: Set<string> }>();
const EMPTY = new Set<string>();

function read(uid: string): Set<string> {
  if (!uid || typeof window === 'undefined') return EMPTY;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key(uid));
  } catch {
    // bỏ qua
  }
  const hit = cache.get(uid);
  if (hit && hit.raw === raw) return hit.ids;
  let ids: Set<string>;
  try {
    ids = new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    ids = new Set();
  }
  cache.set(uid, { raw, ids });
  return ids;
}

function write(uid: string, ids: Set<string>) {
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

export function useCheckinPlan(uid: string) {
  const skipped = useSyncExternalStore(subscribe, () => read(uid), () => EMPTY);
  const toggle = useCallback(
    (id: string) => {
      const next = new Set(read(uid));
      if (next.has(id)) next.delete(id);
      else next.add(id);
      write(uid, next);
    },
    [uid],
  );
  const setAll = useCallback((ids: string[], selected: boolean) => write(uid, selected ? new Set() : new Set(ids)), [uid]);
  return { isSelected: (id: string) => !skipped.has(id), toggle, setAll };
}
