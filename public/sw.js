/* Pinocchio service worker: keeps the verifier working with no network.
 * What it keeps (all same-origin GETs, nothing else):
 *   - pages (/, /xray, /v, ...) and the scripts, styles and fonts they load: network first, so a
 *     deploy shows up at once; the saved copy is only used when the network fails
 *   - /ocr/*: the on-phone text reader (tesseract), saved once, used forever (cache first)
 *   - /api/register (the public register snapshot): network first, saved copy when offline
 * What it never touches: POSTs, /api/ocr, /api/sign, /api/mail (the photo and the mail never get saved).
 * The seal lives in the URL fragment, which a service worker never sees. */
const VERSION = "pinocchio-v1";
const PAGES = ["/", "/xray", "/v", "/demo"];

self.addEventListener("install", (event) => {
  // Install waits for the pages and, at most 20 s, for their assets; it never hangs on a slow asset.
  event.waitUntil(
    Promise.race([precache(), new Promise((r) => setTimeout(r, 20000))]).then(
      () => self.skipWaiting(),
    ),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

/**
 * Saves each page, then the /_next/static files the pages point at (one list, each file once, a few
 * at a time), so the pages open with no network. A failure on one file never stops the rest.
 */
async function precache() {
  const cache = await caches.open(VERSION);
  const assets = new Set();
  for (const path of PAGES) {
    try {
      const res = await fetch(path, { cache: "no-store" });
      if (!res.ok) continue;
      const html = await res.clone().text();
      await cache.put(path, res);
      for (const u of html.match(/\/_next\/static\/[^"'\\\s)<>]+/g) || [])
        assets.add(u);
    } catch (e) {
      /* offline at install: pages get saved as they are visited */
    }
  }
  const list = [...assets];
  let next = 0;
  async function worker() {
    while (next < list.length) {
      const u = list[next++];
      try {
        const res = await fetch(u);
        if (res.ok) await cache.put(u, res);
      } catch (e) {
        /* skip this file; it is saved when the page asks for it */
      }
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()]);
}

function isStatic(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/ocr/") ||
    url.pathname.startsWith("/icons/")
  );
}

async function cacheFirst(request) {
  const cache = await caches.open(VERSION);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) cache.put(request, res.clone());
  return res;
}

async function networkFirst(request, fallbackPath) {
  const cache = await caches.open(VERSION);
  try {
    const res = await fetch(request);
    if (res.ok) cache.put(request, res.clone());
    return res;
  } catch (e) {
    const hit =
      (await cache.match(request, { ignoreSearch: false })) ||
      (fallbackPath ? await cache.match(fallbackPath) : undefined);
    if (hit) return hit;
    throw e;
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (isStatic(url)) {
    event.respondWith(cacheFirst(request));
  } else if (url.pathname === "/api/register") {
    event.respondWith(networkFirst(request));
  } else if (url.pathname.startsWith("/api/")) {
    return; // everything else on the API goes straight to the network
  } else if (request.mode === "navigate") {
    // A page not visited yet falls back to /xray: the verifier still opens.
    event.respondWith(networkFirst(request, "/xray"));
  } else if (url.pathname === "/sw.js") {
    return; // the browser checks for a new worker itself, past every cache
  } else {
    event.respondWith(networkFirst(request));
  }
});
