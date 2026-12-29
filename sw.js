// Offline-first Service Worker for Examination Studio (registered only over HTTP/HTTPS).
var CACHE = 'examination-studio-v5';
var CORE = [
  './',
  './index.html',
  './manifest.json',
  './shared/tour.js',
  './shared/library.js',
  './guide/guide.html',
  './edurank/edurank.html',
  './bookrank/bookrank.html',
  './omr-grader/omr-grader.html',
  './answerkey/answerkey.html',
  './revision/revision.html'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(CORE).catch(function () {}); })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // Network-first for HTML pages, paper/index.json, and paper/index.meta.json
  // (shared/library.js already provides instant <5ms localStorage SWR for index.json)
  if (req.mode === 'navigate' || /index(\.meta)?\.json$/i.test(url.pathname) || /\.html$/i.test(url.pathname)) {
    e.respondWith(
      fetch(req).then(function (res) {
        if (res.ok) {
          var copy = res.clone();
          var cacheKey = /index(\.meta)?\.json$/i.test(url.pathname) ? url.origin + url.pathname : req;
          caches.open(CACHE).then(function (c) { c.put(cacheKey, copy); });
        }
        return res;
      }).catch(function () {
        var fallbackKey = /index(\.meta)?\.json$/i.test(url.pathname) ? url.origin + url.pathname : req;
        return caches.match(fallbackKey).then(function (hit) { return hit || caches.match(req); });
      })
    );
    return;
  }

  // Cache-first for fonts, papers, JS, and static assets
  e.respondWith(
    caches.match(req).then(function (hit) {
      return hit || fetch(req).then(function (res) {
        if (res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      });
    })
  );
});
