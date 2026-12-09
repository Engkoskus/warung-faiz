/* WARUNG FAIZ service worker — cache publik saja, tidak pernah cache admin/API. */
const VERSION = "wf-v3";
const STATIC_CACHE = `${VERSION}-static`;
const PAGE_CACHE = `${VERSION}-pages`;
const OFFLINE_URL = "/offline.html";

const PRECACHE = [
  OFFLINE_URL,
  "/manifest.webmanifest",
  "/images/wordmark-warung-faiz.png",
  "/images/wordmark-warung-faiz-inverted.png",
  "/images/hero-warung.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-touch-icon.png",
  "/favicon.png",
];

const PUBLIC_PAGES = new Set(["/", "/katalog", "/kontak"]);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => Promise.allSettled(PRECACHE.map((url) => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !key.startsWith(VERSION))
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (error) {
    console.error("Notifikasi push WARUNG FAIZ tidak valid:", error);
  }

  const orderNumber = payload.orderNumber || "Pesanan baru";
  event.waitUntil(
    self.registration.showNotification(payload.title || "WARUNG FAIZ", {
      body: payload.body || `${orderNumber} menunggu konfirmasi.`,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: `order-${orderNumber}`,
      data: { url: payload.url || "/admin" },
      renotify: true,
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(
    event.notification.data?.url || "/admin",
    self.location.origin
  );
  if (target.origin !== self.location.origin) return;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(
      async (clients) => {
        const adminClient = clients.find((client) =>
          new URL(client.url).pathname.startsWith("/admin")
        );
        if (adminClient) {
          await adminClient.navigate(target.href);
          return adminClient.focus();
        }
        return self.clients.openWindow(target.href);
      }
    )
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/admin")) {
    return;
  }

  if (request.mode === "navigate") {
    if (PUBLIC_PAGES.has(url.pathname)) {
      event.respondWith(
        fetch(request)
          .then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(PAGE_CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(async () => {
            const cached = await caches.match(request);
            return cached || caches.match(OFFLINE_URL);
          })
      );
      return;
    }
    event.respondWith(
      fetch(request).catch(() => caches.match(OFFLINE_URL))
    );
    return;
  }

  if (
    ["image", "style", "font", "script"].includes(request.destination) ||
    url.pathname.startsWith("/images/") ||
    url.pathname.startsWith("/icons/")
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches
              .open(STATIC_CACHE)
              .then((cache) => cache.put(request, copy));
          }
          return response;
        });
      })
    );
  }
});
