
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
self.addEventListener("notificationclick", event => {
  event.notification.close();

  event.waitUntil((async () => {
    let url = new URL(
      event.notification.data?.url || "./",
      self.location.origin
    );

    // Pastikan halaman yang dibuka berasal dari website sendiri
    if (url.origin !== self.location.origin) {
      url = new URL("./", self.location.origin);
    }

    const clients = await self.clients.matchAll({
      type: "window",
      includeUncontrolled: true
    });

    for (const client of clients) {
      if (client.url.startsWith(self.location.origin)) {
        try {
          await client.navigate(url.href);
          await client.focus();
          return;
        } catch (error) {
          console.error("Gagal membuka halaman:", error);
        }
      }
    }

    await self.clients.openWindow(url.href);
  })());
});
