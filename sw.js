/* felearn Service Worker v1 —— 推广自标杆仓库 architect-exam-learning（OPT-01/OPT-02）
   策略：1) 安装期仅预缓存导航外壳（构建产物带 hash，走运行时缓存）；
   2) HTML 导航 network-first；3) 同源静态资源 cache-first + SWR。 */
var SHELL_CACHE = 'felearn-shell-v1';
var PAGE_CACHE = 'felearn-pages-v1';
var SHELL = ['./', './index.html'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(SHELL_CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) {
        return /^felearn-(shell|pages)-v\d+$/.test(k) && k !== SHELL_CACHE && k !== PAGE_CACHE;
      }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function pageKey(req) {
  var url = new URL(req.url);
  url.search = '';
  return url.href;
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;

  if (req.mode === 'navigate') {
    var key = pageKey(req);
    e.respondWith(
      fetch(req).then(function (resp) {
        var clone = resp.clone();
        caches.open(PAGE_CACHE).then(function (c) { c.put(key, clone); });
        return resp;
      }).catch(function () {
        return caches.match(key).then(function (hit) {
          return hit || caches.match('./index.html');
        });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(function (hit) {
      var fetching = fetch(req).then(function (resp) {
        if (resp && resp.ok) {
          var clone = resp.clone();
          caches.open(SHELL_CACHE).then(function (c) { c.put(req, clone); });
        }
        return resp;
      }).catch(function () { return hit; });
      return hit || fetching;
    })
  );
});
