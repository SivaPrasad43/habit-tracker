// Shows reminders and opens the app from them. It caches nothing.
// The messages come from supabase/functions/send-reminders.

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);

self.addEventListener("push", (event) => {
  const { title, body, tag, url } = event.data.json();
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      tag,
      // Makes itself heard even when it replaces one that was never opened.
      renotify: true,
      icon: "/icon-192.png",
      badge: "/badge-96.png",
      data: { url },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const { url } = event.notification.data;
  event.waitUntil(openApp(new URL(url, self.location.origin).href));
});

/** Windows on other pages stay as they are, because they may hold a half-filled form. */
async function openApp(url) {
  const windows = await self.clients.matchAll({
    type: "window",
    includeUncontrolled: true,
  });
  const open = windows.find((window) => window.url === url);
  await (open ? open.focus() : self.clients.openWindow(url));
}
