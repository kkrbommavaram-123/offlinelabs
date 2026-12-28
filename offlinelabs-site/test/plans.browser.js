// The lesson plans for teachers in a real browser, in every language: each plan on the site, as a file of its own and in the ZIP fits a
// small phone, has no gaps, links to things that exist, and prints on one sheet of A4 or Letter paper.
// Run: node offlinelabs-site/build.js && node offlinelabs-site/test/plans.browser.js [folder for pictures and PDFs]      (needs Playwright with Chromium)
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
const plans = require('../src/plans/pages.json');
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
  const home = `http://localhost:${server.address().port}`, temp = fs.mkdtempSync(path.join(os.tmpdir(), 'plans-'));
  execFileSync('unzip', ['-q', path.join(site, 'download/offlinelabs-all-labs.zip'), '-d', temp]);
  const zip = path.join(temp, 'OfflineLabs');

  const browser = await chromium.launch(), errors = [], failed = [];
  const context = await browser.newContext({ viewport: { width: 360, height: 760 }, serviceWorkers: 'block' });
  context.setDefaultTimeout(5000);
  const p = await context.newPage(); p.on('pageerror', e => errors.push(e.message));
  const inEnglish = async url => { await p.goto(url); await p.selectOption('#langSelect', 'en'); await p.waitForFunction(() => document.documentElement.lang === 'en'); };
  const places = [['site', home + '/lessons/', ''], ...plans.flatMap(({ id }) => [['site', `${home}/lessons/${id}/`, id],
    ['ZIP', pathToFileURL(path.join(zip, `offlinelabs-lesson-${id}.html`)).href, id], ['file', pathToFileURL(path.join(site, `download/offlinelabs-lesson-${id}.html`)).href, id]])];
  for (const [where, url, id] of places) {
    await p.goto(url);
    for (const { code } of LANGS) {
      const what = `${id || 'list'} ${where} ${code}`;
      if (where === 'site') await (code === 'en' ? inEnglish(url) : p.goto(url.replace(home, home + address(code, '/').slice(0, -1)))); else await p.selectOption('#langSelect', code);
      assert.strictEqual(await p.evaluate(() => document.documentElement.lang), code, what + ': shown in another language');
      const text = await p.innerText('body');
      assert.ok(!/[{}@]/.test(text.replace('contact@offlinelabs.org', '').replace('contact@offlinelabs.org', '')) && !/\bl\.\w+\.\w|plans\.\w|undefined/.test(text), what + ': a gap in the text');
      for (const width of [360, 900]) {   // one column, and two
        await p.setViewportSize({ width, height: 760 });
        const wide = await p.evaluate(() => [...document.querySelectorAll('main *, .top *')].filter(e => { const b = e.getBoundingClientRect(); return b.width && (b.right > innerWidth + 1 || b.left < -1 || e.scrollWidth > e.clientWidth + 1 && /^(TD|TH|P|LI)$/.test(e.tagName)); }).map(e => e.tagName + ' ' + e.textContent.slice(0, 40)));
        assert.deepStrictEqual(wide, [], `${what}: too wide for ${width} px`);
        if (out && where === 'site') await p.screenshot({ path: path.join(out, `${id || 'list'}-${code}-${width}.png`), fullPage: true });
      }
      assert.ok((await p.title()).endsWith('Offline Labs') && !(await p.title()).startsWith('title.'), what + ': ' + await p.title());
      if (id && code === 'ar') assert.deepStrictEqual(await p.evaluate(() => {   // "×5" and "1000/t" read from left to right inside Arabic
        const wrong = [], walk = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT), at = (t, i) => { const r = document.createRange(); r.setStart(t, i); r.setEnd(t, i + 1); return r.getClientRects()[0]; };
        for (let t; (t = walk.nextNode());) for (const m of t.data.matchAll(/×\d|\d\/\w/g)) if (at(t, m.index).left > at(t, m.index + 1).left) wrong.push(m[0]);
        for (const c of document.querySelectorAll('.numbers td')) if (c.textContent.includes(' / ') && at(c.firstChild, 0).left < at(c.firstChild, c.textContent.length - 1).left) wrong.push(c.textContent);   // "series / parallel" goes from right to left, and so do its values
        return wrong;
      }), [], what + ': shown from right to left');
      if (!id || where !== 'ZIP') continue;
      const print = async letters => {
        for (const format of ['A4', 'Letter']) {
          const pdf = await p.pdf({ format, preferCSSPageSize: false, printBackground: false });
          if (sheets(pdf) !== 1) failed.push(`${what}: ${sheets(pdf)} sheets of ${format}${letters && ' with the Tamil letters of Android'}`);
          if (out) fs.writeFileSync(path.join(out, `${id}-${code}${letters}-${format}.pdf`), pdf);
        }
      };
      await print('');
      if (code === 'ta') { const letters = await android(p, what); await print('-android'); await letters.evaluate(e => e.remove()); }
    }
    for (const href of await p.$$eval('main a[href]', a => a.map(x => x.getAttribute('href')).filter(h => !h.startsWith('mailto:')))) {
      const to = href.replace('https://offlinelabs.org', '').split('#')[0];
      assert.ok(where !== 'file' || href.startsWith('https://offlinelabs.org/'), `${id} file: ${href} leaves the reader nowhere`);
      assert.ok(fs.existsSync(where === 'ZIP' ? path.join(zip, to) : path.join(site, to, to.endsWith('/') ? 'index.html' : '')), `${id} ${where}: ${href} leads nowhere`);
    }
  }
  assert.deepStrictEqual(failed, []);
  console.log('ok', places.length, 'pages in', LANGS.length, 'languages');

  // Each plan opens the practical that it names, and the way in is where the plan says
  for (const { id, practical } of plans) {
    await inEnglish(`${home}/lessons/${id}/`);
    const says = await p.innerText('.plan');
    await p.click('text=Open the practical');
    const listed = await p.locator('#selPractical').count(), names = [await p.innerText('#tabExam'), await p.innerText('#btnLock')];   // the titration lab has no list: the link fills the flask
    if (listed) { assert.strictEqual(await p.inputValue('#selPractical'), practical); names.push((await p.$eval('#selPractical', s => s.selectedOptions[0].textContent)).replace(/^(Physics|Chemistry|Biology): /, '')); }   // the "Plan an experiment" lab puts the subject in front
    else assert.match(await p.innerText('#examAnalyteVol'), { carbonate: /Na₂CO₃/ }[practical]);
    for (const name of names) assert.ok(says.includes(`“${name.trim()}”`), `${id}: the plan does not name ${name}`);
  }
  // The ways in: the home page, the first lesson and the start page of the ZIP
  for (const [url, there] of [[home + '/', '/lessons/'], [home + '/first-lesson/', '/lessons/'], [pathToFileURL(path.join(zip, 'START-HERE.html')).href, 'offlinelabs-lesson-']]) {
    await inEnglish(url); await p.click('main a:has-text("Lesson plans")');
    if (!url.startsWith('http')) await p.click('#lessons a >> nth=0');
    await p.waitForURL(to => String(to).includes(there));
    assert.ok(await p.isVisible('h1'), url);
  }
  assert.deepStrictEqual(errors, []);
  await browser.close(); server.close(); fs.rmSync(temp, { recursive: true });
  console.log('The lesson plans work in every language.');
})().catch(e => { console.error(e); process.exit(1); });
