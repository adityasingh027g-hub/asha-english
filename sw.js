/* Offline support: keeps the app and Asha's recorded clips on the phone. Stores only the app's own files, never her answers. */
self.window = self;
importScripts('audio/manifest.js');
var VERSION = '714cfc9440';
var CACHE = 'everyday-english-' + VERSION;
var SHELL = ['./', 'index.html', 'styles.css', 'content.js', 'engine.js', 'app.js', 'audio/manifest.js', 'manifest.webmanifest', 'reminder.ics', 'icons/icon-192.png', 'icons/icon-512.png'];
var AUDIO = Object.keys(self.EE_AUDIO).map(function (k) { return self.EE_AUDIO[k].file; });

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE && k.indexOf('everyday-english-') === 0; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// The page asks for this once: download every clip in small batches and report progress. Failed clips are retried twice.
function warm(client) {
  return caches.open(CACHE).then(function (c) {
    function missing() {
      return c.keys().then(function (have) {
        var got = {}; have.forEach(function (r) { got[r.url] = 1; });
        return AUDIO.filter(function (f) { return !got[new URL(f, self.location).href]; });
      });
    }
    function tell(left, gaveUp) { if (client) client.postMessage({ type: 'progress', done: AUDIO.length - left, total: AUDIO.length, failed: gaveUp ? left : 0 }); }
    function pass(attempt) {
      return missing().then(function (todo) {
        if (!todo.length || attempt > 3) { tell(todo.length, true); return; }
        var i = 0, left = todo.length;
        function next() {
          if (i >= todo.length) return pass(attempt + 1);
          var batch = todo.slice(i, i += 4);
          return Promise.all(batch.map(function (f) { return c.add(f).then(function () { left--; }, function () {}); }))
            .then(function () { tell(left, false); return next(); });
        }
        return next();
      });
    }
    return pass(1);
  });
}
self.addEventListener('message', function (e) { if (e.data === 'warm') e.waitUntil(warm(e.source)); });

// Audio players (iPhone especially) ask for byte ranges, so a saved clip must be sliced to match.
function ranged(req, res) {
  var m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
  if (!m) return res;
  return res.arrayBuffer().then(function (buf) {
    var size = buf.byteLength, start = m[1] ? +m[1] : size - +m[2], end = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
    return new Response(buf.slice(start, end + 1), { status: 206, headers: { 'Content-Type': 'audio/mpeg', 'Content-Range': 'bytes ' + start + '-' + end + '/' + size, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' } });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (/\.mp3$/.test(url.pathname)) {            // clips: saved copy first
    e.respondWith(caches.open(CACHE).then(function (c) {
      return c.match(url.href).then(function (hit) {
        if (hit) return ranged(req, hit);
        return fetch(url.href).then(function (res) { if (res.status === 200) c.put(url.href, res.clone()); return ranged(req, res); });
      });
    }));
    return;
  }
  e.respondWith(fetch(req).then(function (res) {   // app files: newest when online, saved copy offline
    if (res.status === 200) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
    return res;
  }, function () { return caches.match(req, { ignoreSearch: true }); }));
});
