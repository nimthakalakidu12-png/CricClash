/* ==========================================================================
   CRIC CLASH • AUTO-UPDATE SERVICE WORKER (NETWORK-FIRST APP SHELL • v16.0)
   - Always fetches latest index.html, style.css, script.js from network first
   - Bypasses stubborn HTTP disk cache (cache: 'no-store') when online
   - Automatically cleans all old caches on activate (never touches localStorage!)
   - Seamlessly serves cached files when offline at the cricket ground
   ========================================================================== */

const SW_VERSION = 'v16.0';
const CACHE_NAME = 'cric-clash-shell-' + SW_VERSION;

const APP_SHELL_FILES = [
  './',
  './index.html',
  './style.css',
  './script.js',
  './manifest.json'
];

self.addEventListener('install', function(event) {
  // Take over immediately without waiting for old tabs to close
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      return Promise.all(
        APP_SHELL_FILES.map(function(url) {
          return fetch(new Request(url, { cache: 'no-store' }))
            .then(function(resp) {
              if (resp && resp.ok) return cache.put(url, resp.clone());
            })
            .catch(function() {});
        })
      );
    })
  );
});

self.addEventListener('activate', function(event) {
  // Purge ALL older caches so stale HTML/JS/CSS can never stick around
  event.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(
        keys.map(function(k) {
          if (k !== CACHE_NAME) return caches.delete(k);
        })
      );
    }).then(function() {
      return self.clients.claim();
    })
  );
});

self.addEventListener('message', function(event) {
  if (!event.data) return;
  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (event.data.type === 'PURGE_CACHES') {
    event.waitUntil(
      caches.keys().then(function(keys) {
        return Promise.all(keys.map(function(k) { return caches.delete(k); }));
      })
    );
  }
});

self.addEventListener('fetch', function(event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url;
  try { url = new URL(req.url); } catch (e) { return; }

  // Never intercept Firebase, Google Auth, QR API, or external CDN dynamic requests
  if (url.origin !== self.location.origin) return;

  // Never cache sw.js itself so browser always detects new SW deployments
  if (url.pathname.endsWith('/sw.js') || url.pathname === '/sw.js') {
    event.respondWith(fetch(new Request(req.url, { cache: 'no-store' })));
    return;
  }

  var isNavigation = req.mode === 'navigate';
  var isCoreCode = /\.(html|css|js|json)$/i.test(url.pathname) || url.pathname.endsWith('/');

  if (isNavigation || isCoreCode) {
    // NETWORK-FIRST (Bypass HTTP cache -> fresh GitHub Pages files -> update SW cache -> offline fallback)
    event.respondWith(
      fetch(new Request(req.url, { cache: 'no-store' }))
        .then(function(networkResp) {
          if (networkResp && networkResp.ok) {
            var copy = networkResp.clone();
            caches.open(CACHE_NAME).then(function(cache) {
              cache.put(req, copy).catch(function() {});
              if (isNavigation) {
                cache.put('./index.html', networkResp.clone()).catch(function() {});
              }
            });
          }
          return networkResp;
        })
        .catch(function() {
          return caches.match(req, { ignoreSearch: true }).then(function(cached) {
            if (cached) return cached;
            if (isNavigation) return caches.match('./index.html', { ignoreSearch: true });
          });
        })
    );
    return;
  }

  // Static images/icons: Stale-While-Revalidate (fast offline + auto refresh in background)
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function(cached) {
      var netPromise = fetch(req).then(function(netResp) {
        if (netResp && netResp.ok) {
          var copy = netResp.clone();
          caches.open(CACHE_NAME).then(function(cache) {
            cache.put(req, copy).catch(function() {});
          });
        }
        return netResp;
      }).catch(function() { return cached; });
      return cached || netPromise;
    })
  );
});
