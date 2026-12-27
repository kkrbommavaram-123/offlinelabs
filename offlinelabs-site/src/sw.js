// Offline Labs service worker. The build puts src/keep.js in front of this file and fills in VERSION, SHELL and LANGS.
// It only answers for the pages: a saved page opens at once, also with no signal. Saving is done by src/offline.js, on the page.
// So a new version of the site never throws away what a student has saved.
// Pages and labs are saved once, not once for each language: every one of them can show all ten languages.
// So "/fr/read/" is answered with the saved "/read/", and the page reads its language from its address (shared/i18n.js, lang.js).
const VERSION = '@VERSION@';
const SHELL = @SHELL@;   // the script that saves, and the page for what is not saved
const CACHE = 'offlinelabs-shell-' + VERSION;
const IN_LANGUAGE = /^\/(?:@LANGS@)(\/(?:.*\/)?)$/;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(f => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('offlinelabs-shell-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const shell = async path => (await caches.open(CACHE)).match(path);
const none = () => null;   // a store that cannot be read must not keep the site from opening with internet

// The page asks whether these files would open without internet. The answer comes from the same store as the pages do.
self.addEventListener('message', e => {
  if (!e.data || !e.data.saved || !e.ports[0]) return;
  e.waitUntil((async () => {
    let ok = true;
    try {
      for (const path of e.data.saved) if (!await OfflineKeep.sound(path)) { ok = false; break; }
      for (const path of SHELL) if (!await shell(path)) ok = false;
    } catch (err) { ok = false; }
    e.ports[0].postMessage({ ok });
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (/^\/(download\/|files\.json$|sw\.js$)/.test(url.pathname) || req.headers.get('x-save')) return;   // from the network, never from here
  e.respondWith(answer(req, url));
});

async function answer(req, url) {
  const opens = req.mode === 'navigate';
  let path = url.pathname;
  if (opens && !path.endsWith('/') && !/\.\w+$/.test(path)) path += '/';   // "offlinelabs.org/pendulum", as people type it
  const named = path, other = IN_LANGUAGE.exec(path);
  if (other) path = other[1];
  if (SHELL.includes(path)) { const hit = await shell(path).catch(none); if (hit) return hit; }
  const again = () => Response.redirect(named + url.search, 302);
  const saved = await OfflineKeep.find(path).catch(none);
  if (saved) return opens && named !== url.pathname ? again() : saved;
  // A copy from before December 2026 does not know how to renew itself, so the network comes first, if it answers soon
  const old = await OfflineKeep.findEarlier(path).catch(none);
  try {
    const res = await (old ? Promise.race([fetch(req), new Promise((_, no) => setTimeout(no, 4000))]) : fetch(req));
    if (old && res.status >= 500) return old;
    if (/^\/img\//.test(path) && res.ok) { const copy = res.clone(); copy.arrayBuffer().then(data => OfflineKeep.keep(path, data, copy.headers)).catch(() => {}); }
    return res;
  } catch (err) {
    if (old) return opens && named !== url.pathname ? again() : old;
    const page = opens && await shell('/not-saved/').catch(none);
    return page ? new Response(page.body, { status: 503, headers: page.headers }) : Response.error();
  }
}
