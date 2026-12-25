// Finishes every practical through the page itself, as a careful student does: predict, set up, do each test, write it down, answer.
// At the end the lab must say that everything is right. The other browser tests write one row, or fill the notebook for the student.
// It covers the labs that share this notebook: choices as buttons, "btnGo", one reading or one word for each row.
// Run: node offlinelabs-site/build.js && node shared/test/finish.browser.js [lab]      (needs Playwright with Chromium)
const assert = require('node:assert');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const DONE = require('./done.js');
const labs = require('../../offlinelabs-site/src/catalog.json').labs;
const LABS = ['body', 'catalyst', 'crystals', 'electrodes', 'environ', 'equilibrium', 'gases', 'growth', 'hardwater', 'mixtures', 'organic', 'osmosis', 'problems', 'respire', 'traits'];

async function finish(open, lab, id, { fill }) {
  const p = await open('#practical-' + id), at = `${lab}, ${id}`, step = () => p.getAttribute('body', 'data-step');
  const h = await p.evaluate(lab => window[lab].state.exam.h, lab), e = { id, h }; fill(e);   // the notes and the answers of a careful student
  await p.locator('#st0 input[type=radio]').first().check(); await p.click('#btnLock'); await p.click('#btnAuto'); await p.click('#btnCheck');
  assert.strictEqual(await step(), '2', at + ': did not reach the bench');
  // Every choice, one after the other: what can be chosen always has a value, and no text has a gap
  const chosen = async () => { const [rows, on, gap] = await p.evaluate(() => [document.querySelectorAll('#live > div').length, document.querySelectorAll('#live [aria-pressed=true]').length, (document.body.innerText.match(/.*(undefined|NaN|\{\w+\}).*/) || [''])[0]]); assert.ok(on === rows && !gap, `${at}: ${on} of ${rows} choices are made. ${gap}`); };
  await chosen(); for (let i = 0; i < await p.locator('#live > div').count(); i++) for (let k = 0; k < await p.locator('#live > div').nth(i).locator('button').count(); k++) { await p.locator('#live > div').nth(i).locator('button').nth(k).click(); await chosen(); }
  let n = 0;
  const write = async (r, wrong) => {   // does the test and writes it down. wrong: with another reading than the bench shows
    for (const f in r.w) {   // the button of each choice. What can be chosen may hang on the choices before it.
      const [i, k] = await p.evaluate(([lab, f, v]) => { const { state: { exam: e }, E } = window[lab], q = E.PRACTICALS[e.id].fields, all = typeof q === 'function' ? q(e.h, e.w) : q, i = all.findIndex(x => x[0] === f); return [i, all[i][1].findIndex(x => String(x) === String(v))]; }, [lab, f, r.w[f]]);
      await p.locator('#live > div').nth(i).locator('button').nth(k).click();
    }
    const early = r.n === 0;   // a reading before the start
    const over = () => p.evaluate(lab => { const e = window[lab].state.exam; return e.phase ? e.phase === 'done' : !!e.n && !e.busy; }, lab), was = early || await over(); if (was && r.time != null) await p.click('#btnGo'); if (!was || r.time != null) await p.click('#btnGo');   // the test may still stand there, finished
    if (r.time != null) { await p.evaluate(([lab, s]) => { window[lab].state.exam.time = s; }, [lab, r.time - 0.2]); await p.click('#btnGo'); }   // a clock that the student stops
    if (!early) await p.waitForFunction(lab => { const e = window[lab].state.exam; return e.phase ? e.phase === 'done' : e.n && !e.busy; }, lab);
    const time = r.time == null ? null : await p.evaluate(lab => window[lab].state.exam.time, lab), v = time == null ? r.say === 'num' || r.say === 'mass' ? r.v : r.say || r.read : time.toFixed(1);
    for (const box of ['#selObs', '#selRead']) if (await p.isVisible(box)) await p.selectOption(box, String(v));
    for (const box of ['#numObs', '#inRead']) if (await p.isVisible(box)) await p.fill(box, String(v));
    if (wrong) { if (await p.isVisible('#inRead')) await p.fill('#inRead', String(Number(v) + 7)); else await p.locator('#selRead').selectOption({ index: await p.evaluate(v => [...document.querySelector('#selRead').options].findIndex(o => o.value && o.value !== v), String(v)) }); }
    await p.click('#btnLog'); n++;
    assert.strictEqual(await p.evaluate(lab => window[lab].state.exam.rows.length, lab), n, `${at}: row ${n} was not written down: ${JSON.stringify(r.w)}`);
  };
  for (const r of e.rows) await write(r);
  // Where a new reading replaces the old one: a wrong reading, and then the right one once more
  if (await p.evaluate(lab => !!window[lab].E.kept, lab)) { const r = e.rows[e.rows.length - 1]; await write(r, true); await write(r); }
  await p.click('#btnToCalc'); assert.strictEqual(await step(), '3', at + ': did not reach the questions');
  for (const q in e.result) { const box = p.locator(`[id="ans-${q}"]`); if (await box.evaluate(x => x.tagName === 'SELECT')) await box.selectOption(String(e.result[q])); else await box.fill(String(e.result[q])); }
  await p.click('#btnSubmit');
  assert.ok(await p.isVisible('#examFeedback'), at + ': no feedback'); assert.match(await p.getAttribute('#examFeedback', 'class'), /\bpass\b/, `${at}: ${JSON.stringify(h)} ${await p.innerText('#examFeedback')}`);
  await p.close({ runBeforeUnload: false });
}

