/* Blütenraster – Service Worker
 * Netzwerk zuerst, bei fehlender Verbindung aus dem Cache.
 * So kommen Updates sofort an und die App läuft trotzdem offline. */
const CACHE = 'bluetenraster-v25';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-v5-192.png', './icon-v5-512.png', './bg-left.webp', './bg-right.webp', './bg-photo-dark.webp', './bg-photo-light.webp',
  ...["alien.webp", "aurora.webp", "banana.webp", "bear.webp", "blueberry.webp", "brain.webp", "cbd.webp", "cheese.webp", "cookie.webp", "cupcake.webp", "diesel.webp", "donut.webp", "frost.webp", "gorilla.webp", "gummy.webp", "honey.webp", "icecream.webp", "kush.webp", "lavender.webp", "lemonskunk.webp", "mango.webp", "mimosa.webp", "mint.webp", "orange.webp", "pine.webp", "pineapple.webp", "purple.webp", "rocket.webp", "skunk.webp", "strawberry.webp", "watermelon.webp", "widow.webp"].map((k) => `./icons/${k}`)];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(event.request, copy));
        return res;
      })
      .catch(() => caches.match(event.request, { ignoreSearch:event.request.mode === 'navigate' }))
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow('./'));
});

/* Erinnerungen im Hintergrund (Periodic Background Sync, nur installierte App – Android bestimmt den Zeitpunkt) */
const DB_NAME = 'growkalender';
const localDay = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
function idb() { return new Promise((res, rej) => { const q = indexedDB.open(DB_NAME); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); }
async function checkReminders() {
  const db = await idb();
  try {
    if (!db.objectStoreNames.contains('entries') || !db.objectStoreNames.contains('meta')) return;
    const get = (store, key) => new Promise((r) => { const q = db.transaction(store).objectStore(store)[key ? 'get' : 'getAll'](key); q.onsuccess = () => r(q.result); q.onerror = () => r(null); });
    const settings = await get('meta', 'settings');
    if (!settings?.remindPush || settings.features?.reminders === false) return;
    const t = localDay(), list = ((await get('entries')) || []).filter((e) => e.type === 'remind' && !e.data?.done && e.date <= t && e.data?.notified !== t);
    for (const e of list) {
      e.data = { ...e.data, notified:t };
      await new Promise((r) => { const tx = db.transaction('entries', 'readwrite'); tx.objectStore('entries').put(e); tx.oncomplete = r; tx.onerror = r; });
      await self.registration.showNotification(`Erinnerung: ${e.data.text || 'Erinnerung'}`, { body:e.date < t ? 'Überfällig' : 'Heute fällig', icon:'icon-v5-192.png', tag:'remind-' + e.id });
    }
  } finally { db.close(); }
}
self.addEventListener('periodicsync', (event) => { if (event.tag === 'bluetenraster-reminders') event.waitUntil(checkReminders()); });
