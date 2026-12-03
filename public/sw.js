/* Chỉ lo thông báo đẩy. Không lưu cache trang nên không bao giờ giữ bản web cũ. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    // nội dung lạ: vẫn phải hiện thông báo, trình duyệt bắt buộc
  }
  event.waitUntil(
    (async () => {
      await self.registration.showNotification(data.title || 'Sổ tay hành trình', {
        body: data.body || '',
        tag: data.tag,
        renotify: Boolean(data.tag),
        icon: '/icons/icon-192.png',
        badge: '/icons/badge-96.png',
        data: { url: data.url || '/notifications' },
      });
      // Android tự hiện chấm theo thông báo; iPhone và máy tính cần đặt số
      if (self.navigator.setAppBadge) {
        const shown = await self.registration.getNotifications();
        await self.navigator.setAppBadge(Math.max(1, shown.length)).catch(() => undefined);
      }
    })(),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || '/', self.location.origin).href;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const open = windows[0];
      if (!open) return self.clients.openWindow(target);
      await open.focus();
      // Trang chưa do service worker này quản lý thì không điều hướng được: mở cửa sổ mới
      return open.navigate(target).catch(() => self.clients.openWindow(target));
    })(),
  );
});
