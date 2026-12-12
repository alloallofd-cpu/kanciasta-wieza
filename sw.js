// Kanciasta wieża offline: wszystkie pliki gry leżą w pamięci telefonu.
// Gra zawsze startuje z pamięci, a gdy jest internet, po cichu pobiera nowszą wersję na następne uruchomienie.
const WERSJA = 'kanciasta-wieza-1';
const PLIKI = ['./', './index.html', './manifest.webmanifest', './ikona-180.png', './ikona-192.png', './ikona-512.png', './ikona-maskowalna-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(WERSJA).then(c => c.addAll(PLIKI)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(nazwy => Promise.all(nazwy.filter(n => n !== WERSJA).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== self.location.origin) return;
  const zSieci = fetch(r).then(o => {
    if (o && o.ok) { const kopia = o.clone(); caches.open(WERSJA).then(c => c.put(r, kopia)); }
    return o;
  }).catch(() => null);
  e.waitUntil(zSieci.then(() => undefined));
  e.respondWith((async () => {
    const c = await caches.open(WERSJA);
    const zPamieci = await c.match(r, { ignoreSearch: true }) ||
      (r.mode === 'navigate' ? (await c.match('./index.html')) || (await c.match('./')) : undefined);
    if (zPamieci) return zPamieci;
    const o = await zSieci;
    return o || new Response('Brak połączenia z internetem.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  })());
});
