// The reading section in a real browser, in every language: each page on the site, as a file of its own and in the ZIP fits a
// small phone, has no gaps, links to things that exist, and prints on one sheet of A4 or Letter paper. "Read aloud" reads what can be seen.
// Run: node offlinelabs-site/build.js && node offlinelabs-site/test/reading.browser.js [folder for pictures]      (needs Playwright with Chromium)
const assert = require('node:assert');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const { LANGS, address } = require('../../shared/i18n.js');
const { android, brokenWords, tooWide } = require('./tamil.js');
const pages = require('../reading.js').list;   // those for young children, too
const site = path.join(__dirname, '../public'), out = process.argv[2];
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' };
const sheets = pdf => (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;

(async () => {
  const server = http.createServer((req, res) => {
    let file = path.join(site, decodeURIComponent(req.url.split(/[?#]/)[0]));
    if (file.endsWith(path.sep)) file += 'index.html';
    if (!file.startsWith(site) || !fs.existsSync(file)) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' }).end(fs.readFileSync(file));
  });
  await new Promise(done => server.listen(0, done));
  const home = `http://localhost:${server.address().port}`, temp = fs.mkdtempSync(path.join(os.tmpdir(), 'reading-'));
  execFileSync('unzip', ['-q', path.join(site, 'download/offlinelabs-all-labs.zip'), '-d', temp]);
  const zip = path.join(temp, 'OfflineLabs');

  const browser = await chromium.launch(), errors = [];
  const context = await browser.newContext({ viewport: { width: 360, height: 760 }, serviceWorkers: 'block' });
  context.setDefaultTimeout(5000);
  // A phone with a voice for every language except Swahili. It keeps what it is given to read.
  await context.addInitScript(() => {
    window.heard = [];
    const voices = ['en-US', 'hi-IN', 'te-IN', 'ta-IN', 'bn-IN', 'ar-SA', 'es-ES', 'fr-FR', 'pt-BR'].map(lang => ({ lang, localService: true, name: lang }));
    window.SpeechSynthesisUtterance = function (text) { this.text = text; };
    Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => voices, addEventListener() {}, cancel() {}, speak(u) { window.heard.push([u.lang, u.text]); setTimeout(() => u.onend && u.onend(), 0); } } });
  });
  const p = await context.newPage(); p.on('pageerror', e => errors.push(e.message));
  const inEnglish = async url => { await p.goto(url); await p.selectOption('#langSelect', 'en'); await p.waitForFunction(() => document.documentElement.lang === 'en'); };
  const places = [['site', home + '/read/', ''], ...pages.flatMap(({ id }) => [['site', `${home}/read/${id}/`, id],
    ['ZIP', pathToFileURL(path.join(zip, `offlinelabs-read-${id}.html`)).href, id], ['file', pathToFileURL(path.join(site, `download/offlinelabs-read-${id}.html`)).href, id]])];
  for (const [where, url, id] of places) {
    await p.goto(url);
    for (const { code } of LANGS) {
      const what = `${id || 'list'} ${where} ${code}`;
      if (where === 'site') await p.goto(url.replace(home, home + address(code, '/').slice(0, -1))); else await p.selectOption('#langSelect', code);
      await p.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; }));
      const text = await p.innerText('body');
      assert.ok(!/[{}]|\br\.\w|read\.\w|undefined/.test(text), what + ': a gap in the text');
      const wide = await p.evaluate(() => [...document.querySelectorAll('main *, .top *')].filter(e => { const b = e.getBoundingClientRect(); return b.width && (b.right > innerWidth + 1 || b.left < -1); }).map(e => e.tagName + ' ' + e.textContent.slice(0, 40)));
      assert.deepStrictEqual(wide, [], what + ': too wide for a small phone');
      assert.ok((await p.title()).endsWith('Offline Labs') && !(await p.title()).startsWith('title.'), what + ': ' + await p.title());
      if (!id) continue;
      if (code === 'ar' && where === 'site') assert.deepStrictEqual(await p.evaluate(() => {   // formulas read from left to right inside Arabic
        const wrong = [], walk = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT);
        for (let t; (t = walk.nextNode());) for (const m of t.data.matchAll(/\u2066([^\u2069]*)\u2069/g)) {
          let last = null;
          [...m[1]].forEach((c, i) => {
            const r = document.createRange(); r.setStart(t, m.index + 1 + i); r.setEnd(t, m.index + 2 + i);
            const b = c.trim() && r.getClientRects()[0];
            if (b && last && Math.abs(b.top - last.top) < 8 && b.left < last.left - 1) wrong.push(m[1]);
            if (b) last = b;
          });
        }
        return wrong;
      }), [], what + ': shown from right to left');
      if (out && where === 'site') await p.screenshot({ path: path.join(out, `${id}-${code}.png`), fullPage: true });
      if (where !== 'ZIP') continue;
      await p.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = false; }));
      const oneSheet = async letters => {
        for (const format of ['A4', 'Letter']) {
          const n = sheets(await p.pdf({ format, preferCSSPageSize: false, printBackground: false }));
          assert.strictEqual(n, 1, `${what}: ${n} sheets of ${format}${letters}`);
        }
      };
      await oneSheet('');
      if (code !== 'ta') continue;
      const letters = await android(p, what);
      await oneSheet(' with the Tamil letters of Android');
      await letters.evaluate(e => e.remove());
    }
    for (const href of await p.$$eval('main a[href]', a => a.map(x => x.getAttribute('href')))) {
      const to = href.replace('https://offlinelabs.org', '').split('#')[0];
      assert.ok(where !== 'file' || href.startsWith('https://offlinelabs.org/'), `${id} file: ${href} leaves the reader nowhere`);
      assert.ok(fs.existsSync(where === 'ZIP' ? path.join(zip, to) : path.join(site, to, to.endsWith('/') ? 'index.html' : '')), `${id} ${where}: ${href} leads nowhere`);
    }
  }
  console.log('ok', places.length, 'pages in', LANGS.length, 'languages');

  // Tamil on Android phones: no word of a title or a heading is broken in the middle, and nothing is wider than the screen, on any page of the site
  const under = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? under(path.join(dir, e.name)) : e.name === 'index.html' ? [dir.slice(site.length).split(path.sep).join('/') + '/'] : []));
  const tamil = under(path.join(site, 'ta')), broken = [];
  assert.ok(tamil.length > pages.length && tamil.includes('/ta/') && tamil.includes('/ta/lessons/strip/'));
  for (const page of tamil) {
    await p.goto(home + page); await android(p, page);
    for (const width of [320, 360, 390, 412, 440, 480, 640, 740, 860, 915, 1024]) {   // the wider ones: a phone held sideways, a small tablet
      await p.setViewportSize({ width, height: 760 });
      for (const word of [...await brokenWords(p), ...await tooWide(p)]) broken.push(`${page} at ${width} px: ${word}`);
    }
  }
  await p.setViewportSize({ width: 360, height: 760 });
  assert.deepStrictEqual(broken, []);
  console.log('ok titles, headings and tables in Tamil,', tamil.length, 'pages');

  // Each page opens the lab and the puzzle that it names
  for (const { id, lab, puzzle } of pages) {
    await inEnglish(`${home}/read/${id}/`);
    for (const button of ['.try .btn.main', ...(puzzle ? ['.try .btn:not(.main)'] : [])]) {
      const href = await p.getAttribute(button, 'href');
      await p.goto(home + href);
      const place = href.split('#')[1] || '';
      if (place.startsWith('discover-')) assert.ok(await p.isVisible('#panelDiscover'), href + ': no puzzle');
      if (href.startsWith('/titration/#practical-')) assert.ok((await p.innerText('body')).includes({ oxalic: 'H₂C₂O₄ + NaOH', carbonate: 'Na₂CO₃ + HCl' }[place.slice(10)]), href);   // no menu there
      else if (place.startsWith('practical-')) assert.strictEqual(await p.inputValue('#selPractical'), place.slice(10), href);
      if (!puzzle) assert.strictEqual(await p.evaluate(name => window[name].state.free, lab), place.replace('try-', ''), href);   // a bench for young children opens the activity of the page
      await p.goto(`${home}/read/${id}/`);
    }
  }
  console.log('ok links to labs and puzzles');

  // From the list of activities for young children to the page of one, and on to the next page for children
  await inEnglish(home + '/young/');
  assert.deepStrictEqual((await p.$$eval('main a[href*="/read/"]', a => a.map(x => x.getAttribute('href')))).sort(), pages.filter(r => !r.puzzle).map(r => `/read/${r.id}/`).sort());
  await p.click('main a[href="/read/earthlean/"]'); await p.waitForURL('**/read/earthlean/'); assert.strictEqual(await p.innerText('h1'), 'Tilt the Earth');   // its address is not the name of the activity
  await p.click('.after .next'); await p.waitForURL('**/read/moon/'); await p.click('.after .next'); await p.waitForURL('**/read/eclipse/'); await p.click('.after .next'); await p.waitForURL('**/read/seesaw/');   // the last one leads back to the first one for children
  await p.click('.after a:not(.next)'); await p.waitForURL('**/read/'); await p.click('main .head a[href="#young"], .head a[href="#young"]');
  assert.ok(await p.evaluate(() => document.getElementById('young').getBoundingClientRect().top < innerHeight));
  console.log('ok from page to page for young children');

  // Read aloud: the closed answers stay secret, "Stop" stops, and a language without a voice has no button
  await p.goto(home + '/te/read/light/');
  await p.click('[data-aloud]'); await p.waitForFunction(() => window.heard.length > 5 && !document.querySelector('.now'));
  const heard = await p.evaluate(() => window.heard), te = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/read/light.json'), 'utf8')).te;
  assert.ok(heard.every(([lang]) => lang === 'te-IN'));
  const said = heard.map(h => h[1]);
  for (const key of ['short', 'k1t', 'p3', 't1', 'fact', 'q1', 'q3', 'try', 'safe']) assert.ok(said.includes(te[key]), 'not read: ' + key);
  for (const key of ['a1', 'a2', 'a3', 'd1']) assert.ok(!said.includes(te[key]), 'read although it is closed: ' + key);
  await p.goto(home + '/sw/read/light/'); assert.ok(!await p.isVisible('[data-aloud]'));
  await inEnglish(home + '/read/light/'); assert.ok(await p.isVisible('[data-aloud]') && !await p.isVisible('[data-hush]'));

  // The ways in: home page, topics, and the start page of the ZIP
  for (const [url, name] of [[home + '/', 'Read'], [home + '/topics/', 'Read'], [pathToFileURL(path.join(zip, 'START-HERE.html')).href, 'Read']]) {
    await inEnglish(url); await p.locator('main a, nav a').filter({ hasText: new RegExp(`^${name}`) }).first().click();
    await p.waitForURL(to => String(to).split('#')[0] !== url);   // the click only starts the way there
    assert.ok(await p.isVisible('h1'), url);
  }
  assert.deepStrictEqual(errors, []);
  await browser.close(); server.close(); fs.rmSync(temp, { recursive: true });
  console.log('The reading section works in every language.');
})().catch(e => { console.error(e); process.exit(1); });
