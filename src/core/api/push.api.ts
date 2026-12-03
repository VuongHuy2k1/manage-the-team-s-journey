import { deleteDoc, doc, setDoc } from 'firebase/firestore';
import { getFirebase } from '../firebase/firebase.client';
import { PATHS } from '../firebase/firebase.paths';
import { nowISO } from '../utils/id.utils';

const VAPID_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? '';

/**
 * off: chưa bật · on: đang bật · denied: bị chặn trong cài đặt trình duyệt
 * install: iPhone phải thêm vào màn hình chính trước · unsupported: trình duyệt không hỗ trợ hoặc web chưa cấu hình
 */
export type PushStatus = 'off' | 'on' | 'denied' | 'install' | 'unsupported';

const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

async function currentSubscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.getRegistration('/');
  return (await registration?.pushManager.getSubscription()) ?? null;
}

export async function getPushStatus(): Promise<PushStatus> {
  if (!VAPID_KEY) return 'unsupported';
  if (!supported()) {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    return ios && !window.matchMedia('(display-mode: standalone)').matches ? 'install' : 'unsupported';
  }
  if (Notification.permission === 'denied') return 'denied';
  return Notification.permission === 'granted' && (await currentSubscription()) ? 'on' : 'off';
}

function keyBytes(base64url: string): Uint8Array {
  const raw = atob(base64url.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** Mỗi máy của mỗi người một document, mã lấy từ địa chỉ nhận thông báo */
async function subDocPath(uid: string, endpoint: string): Promise<string> {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint)));
  return PATHS.pushSub(`${uid}_${Array.from(hash.slice(0, 12), (b) => b.toString(16).padStart(2, '0')).join('')}`);
}

async function saveSubscription(uid: string, sub: PushSubscription): Promise<void> {
  const fb = getFirebase();
  const keys = sub.toJSON().keys;
  if (!fb || !keys) throw new Error('Không đăng ký được thông báo');
  await setDoc(doc(fb.db, await subDocPath(uid, sub.endpoint)), {
    uid,
    endpoint: sub.endpoint,
    p256dh: keys.p256dh,
    auth: keys.auth,
    updatedAt: nowISO(),
  });
}

/** Phải gọi từ một lần bấm của người dùng (trình duyệt bắt buộc) */
export async function enablePush(uid: string): Promise<PushStatus> {
  if ((await Notification.requestPermission()) !== 'granted') return getPushStatus();
  await navigator.serviceWorker.register('/sw.js', { scope: '/' });
  const registration = await navigator.serviceWorker.ready;
  // Đăng ký cũ có thể dùng khoá khác: bỏ đi để đăng ký lại cho chắc
  await (await registration.pushManager.getSubscription())?.unsubscribe();
  const sub = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID_KEY) });
  try {
    await saveSubscription(uid, sub);
  } catch (e) {
    await sub.unsubscribe();
    throw e;
  }
  return 'on';
}

/** Tắt trên máy này. Gọi khi đăng xuất để máy không nhận tin của tài khoản cũ. */
export async function disablePush(uid: string): Promise<void> {
  if (!supported()) return;
  const sub = await currentSubscription();
  if (!sub) return;
  const path = await subDocPath(uid, sub.endpoint);
  await sub.unsubscribe();
  const fb = getFirebase();
  // Không xoá được (mất mạng) cũng không sao: địa chỉ đã huỷ, server sẽ tự dọn
  if (fb) void deleteDoc(doc(fb.db, path)).catch(() => undefined);
}

/** Mở app: ghi lại đăng ký hiện có, phòng khi danh sách trên server bị dọn */
export async function refreshPush(uid: string): Promise<void> {
  if ((await getPushStatus()) !== 'on') return;
  const sub = await currentSubscription();
  if (sub) await saveSubscription(uid, sub);
}

/** Đang xem app: số trên icon = số thông báo chưa đọc, dọn các thông báo đã xem xong */
export async function syncAppBadge(unread: number): Promise<void> {
  const nav = navigator as Navigator & { setAppBadge?: (n: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
  await (unread > 0 ? nav.setAppBadge?.(unread) : nav.clearAppBadge?.())?.catch(() => undefined);
  if (!('serviceWorker' in navigator)) return;
  const registration = await navigator.serviceWorker.getRegistration('/');
  const shown = (await registration?.getNotifications()) ?? [];
  shown.filter((n) => unread === 0 || !n.tag.startsWith('an-')).forEach((n) => n.close());
}

export interface PushMessage {
  title: string;
  body?: string;
  /** Màn mở ra khi bấm vào thông báo */
  url: string;
  /** Cùng tag thì thông báo mới thay thông báo cũ */
  tag: string;
  /** Không có = cả nhóm */
  recipients?: string[];
}

/** Nhóm trưởng gửi thông báo đẩy (trừ chính mình). Lỗi thì bỏ qua, dữ liệu trong app vẫn đã lưu. */
export async function sendPush(message: PushMessage): Promise<void> {
  const user = getFirebase()?.auth.currentUser;
  if (!user || !VAPID_KEY) return;
  try {
    const res = await fetch('/api/push', {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await user.getIdToken()}` },
      body: JSON.stringify(message),
    });
    if (!res.ok) console.warn('[push]', res.status);
  } catch (e) {
    console.warn('[push]', e);
  }
}
