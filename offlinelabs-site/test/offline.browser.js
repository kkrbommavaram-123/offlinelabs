// Saving for use without internet, in a real browser with the real service worker: "Saved" appears only when the lab opens without
// internet, an update renews what a phone has and nothing else, an address that is not saved says so, "Save all labs" goes on after
// a lost connection, and a phone that saved everything before December 2026 keeps it.
// Run: node offlinelabs-site/build.js && node offlinelabs-site/test/offline.browser.js [folder for pictures]      (needs Playwright with Chromium)
// OFFLINE_BROWSER=firefox or webkit uses another browser, OFFLINE_CHROME=/path/to/chrome an older one.
const assert = require('node:assert');
const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const path = require('path');
const zlib = require('zlib');
const playwright = require('playwright');
const { LANGS, address } = require('../../shared/i18n.js');
const site = path.join(__dirname, '../public'), pictures = process.argv[2], S = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/strings.json'), 'utf8'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const CSP = /Content-Security-Policy: (.*)/.exec(fs.readFileSync(path.join(site, '_headers'), 'utf8'))[1];   // only the site's own scripts and requests, as on the real site
const LIST = JSON.parse(fs.readFileSync(path.join(site, 'files.json'), 'utf8')), every = Object.keys(LIST.files), kind = process.env.OFFLINE_BROWSER || 'chromium';
const finger = data => crypto.createHash('sha256').update(data).digest('hex').slice(0, 12), sleep = ms => new Promise(done => setTimeout(done, ms));

// The service worker until December 2026: it saved the whole site with every version, and answered with the home page for anything else
const EARLIER = `const CACHE = 'offlinelabs-0123456789ab', FILES = ${JSON.stringify(every)};
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('offlinelabs-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { const url = new URL(e.request.url); if (e.request.method !== 'GET' || url.origin !== location.origin) return; e.respondWith(caches.open(CACHE).then(async cache => {
  const m = /^\\/(?:${LANGS.slice(1).map(l => l.code).join('|')})(\\/(?:.*\\/)?)$/.exec(url.pathname), hit = await cache.match(m ? m[1] : e.request, { ignoreSearch: true }); if (hit) return hit;
  try { const res = await fetch(e.request); if (res.ok && !res.redirected && res.type === 'basic') cache.put(e.request, res.clone()); return res; } catch (err) { return (e.request.mode === 'navigate' && await cache.match('/')) || Response.error(); } })); });`;

