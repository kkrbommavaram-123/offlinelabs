// Offline Labs service worker. The build fills in VERSION and FILES.
// Cache-first: once a page has been saved it opens with no signal.
// Each deploy changes VERSION, so phones pick up the new files next time they are online.
// Pages and labs are saved once, not once for each language: every one of them can show all ten languages.
// So "/fr/read/" is answered with the saved "/read/", and the page reads its language from its address (shared/i18n.js, lang.js).
const VERSION = '@VERSION@';
const FILES = @FILES@;
const CACHE = 'offlinelabs-' + VERSION;
const IN_LANGUAGE = /^\/(?:@LANGS@)(\/(?:.*\/)?)$/;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('offlinelabs-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (/\.(zip|zim)$/.test(url.pathname)) return;   // big packages are saved by the reader, not kept a second time here
  e.respondWith(
    caches.open(CACHE).then(async cache => {
      const page = IN_LANGUAGE.exec(url.pathname);
      const hit = await cache.match(page ? page[1] : req, { ignoreSearch: true });
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res.ok && !res.redirected && res.type === 'basic') cache.put(req, res.clone());
        return res;
      } catch (err) {
        if (req.mode === 'navigate') return (await cache.match('/')) || Response.error();
        return Response.error();
      }
    })
  );
});
