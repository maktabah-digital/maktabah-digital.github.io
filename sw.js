
const CACHE = "maktabah-v2";

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE).then(c =>
      c.addAll(["./", "./index.html", "./manifest.json"])
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", e => {
  if (
    e.request.method === "GET" &&
    new URL(e.request.url).origin === location.origin
  ) {
    e.respondWith(
      caches.match(e.request).then(r => r || fetch(e.request))
    );
  }
});

// Menerima notifikasi dari server
self.addEventListener("push", e => {
  let data = {};

  if (e.data) {
    try {
      data = e.data.json();
    } catch (err) {
      data = { body: e.data.text() };
    }
  }

  e.waitUntil(
    self.registration.showNotification(
      data.title || "MAKTABAH DIGITAL",
      {
        body: data.body || "Ada pembaruan materi terbaru.",
        icon: "./icon-192.png",
        badge: "./icon-192.png",
        data: {
          url: data.url || "./"
        }
      }
    )
  );
});

// Ketika notifikasi diketuk
self.addEventListener("notificationclick", e => {
  e.notification.close();

  const url = new URL(
    e.notification.data.url || "./",
    self.location.origin
  ).href;

  e.waitUntil(
    self.clients.matchAll({
      type: "window",
      includeUncontrolled: true
    }).then(clients => {
      for (const client of clients) {
        if (client.url.startsWith(self.location.origin)) {
          return client.navigate(url).then(c => c.focus());
        }
      }

      return self.clients.openWindow(url);
    })
  );
});
