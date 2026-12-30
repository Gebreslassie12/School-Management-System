
/* =========================================
   SCHOOL MANAGEMENT SYSTEM
   SERVICE WORKER
   By Gebreslassie
========================================= */

const CACHE_NAME = "lsan-school-system-v8";
const FILES_TO_CACHE = [
  "./",
  "./index.html",
  "./login.html",
  "./register.html",
  "./profile.html",
  "./style.css",
  "./language.js",
  "./app.js",
  "./db.js",
  "./firebase.js",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

/* =========================================
   INSTALL
========================================= */

self.addEventListener("install", event => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      await cache.addAll(FILES_TO_CACHE);

      await self.skipWaiting();
    })()
  );
});

/* =========================================
   ACTIVATE
========================================= */

self.addEventListener("activate", event => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();

      await Promise.all(
        keys
          .filter(key =>
            key.startsWith("lsan-school-system-") &&
            key !== CACHE_NAME
          )
          .map(key => caches.delete(key))
      );

      await self.clients.claim();
    })()
  );
});

/* =========================================
   FETCH
========================================= */

self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) {
    return;
  }

     // Always try to get the latest app.js from the server.
  if (url.pathname.endsWith("/app.js")) {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request, {
            cache: "no-store"
          });

          if (response && response.ok) {
            const cache = await caches.open(CACHE_NAME);
            await cache.put(request, response.clone());
          }

          return response;

        } catch (error) {
          const cache = await caches.open(CACHE_NAME);
          const cachedResponse = await cache.match(request);

          return cachedResponse || new Response(
            "app.js unavailable.",
            { status: 503 }
          );
        }
      })()
    );

    return;
  }

  // Do not cache browser navigation requests
  // using the same strategy as static files.
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          return await fetch(request);
        } catch (error) {
          const cache = await caches.open(CACHE_NAME);

          const cachedPage = await cache.match(request);

          if (cachedPage) {
            return cachedPage;
          }

          return (
            await cache.match("./index.html")
          ) || new Response(
            "You are offline. Please connect to the internet and try again.",
            {
              status: 503,
              headers: {
                "Content-Type": "text/plain"
              }
            }
          );
        }
      })()
    );

    return;
  }

  // Cache-first for static resources.
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      const cachedResponse = await cache.match(request);

      if (cachedResponse) {
        return cachedResponse;
      }

      try {
        const response = await fetch(request);

        if (response && response.ok) {
          await cache.put(
            request,
            response.clone()
          );
        }

        return response;

      } catch (error) {
        return new Response(
          "Resource unavailable while offline.",
          {
            status: 503,
            headers: {
              "Content-Type": "text/plain"
            }
          }
        );
      }
    })()
  );
});
