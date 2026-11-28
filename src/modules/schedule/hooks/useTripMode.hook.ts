'use client';

import { useSyncExternalStore } from 'react';
import type { TripMode } from '../schedule.type';
import { DEFAULT_MODE, TRIP_MODE_KEY } from '../utils/tripMode.utils';

const listeners = new Set<() => void>();

function readMode(): TripMode {
  try {
    return window.localStorage.getItem(TRIP_MODE_KEY) === 'explore' ? 'explore' : DEFAULT_MODE;
  } catch {
    return DEFAULT_MODE;
  }
}

/** Gắn data-mode lên <html> để đổi bảng màu cho cả app */
function applyMode(mode: TripMode) {
  document.documentElement.dataset.mode = mode;
}

export function setTripMode(mode: TripMode) {
  try {
    window.localStorage.setItem(TRIP_MODE_KEY, mode);
  } catch {
    // Trình duyệt chặn lưu trữ: vẫn đổi được trong phiên này
  }
  applyMode(mode);
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== TRIP_MODE_KEY) return;
    applyMode(readMode());
    listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function useTripMode() {
  const mode = useSyncExternalStore(subscribe, readMode, () => DEFAULT_MODE);
  return { mode, setMode: setTripMode, isExplore: mode === 'explore' };
}

