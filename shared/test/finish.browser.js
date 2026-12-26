// Finishes every practical through the page itself, as a careful student does: predict, set up, do each test, write it down, answer.
// At the end the lab must say that everything is right. The other browser tests write one row, or fill the notebook for the student.
// The labs in LABS share one notebook: choices as buttons, "btnGo", one reading or one word for each row. finish() plays them all.
// The labs in PLAY have benches of their own, so each has its own play in the folder play/.
// Run: node offlinelabs-site/build.js && node shared/test/finish.browser.js [lab, or a part such as 1/2]      (needs Playwright with Chromium)
// SEED=7 plays the labs in PLAY with other hidden values. FROM=https://offlinelabs.org plays the live site.
const assert = require('node:assert');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const DONE = require('./done.js');
const student = require('./play/student.js');
const PLAY = Object.assign({}, ...['chemistry', 'physics', 'graphs', 'microscope', 'children', 'planning', 'benches', 'notebook'].map(f => require(`./play/${f}.js`)));
const labs = require('../../offlinelabs-site/src/catalog.json').labs;
const LABS = ['animals', 'body', 'catalyst', 'columns', 'crystals', 'dna', 'electrodes', 'environ', 'equilibrium', 'flowers', 'gases', 'growth', 'hardwater', 'leaves', 'mixtures', 'organic', 'osmosis', 'problems', 'respire', 'synthesis', 'traits'];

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

// A lab with a bench of its own. Where plants are drawn by lot, about one draw in twenty is so unusual that the lab says so. Then a second and a third draw count too.
async function play(room, url, lab, id) {
  const { play, name = lab, tick, submit, allRight, luck } = PLAY[lab], first = Number(process.env.SEED || 1);
  for (let seed = first; ; seed++) {
    const context = await room(), s = await student(context, url, { name, id, seed, tick, submit, allRight, say: `${lab}, ${id} (seed ${seed})` });
    let done = false;
    try { await play(s); done = true; return await s.handIn(); }
    catch (e) { if (!(e instanceof assert.AssertionError)) await s.stop(e.message.split('\n').slice(0, 5).join(' ')); if (!done || !luck || seed === first + 2) throw e; }
    finally { await context.close(); }
  }
}

(async () => {
  const only = process.argv[2], part = /^(\d+)\/(\d+)$/.exec(only || ''), from = process.env.FROM, browser = await chromium.launch(); let count = 0, turn = 0;   // FROM: another address of the labs, such as the live site
  const wrong = [], known = [...LABS, ...Object.keys(PLAY)]; assert.ok(!only || part || known.includes(only), `${only} is not one of ${known.join(', ')}`);
  const none = Object.keys(labs).filter(lab => labs[lab].ready && !known.includes(lab)); assert.deepStrictEqual(none, [], 'labs that nobody plays to the end: add them to LABS or to a file in play/');
  for (const lab of known) {
    if (only && !part && only !== lab) continue; const done = PLAY[lab] || DONE[lab](), url = from ? from + labs[lab].url : pathToFileURL(path.join(__dirname, '../../offlinelabs-site/public', labs[lab].file)).href;
    for (const id of done.list) {
      if (part && turn++ % part[2] !== part[1] - 1) continue;
      const room = async () => { const c = await browser.newContext({ viewport: { width: 390, height: 800 }, reducedMotion: 'reduce', serviceWorkers: 'block' }); c.setDefaultTimeout(20000); return c; };
      try {
        if (PLAY[lab]) await play(room, url, lab, id);
        else {
          const context = await room(), errors = [], open = async hash => { const p = await context.newPage(); p.on('pageerror', e => errors.push(e.message)); await p.goto(url + hash); return p; };
          try { await (lab === 'problems' ? titrate : finish)(open, lab, id, done); } finally { await context.close(); }
          assert.deepStrictEqual(errors, [], `${lab}, ${id}`);
        }
        count++;
      } catch (e) { wrong.push((e.message.startsWith(lab) ? '' : `${lab}, ${id}: `) + e.message); }
    }
  }
  await browser.close(); if (wrong.length) { console.error(wrong.join('\n\n')); process.exit(1); }
  console.log(`${count} practicals finished through the page, each with everything right`);
})().catch(e => { console.error(e); process.exit(1); });
