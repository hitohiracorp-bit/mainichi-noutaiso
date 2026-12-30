// まいにち脳たいそう：電波がなくても遊べるようにする。直したら VERSION を上げる
const VERSION = 'noutaiso-v7';
const FILES = ['./', 'index.html', 'style.css', 'core.js', 'games.js', 'test.js', 'chara.js', 'stats.js', 'daily.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.origin !== location.origin) { // 文字（Google Fonts）は一度取れたら保存して使う
    if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) e.respondWith(caches.match(e.request).then(m => m || fetch(e.request).then(r => { const cp = r.clone(); caches.open(VERSION).then(c => c.put(e.request, cp)); return r; })));
    return;
  }
  // 新しい版を取りに行き、つながらなければ保存したものを使う
  // ブラウザの控え（最大10分）を使わず、毎回サーバーに新しい版があるか確かめる
  e.respondWith(fetch(e.request.url, {cache: 'no-cache', credentials: 'same-origin'}).then(r => { const cp = r.clone(); caches.open(VERSION).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request, {ignoreSearch: true})));
});
