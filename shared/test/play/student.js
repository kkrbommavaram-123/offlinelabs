// What every careful student in this folder can do: look at the bench, wait, type a reading, take it back, lay a line with the keyboard.
// The page's clock stands still and only moves with wait(), and chance is drawn from a seed, so a run always goes the same way.
const assert = require('node:assert');

// Runs in the page before the lab does. L is what the lab shows to the browser checks: state, K (the kernel), E (the practicals).
function before([name, seed]) {
  let a = seed;
  Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  Object.defineProperty(window, 'L', { get: () => window[name] });
}
const KEYS = { x: ['ArrowRight', 'ArrowLeft'], y: ['ArrowUp', 'ArrowDown'] };

/* One student at one practical. p: the page. see(f, a): asks the page. at(n): must stand at step n. row(write): writes the next row down;
   the second one goes in wrong first, is taken back and is written once more. begin: predict and set up. lay: moves the rings of the line. */
module.exports = async (context, url, { name, id, seed, say, tick = 100, submit = '#btnSubmit', allRight }) => {
  await context.addInitScript(before, [name, seed]);
  const p = await context.newPage(), errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.clock.install({ time: 0 }); await p.goto(url + '#practical-' + id); await p.clock.pauseAt(60000);
  const see = (f, a) => p.evaluate(f, a), toast = () => p.innerText('#toast').catch(() => ''), step = () => p.getAttribute('body', 'data-step');
  // One picture for each tick: the benches take no longer step, and drawing is what costs time. All ticks are sent at once.
  const wait = async ms => { const all = []; for (; ms > 0; ms -= tick) all.push(p.clock.fastForward(Math.min(ms, tick))); await Promise.all(all); };
  const stop = async why => { throw new assert.AssertionError({ message: `${say}: ${why}. Step ${await step()}. The page said: "${await toast()}"${errors.length ? '. Errors on the page: ' + errors.join('; ') : ''}` }); };
  const whole = async () => { const gap = await see(() => (document.body.innerText.match(/.*(undefined|NaN|\{\w+\}).*/) || [''])[0]); if (gap) await stop('a text has a gap: ' + gap); };
  const s = { p, id, see, wait, step, stop, errors, count: 0 };
  s.at = async n => { await whole(); if (await step() !== String(n)) await stop('did not reach step ' + n); };
  s.rows = () => see(() => { const e = L.state.exam, r = e.trials || e.rows; return Array.isArray(r[0]) ? r[e.stage].length : r.length; });
  s.want = async n => { const got = await s.rows(); if (got !== n) await stop(`${got} rows in the notebook, not ${n}`); };
  s.row = async write => {
    if (s.count === 1) { await write(true); await s.want(2); await p.click('#btnUndo'); await s.want(1); }
    await write(false); await s.want(++s.count);
  };
  s.type = async values => { for (const [n, v] of values.entries()) await p.fill('#in' + n, String(v)); await p.click('#btnLog'); };
  s.slide = (range, v) => range.evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, v);
  s.hold = (sel, down) => p.locator(sel).dispatchEvent(down ? 'pointerdown' : 'pointerup', { pointerId: 1, button: 0 });
  s.setUp = async () => { await p.click('#btnAuto'); await wait(300); await p.click('#btnCheck'); await s.at(2); };
  s.begin = async guess => {
    await p.locator('#st0 input[type=radio]').first().check(); if (await p.isVisible('#inGuess')) await p.fill('#inGuess', String(guess));
    await p.click('#btnLock'); await s.at(1); await s.setUp();
  };
  // The rings lie at to[]. A ring that cannot move, such as the zero of the axes, has to lie there already.
  const rings = () => see(() => { const e = L.state.exam, l = e.lines ? e.lines[e.lineTab || 0] : e.line; return typeof l === 'number' ? [{ x: 0, y: l }] : [].concat(l).map(q => ({ x: q.x, y: q.y })); });
  // next(j): the key that takes hold of the next ring, or of ring j
  s.lay = async (to, next = () => 'Enter') => {
    const press = async (key, times = 1) => { for (let i = 0; i < times; i++) await p.keyboard.press(key); };
    await p.focus('#plotCanvas');
    for (const [j, goal] of to.entries()) {
      const near = async () => { const q = (await rings())[j]; return Math.abs(q.x - goal.x) + Math.abs(q.y - goal.y) < 1e-6; };
      if (await near()) continue;
      const moves = async key => { const a = (await rings())[j]; await press(key); const b = (await rings())[j]; return { x: b.x - a.x, y: b.y - a.y }; }, free = {};
      for (let turn = 0; !free.x && !free.y; turn++) {
        if (turn > to.length) await stop(`ring ${j + 1} of the line cannot be moved`); if (turn) await press(next(j));
        for (const ax in KEYS) for (const key of KEYS[ax]) free[ax] = (await moves(key))[ax] || free[ax];
      }
      // Big steps first, then small ones. One key press shows how long a step is.
      for (const big of ['Shift+', '', '']) for (const ax in KEYS) {
        if (!free[ax]) continue;
        const left = async () => goal[ax] - (await rings())[j][ax], [key, back] = (await left()) > 0 ? KEYS[ax] : KEYS[ax].slice().reverse(), d = (await moves(big + key))[ax]; if (!d) continue;
        const n = Math.round((await left()) / d); await press(big + (n < 0 ? back : key), Math.abs(n));
      }
    }
    return rings();
  };
  // Where books give a value with a minus sign, this student writes it (signed, in practicals.js)
  s.minus = a => (a.signed ? '-' : '');
  // Writes the answers down and hands them in. Everything has to be right.
  s.answer = async list => { for (const q in list) await p.fill(`[id="ans-${q}"]`, String(list[q])); };
  s.handIn = async () => {
    await p.click(submit); await whole(); const said = await p.innerText('#examFeedback'), child = await see(() => !!(L.E && L.E.about));   // the children's benches have no marks and say it in words
    if (child ? !said.includes(allRight) : !/\bpass\b/.test(await p.getAttribute('#examFeedback', 'class'))) await stop('not everything was right: ' + said);
    if (errors.length) await stop('errors on the page: ' + errors.join('; '));
    return said;
  };
  return s;
};