// The titration problems: three trials with the burette, a line through the two that agree for each end point, and the sums
async function titrate(open, lab, id) {
  const p = await open('#practical-' + id), at = `${lab}, ${id}`, step = () => p.getAttribute('body', 'data-step'), work = () => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam; }), E = require('../../problems-lab/src/practicals.js'), K = require('../../problems-lab/src/kernel.js');
  await p.locator('#st0 input[type=radio]').first().check(); await p.fill('#inGuess', '20'); await p.click('#btnLock'); await p.click('#btnAuto'); await p.click('#btnCheck');
  assert.strictEqual(await step(), '2', at + ': did not reach the bench');
  const f = v => (Math.round(v * 20) / 20).toFixed(2), e = await work(), ends = K.exact(E.flaskOf(id, e.h, e.mass, e.choice));
  for (let n = 1; n <= 3; n++) {
    const start = (await work()).set.start, read = [start];
    for (const [k, end] of ends.entries()) {
      const added = async () => (await work()).set.added;
      for (const [button, near] of [['#btnOneMl', 1.2], ['#btnOneDrop', 0]]) while (await added() < end - near) { if (near === 0 && k === ends.length - 1 && await p.isVisible('#btnAdd') && await p.isEnabled('#btnAdd')) await p.click('#btnAdd'); await p.evaluate(b => document.querySelector(b).click(), button); }
      read.push(start + await added()); if (k < ends.length - 1) await p.click('#btnAdd');
    }
    await p.fill('#in0', f(read[0])); if (read.length > 2) await p.fill('#inMid', f(read[1])); await p.fill('#in1', f(read[read.length - 1])); await p.click('#btnLog');
    assert.strictEqual((await work()).rows.length, n, `${at}: trial ${n} was not written down`);
  }
  await p.click('#btnToPlot'); assert.strictEqual(await step(), '3', at + ': did not reach the graph');
  const rows = (await work()).rows, means = E.means(rows);
  for (const [k, m] of means.entries()) {
    if (means.length > 1) await p.click(`#endTabs [data-end="${k}"]`); await p.focus('#plotCanvas');
    for (let d; (d = Math.round((m - (await work()).lines[k]) * 100));) await p.keyboard.press((Math.abs(d) >= 10 ? 'Shift+' : '') + (d > 0 ? 'ArrowUp' : 'ArrowDown'));
  }
  await p.click('#btnToCalc'); assert.strictEqual(await step(), '4', at + ': did not reach the questions');
  const lines = (await work()).lines; for (const a of E.PRACTICALS[id].answers(e.h, e.mass)) await p.fill(`[id="ans-${a.id}"]`, a.whole ? String(Math.round(a.from(lines))) : a.from(lines).toFixed(a.digits));
  await p.click('#btnSubmit'); assert.match(await p.getAttribute('#examFeedback', 'class'), /\bpass\b/, `${at}: ${await p.innerText('#examFeedback')}`);
  await p.close({ runBeforeUnload: false });
}

(async () => {
  const only = process.argv[2], from = process.env.FROM, browser = await chromium.launch(); let count = 0;   // FROM: another address of the labs, such as the live site
  const wrong = [];
  for (const lab of LABS) {
    if (only && only !== lab) continue; const done = DONE[lab](), url = from ? from + labs[lab].url : pathToFileURL(path.join(__dirname, '../../offlinelabs-site/public', labs[lab].file)).href;
    for (const id of done.list) {
      const context = await browser.newContext({ viewport: { width: 390, height: 800 }, reducedMotion: 'reduce', serviceWorkers: 'block' }), errors = []; context.setDefaultTimeout(20000);
      const open = async hash => { const p = await context.newPage(); p.on('pageerror', e => errors.push(e.message)); await p.goto(url + hash); return p; };
      try { await (lab === 'problems' ? titrate : finish)(open, lab, id, done); assert.deepStrictEqual(errors, [], `${lab}, ${id}`); count++; } catch (e) { wrong.push(e.message + (errors.length ? ' ' + errors : '')); }
      await context.close();
    }
  }
  await browser.close(); if (wrong.length) { console.error(wrong.join('\n\n')); process.exit(1); }
  console.log(`${count} practicals finished through the page, each with everything right`);
})().catch(e => { console.error(e); process.exit(1); });