// Answers as Cloudflare does. net.down: no connection. net.rate: bytes in a second. net.cut: { address: bytes after which the connection breaks }
// net.changed: { address: text } is a newer version of a file. net.earlier: the site as it was before December 2026.
function serve() {
  const net = { down: false, rate: 0, cut: {}, changed: {}, earlier: false, asked: [], sent: 0 }, small = {}, waiting = [];
  setInterval(() => { let left = net.rate / 20; while (left > 0 && waiting.length) { const w = waiting.shift(), part = w.data.slice(w.at, w.at + 4096); if (w.res.destroyed) continue; w.res.write(part); w.at += part.length; net.sent += part.length; left -= part.length; if (w.at < w.data.length) waiting.push(w); else w.res.end(); } }, 50).unref();
  const read = url => {
    if (net.earlier && url === '/sw.js') return Buffer.from(EARLIER);
    if (url === '/files.json') { const list = JSON.parse(JSON.stringify(LIST)); for (const u in net.changed) if (list.files[u]) list.files[u][0] = finger(net.changed[u]); return Buffer.from(JSON.stringify(list)); }
    if (net.changed[url] != null) return Buffer.from(net.changed[url]);
    let file = path.join(site, url); if (url.endsWith('/')) file += 'index.html';
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return null;
    const data = fs.readFileSync(file);
    return net.earlier && file.endsWith('.html') ? Buffer.from(data.toString().replace(/<script src="\/offline\.js"[^>]*><\/script>/, "<script>navigator.serviceWorker.register('/sw.js')</script>")) : data;
  };
  net.server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split(/[?#]/)[0]);
    if (net.down) { req.socket.destroy(); return; }
    net.asked.push(url);
    let data = read(url), status = 200;
    if (!data && read(url + '/')) { res.writeHead(307, { Location: url + '/' }).end(); return; }
    if (!data) { status = 404; data = fs.readFileSync(path.join(site, '404.html')); }
    const type = TYPES[path.extname(url)] || TYPES['.html'], mark = finger(data), etag = `"${mark}"`, head = { 'Content-Type': type, 'Cache-Control': url === '/sw.js' ? 'no-cache' : 'public, max-age=0, must-revalidate', ETag: etag, 'Content-Security-Policy': CSP };
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, head).end(); return; }
    if (/text|json/.test(type)) { data = small[mark] = small[mark] || zlib.gzipSync(data); head['Content-Encoding'] = 'gzip'; }
    if (net.cut[url] != null) { res.writeHead(status, { ...head, 'Content-Length': data.length }); net.sent += net.cut[url]; res.write(data.slice(0, net.cut[url]), () => setTimeout(() => req.socket.destroy(), 50)); return; }
    res.writeHead(status, head); if (net.rate) waiting.push({ res, data, at: 0 }); else { net.sent += data.length; res.end(data); }
  });
  return new Promise(done => net.server.listen(0, () => { net.home = `http://localhost:${net.server.address().port}`; done(net); }));
}

