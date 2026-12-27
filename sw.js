
const CACHE = "maktabah-v5";

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE).then(cache =>
      cache.addAll([
        "./",
        "./index.html",
        "./manifest.json"
      ])
    )
  );

  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key =>
            key.startsWith("maktabah-") && key !== CACHE
          )
          .map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;

  if (
    request.method !== "GET" ||
    new URL(request.url).origin !== self.location.origin
  ) {
    return;
  }

  event.respondWith(
    fetch(request)
      .then(response => {
        if (response && response.ok) {
          const copy = response.clone();

          caches.open(CACHE).then(cache =>
            cache.put(request, copy)
          );
        }

        return response;
      })
      .catch(() =>
        caches.match(request).then(cached => {
          if (cached) return cached;

          return new Response(
            "Halaman tidak tersedia. Periksa koneksi internet Anda.",
            {
              status: 503,
              headers: {
                "Content-Type": "text/plain; charset=utf-8"
              }
            }
          );
        })
      )
  );
});

// Menerima notifikasi dari server
self.addEventListener("push", event => {
  let data = {};

  if (event.data) {
    try {
      data = event.data.json();
    } catch (err) {
      data = { body: event.data.text() };
    }
  }

  const notificationTitle =
    data.title || "MAKTABAH DIGITAL";

  const notificationOptions = {
    body: data.body || "Ada pembaruan materi terbaru.",
    icon: "./icon-192.png",
    badge: "./icon-192.png",

    vibrate: [200, 100, 200],

    timestamp: Date.now(),

    tag: data.url || "maktabah-update",
    renotify: true,

    data: {
      url: data.url || "./"
    }
  };

  event.waitUntil(
    self.registration.showNotification(
      notificationTitle,
      notificationOptions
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
