// public/sw.js — Service Worker for Smart Fitness Coach PWA
// Precaches all critical assets, handles updates, provides offline fallback
//
// All URLs are resolved relative to the SW script location, so the app
// works from a domain root and from a subpath (e.g. GitHub Pages).

const CACHE_VERSION = 'v4';
const CACHE_NAME = `fitcoach-${CACHE_VERSION}`;
// Base directory of this service worker (ends with '/'). E.g.
// https://host/ai-fitness-coach/ or https://host/.
const BASE = new URL('.', self.location.href).href;
const FALLBACK_HTML = new URL('index.html', self.location.href).href;
const APP_ICON = new URL('icons/icon-192.png', self.location.href).href;

// ── Message handling ────────────────────────────────────────────
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  // Removed dead CLIENTS_CLAIM handler — the activate handler below
  // already calls self.clients.claim(), and no caller sends this message.
});

// ── Notification click: open app ───────────────────────────────
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      const existing = clients.find((c) => c.url.includes(self.location.origin) && 'focus' in c);
      if (existing) {
        return existing.focus();
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(BASE);
      }
    })
  );
});

// ── Periodic background sync (Chromium progressive enhancement) ─
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'daily-checkin-reminder') {
    event.waitUntil(
      self.clients.matchAll({ type: 'window' }).then((clients) => {
        if (clients.length > 0) return;
        return self.registration.showNotification(
          'Утренний check-in',
          {
            body: 'Открой приложение и заполни чек-ин — 30 секунд',
            icon: APP_ICON,
            tag: 'daily-checkin',
          }
        );
      })
    );
  }
});

// ── Install: skip waiting to activate immediately ───────────────
self.addEventListener('install', (event) => {
  self.skipWaiting();
  // Note: We don't pre-cache here because the build output has hashed filenames.
  // Instead, we use runtime caching on first fetch.
  // The / and /index.html are cached by the browser's normal SW interception.
});

// ── Activate: clean old caches, enable navigation preload, claim clients ─
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // 1) Enable navigation preload — eliminates the SW boot-time penalty
      //    on cold navigation. Saves ~300ms on the first request after a
      //    browser restart or 30s+ idle period.
      if ('navigationPreload' in self.registration) {
        try {
          await self.registration.navigationPreload.enable();
        } catch (err) {
          // Feature not available on this browser — silently ignore.
        }
      }
      // 2) Delete caches from previous versions.
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME && key.startsWith('fitcoach-'))
          .map((key) => caches.delete(key))
      );
      // 3) Take control of open clients immediately.
      await self.clients.claim();
    })()
  );
});

// ── Fetch: cache-first for same-origin, stale-while-revalidate for CDN ─
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Only handle GET requests
  if (request.method !== 'GET') return;

  // Skip non-essential requests (source maps, dev-only)
  if (url.pathname.endsWith('.map')) return;

  // Skip Vite HMR and cache-busted module requests (belt and suspenders)
  if (/[?&]t=\d+/.test(url.search) || url.pathname.includes('/@vite/')) return;

  // In dev mode (localhost / loopback), do not intercept any fetches —
  // Vite HMR must serve fresh modules without stale SW cache.
  // Private network ranges (10.x, 172.16-31.x, 192.168.x) are intentionally
  // NOT excluded — internal demo kiosks and staging deployments on private
  // IPs need full PWA functionality.
  const isDevHost = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(self.location.hostname);
  if (isDevHost) return;

  // Same-origin: cache-first with background update
  if (url.origin === self.location.origin) {
    event.respondWith(cacheFirst(request));
    return;
  }

  // External (CDN / unpkg / fonts.gstatic) — stale-while-revalidate
  if (
    url.hostname.includes('unpkg.com') ||
    url.hostname.includes('cdn.jsdelivr.net') ||
    url.hostname.includes('fonts.gstatic.com') ||
    url.hostname.includes('fonts.googleapis.com')
  ) {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }

  // All other cross-origin: network-only (analytics, etc.)
});

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) {
    // Update cache in background for next time
    fetchAndCache(request).catch(() => {});
    return cached;
  }

  // Try the preloaded response (started in parallel with SW boot) before
  // falling through to network. Saves up to ~300ms on cold navigation.
  if (request.mode === 'navigate' && self.registration.navigationPreload) {
    try {
      const preload = await eventPreloadResponse();
      if (preload) {
        putInCache(request, preload.clone()).catch(() => {});
        return preload;
      }
    } catch { /* navigation preload not ready — fall through */ }
  }

  try {
    const response = await fetch(request);
    await putInCache(request, response);
    return response;
  } catch (err) {
    // Offline fallback for navigation requests
    if (request.mode === 'navigate' || request.headers.get('accept')?.includes('text/html')) {
      const fallback = await caches.match(FALLBACK_HTML);
      if (fallback) return fallback;
    }
    return new Response('Offline', { status: 503, statusText: 'Offline' });
  }
}

// Helper to read the preload response from the current fetch event.
// Stored at module scope to be accessible from cacheFirst().
let _preloadResponse = null;
self.addEventListener('fetch', (event) => {
  if (event.preloadResponse) {
    _preloadResponse = event.preloadResponse;
  }
});
async function eventPreloadResponse() {
  return _preloadResponse ? await _preloadResponse : null;
}

async function staleWhileRevalidate(request) {
  const cached = await caches.match(request);

  const fetchPromise = fetchAndCache(request).catch(() => cached);

  return cached || fetchPromise;
}

async function fetchAndCache(request) {
  const response = await fetch(request);
  if (response.ok && response.status === 200) {
    await putInCache(request, response);
  }
  return response;
}

async function putInCache(request, response) {
  // Only cache GET responses with ok status
  if (request.method !== 'GET' || !response.ok) return;

  // Don't cache opaque responses (CORS without headers)
  if (response.type === 'opaque') return;

  const cache = await caches.open(CACHE_NAME);
  await cache.put(request, response.clone());
}