(async () => {
  const browser = await playwright[kind].launch(process.env.OFFLINE_CHROME ? { executablePath: process.env.OFFLINE_CHROME } : {}), errors = [], open = [];
  // Each part has a phone of its own: its own address, store and connection
  const phone = async (options = {}) => {
    const net = await serve(), context = await browser.newContext({ viewport: { width: 360, height: 740 }, ...options }); context.setDefaultTimeout(20000);
    const p = await context.newPage(); context.on('page', q => q.on('pageerror', e => errors.push(q.url() + ': ' + e.message))); p.on('pageerror', e => errors.push(p.url() + ': ' + e.message)); open.push(net);
    net.missed = []; context.on('requestfailed', r => { const u = new URL(r.url()).pathname; if (net.down && !/abort|cancel/i.test(r.failure().errorText) && !/^\/(files\.json$|sw\.js$|icons\/)/.test(u)) net.missed.push(u + ' ' + r.failure().errorText); });   // Firefox asks for the picture in its tab past the service worker
    return { net, p, context, go: u => p.goto(net.home + u, { waitUntil: 'load' }) };
  };
  const until = async (p, f, arg, ms = 90000) => { const end = Date.now() + ms; while (!await p.evaluate(f, arg)) { if (Date.now() > end) throw new Error('never came: ' + f); await sleep(100); } };   // waitForFunction does not wait for a promise
  const now = p => p.evaluate(() => { const e = document.getElementById('offlineSaved'); return e && { is: e.getAttribute('data-now'), text: e.textContent.replace(/[\u200E\u200F\u202A-\u202C\u2066\u2069]|^✓ /g, ''), seen: !e.hidden }; });
  const says = (p, what, ms = 30000) => p.waitForFunction(w => { const e = document.getElementById('offlineSaved'); return e && e.getAttribute('data-now') === w && !e.hidden; }, what, { timeout: ms, polling: 50 });
  const box = (p, what, ms = 90000) => p.waitForFunction(w => { const e = document.getElementById('saveAll'); return e && e.getAttribute('data-now') === w; }, what, { timeout: ms, polling: 50 });
  const saved = p => p.evaluate(async () => { const out = {}; for (const r of await (await caches.open('offlinelabs-saved')).keys()) { const u = new URL(r.url); if (u.search) (out[u.pathname] = out[u.pathname] || []).push(u.searchParams.get('h')); } return out; });
  const isLab = p => p.evaluate(() => ({ lab: !!document.querySelector('.topbar'), home: !!document.querySelector('.hero'), not: !!document.getElementById('again') && !!document.getElementById('list'), h1: (document.querySelector('h1') || {}).textContent, lang: document.documentElement.lang, title: document.title }));
  const picture = async (p, name) => { if (pictures) { fs.mkdirSync(pictures, { recursive: true }); await p.screenshot({ path: path.join(pictures, name + '.png') }); } };

  // 1. One lab on a slow line. "Saved" names it, comes soon, and is true: without internet the lab opens, in every language and as people type its address.
  {
    const { net, p, go } = await phone(); net.rate = 60000;   // about 0.5 Mbit in a second
    const start = Date.now(); await go('/pendulum/'); await says(p, 'saving'); await picture(p, 'saving'); await says(p, 'saved');
    const took = (Date.now() - start) / 1000, m = await now(p); await picture(p, 'saved');
    assert.strictEqual(m.text, S.en['save.saved'].replace('{lab}', S.en['lab.pendulum']));
    assert.ok(net.sent < 700000, `one lab took ${net.sent} bytes`); assert.ok(took < 20, `${took} s`);
    await p.selectOption('#langSelect', 'ar'); assert.strictEqual((await now(p)).text, S.ar['save.saved'].replace('{lab}', S.ar['lab.pendulum']), 'the message follows the language');
    net.down = true;
    for (const u of ['/pendulum/', '/pendulum', '/hi/pendulum/', '/fr/pendulum', '/pendulum/#practical-mass', '/pendulum/?from=whatsapp']) { await go(u); const at = await isLab(p); assert.ok(at.lab && !at.not, u); }
    assert.deepStrictEqual(net.missed, [], 'something that the lab needs is not saved');
    assert.strictEqual((await isLab(p)).lang, 'ar'); await sleep(1500); assert.ok(!((await now(p)) || {}).seen, 'no message without internet for a lab that is saved');
    // 3. What is not saved says so, by name, and leads to what is saved
    for (const { code } of LANGS) {
      await go(address(code, '/titration/')); await p.waitForFunction(() => !document.getElementById('list').hidden);
      const at = await isLab(p), plain = s => s.replace(/[\u200E\u200F\u202A-\u202C\u2066\u2069]/g, '');
      if (code !== 'en') assert.strictEqual(at.lang, code);
      const L = S[at.lang]; assert.ok(at.not && !at.home, code); assert.strictEqual(plain(at.h1), L['off.lab'].replace('{lab}', L['lab.titration']));
      assert.deepStrictEqual(await p.$$eval('#labs a', a => a.map(e => [e.getAttribute('href'), e.textContent])), [[address(at.lang, '/pendulum/'), L['lab.pendulum']]]);
      assert.ok(!await p.evaluate(() => /[{}]|undefined/.test(document.body.innerText) || document.documentElement.scrollWidth > innerWidth), code); await picture(p, 'not-saved-' + code);
    }
    await p.click('#labs a'); await p.waitForSelector('.topbar');
    await go('/'); await p.waitForFunction(() => !document.getElementById('list').hidden); assert.strictEqual((await isLab(p)).h1, S.ar['off.list'], 'the home button of a lab leads to the saved labs'); assert.strictEqual(await p.$$eval('#labs a', a => a.length), 1); await picture(p, 'home-without-internet');
    for (const u of ['/read/heart/', '/no-such-page']) { await go(u); assert.strictEqual((await isLab(p)).h1, S.ar['off.page'], u); }
    await go('/titration/'); net.down = false; net.rate = 0; await p.click('#again'); await p.waitForSelector('.topbar'); await says(p, 'saved');   // "Try again"
    console.log(`ok one lab on a slow line: ${took.toFixed(0)} s, ${Math.round(net.sent / 1000)} kB with the second lab; what is not saved says so`);
  }

  // 2. No "Saved" without a saved lab: the connection breaks inside the file, then comes back
  {
    const { net, p, go } = await phone(); await go('/404-first'); await p.waitForFunction(() => navigator.serviceWorker.controller);
    net.cut['/optics/'] = 60000; const page = fs.readFileSync(path.join(site, 'hi/optics/index.html')); assert.ok(page.length > 200000);
    await go('/hi/optics/'); await says(p, 'lost'); await picture(p, 'lost'); assert.strictEqual((await now(p)).text, S.hi['save.lost'].replace('{lab}', S.hi['lab.optics']));
    assert.ok(!(await saved(p))['/optics/']); net.cut = {}; await says(p, 'saved', 40000);
    // A damaged copy is not "Saved": it is loaded once more
    const spoil = () => p.evaluate(async () => { const c = await caches.open('offlinelabs-saved'), r = (await c.keys()).find(k => k.url.includes('/optics/')); await c.put(r, new Response('<html data-path="/optics/">half', { headers: { 'content-type': 'text/html' } })); });
    await go('/pendulum/'); await says(p, 'saved'); await spoil(); net.cut['/optics/'] = 10;
    await go('/'); await p.evaluate(() => { const f = document.createElement('iframe'); f.src = '/optics/'; document.body.appendChild(f); });   // the damaged page holds no script: the next visit of a whole page finds it
    net.cut = {}; const at = await p.evaluate(async () => { const reg = await navigator.serviceWorker.ready, ask = files => new Promise(done => { const c = new MessageChannel(); c.port1.onmessage = e => done(e.data.ok); reg.active.postMessage({ saved: files }, [c.port2]); }); return [await ask(['/pendulum/']), await ask(['/optics/']), await ask(['/pendulum/', '/titration/'])]; });
    assert.deepStrictEqual(at, [true, false, false]);
    // A page of the network that asks for a password is not the lab
    net.changed['/sound/'] = '<html><body>Please sign in to this Wi-Fi</body></html>'; await go('/es/sound/'); await says(p, 'lost'); assert.ok(!(await saved(p))['/sound/']); net.changed = {};
    console.log('ok no "Saved" without a saved lab');
  }

  // 4. An update of the site: only what this phone has and what has changed is loaded, and the old copy stays until the new one is there
  {
    const { net, p, go } = await phone();
    for (const u of ['/pendulum/', '/optics/', '/kitchen/']) { await go(u); await says(p, 'saved'); }
    await go('/pendulum/'); await says(p, 'saved'); await sleep(5000); assert.ok(!(await now(p)).seen, 'a lab that was saved before says so for a moment only');
    const first = await saved(p), newer = u => fs.readFileSync(path.join(site, u, 'index.html'), 'utf8').replace('</body>', '<!-- newer --></body>');
    for (const u of ['/pendulum/', '/optics/', '/sound/']) net.changed[u] = newer(u);
    await p.evaluate(async () => { await (await caches.open('offlinelabs-saved')).put('/-checked', new Response('0')); });   // a day later
    net.cut['/optics/'] = 5000; net.asked = [];
    await go('/pendulum/'); await says(p, 'saved'); await until(p, async h => !(await (await caches.open('offlinelabs-saved')).match('/pendulum/?h=' + h)), first['/pendulum/'][0]);
    await sleep(800); let s = await saved(p); assert.deepStrictEqual(s['/pendulum/'], [finger(net.changed['/pendulum/'])]); assert.deepStrictEqual(s['/optics/'], first['/optics/'], 'the old copy stays');
    net.down = true; await go('/optics/'); assert.ok((await isLab(p)).lab, 'the old copy opens'); net.down = false; net.cut = {};
    await go('/kitchen/'); await until(p, async h => await (await caches.open('offlinelabs-saved')).match('/optics/?h=' + h), finger(net.changed['/optics/']));
    s = await saved(p); assert.deepStrictEqual(s['/optics/'].length, 1); assert.deepStrictEqual(s['/kitchen/'], first['/kitchen/']); assert.ok(!s['/sound/']);
    assert.ok(!net.asked.some(u => u === '/sound/' || u === '/kitchen/' || u.startsWith('/read/')), 'nothing else was loaded: ' + net.asked);
    net.down = true; for (const u of ['/pendulum/', '/optics/', '/kitchen/']) { await go(u); assert.ok((await isLab(p)).lab, u); }
    console.log('ok an update');
  }

  // 5. All labs: progress, a lost connection, another page, and on from there
  let whole = null;
  {
    const { net, p, go, context } = await phone(); await go('/'); await box(p, 'none');
    const line = () => p.$eval('#saveAll', e => e.innerText.trim().replace(/\u00a0/g, ' ')); assert.ok((await line()).includes(`${Math.ceil(LIST.size / 1e6)} MB`) && (await line()).includes(`${Math.ceil(LIST.space / 1e6)} MB`) && !/[{}]/.test(await line()), await line());
    await p.$eval('#saveAll', e => e.scrollIntoView({ block: 'center' })); await picture(p, 'all-1');
    net.rate = 5e6; await p.click('#saveAll [data-start]:not([hidden])'); await box(p, 'going'); await p.waitForFunction(() => document.querySelector('#saveAll progress').value > 6e6); await picture(p, 'all-2');
    net.down = true; await box(p, 'lost'); await picture(p, 'all-3'); const part = Object.keys(await saved(p)).length; assert.ok(part > 20 && part < every.length, String(part));
    await go('/read/'); assert.ok(!(await isLab(p)).home); await go('/'); await box(p, 'lost'); assert.ok(/[1-9]\d* /.test(await line()));
    net.down = false; net.rate = 0; net.asked = []; await go('/kitchen/');   // it goes on from any page
    await until(p, async n => (await (await caches.open('offlinelabs-saved')).keys()).filter(r => r.url.includes('?h=')).length >= n, every.length);
    const twice = net.asked.filter(u => u !== '/files.json' && u !== '/sw.js').length; assert.ok(twice <= every.length - part + 8, `${twice} files loaded for ${every.length - part} that were missing`);
    net.missed = []; await go('/'); await box(p, 'done'); await p.$eval('#saveAll', e => e.scrollIntoView({ block: 'center' })); await picture(p, 'all-4'); assert.ok(!/[{}]/.test(await line()));
    net.down = true; const labs = every.filter(u => u.endsWith('/'));
    for (let i = 0; i < labs.length; i += 9) { await p.goto(net.home + labs[i], { waitUntil: 'domcontentloaded' }); assert.ok(!(await isLab(p)).not, labs[i]); }
    await go('/te/read/heart/'); assert.strictEqual((await isLab(p)).h1, S.te['topic.heart']); assert.deepStrictEqual(net.missed, []);
    assert.deepStrictEqual((await p.evaluate(async files => { const reg = await navigator.serviceWorker.ready; return new Promise(done => { const c = new MessageChannel(); c.port1.onmessage = e => done(e.data); reg.active.postMessage({ saved: files }, [c.port2]); }); }, every)), { ok: true });
    const held = await p.evaluate(async () => { let sum = 0; const c = await caches.open('offlinelabs-saved'); for (const r of await c.keys()) if (r.url.includes('?h=')) sum += (await (await c.match(r)).arrayBuffer()).byteLength; return sum; });
    assert.strictEqual(held, LIST.space, 'the space that the box names');
    net.down = false; whole = Object.keys(await saved(p)).length;
    const q = await context.newPage(); await q.goto(net.home + '/'); await box(q, 'done'); await q.close();
    console.log(`ok all labs: ${whole} files, ${part} of them before the connection was lost`);
  }
  {
    const { net, p, go } = await phone(); net.rate = 3e6; await go('/fr/'); await box(p, 'none'); await p.click('#saveAll [data-start]:not([hidden])'); await p.waitForFunction(() => document.querySelector('#saveAll progress').value > 3e6);
    await p.click('#saveAll [data-save~="going"].btn'); await box(p, 'none'); const count = async () => Object.keys(await saved(p)).filter(u => !u.startsWith('/img/')).length, n = await count(); await sleep(1500); await go('/fr/'); await box(p, 'none'); await sleep(1000); assert.ok(await count() <= n + 3 && n > 10);   // the pictures of the home page are saved as they are shown
    if (kind === 'chromium' && !process.env.OFFLINE_CHROME) {   // a full phone
      const cdp = await p.context().newCDPSession(p); await cdp.send('Storage.overrideQuotaForOrigin', { origin: net.home, quotaSize: 9e6 }); net.rate = 0;
      await p.click('#saveAll [data-start]:not([hidden])'); await box(p, 'full'); const s = await saved(p), other = every.filter(u => LIST.files[u][1] > 1.6e5 && u.endsWith('/') && !s[u])[0]; await go('/fr' + other); await says(p, 'full'); assert.ok(!(await saved(p))[other]); await picture(p, 'full'); await go('/fr/'); await box(p, 'full'); await p.$eval('#saveAll', e => e.scrollIntoView({ block: 'center' })); await picture(p, 'all-full');
      await cdp.send('Storage.overrideQuotaForOrigin', { origin: net.home }); await p.click('#saveAll [data-save="full"].btn'); await box(p, 'done');
    }
    console.log('ok stop, and a full phone');
  }

  // 6. A phone that saved everything before December 2026
  {
    const { net, p, go } = await phone(); net.earlier = true; await go('/fr/'); await p.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 90000 });
    net.earlier = false; net.changed['/optics/'] = fs.readFileSync(path.join(site, 'optics/index.html'), 'utf8').replace('</body>', '<!-- newer --></body>'); net.asked = [];
    await go('/fr/'); await p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); });
    await until(p, async () => { const r = await navigator.serviceWorker.getRegistration(); return new Promise(done => { const c = new MessageChannel(); c.port1.onmessage = e => done(true); setTimeout(done, 1000, false); r.active.postMessage({ saved: [] }, [c.port2]); }); });   // the new worker answers
    await sleep(500); net.down = true;   // the new worker is there, and nothing has moved yet
    for (const u of ['/optics/', '/fr/read/heart/', '/ar/lessons/', '/te/teachers/', '/pendulum']) { await go(u); const at = await isLab(p); assert.ok(!at.not && !(at.home), u + ' opens from the earlier store'); }
    net.down = false; net.asked = []; net.sent = 0; await go('/optics/');
    await until(p, async n => (await caches.keys()).every(k => !/^offlinelabs-[0-9a-f]{12}$/.test(k)) && (await (await caches.open('offlinelabs-saved')).keys()).filter(r => r.url.includes('?h=')).length >= n, every.length);
    await until(p, async () => await (await caches.open('offlinelabs-saved')).match('/-checked'));
    const s = await saved(p); assert.deepStrictEqual(every.filter(u => !s[u]), []); assert.deepStrictEqual(s['/optics/'], [finger(net.changed['/optics/'])]); assert.ok(Object.values(s).every(h => h.length === 1));
    await go('/'); await box(p, 'done'); net.down = true; for (const u of ['/sw/sound/', '/hi/read/heart/', '/optics/']) { await go(u); const at = await isLab(p); assert.ok(!at.not && !at.home, u); }
    console.log(`ok a phone from before: everything stays, ${(net.sent / 1e6).toFixed(1)} MB loaded for the new pages`);
  }

  // Safari calls a request that found no internet, or that the next page ended, an error of the page
  assert.deepStrictEqual(errors.filter(e => !/access control checks|Context is stopped|Response served by service worker|Cannot load/.test(e)), []);
  await browser.close(); open.forEach(n => { n.server.close(); n.server.closeAllConnections(); });
  console.log('Saving works.'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
