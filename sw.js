// 離線用：自己網站的檔案先上網拿最新的，沒網路才用存起來的。
// 去背 AI 的大檔案（程式庫、模型）下載一次就存起來，下次打開不用再等。
const V = 'scene-v58';
const AI_CACHE = 'scene-ai-1';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'seg-worker.js', 'seg-core.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'hero.svg', 'hero-photo.webp', 'hero-photo-sm.webp', '3d.html', '3d.js', '3d.css', 'pano.html', 'pano.js', 'pano.css', 'fx.js', 'snd-open.mp3', 'snd-close.mp3', 'snd-found.mp3'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== V && k !== AI_CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const isAI = u =>
  (u.hostname === 'cdn.jsdelivr.net' && u.pathname.startsWith('/npm/@mediapipe/tasks-vision@')) ||
  (u.hostname === 'cdn.jsdelivr.net' && u.pathname.startsWith('/npm/@google/model-viewer@')) ||
  (u.hostname === 'cdn.jsdelivr.net' && u.pathname.startsWith('/npm/three@')) ||
  (u.hostname === 'storage.googleapis.com' && u.pathname.startsWith('/mediapipe-models/'));

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (isAI(u)) {
    e.respondWith(caches.open(AI_CACHE).then(c => c.match(r).then(m => m || fetch(r).then(res => {
      if (res.status === 200) c.put(r, res.clone()).catch(() => {});
      return res;
    }))));
    return;
  }
  if (u.origin !== location.origin) return;
  e.respondWith(fetch(r).then(res => {
    if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); }
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('index.html'))));
});
