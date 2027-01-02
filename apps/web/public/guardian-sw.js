/*
 * Shows a guardian's notifications, which arrive with their page closed. It
 * caches nothing: what the page says is only worth reading as it is now.
 */

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let note;
  try {
    note = event.data.json();
  } catch {
    // A browser takes the permission away from a page that gets a push and shows nothing.
    note = { title: 'Dopaminita' };
  }
  const { title, body, url, tag } = note;
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      tag,
      // A reminder has the tag of what it reminds of, and must ring all the same.
      renotify: Boolean(tag),
      icon: '/characters/dopaminita-icon-192.png',
      badge: '/characters/badge-96.png',
      data: { url },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url;
  if (!url) return;
  const target = new URL(url, self.location.origin);
  event.waitUntil(
    (async () => {
      // An address of ours only: the payload says where to go, not which site.
      if (target.origin !== self.location.origin) return;
      const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const open = pages.find((page) => new URL(page.url).pathname === target.pathname);
      await (open ? open.focus() : self.clients.openWindow(target.href));
    })(),
  );
});
