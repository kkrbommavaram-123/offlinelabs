// While a student lays the line on a graph, the graph must stay where it is. The words above it change with every move, and a box that grows by a line
// pushes the graph away from the finger. Moves the rings of every practical that has them all over the graph, in every language and at five widths: three phones, a phone on its side and a small computer.
// When a practical fails here, give its #lineInfo more room: --more, explained in shared/lab.css.
// Run: node offlinelabs-site/build.js && node shared/test/drag.browser.js [lab,lab] [width,width]      (needs Playwright with Chromium)
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const root = path.join(__dirname, '../..'), site = path.join(root, 'offlinelabs-site');
const labs = JSON.parse(fs.readFileSync(path.join(site, 'src/catalog.json'), 'utf8')).labs;
const { LANGS } = require('../i18n.js');
const DONE = require('./done.js');
const only = process.argv[2] && process.argv[2].split(','), WIDTHS = (process.argv[3] || '320,360,412,500,1024').split(',').map(Number);

// In the page: 90 moves of 1 to 6 steps with the arrow keys, and now and then to the other ring. Gives the places where the graph stood and how many texts came by.
function wander() {
  const graph = document.querySelector('#plotCanvas'), info = document.querySelector('#lineInfo'), places = {}, texts = new Set();
  let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  const note = () => { places[Math.round(graph.getBoundingClientRect().top - document.body.getBoundingClientRect().top)] = info.textContent; texts.add(info.textContent); };
  note();
  for (let i = 0; i < 90; i++) {
    const key = rnd() < 0.1 ? 'Enter' : ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'][Math.floor(rnd() * 4)], times = key === 'Enter' ? 1 : 1 + Math.floor(rnd() * 6);
    for (let n = 0; n < times; n++) graph.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey: rnd() < 0.7, bubbles: true, cancelable: true }));
    note();
  }
  return { places, texts: texts.size };
}

(async () => {
  const browser = await chromium.launch(), found = [];
  let count = 0;
  async function drag(id, name) {
    const url = pathToFileURL(path.join(site, 'public', labs[id].file)).href, { fill, last = 4 } = DONE[id](), context = await browser.newContext({ viewport: { width: 360, height: 800 } });
    context.setDefaultTimeout(10000);
    // Begin the practical by hand, write the readings into the saved work, and open it again at the graph
    let p = await context.newPage(); await p.goto(url + '#practical-' + name);
    await p.locator('#st0 input[type=radio]').first().check();
    for (const e of await p.locator('#st0 input[type=number]').all()) if (await e.isVisible()) await e.fill('2');
    await p.click('#btnLock'); await p.waitForTimeout(1100);
    const saved = await p.evaluate(() => JSON.parse(history.state)), exam = saved.work.exam;
    fill(exam); exam.result = null; exam.maxStep = last; exam.step = last - 1;
    await p.evaluate(([k, v]) => { localStorage.setItem(k, v); Storage.prototype.setItem = history.replaceState = () => {}; }, ['offlinelabs.' + id, JSON.stringify(Object.assign(saved, { begun: true, mode: 'exam', at: Date.now() + 1e6, fields: {} }))]);
    await p.close(); p = await context.newPage(); await p.goto(url);
    assert.strictEqual(await p.getAttribute('body', 'data-step'), String(last - 1), `${id} ${name}: the graph did not open`);
    if (await p.locator('#plotCanvas').isVisible() && await p.locator('#lineInfo').isVisible()) {
      let texts = 0;
      for (const width of WIDTHS) {
        await p.setViewportSize({ width, height: 800 });
        for (const { code } of LANGS) {
          await p.selectOption('#langSelect', code); await p.evaluate(() => document.fonts.ready.then(() => 0));
          const r = await p.evaluate(wander), tops = Object.keys(r.places); texts += r.texts; count++;
          if (tops.length > 1) found.push(`${id} ${name} ${code} at ${width}px: the graph stood at ${tops.join(', ')}: ${r.places[tops[tops.length - 1]]}`);
        }
      }
      assert.ok(texts > 5 * WIDTHS.length * LANGS.length, `${id} ${name}: the rings did not move`);
    } else process.stdout.write(`${id} ${name}: no line to lay\n`);
    await context.close();
  }
  const todo = Object.keys(DONE).filter(id => labs[id] && (!only || only.includes(id)) && fs.readFileSync(path.join(site, 'public', labs[id].file), 'utf8').includes('id="lineInfo"')).flatMap(id => DONE[id]().list.map(name => [id, name]));
  await Promise.all([0, 1, 2, 3].map(async () => { while (todo.length) await drag(...todo.shift()); }));
  await browser.close();
  assert.deepStrictEqual(found, []);
  console.log(`${count} graphs stayed in their place while the line was laid`);
})().catch(e => { console.error(e.message); process.exit(1); });
