/* Shared classic-script SWR Manifest Loader for Examination Studio.
   Loads paper/index.json instantaneously (<5ms) from shared localStorage cache,
   then checks tiny paper/index.meta.json (~120 bytes) in the background and
   re-downloads paper/index.json ONLY when the content hash actually changed.
   Works on localhost, GitHub Pages, and safely no-ops on file://.
*/
(function () {
  var CACHE_KEY = 'examination_manifest_cache_v1';
  var META_KEY = 'examination_manifest_meta_v1';
  var memManifest = null;
  var memMeta = null;
  var inflight = {};

  function readLS(key) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (_) { return null; }
  }
  function writeLS(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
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
    memManifest = manifest;
    writeLS(CACHE_KEY, manifest);
    if (meta) {
      memMeta = meta;
      writeLS(META_KEY, meta);
    } else if (manifest && manifest.generated) {
      memMeta = { version: manifest.version || 3, generated: manifest.generated, count: manifest.count || (manifest.papers && manifest.papers.length) || 0, hash: '' };
      writeLS(META_KEY, memMeta);
    }
  }

  function normBase(base) {
    var b = String(base || '../paper/');
    return b.endsWith('/') ? b : b + '/';
  }

  function fetchFull(base, knownMeta) {
    var key = 'full:' + base;
    if (inflight[key]) return inflight[key];
    inflight[key] = fetch(base + 'index.json')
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
    inflight[key] = fetch(base + 'index.meta.json', { cache: 'no-cache' })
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
      try { localStorage.removeItem(CACHE_KEY); localStorage.removeItem(META_KEY); } catch (_) {}
    },
    /* Returns a Promise resolving IMMEDIATELY with cached manifest if available,
       while silently checking index.meta.json (~120 B) in the background.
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
          return fetchFull(base, meta);
        });
      }

      var cached = getCached();
      if (cached) {
        // Return cached instantaneously, revalidate via tiny meta file in background
        var prevMeta = memMeta || readLS(META_KEY);
        checkMeta(base).then(function (remoteMeta) {
          if (!remoteMeta) return;
          var changed = !prevMeta
            || (remoteMeta.hash && prevMeta.hash !== remoteMeta.hash)
            || (remoteMeta.generated && prevMeta.generated !== remoteMeta.generated)
            || (remoteMeta.count !== prevMeta.count);
          if (changed) {
            fetchFull(base, remoteMeta).then(function (fresh) {
              if (onUpdate) { try { onUpdate(fresh); } catch (_) {} }
            }).catch(function () {});
          }
        });
        return Promise.resolve(cached);
      }

      // Cold cache: fetch index.json and meta in parallel
      return Promise.all([fetchFull(base, null), checkMeta(base)]).then(function (res) {
        var data = res[0], meta = res[1];
        if (meta) saveCache(data, meta);
        return data;
      });
    }
  };
})();
