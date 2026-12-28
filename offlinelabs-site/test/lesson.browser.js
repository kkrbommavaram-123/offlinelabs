// The first lesson for teachers, on the site and in the ZIP, in every language: it fits a small phone, prints on one sheet
// of A4 and of Letter paper, and its messages copy cleanly. Then the lesson is followed in the lab, button by button.
// Run: node offlinelabs-site/build.js && node offlinelabs-site/test/lesson.browser.js [folder for pictures and PDFs]      (needs Playwright with Chromium)
const assert = require('node:assert');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const { LANGS, address } = require('../../shared/i18n.js');
const { android } = require('./tamil.js');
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
  const home = `http://localhost:${server.address().port}`, temp = fs.mkdtempSync(path.join(os.tmpdir(), 'lesson-'));
  execFileSync('unzip', ['-q', path.join(site, 'download/offlinelabs-all-labs.zip'), '-d', temp]);
  const zip = path.join(temp, 'OfflineLabs');

  const browser = await chromium.launch(), errors = [];
  const context = await browser.newContext({ viewport: { width: 360, height: 760 }, deviceScaleFactor: 2, serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'] });
  context.setDefaultTimeout(5000);
  const p = await context.newPage(); p.on('pageerror', e => errors.push(e.message));
  for (const [where, url] of [['site', home + '/first-lesson/'], ['ZIP', pathToFileURL(path.join(zip, 'FIRST-LESSON.html')).href]]) {
    await p.goto(url);
    for (const { code } of LANGS) {
      const what = `${where} ${code}`;
      if (where === 'site') await p.goto(home + address(code, '/first-lesson/')); else await p.selectOption('#langSelect', code);
      const text = await p.innerText('main');
      assert.ok(!/[{}]|first\.\w|undefined/.test(text), what + ': a gap in the text');
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), what + ': too wide for a small phone');
      if (out && where === 'site') await p.screenshot({ path: path.join(out, `lesson-${code}.png`), fullPage: true });
      for (const [id, link] of [['toTeacher', `https://offlinelabs.org${address(code, '/first-lesson/')}`], ['toClass', `https://offlinelabs.org${address(code, '/pendulum/')}#practical-mass`]]) {
        await p.click(`[data-copy=${id}]`); await p.waitForSelector('#copied span:not([hidden])');
        const copied = await p.evaluate(() => navigator.clipboard.readText());
        assert.ok(copied.split(/\s/).includes(link), `${what}: the link in ${id}: ${copied}`);
        assert.ok(!/[\u2066\u2069]/.test(copied), what + ': invisible marks in the message');
      }
      const print = async letters => {
        for (const format of ['A4', 'Letter']) {
          const pdf = await p.pdf({ format, preferCSSPageSize: false, printBackground: false });
          assert.strictEqual(sheets(pdf), 1, `${what}: does not fit on one ${format} sheet${letters && ' with the Tamil letters of Android'}`);
          if (out && where === 'site') fs.writeFileSync(path.join(out, `lesson-${code}${letters}-${format}.pdf`), pdf);
        }
      };
      await print('');
      if (code === 'ta') { const letters = await android(p, what); await print('-android'); await letters.evaluate(e => e.remove()); }
    }
    for (const href of await p.$$eval('main a[href]', a => a.map(x => x.getAttribute('href')).filter(h => !h.startsWith('mailto:')))) {
      const file = where === 'ZIP' ? path.join(zip, href.split('#')[0]) : path.join(site, href.split('#')[0], href.split('#')[0].endsWith('/') ? 'index.html' : '');
      assert.ok(fs.existsSync(file), `${where}: ${href} leads nowhere`);
    }
    console.log('ok', where);
  }

  // The lesson itself, on a phone: every button that the page names is there when the page says so.
  const inEnglish = async url => { await p.goto(url); await p.selectOption('#langSelect', 'en'); await p.waitForFunction(() => document.documentElement.lang === 'en'); };
  await inEnglish(home + '/first-lesson/');
  const says = name => p.innerText('.lesson').then(text => assert.ok(text.includes(`“${name}”`), 'the page does not name ' + name));
  for (const name of ['Practical Mode', 'Lock predictions', 'Read it for me', 'Start', 'Discover', 'Heavy or light?', 'I have a test code', 'Save the results file', 'Copy as a message', 'Add results files']) await says(name);
  await p.click('text=Open the practical');
  assert.strictEqual(await p.inputValue('#selPractical'), 'mass');
  assert.ok(await p.isVisible('text=I have a test code'));
  await p.locator('#st0 input[type=radio]').nth(2).check(); await p.click('text=Lock predictions');
  await p.click('text=Read it for me'); await p.click('#btnCheck');
  assert.strictEqual(await p.getAttribute('body', 'data-step'), '2', 'the set-up is not accepted');
  assert.strictEqual(await p.locator('.bob-btn').count(), 5, 'the page speaks of five bobs');
  await p.goto(home + '/pendulum/'); await p.click('#tabDiscover'); await p.click('.puzzle >> nth=1');   // the page calls it puzzle 2
  assert.ok(await p.isVisible('h2:has-text("Heavy or light?")'));

  // The ways in: the home page, the test page and the start page of the ZIP.
  for (const url of [home + '/', home + '/teachers/', pathToFileURL(path.join(zip, 'START-HERE.html')).href]) {
    await inEnglish(url); await p.click('text=New here? A ready first lesson');
    assert.strictEqual(await p.innerText('h1'), 'Your first lesson', url);
  }
  assert.deepStrictEqual(errors, []);
  await browser.close(); server.close(); fs.rmSync(temp, { recursive: true });
  console.log('The first lesson works in every language.');
})().catch(e => { console.error(e); process.exit(1); });
