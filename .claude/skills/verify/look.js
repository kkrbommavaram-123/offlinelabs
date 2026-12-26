// Takes phone-sized pictures of a lab, step by step, or of a page of the site, so that they can be looked at. It also says
// what a picture shows badly: script errors, gaps in the text, and things that are wider than the screen.
// Run: node offlinelabs-site/build.js && node .claude/skills/verify/look.js <lab id or /page/> [languages] [folder]      (needs Playwright with Chromium)
//   node .claude/skills/verify/look.js quadrat            every practical of the lab, in English and Arabic
//   node .claude/skills/verify/look.js /read/density/ en,sw
// Exam-level labs open with a finished practical (shared/test/done.js), so that every step and the feedback can be seen.
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '../../..'), site = path.join(root, 'offlinelabs-site'), pub = path.join(site, 'public');
const { labs, young } = JSON.parse(fs.readFileSync(path.join(site, 'src/catalog.json'), 'utf8'));
const { address } = require(path.join(root, 'shared/i18n.js'));
const DONE = require(path.join(root, 'shared/test/done.js'));
const [what, langs = 'en,ar', out = fs.mkdtempSync(path.join(os.tmpdir(), 'look-'))] = process.argv.slice(2);
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };

(async () => {
  if (!what || !(labs[what] || what.startsWith('/'))) throw new Error('Name a page such as /read/density/ or a lab: ' + Object.keys(labs).join(', '));
  if (!fs.existsSync(pub)) throw new Error('Build the site first: node offlinelabs-site/build.js');
  fs.mkdirSync(out, { recursive: true });
  const server = http.createServer((req, res) => {
    let file = path.join(pub, decodeURIComponent(req.url.split(/[?#]/)[0])); if (file.endsWith(path.sep)) file += 'index.html';
    if (!file.startsWith(pub) || !fs.existsSync(file)) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' }).end(fs.readFileSync(file));
  });
  await new Promise(done => server.listen(0, done));
  const home = `http://localhost:${server.address().port}`, browser = await chromium.launch(), bad = []; let count = 0;

  const open = async url => {
    const context = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1.5, serviceWorkers: 'block' }); context.setDefaultTimeout(5000);
    const p = await context.newPage(); p.on('pageerror', e => bad.push(`${url}: ${e.message}`)); await p.goto(home + url); return p;
  };
  const look = async (p, name) => {
    await p.waitForTimeout(250);
    const seen = await p.evaluate(() => {
      const gap = document.body.innerText.match(/.*(undefined|NaN(?!O₂)|\{\w+\}).*/);
      const wide = [...document.querySelectorAll('body *')].filter(e => { const b = e.getBoundingClientRect(); return b.width && b.height && (b.right > innerWidth + 1 || b.left < -1) && !e.closest('svg, .toast') && !(() => { for (let q = e.parentElement; q; q = q.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(q).overflowX) && q !== document.body && q !== document.documentElement) return true; })(); });
      return { gap: gap && gap[0].slice(0, 90), wide: wide.slice(0, 3).map(e => `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''} "${e.textContent.trim().slice(0, 40)}"`) };
    });
    if (seen.gap) bad.push(`${name}: a gap in the text: ${seen.gap}`);
    if (seen.wide.length) bad.push(`${name}: wider than the screen: ${seen.wide.join(', ')}`);
    await p.screenshot({ path: path.join(out, name + '.png'), fullPage: true }); count++;
  };
  const each = async (p, f) => { for (const code of langs.split(',')) { await p.selectOption('#langSelect', code); await f(code); } };

  if (!labs[what]) {
    for (const code of langs.split(',')) {   // each language has its own address
      const p = await open(address(code, what)); await p.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; }));
      await look(p, `page${what.replace(/\W+/g, '-')}${code}`); await p.context().close();
    }
  } else if (DONE[what]) {
    const { list, fill, last = 4 } = DONE[what]();
    for (const id of list) {   // begin the practical by hand, finish it on paper, and open it again as a saved one (as sheet.browser.js does)
      const p = await open(labs[what].url + '#practical-' + id);
      await p.locator('#st0 input[type=radio]').first().check();
      for (const e of await p.locator('#st0 input[type=number]').all()) if (await e.isVisible()) await e.fill('2');
      await p.click('#btnLock'); await p.waitForTimeout(1100);
      const saved = await p.evaluate(() => JSON.parse(history.state)), exam = saved.work.exam;
      fill(exam); exam.answers = Object.assign(exam.answers || {}, exam.result === true ? {} : exam.result); exam.step = exam.maxStep = last;
      await p.evaluate(([k, v]) => { localStorage.setItem(k, v); Storage.prototype.setItem = history.replaceState = () => {}; }, ['offlinelabs.' + what, JSON.stringify(Object.assign(saved, { begun: true, mode: 'exam', at: Date.now() + 1e6, fields: {} }))]);
      const q = await p.context().newPage(); q.on('pageerror', e => bad.push(`${id}: ${e.message}`)); await p.close(); await q.goto(home + labs[what].url);
      const steps = q.locator('#stepper .step');
      await each(q, async code => { for (let i = 0; i < await steps.count(); i++) if (await steps.nth(i).isVisible() && await steps.nth(i).isEnabled()) { await steps.nth(i).click(); await look(q, `${what}-${id}-${code}-${i + 1}`); } });
      await q.context().close();
    }
  } else {   // a bench for young children: the first screen of each activity
    for (const [name, at] of young.find(y => y.lab === what).activities) { const p = await open(labs[what].url + at); await each(p, code => look(p, `${what}-${name}-${code}`)); await p.context().close(); }
  }
  await browser.close(); server.close();
  console.log(`${count} pictures in ${out}`);
  console.log(bad.length ? 'Look at these first:\n- ' + [...new Set(bad)].join('\n- ') : 'No script errors, no gaps in the text, nothing wider than the screen.');
})().catch(e => { console.error(e.message); process.exit(1); });
