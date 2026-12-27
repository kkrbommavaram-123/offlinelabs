// The address of each language, in a real browser: every page comes ready in its language and without the file of all texts, looks
// the same when the service worker shows its one saved copy, and leads on in that language. Choosing, reloading, sharing and
// working without internet keep the language, and the work in a lab stays.
// Run: node offlinelabs-site/build.js && node offlinelabs-site/test/languages.browser.js [all]      (needs Playwright with Chromium)
//   "all" compares every page in every language. Without it, every page is compared in one language, and some pages in all of them.
const assert = require('node:assert');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { chromium } = require('playwright');
const { LANGS, address, info } = require('../../shared/i18n.js');
const site = path.join(__dirname, '../public'), strings = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/strings.json'), 'utf8'));
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const codes = LANGS.map(l => l.code), others = codes.filter(c => c !== 'en');

(async () => {
  // Answers as Cloudflare does: "/fr/read" goes to "/fr/read/", and an address that does not exist gets the nearest 404.html
  let asked = [], down = false;
  const server = http.createServer((req, res) => {
    if (down) { req.socket.destroy(); return; }
    const url = decodeURIComponent(req.url.split(/[?#]/)[0]); asked.push(url);
    let file = path.join(site, url), status = 200;
    if (file.endsWith(path.sep)) file += 'index.html'; else if (fs.existsSync(path.join(file, 'index.html'))) { res.writeHead(307, { Location: url + '/' }).end(); return; }
    if (!file.startsWith(site) || !fs.existsSync(file)) { status = 404; file = path.join(site, /^\/[a-z]{2}\//.test(url) ? url.slice(1, 3) : '', '404.html'); }
    res.writeHead(status, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' }).end(fs.readFileSync(file));
  });
  await new Promise(done => server.listen(0, done));
  const home = `http://localhost:${server.address().port}`, browser = await chromium.launch(), errors = [];
  const open = async (options = {}) => {
    const context = await browser.newContext({ viewport: { width: 360, height: 740 }, serviceWorkers: 'block', ...options }); context.setDefaultTimeout(8000);
    const p = await context.newPage(); p.on('pageerror', e => errors.push(p.url() + ': ' + e.message)); return p;
  };
  const where = p => p.evaluate(() => location.pathname);
  const all = [...fs.readFileSync(path.join(site, 'sitemap.xml'), 'utf8').matchAll(/<loc>https:\/\/offlinelabs\.org([^<]*)/g)].map(m => m[1]);
  const english = all.filter(u => !/^\/(?!en)[a-z]{2}\//.test(u) || !others.includes(u.slice(1, 3)));
  assert.strictEqual(all.length, english.length * codes.length);
  const isLab = u => !fs.readFileSync(path.join(site, u, 'index.html'), 'utf8').includes('src="/page.js"');
  const pages = english.filter(u => !isLab(u)), labs = english.filter(isLab);
  assert.ok(pages.length > 70 && labs.length > 50);

  // 1. What a search engine and a message app read: language, title, description, and the same page in every language
  for (const u of english) for (const code of codes) {
    const html = fs.readFileSync(path.join(site, address(code, u), 'index.html'), 'utf8'), what = address(code, u);
    assert.ok(html.includes(`<html lang="${code}" dir="${info(code).dir}"`) || new RegExp(`<html lang="${code}" dir="${info(code).dir}" data-path="${u}"`).test(html), what);
    const one = (r, name) => { const m = [...html.matchAll(r)]; assert.strictEqual(m.length, 1, what + ': ' + name); return m[0][1]; };
    const title = one(/<title>([^<]*)<\/title>/g, 'title'), desc = one(/<meta name="description" content="([^"]*)"/g, 'description');
    assert.ok(title.length > 5 && desc.length > 20, what); assert.ok(!/undefined|[{}\u2066\u2069]/.test(title + desc), what + ': ' + title + desc);
    if (code !== 'en') assert.notStrictEqual(desc, /<meta name="description" content="([^"]*)"/.exec(fs.readFileSync(path.join(site, u, 'index.html'), 'utf8'))[1], what + ': the description is in English');
    assert.strictEqual(one(/<link rel="canonical" href="https:\/\/offlinelabs\.org([^"]*)"/g, 'canonical'), what);
    assert.deepStrictEqual([...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="https:\/\/offlinelabs\.org([^"]*)"/g)].map(m => [m[1], m[2]]), [...codes.map(c => [c, address(c, u)]), ['x-default', u]], what);
    assert.ok(html.indexOf('og:image') < 6000, what + ': the preview stands too far down');
    assert.ok(all.includes(what), what + ' is not in the sitemap');
  }
  console.log('ok titles and links of', all.length, 'addresses');

  // 2. A page as it comes from the site is what the saved copy for all languages shows. Links stay in the language.
  const p = await open(), q = await open();
  const see = page => page.evaluate(() => ({ lang: document.documentElement.lang, dir: document.documentElement.dir, title: document.title, words: !!window.SITE_STRINGS,
    foot: [...document.querySelectorAll('.langs [aria-current]')].map(e => e.lang), text: [...document.querySelectorAll('[data-i18n]')].map(e => e.getAttribute('data-i18n') + '=' + e.textContent), label: [...document.querySelectorAll('[aria-label]')].map(e => e.getAttribute('aria-label')),
    links: [...document.querySelectorAll('a')].map(e => e.getAttribute('href')), menu: document.getElementById('langSelect').value, wide: document.documentElement.scrollWidth > innerWidth }));
  // The service worker's answer: the English page under the address of another language
  await q.route('**/*', (route, req) => { const u = new URL(req.url()), m = /^\/([a-z]{2})(\/.*)$/.exec(u.pathname); return m && others.includes(m[1]) ? route.fetch({ url: home + m[2] }).then(r => route.fulfill({ response: r })) : route.continue(); });
  const full = process.argv[2] === 'all', some = ['/', '/read/', '/read/heart/', '/tracks/cbse/', '/topics/', '/young/', '/about/', '/first-lesson/'];
  let n = 0;
  for (const [i, u] of pages.entries()) for (const code of full || some.includes(u) ? codes : [codes[i % codes.length]]) {
    const at = address(code, u);
    await p.evaluate(() => { try { localStorage.clear(); } catch (e) { /* the empty first page */ } }); asked = [];   // a reader who comes for the first time
    await p.goto(home + at); const a = await see(p);
    assert.ok(!asked.includes('/words.js') && !a.words, at + ' loads all texts');
    assert.deepStrictEqual([a.lang, a.dir, a.menu, a.foot, a.wide], [code, info(code).dir, code, [code], false], at);
    const inner = a.links.filter(h => h && h[0] === '/' && !h.startsWith('/download/'));
    assert.ok(inner.length > 15 && inner.every(h => fs.existsSync(path.join(site, h.split(/[#?]/)[0], 'index.html'))), at + ' has a link that leads nowhere');
    assert.strictEqual(inner.filter(h => (others.includes(h.slice(1, 3)) && h[3] === '/' ? h.slice(1, 3) : 'en') !== code).length, codes.length - 1, at + ': only the foot leads to other languages');
    if (code !== 'en') { await q.goto(home + at); const b = await see(q); assert.ok(b.words, at + ' in the saved copy has no texts'); b.words = false; assert.deepStrictEqual(b, a, at + ': the saved copy looks different'); }
    n++;
  }
  console.log('ok', n, 'pages, and their saved copies');

  // 3. Choosing a language, and coming back to an address without one
  await p.goto(home + '/fr/read/heart/#x'); await p.selectOption('#langSelect', 'hi'); await p.waitForURL('**/hi/read/heart/#x');
  await p.waitForFunction(() => document.documentElement.lang === 'hi'); await p.goto(home + '/topics/');
  assert.deepStrictEqual([await where(p), await p.innerText('h1')], ['/hi/topics/', strings.hi['topics.title']], 'the saved choice');
  await p.click('nav a >> nth=1'); await p.waitForURL('**/hi/young/');
  await p.selectOption('#langSelect', 'en'); await p.waitForURL(home + '/young/'); await p.reload();
  assert.deepStrictEqual([await where(p), await p.innerText('h1')], ['/young/', strings.en['young.title']], 'English again');
  await p.goto(home + '/sw/'); await p.click('.langs a[lang=en]'); await p.waitForURL(home + '/'); assert.strictEqual(await p.innerText('h1'), strings.en['hero.title']);
  // The links at the top of the topics page lead to every heading
  await p.goto(home + '/topics/'); assert.strictEqual(await p.locator('main nav a').count(), await p.locator('.group h2').count());
  for (const id of await p.$$eval('main nav a', all => all.map(a => a.getAttribute('href').slice(1)))) {
    await p.click(`main nav a[href="#${id}"]`);
    assert.ok(await p.evaluate(i => { const top = document.querySelector(`#${i} h2`).getBoundingClientRect().top; return top >= 20 && top < 100; }, id), 'the link to ' + id);
    assert.strictEqual(await p.innerText(`main nav a[href="#${id}"]`), await p.innerText(`#${id} h2`));
  }
  // One link in another language does not undo a choice, and the menu tells the truth after "Back"
  await p.goto(home + '/fr/topics/'); assert.strictEqual(await p.innerText('h1'), strings.fr['topics.title']); await p.goto(home + '/topics/'); assert.strictEqual(await where(p), '/topics/', 'English was chosen');
  await p.goto(home + '/fr/topics/'); await p.selectOption('#langSelect', 'hi'); await p.waitForURL('**/hi/topics/'); await p.goBack(); await p.waitForURL('**/fr/topics/');
  await p.waitForFunction(() => document.getElementById('langSelect').value === 'fr');
  await p.goto(home + '/hi/about/'); const [tab] = await Promise.all([p.context().waitForEvent('page'), p.click('.langs a[lang=en]', { button: 'middle' })]);
  await tab.waitForLoadState(); assert.deepStrictEqual([await where(tab), await tab.innerText('h1')], ['/about/', strings.en['about.title']], 'English in a new tab'); await tab.close();
  await p.goto(home + '/nothing/here'); assert.strictEqual(await p.innerText('h1'), strings.en['404.title']);
  await p.goto(home + '/ta/nothing'); assert.strictEqual(await p.innerText('h1'), strings.ta['404.title']);
  await p.evaluate(() => localStorage.clear()); await p.goto(home + '/ta/nothing'); await p.goto(home + '/nothing'); assert.strictEqual(await p.innerText('h1'), strings.ta['404.title'], 'a first reader keeps the language of the first link'); await p.click('main .btn'); await p.waitForURL('**/ta/');
  await p.goto(home + '/bn/read'); assert.strictEqual(await where(p), '/bn/read/');
  console.log('ok choosing a language');

  // 4. A lab: its address follows the language, and a practical survives that and a reload
  await p.goto(home + '/pt/pendulum/#practical-mass');
  assert.deepStrictEqual(await p.evaluate(() => [document.documentElement.lang, document.getElementById('langSelect').value, document.getElementById('selPractical').value, location.hash]), ['pt', 'pt', 'mass', '#practical-mass']);
  await p.locator('#st0 input[type=radio]').nth(2).check(); await p.waitForTimeout(1200);
  await p.selectOption('#langSelect', 'ar'); assert.strictEqual(await where(p), '/ar/pendulum/'); await p.waitForTimeout(1200); await p.reload(); await p.waitForTimeout(300);
  assert.deepStrictEqual([await where(p), await p.getAttribute('html', 'dir'), await p.locator('#st0 input[type=radio]').nth(2).isChecked()], ['/ar/pendulum/', 'rtl', true], 'the practical after a reload');
  await p.goto(home + '/quadrats/'); assert.strictEqual(await where(p), '/ar/quadrats/'); await p.selectOption('#langSelect', 'en'); assert.strictEqual(await where(p), '/quadrats/');
  await p.goto(home + '/es/garden/'); await p.click('a.brand-icon'); await p.waitForURL('**/es/');
  await p.goto(home + '/te/teachers/'); assert.strictEqual(await p.inputValue('#langSelect'), 'te'); assert.strictEqual(await p.getAttribute('a[href$="/first-lesson/"]', 'href'), '/te/first-lesson/'); assert.ok((await p.textContent('#message')).includes('https://offlinelabs.org/te/'), 'the message with a test code');
  await p.goto(home + '/fr/motion/'); await p.selectOption('#langSelect', 'hi'); await p.click('a.brand-icon'); await p.waitForURL('**/hi/'); assert.strictEqual(await p.innerText('h1'), strings.hi['hero.title'], 'the way home after another choice');
  const r = await open(); await r.goto(pathToDownload('offlinelabs-pendulum.html')); await r.selectOption('#langSelect', 'fr'); assert.ok(r.url().endsWith('.html'), 'a file keeps its address');
  console.log('ok labs');

  // 5. Without internet: "Save all labs" on the French home page, and everything is there, in every language (see also offline.browser.js)
  const s = await open({ serviceWorkers: 'allow' }); await s.goto(home + '/fr/'); await s.click('#saveAll [data-start]:not([hidden])', { timeout: 30000 }); await s.waitForSelector('#saveAll[data-now="done"]', { timeout: 90000 });
  down = true;
  for (const [u, code] of [['/fr/', 'fr'], ['/fr/read/heart/', 'fr'], ['/ar/tracks/cbse/', 'ar'], ['/sw/young/', 'sw'], ['/topics/', 'fr'], ['/hi/pendulum/', 'hi'], ['/bn/teachers/', 'bn'], ['/fr/not-there/', 'fr']]) {
    await s.goto(home + u); await s.waitForTimeout(150);
    assert.deepStrictEqual([await s.getAttribute('html', 'lang'), await s.inputValue('#langSelect')], [code, code], 'without internet: ' + u);
  }
  await s.goto(home + '/fr/read/heart/'); assert.strictEqual(await s.innerText('h1'), strings.fr['topic.heart']); await s.click('nav a >> nth=2'); await s.waitForURL('**/fr/topics/'); assert.strictEqual(await s.innerText('h1'), strings.fr['topics.title']);
  await s.selectOption('#langSelect', 'te'); await s.waitForURL('**/te/topics/'); assert.strictEqual(await s.innerText('h1'), strings.te['topics.title']);
  await s.selectOption('#langSelect', 'en'); await s.waitForURL(home + '/topics/'); assert.strictEqual(await s.innerText('h1'), strings.en['topics.title']);
  console.log('ok without internet');

  assert.deepStrictEqual(errors, []);
  await browser.close(); server.close(); server.closeAllConnections();
  console.log('Every language has its addresses.');
  function pathToDownload(f) { return require('url').pathToFileURL(path.join(site, 'download', f)).href; }
})().catch(e => { console.error(e); process.exit(1); });
