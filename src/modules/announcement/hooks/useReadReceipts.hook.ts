'use client';

import { useSyncExternalStore } from 'react';
import { subscribeReads, type ReadMap } from '@/core/api/reads.api';

/* Một kết nối Firestore dùng chung cho chuông và màn Thông báo */
let reads: Record<string, ReadMap> = {};
let loaded = false;
/** Server không cho đọc (thường do chưa Publish firestore.rules mới) */
let failed = false;
let users = 0;
let unsubscribe: (() => void) | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  users += 1;
  if (users === 1) {
    unsubscribe = subscribeReads((next) => {
      reads = next;
      loaded = true;
      failed = false;
      listeners.forEach((l) => l());
    }, () => {
      reads = {};
      loaded = true;
      failed = true;
      listeners.forEach((l) => l());
    });
  }
  return () => {
    listeners.delete(listener);
    users -= 1;
    if (users === 0) {
      unsubscribe?.();
      unsubscribe = null;
    }
  };
}

const EMPTY: Record<string, ReadMap> = {};

/** Trạng thái đã đọc thông báo của cả nhóm (lưu trên server) */
export function useReadReceipts() {
  const data = useSyncExternalStore(subscribe, () => reads, () => EMPTY);
  return { reads: data, loaded, failed };
}
