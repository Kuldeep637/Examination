/* Shared classic-script SWR Manifest Loader for Examination Studio.
   Loads paper/index.json instantaneously (<5ms) from shared localStorage cache,
   then checks tiny paper/index.meta.json (~100 bytes) in the background and
   re-downloads paper/index.json ONLY when the content hash, generated timestamp,
   or paper count actually changed — bypassing stale HTTP/SW caches.
   Works on localhost, GitHub Pages, and safely no-ops on file://.
*/
(function () {
  var CACHE_KEY = 'examination_manifest_cache_v2';
  var META_KEY = 'examination_manifest_meta_v2';
  var LEGACY_KEYS = ['examination_manifest_cache_v1', 'examination_manifest_meta_v1'];
  var memManifest = null;
  var memMeta = null;
  var inflight = {};

  // Clean up legacy v1 keys so browsers previously poisoned with stale cache heal automatically
  try {
    for (var i = 0; i < LEGACY_KEYS.length; i++) localStorage.removeItem(LEGACY_KEYS[i]);
  } catch (_) {}

  function readLS(key) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (_) { return null; }
  }
  function writeLS(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
  }

  function manifestCount(m) {
    if (!m || !Array.isArray(m.papers)) return 0;
    return m.papers.length;
  }

  function getCached() {
    if (memManifest && Array.isArray(memManifest.papers)) return memManifest;
    var cached = readLS(CACHE_KEY);
    if (cached && Array.isArray(cached.papers)) {
      memManifest = cached;
      memMeta = readLS(META_KEY);
      return memManifest;
    }
    return null;
  }

  function saveCache(manifest, meta) {
    var actualCount = manifestCount(manifest);
    memManifest = manifest;
    writeLS(CACHE_KEY, manifest);
    // Only pair remote meta with manifest when counts match so we never poison META_KEY
    if (meta && (!meta.count || Number(meta.count) === actualCount)) {
      memMeta = meta;
      writeLS(META_KEY, meta);
    } else if (manifest && manifest.generated) {
      memMeta = {
        version: manifest.version || 3,
        generated: manifest.generated,
        count: actualCount,
        hash: ''
      };
      writeLS(META_KEY, memMeta);
    }
  }

  function normBase(base) {
    var b = String(base || '../paper/');
    return b.endsWith('/') ? b : b + '/';
  }

  function metaDiffers(prevMeta, remoteMeta, cachedManifest) {
    if (!remoteMeta) return false;
    var cachedCount = manifestCount(cachedManifest);
    if (remoteMeta.count && Number(remoteMeta.count) !== cachedCount) return true;
    if (!prevMeta) return true;
    if (remoteMeta.hash && prevMeta.hash !== remoteMeta.hash) return true;
    if (remoteMeta.generated && prevMeta.generated !== remoteMeta.generated) return true;
    if (remoteMeta.count && Number(remoteMeta.count) !== Number(prevMeta.count)) return true;
    return false;
  }

  function fetchFull(base, knownMeta, bypassCache) {
    var key = 'full:' + base + (bypassCache ? ':fresh' : '');
    if (inflight[key]) return inflight[key];
    var url = base + 'index.json';
    var opts = undefined;
    if (bypassCache) {
      var bust = (knownMeta && knownMeta.hash) ? knownMeta.hash : String(Date.now());
      url += '?v=' + encodeURIComponent(bust);
      opts = { cache: 'no-cache' };
    }
    inflight[key] = fetch(url, opts)
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status + ' loading ' + base + 'index.json');
        return r.json();
      })
      .then(function (data) {
        if (!data || !Array.isArray(data.papers)) throw new Error('Invalid index.json');
        saveCache(data, knownMeta || null);
        return data;
      })
      .finally(function () { delete inflight[key]; });
    return inflight[key];
  }

  function checkMeta(base) {
    var key = 'meta:' + base;
    if (inflight[key]) return inflight[key];
    var url = base + 'index.meta.json?_=' + Date.now();
    inflight[key] = fetch(url, { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .finally(function () { delete inflight[key]; });
    return inflight[key];
  }

  window.EXAM_LIB = {
    CACHE_KEY: CACHE_KEY,
    META_KEY: META_KEY,
    getCached: getCached,
    clearCache: function () {
      memManifest = null;
      memMeta = null;
      try {
        localStorage.removeItem(CACHE_KEY);
        localStorage.removeItem(META_KEY);
        for (var i = 0; i < LEGACY_KEYS.length; i++) localStorage.removeItem(LEGACY_KEYS[i]);
      } catch (_) {}
    },
    /* Returns a Promise resolving IMMEDIATELY with cached manifest if available,
       while silently checking index.meta.json (~100 B) in the background.
       If newer data arrives, calls onUpdate(freshManifest).
       Pass force:true to bypass cache and fetch fresh from network. */
    getManifest: function (opts) {
      opts = opts || {};
      var base = normBase(opts.base);
      var force = !!opts.force;
      var onUpdate = typeof opts.onUpdate === 'function' ? opts.onUpdate : null;
      var hosted = /^https?:$/.test(location.protocol);
      if (!hosted) {
        var off = getCached();
        return off ? Promise.resolve(off) : Promise.reject(new Error('Offline file:// mode'));
      }

      if (force) {
        return checkMeta(base).then(function (meta) {
          return fetchFull(base, meta, true);
        });
      }

      var cached = getCached();
      if (cached) {
        // Return cached instantaneously, revalidate via tiny meta file in background
        var prevMeta = memMeta || readLS(META_KEY);
        checkMeta(base).then(function (remoteMeta) {
          if (metaDiffers(prevMeta, remoteMeta, cached)) {
            fetchFull(base, remoteMeta, true).then(function (fresh) {
              if (onUpdate) { try { onUpdate(fresh); } catch (_) {} }
            }).catch(function () {});
          }
        });
        return Promise.resolve(cached);
      }

      // Cold cache: fetch index.json and meta in parallel
      return Promise.all([fetchFull(base, null, true), checkMeta(base)]).then(function (res) {
        var data = res[0], meta = res[1];
        if (meta) saveCache(data, meta);
        return data;
      });
    }
  };
})();
