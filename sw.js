/* Blütenraster – Service Worker
 * Netzwerk zuerst, bei fehlender Verbindung aus dem Cache.
 * So kommen Updates sofort an und die App läuft trotzdem offline. */
const CACHE = 'bluetenraster-v13';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-v5-192.png', './icon-v5-512.png', './bg-left.webp', './bg-right.webp',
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
      .catch(() => caches.match(event.request))
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow('./'));
});
