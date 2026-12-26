// Opens a finished practical in every lab that prints a lab sheet, in every language, and checks the viva questions and
// that the sheet prints on one page of A4 and of Letter paper, with and without the answers.
// Run: node offlinelabs-site/build.js && node shared/test/sheet.browser.js [lab] [folder for pictures]      (needs Playwright with Chromium)
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const root = path.join(__dirname, '../..'), site = path.join(root, 'offlinelabs-site');
const labs = JSON.parse(fs.readFileSync(path.join(site, 'src/catalog.json'), 'utf8')).labs;
const { LANGS } = require('../i18n.js');
const DONE = require('./done.js');
const { codeOf } = require('../build.js');
const NEAR = ['heat', 'fluids', 'rates', 'electro', 'plants', 'quadrat', 'redox'];   // their finished practicals have a line that fits the readings

const pages = pdf => (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;

(async () => {
  const browser = await chromium.launch(), only = process.argv[2] === 'all' ? null : process.argv[2], shots = process.argv[3];
  let count = 0;
  const lab = async id => {
    const file = path.join(site, 'public', labs[id].file), prints = codeOf(fs.readFileSync(file, 'utf8')).includes('OfflineSheet.start(');
    if (!prints) return;
    assert.ok(DONE[id], `${id} prints a lab sheet: add a finished practical for it to shared/test/done.js`);
    const { list, fill, last = 4 } = DONE[id](), url = pathToFileURL(file).href;
    for (const name of list) {
      const context = await browser.newContext({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 2 }), errors = [];
      context.setDefaultTimeout(5000);
      // Begin the practical by hand, finish it on paper, and open it again as a saved one.
      let p = await context.newPage();
      await p.goto(url + '#practical-' + name);
      await p.locator('#st0 input[type=radio]').first().check();
      for (const e of await p.locator('#st0 input[type=number]').all()) if (await e.isVisible()) await e.fill('2');
      await p.click('#btnLock'); await p.waitForTimeout(1100);
      const saved = await p.evaluate(() => JSON.parse(history.state)), exam = saved.work.exam;
      fill(exam); exam.answers = Object.assign(exam.answers || {}, exam.result === true ? {} : exam.result); exam.step = exam.maxStep = last;
      // The page saves itself while it closes. It must not write over the finished one.
      await p.evaluate(([k, v]) => { localStorage.setItem(k, v); Storage.prototype.setItem = history.replaceState = () => {}; }, ['offlinelabs.' + id, JSON.stringify(Object.assign(saved, { begun: true, mode: 'exam', at: Date.now() + 1e6, fields: {} }))]);
      await p.close(); p = await context.newPage(); p.on('pageerror', e => errors.push(e.message)); await p.goto(url);
      assert.strictEqual(await p.getAttribute('body', 'data-step'), String(last), `${id} ${name}: the finished practical did not open (${errors})`);

      for (const { code, dir } of LANGS.filter(l => !process.env.ONLY || process.env.ONLY.includes(l.code))) {
        const at = `${id} ${name} ${code}`;
        await p.selectOption('#langSelect', code);
        assert.strictEqual(await p.locator('#viva details').count(), 5, at + ': five viva questions');
        assert.ok(!(await p.locator('#viva').innerText()).includes('viva.'), at + ': a viva question has no text');
        await p.click('#btnSheet');
        await p.waitForFunction(() => [...document.images].every(i => i.complete)); await p.waitForTimeout(30);
        const text = await p.locator('.lab-sheet').innerText();
        // NaNO₂ is sodium nitrite, not a missing number
        assert.ok(!/undefined|NaN(?!O₂)|null|app\.|care\.|viva\./.test(text), at + ': ' + (text.match(/.*(undefined|NaN(?!O₂)|null|app\.|care\.|viva\.).*/) || [])[0]);
        assert.strictEqual(await p.evaluate(() => getComputedStyle(document.querySelector('.lab-sheet')).direction), dir, at);
        const wide = await p.evaluate(() => { const s = document.querySelector('.lab-sheet'); return s.scrollWidth - s.clientWidth; });
        assert.ok(wide <= 1, `${at}: ${wide}px too wide`);
        for (const [answers, ...formats] of [[false, 'A4'], [true, 'A4', 'Letter']]) {
          if (answers) { await p.check('.sheet-bar input'); await p.waitForTimeout(60); }
          for (const format of formats) {
            const pdf = await p.pdf({ format, preferCSSPageSize: false, margin: { top: '10mm', bottom: '10mm', left: '10mm', right: '10mm' } });
            const size = await p.evaluate(() => document.querySelector('.lab-sheet').style.fontSize);
            assert.strictEqual(pages(pdf), 1, `${at}: ${format}${answers ? ' with answers' : ''} takes ${pages(pdf)} pages at ${size}`);
            if (shots && format === 'A4') fs.writeFileSync(path.join(shots, `${id}-${name}-${code}${answers ? '-answers' : ''}.pdf`), pdf);
            if (format === 'A4') process.stdout.write(process.env.SIZES ? `${at} ${answers} ${size}\n` : '');
          }
        }
        await p.click('.sheet-bar .btn >> nth=1');
        assert.strictEqual(await p.locator('#sheet').count(), 0, at + ': the sheet did not close');
        count++;
      }
      // Good work and "check your arithmetic" never stand in one box.
      if (NEAR.includes(id) && name !== 'cool') {   // the finished cooling practical has made-up readings
        const box = async change => {
          const other = JSON.parse(JSON.stringify(saved)); change(other.work.exam);
          await p.evaluate(([k, v]) => { localStorage.setItem(k, v); Storage.prototype.setItem = history.replaceState = () => {}; }, ['offlinelabs.' + id, JSON.stringify(other)]);
          await p.close(); p = await context.newPage(); await p.goto(url); await p.selectOption('#langSelect', 'en');
          return p.locator('#examFeedback').evaluate(e => ({ good: e.classList.contains('pass'), slip: e.textContent.includes('check your arithmetic') }));
        };
        // The right answer, worked out from the readings, beside a line that is a little off but close enough: no word about the arithmetic.
        const right = await box(e => {
          if (id !== 'redox') { e.line = e.line.map(q => ({ x: q.x, y: q.y * 1.045 })); return; }
          const E = require('../../redox-lab/src/practicals.js'), mean = E.mean(e.rows);   // one line, at a volume: the answer comes from the mean of the two trials that agree
          e.line = mean + 0.15; e.result = Object.fromEntries(E.PRACTICALS[name].answers(e.h, e.mass).map(a => [a.id, Number(a.from(mean).toFixed(a.digits))]));
        });
        assert.ok(!right.slip, `${id} ${name}: a right answer, and "check your arithmetic"`);
        if (id === 'redox') {   // 0.8% is inside the limit for good work, so it is no slip either
          const E = require('../../redox-lab/src/practicals.js');
          const near = await box(e => { e.result = Object.fromEntries(E.PRACTICALS[name].answers(e.h, e.mass).map(a => [a.id, a.from(E.mean(e.rows)) * 1.008])); });
          assert.ok(!near.slip, `${id} ${name}: an answer inside the limit, and "check your arithmetic"`);
        }
        // An answer 4.5% beside the line and the readings: the arithmetic is named, and it is not good work, even inside the limit.
        for (const k of [1.045, 0.955]) {
          const wrong = await box(e => { for (const a in e.result) e.result[a] *= k; });
          assert.ok(!(wrong.good && wrong.slip), `${id} ${name}: a slip in the arithmetic is good work`);
        }
      }
      assert.deepStrictEqual(errors, [], `${id} ${name}`);
      await context.close();
    }
    console.log('ok', id, list.join(', '));
  };
  const queue = Object.keys(labs).filter(id => labs[id].ready && (!only || only === id));
  await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await lab(queue.shift()); }));   // four labs at a time
  await browser.close();
  assert.ok(count, 'no lab was tested');
  console.log(count + ' lab sheets, each on one page');
})().catch(e => { console.error(e); process.exit(1); });
