/* 小論文經典追蹤板：network-first。有網路一律拿最新的，斷線才用上次存的。
   存的都是密文（index.html 與 r/、ap/ 的 JSON 本來就加密），離線一樣要密碼才看得到。 */
const CACHE = 'littleessay-v1';

/* 快取鍵只用 origin＋路徑：網址後面的 ?t=… 是防快取用的，不要每個都存一份 */
const keyOf = url => { const u = new URL(url); return u.origin + u.pathname; };

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    const key = keyOf(req.url);
    try {
      const res = await fetch(req);
      if (res.status === 200) {                       // 404／轉址不存，免得把壞的留到離線時用
        const copy = res.clone();
        e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy)).catch(() => {}));
      }
      return res;
    } catch (err) {
      const c = await caches.open(CACHE);
      const hit = await c.match(key) ||
                  (req.mode === 'navigate' ? await c.match(keyOf(new URL('./', self.registration.scope))) : null);
      if (hit) return hit;
      throw err;
    }
  })());
});
