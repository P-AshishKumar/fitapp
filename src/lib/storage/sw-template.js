/* Build replaces these tokens. No personal database contents enter these caches. */
const VERSION = __BUILD_VERSION__;
const PRECACHE = __PRECACHE__;
const SHELL = `fittrack-shell-${VERSION}`;
const RUNTIME = `fittrack-runtime-${VERSION}`;
const FLIGHT = `fittrack-flight-${VERSION}`;
const MEDIA = "fittrack-media-v1";
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL);
      await cache.addAll(
        PRECACHE.map((url) => new Request(url, { cache: "reload" })),
      ); /* Wait to activate until tabs close; do not invalidate an active workout. */
    })(),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (
          (name.startsWith("fittrack-shell-") ||
            name.startsWith("fittrack-runtime-") ||
            name.startsWith("fittrack-flight-")) &&
          name !== SHELL &&
          name !== RUNTIME &&
          name !== FLIGHT
        )
          await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const request = event.request,
    url = new URL(request.url);
  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/api/")
  )
    return;
  // Explicitly downloaded, license-reviewed media only. Never opportunistically cache videos.
  if (/\.(mp4|webm)$/.test(url.pathname)) {
    event.respondWith(
      (async () => {
        const cached = await (await caches.open(MEDIA)).match(url.href);
        if (cached) {
          const range = request.headers.get("range");
          if (range) {
            const bytes = await cached.arrayBuffer(),
              match = /bytes=(\d+)-(\d*)/.exec(range);
            if (match) {
              const start = Number(match[1]),
                end = match[2]
                  ? Math.min(Number(match[2]), bytes.byteLength - 1)
                  : bytes.byteLength - 1;
              if (start > end || start >= bytes.byteLength)
                return new Response(null, {
                  status: 416,
                  headers: { "Content-Range": `bytes */${bytes.byteLength}` },
                });
              return new Response(bytes.slice(start, end + 1), {
                status: 206,
                headers: {
                  "Content-Type":
                    cached.headers.get("Content-Type") || "video/mp4",
                  "Content-Length": String(end - start + 1),
                  "Content-Range": `bytes ${start}-${end}/${bytes.byteLength}`,
                  "Accept-Ranges": "bytes",
                },
              });
            }
          }
          return cached;
        }
        return fetch(request);
      })(),
    );
    return;
  }
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(RUNTIME);
        try {
          const response = await fetch(request);
          if (response.ok) await cache.put(url.pathname, response.clone());
          return response;
        } catch {
          const cached =
            (await cache.match(url.pathname)) ||
            (await (await caches.open(SHELL)).match(url.pathname));
          return (
            cached ||
            (await (await caches.open(SHELL)).match("/offline")) ||
            new Response(
              "FitTrack is offline. Reconnect once to install the app.",
              { status: 503, headers: { "Content-Type": "text/plain" } },
            )
          );
        }
      })(),
    );
    return;
  }
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/posters/exercise-placeholder.svg"
  ) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(SHELL);
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      })(),
    );
    return;
  }
  // RSC flight responses are kept separate from HTML documents. Offline links use full navigation.
  if (request.headers.get("RSC") === "1") {
    const key = new URL(url);
    key.searchParams.delete("_rsc");
    const cacheKey = new Request(key.toString());
    event.respondWith(
      (async () => {
        const cache = await caches.open(FLIGHT);
        try {
          const response = await fetch(request);
          if (response.ok) await cache.put(cacheKey, response.clone());
          return response;
        } catch {
          return (await cache.match(cacheKey)) || Response.error();
        }
      })(),
    );
  }
});
