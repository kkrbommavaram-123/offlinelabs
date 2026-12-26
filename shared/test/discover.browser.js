// Solves every Discover puzzle of every exam-level lab in a real browser, with the same buttons a child uses.
// Checks that wrong and untested answers are refused, that a reload loses nothing, and that Explore and Practical Mode are left as they were.
// Run: node offlinelabs-site/build.js && node shared/test/discover.browser.js [lab, or a part of the labs such as 2/3]      (needs Playwright with Chromium)
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const SLOW = 30000;   // a bench moves on by at most 0.1 s in each picture, so its 6 s take far longer on a busy machine that draws only a few pictures a second
const site = path.join(__dirname, '../../offlinelabs-site');
const labs = JSON.parse(fs.readFileSync(path.join(site, 'src/catalog.json'), 'utf8')).labs;

const state = p => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); const s = JSON.parse(history.state).side; return Object.assign({}, s, s.works[s.now]); });
const bench = async p => (await state(p)).bench;
const range = (p, n, v) => p.locator('#live input[type=range]').nth(n).evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, v);
const clicks = async (p, sel, n) => { for (let i = 0; i < n; i++) await p.click(sel); };
const said = p => p.locator('.told').innerText();
const lens = async p => { if (await p.evaluate(() => flowers.state.free.n === 0)) await p.click('#btnGo'); await p.waitForFunction(() => flowers.state.free.n === 1 && !flowers.state.free.busy, null, { timeout: SLOW }); };
const scope = async p => { if (await p.evaluate(() => dna.state.free.n === 0)) await p.click('#btnGo'); await p.waitForFunction(() => dna.state.free.n === 1 && !dna.state.free.busy, null, { timeout: SLOW }); };
const leaf = async p => { if (await p.evaluate(() => leaves.state.free.n === 0)) await p.click('#btnGo'); await p.waitForFunction(() => leaves.state.free.n === 1 && !leaves.state.free.busy, null, { timeout: SLOW }); };
const glass = async p => { if (await p.evaluate(() => animals.state.free.n === 0)) await p.click('#btnGo'); await p.waitForFunction(() => animals.state.free.n === 1 && !animals.state.free.busy); };
const refused = async (p, act, what) => { await act(); await p.click('#btnPuzzle'); assert.ok(await said(p), what + ': nothing was said'); assert.strictEqual(await p.locator('.told.good').count(), 0, what + ' was accepted'); };
const until = async (what, ok, act, most = 60) => { for (let i = 0; !(await ok()); i++) { assert.ok(i < most, what + ': never happened'); await act(); } };
const wire = async (p, ...posts) => { for (const id of posts) await p.click(`[data-post="${id}"]`, { force: true }); };
const tapAround = async (p, what) => {   // taps the picture here and there until the right thing is found
  const b = await p.locator('#viewHit').boundingBox(), done = () => p.locator('.told.good').count();
  let taps = 0;
  for (let r = 0.04; r < 0.44; r += 0.03) for (let a = 0; a < 6.28; a += 0.05 / r) {
    await p.mouse.click(b.x + b.width / 2 + Math.cos(a) * r * b.width, b.y + b.height / 2 + Math.sin(a) * r * b.height);
    await p.click('#btnPuzzle'); taps++;
    if (await done()) return taps;
  }
  assert.fail(what + ' could not be found by tapping');
};
const read = async (p, n) => parseFloat((await p.locator('#readouts output').nth(n).textContent()).replace('−', '-'));   // hidden from the child, who reads the same from the picture
const slide = (p, v) => p.locator('#inPos').evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input')); }, v);   // the mass on the metre rule
// A lab without a speed button: its page gets a clock that runs so many times faster. The lab still goes through every step, at most 0.1 s in each picture.
const HURRY = { photo: 5 };
const hurry = n => { const now = performance.now.bind(performance), next = window.requestAnimationFrame.bind(window); performance.now = () => now() * n; window.requestAnimationFrame = f => next(t => f(t * n)); };
const fast = p => p.click('#live .seg-btn >> nth=2');   // the highest speed of the clock
const run = async (p, tested, wait = 300) => { await fast(p); await p.click('#btnGo'); await until('the end of the run', tested, () => p.waitForTimeout(100), wait); };
const film = p => p.click('#live .film .bob-btn >> nth=2'), rests = p => p.waitForFunction(() => motion.state.set.phase === 'done');   // the motion lab: its highest speed, and the end of the run
const solved = p => async () => { await p.click('#btnPuzzle'); return p.locator('.told.good').count(); };
const swing = async p => { await p.click('#live .seg-btn >> nth=2'); await p.click('#btnGo'); };

const loaded = p => p.waitForFunction(() => stretch.state.set.phase === 'done');   // the load of the stretching lab hangs still
const hang = async p => { await p.click('#btnGo'); await loaded(p); };
// do: what a child does. For a mystery it is done with each of A, B and C, and gives a number; the answer is the largest.
const SOLVE = {
  titration: {
    green: async p => { await refused(p, () => p.click('#btnOneMl'), 'yellow'); await clicks(p, '#btnOneMl', 8); await until('green', async () => { await p.click('#btnPuzzle'); return p.locator('.told.good').count(); }, () => p.click('#btnOneDrop')); },
    pink: async p => { await refused(p, () => clicks(p, '#btnOneMl', 7), 'colourless'); await until('pink', async () => { await p.click('#btnPuzzle'); return p.locator('.told.good').count(); }, () => p.click('#btnOneDrop'), 130); },
    strongest: async p => -Number(await p.innerText('#oledPHVal')),
    // The puzzle looks at the bench every 300 ms. Faster clicks would pour past the end before it says ✓.
    most: async (p, tested) => { await until('pink', tested, async () => { await p.click('#btnOneMl'); await p.waitForTimeout(350); }); return (await bench(p)).volumeAdded; }
  },
  circuits: {
    twin: async p => { await refused(p, async () => {}, 'one bulb'); await wire(p, 'L1.a', 'L2.a', 'L1.b', 'L2.b'); },
    full: async p => { await refused(p, async () => {}, 'dim bulbs'); await p.click('#btnUnwire'); await wire(p, 'cell.+', 'key.a', 'key.b', 'L1.a', 'L1.b', 'cell.-', 'L1.a', 'L2.a', 'L1.b', 'L2.b'); },
    oneway: async p => { await refused(p, async () => {}, 'dark LED'); await p.click('#btnUnwire'); await wire(p, 'cell.+', 'key.a', 'key.b', 'R.a', 'R.b', 'D.a', 'D.k', 'cell.-'); },
    path: async (p, tested) => { await p.locator('#live .btn-pour').first().click(); await until('current', tested, () => p.waitForTimeout(100)); return parseFloat(await p.locator('#outM0').textContent()); }
  },
  optics: {
    big: async p => { await refused(p, async () => {}, 'blur'); await refused(p, async () => { await range(p, 0, 36); await range(p, 1, 54); }, 'small picture'); await range(p, 0, 18); await range(p, 1, 54); },
    strong: async (p, tested) => { let at = 28; await range(p, 1, at); await until('sharp', tested, async () => { await range(p, 1, at += 0.5); await p.waitForTimeout(350); }); return -at; },
    straight: async p => { await refused(p, () => range(p, 0, 20), 'slant'); await range(p, 0, 0); },
    rainbow: async p => { await refused(p, async () => {}, 'trapped light'); let i = 8; await until('rainbow', async () => { await p.click('#btnPuzzle'); return p.locator('.told.good').count(); }, () => range(p, 0, i += 2), 38); }
  },
  microscope: {
    letter: async p => {
      await refused(p, async () => {}, 'empty slide');
      await p.click('.lens-btn >> nth=0');
      const far = async () => { const { bench: b } = await bench(p); return Math.hypot(b.x, b.y); };
      for (const n of [0, 1, 2, 3]) for (;;) {   // the four arrows
        const was = await far(), b = p.locator('#more .live-row').filter({ hasText: '→' }).locator('button').nth(n);
        await b.click(); if (await far() < was) continue;
        await p.locator('#more .live-row').filter({ hasText: '→' }).locator('button').nth(n ^ 1).click(); break;
      }
      let z = -300; await until('sharp', async () => { await p.click('#btnPuzzle'); return p.locator('.told.good').count(); }, () => range(p, 0, z += 10));
    },
    nucleus: async p => { await p.click('#btnFocus'); await tapAround(p, 'a nucleus'); },
    animal: async (p, tested) => { await p.click('#btnFocus'); await until('sharp', tested, () => p.waitForTimeout(100), 5); return (await bench(p)).slide === 'cheek' ? 1 : 0; },
    split: async p => { await p.click('#btnFocus'); await tapAround(p, 'a dividing cell'); }
  },
  pendulum: {
    two: async p => { await refused(p, async () => {}, 'a short thread'); await refused(p, () => range(p, 0, 115), 'a long thread'); await range(p, 0, 98); await swing(p); await p.waitForTimeout(1500); },
    heavy: async p => {
      for (const n of [0, 4]) { await p.click(`.bobs > * >> nth=${n}`); await swing(p); const k = n ? 2 : 1; await until('a timed swing', async () => (await state(p)).seen.length === k, () => p.waitForTimeout(200)); }
      return 2;
    },
    freeze: async p => {
      await refused(p, async () => {}, 'a bob at rest');
      const at = (lo, hi) => p.evaluate(([lo, hi]) => new Promise(done => { const look = () => { const k = parseFloat(document.getElementById('eK').style.width), all = k + parseFloat(document.getElementById('eH').style.width); if (all > 0 && k / all >= lo && k / all <= hi) { document.getElementById('btnPause').click(); done(); } else requestAnimationFrame(look); }; look(); }), [lo, hi]);
      await p.click('#btnGo'); await refused(p, () => at(0, 0.3), 'the end of the swing');
      await p.click('#btnPause'); await at(0.95, 1);
    },
    moon: async (p, tested) => { await swing(p); const from = Date.now(); await until('a timed swing', tested, () => p.waitForTimeout(100), 100); return Date.now() - from; }
  },
  sound: {
    loud: async p => { await refused(p, () => p.click('#btnGo'), 'a quiet place'); await loudest(p, 12, 20); },
    second: async p => { await refused(p, () => range(p, 0, 15.9), 'the first loud place'); await loudest(p, 42, 58); },
    high: async (p, tested) => { await p.click('#btnGo'); let at = 13; await until('loud', tested, async () => { await range(p, 0, at += 1); await p.waitForTimeout(350); }, 40); return -at; },
    lowest: async p => { await p.click('#btnGo'); await refused(p, async () => {}, 'a quiet note'); let f = 180; await refused(p, () => range(p, 1, 719), 'a higher note'); await until('the lowest note', async () => { await p.click('#btnPuzzle'); return p.locator('.told.good').count(); }, () => range(p, 1, f += 4)); }
  },
  redox: {
    stay: async p => { await refused(p, () => p.click('#btnOneMl'), 'a clear flask'); await clicks(p, '#btnOneMl', 6); await until('pink', async () => { await p.click('#btnPuzzle'); return p.locator('.told.good').count(); }, () => p.click('#btnOneDrop'), 140); },
    wake: async p => { await refused(p, async () => {}, 'a cold flask'); await p.click('#btnHeat'); await p.waitForFunction(() => parseFloat(document.getElementById('meterVal').textContent) >= 58, null, { timeout: 60000 }); await p.click('#btnHeat'); await p.click('#btnOneDrop'); await until('clear', async () => { await p.click('#btnPuzzle'); return p.locator('.told.good').count(); }, () => p.waitForTimeout(500)); },
    noacid: async (p, tested) => { await p.click('#btnOneMl'); await p.waitForTimeout(1500); await until('some purple', tested, () => p.waitForTimeout(100)); return (await bench(p)).f.mn4; },
    oldest: async (p, tested) => { await until('pink', tested, async () => { await p.click('#btnOneMl'); await p.waitForTimeout(400); }); return -(await bench(p)).added; }
  },
  problems: {
    blue: async p => { await refused(p, async () => {}, 'a blue flask'); await until('no blue', solved(p), () => p.click('#btnOneDrop'), 60); },
    hands: async (p, tested) => { await until('pink', tested, async () => { await p.click('#btnOneMl'); await p.waitForTimeout(350); }); return (await bench(p)).added; },
    wet: async (p, tested) => { await until('orange', tested, async () => { await p.click('#btnOneMl'); await p.waitForTimeout(350); }); return -(await bench(p)).added; },
    violet: async p => { await refused(p, () => p.click('#btnOneMl'), 'a green flask'); await until('violet', solved(p), () => p.click('#btnOneDrop'), 300); }
  },
  salt: {
    firework: async p => { await p.click('[data-test=flame]'); return seen(p, /green/i); },
    chalk: async p => { await p.click('[data-cat=gas]'); await p.click('[data-test=dilute]'); return seen(p, /fizz|bubble|effervescence/i); },
    plant: async p => { await p.click('[data-cat=gas]'); await p.click('[data-test=warmNaOH]'); return seen(p, /^smell of ammonia/im); },
    blue: async p => { await refused(p, () => p.click('[data-test=flame]'), 'the flame test'); await p.click('[data-test=heat]'); }
  },
  electronics: {
    off: async p => { const press = n => p.locator('#live .bob-btn').nth(n).click(); await refused(p, async () => {}, 'both switches off'); await refused(p, () => press(0), 'one switch'); await press(1); },
    both: async (p, tested) => {   // 0: lit by one switch alone, 1: only by both, and the exclusive one goes out again: the answer is the box that needs both
      const press = n => p.locator('#live .bob-btn').nth(n).click(), lit = () => p.evaluate(() => electronics.K.logic(electronics.state.set)); await press(0); assert.ok(!await tested(), 'one switch is not a test'); const one = await lit(); await press(1); const two = await lit(); return two - one;
    },
    flat: async p => { const press = (row, n) => p.locator('#live .bobs').nth(row).locator('button').nth(n).click(); await refused(p, async () => {}, 'no diode'); await refused(p, () => press(0, 1), 'half of the wave'); await refused(p, () => press(0, 2), 'no capacitor'); await refused(p, () => press(1, 1), 'a small capacitor'); await press(1, 2); },
    ten: async p => { await refused(p, async () => {}, 'too small a current'); await refused(p, () => range(p, 0, 100), 'too large a current'); await range(p, 0, await p.evaluate(() => { const s = electronics.state.set; return [...Array(101).keys()].find(ib => electronics.K.collector({ ...s, ib }) >= 9.9); })); },
    slow: async p => { const press = (row, n) => p.locator('#live .bobs').nth(row).locator('button').nth(n).click(); await refused(p, async () => {}, 'the first parts'); await refused(p, () => press(1, 2), 'the small capacitor'); await press(2, 2); }
  },
  photo: {
    fall: async p => { const shine = async () => { await p.click('#btnGo'); await p.waitForFunction(() => photo.state.set.phase === 'done', null, { timeout: 15000 }); }, lamp = n => p.locator('#live .bob-btn').nth(n).click(); await refused(p, async () => {}, 'a lamp that is off'); await refused(p, shine, 'white light'); await refused(p, async () => { await lamp(1); await shine(); }, 'a weak ultraviolet lamp'); await lamp(4); await shine(); },
    two: async p => { const shine = async () => { await p.click('#btnGo'); await p.waitForFunction(() => photo.state.set.phase === 'done', null, { timeout: 15000 }); }, press = n => p.locator('#live .bob-btn').nth(n).click(); await refused(p, shine, 'both faults'); await refused(p, async () => { await press(5); await shine(); }, 'the glass'); await press(7); await shine(); },
    easy: async (p, tested) => { await p.click('#btnGo'); await p.waitForFunction(() => photo.state.set.phase === 'done', null, { timeout: 15000 }); assert.ok(!await tested(), 'white light is not a test'); let n = 0; for (const i of [1, 2, 3, 4]) { await p.locator('#live .bob-btn').nth(i).click(); await p.click('#btnGo'); await p.waitForFunction(() => photo.state.set.phase === 'done', null, { timeout: 15000 }); n += await p.evaluate(() => photo.K.falls(photo.state.set)); } return n; },
    just: async p => { await refused(p, async () => {}, 'no voltage'); await refused(p, () => range(p, 0, 2), 'too much voltage'); await refused(p, () => range(p, 0, 0.9), 'too little voltage'); await range(p, 0, 0.97); }
  },
  density: {
    top: async p => { await range(p, 0, 40); return -(await p.evaluate(() => density.K.mass(density.state.set))); },
    same: async p => { await refused(p, async () => {}, 'water'); await refused(p, () => p.selectOption('#selMat', 'oil'), 'as many millilitres'); await refused(p, () => range(p, 0, 54), 'too much oil'); await range(p, 0, 50); },
    twice: async p => { await refused(p, async () => {}, 'the same block'); await refused(p, async () => { await range(p, 0, 4.2); await range(p, 1, 4.3); }, 'two new sides'); await range(p, 0, 3); await refused(p, () => range(p, 1, 5), 'a side that is too short'); await range(p, 1, 6); },
    bounce: async (p, tested) => { await p.click('#btnGo'); await until('the last bounce', tested, () => p.waitForTimeout(200), 80); return p.evaluate(() => density.K.mean(density.state.set.tops)); }
  },
  fluids: {
    low: async p => { await refused(p, () => p.selectOption('#selWay', 'series'), 'two medium springs'); await refused(p, async () => { await p.selectOption('#selWay', 'parallel'); await p.selectOption('#selSpring', 'soft'); }, 'springs side by side'); await p.selectOption('#selWay', 'series'); },
    push: async (p, tested) => { await p.selectOption('#selDip', '0.5'); await p.waitForTimeout(400); assert.ok(!await tested(), 'half a block is not a test'); await p.selectOption('#selDip', '1'); await until('the block under', tested, () => p.waitForTimeout(100)); return -await read(p, 2); },
    thick: async (p, tested) => { const from = Date.now(); await run(p, tested); return Date.now() - from; },
    climb: async p => { await refused(p, () => p.selectOption('#selBore', '0.2'), 'soapy water'); await refused(p, async () => { await p.selectOption('#selWet', 'water'); await p.selectOption('#selBore', '0.25'); }, 'a wider tube'); await p.selectOption('#selBore', '0.2'); },
    grow: async p => { await refused(p, () => p.selectOption('#selBath', '95'), 'too little air'); await refused(p, async () => { await p.selectOption('#selAir', '15'); await p.selectOption('#selBath', '65'); }, 'water not hot enough'); await p.selectOption('#selBath', '80'); },
    gold: async (p, tested) => {   // the grams on the balance, divided by the rise of the water; the values are read from the drawing code, as they are only in the picture
      const see = () => p.evaluate(() => { const { state, K } = window.fluids; return [K.shown(state.set), K.level(state.set)]; }), [grams, from] = await see();
      await p.waitForTimeout(400); assert.ok(!await tested(), 'weighing alone is not a test');
      await p.selectOption('#selWhere', 'water'); await until('the block in the water', tested, () => p.waitForTimeout(100)); return grams / ((await see())[1] - from);
    }
  },
  waves: {
    jump: async p => {
      const to = n => p.locator('#inPos').evaluate((e, n) => { e.value = waves.K.fits(waves.state.set, n); e.dispatchEvent(new Event('input')); }, n);
      await refused(p, async () => {}, 'no fork'); await p.click('#btnGo'); await refused(p, async () => {}, 'a wire that is too short'); await p.locator('#inPos').evaluate(e => { e.value = 95; e.dispatchEvent(new Event('input')); }); await refused(p, async () => {}, 'a wire that is too long'); await to(1);
    },
    three: async p => {
      const to = n => p.locator('#inTurn').evaluate((e, n) => { e.value = waves.K.note(waves.state.set, n); e.dispatchEvent(new Event('input')); }, n);
      await refused(p, async () => {}, 'no vibrator'); await p.click('#btnGo'); await refused(p, () => to(2), 'two loops'); await refused(p, () => to(4), 'four loops'); await to(3);
    },
    flat: async (p, tested) => { await p.click('#btnGo'); await until('waves that stand still', tested, () => p.waitForTimeout(100)); return -await p.evaluate(() => waves.K.wave(waves.state.set.h, waves.state.set.f)); },
    spread: async p => { const go = async v => { if (v) await p.selectOption('#selGap', v); if (await p.evaluate(() => waves.state.set.phase === 'rest')) await p.click('#btnGo'); await p.waitForFunction(() => waves.state.set.phase === 'done'); }; await refused(p, () => go(), 'a wide gap'); await refused(p, () => go('3'), 'a gap that is still too wide'); await go('2'); },
    quick: async p => { await refused(p, async () => {}, 'no flick'); await refused(p, () => p.click('#btnGo'), 'a short spring'); await p.selectOption('#selLong', '400'); await p.click('#btnGo'); }
  },
  stretch: {
    edge: async p => { await refused(p, async () => {}, 'no load'); await refused(p, () => hang(p), 'a rule that lies flat'); await p.selectOption('#selLie', 'edge'); await loaded(p); },
    tough: async (p, tested) => { await p.click('#btnGo'); await until('the load at rest', tested, () => p.waitForTimeout(100)); return p.evaluate(() => -stretch.K.sag(stretch.state.set)); },
    eight: async p => { await refused(p, () => hang(p), 'the long rule'); await refused(p, async () => { await p.selectOption('#selLen', '30'); await loaded(p); }, 'a rule that is too short'); await p.selectOption('#selLen', '35'); await loaded(p); },
    bubble: async p => { assert.ok(await p.evaluate(() => stretch.K.level(stretch.state.set)), 'the level must be straight without a load, so that the screw moves by just the stretch'); await refused(p, async () => {}, 'no load'); await refused(p, () => hang(p), 'a bubble at the end'); await p.locator('#inScrew').evaluate(e => { e.value = stretch.K.needs(stretch.state.set); e.dispatchEvent(new Event('input')); }); },
    far: async p => { await refused(p, () => hang(p), 'a steel wire'); await refused(p, async () => { await p.selectOption('#selMetal', 'aluminium'); await p.selectOption('#selLen', '3'); await loaded(p); }, 'a wire that is too thick'); await p.selectOption('#selThick', '0.6'); await loaded(p); }
  },
  pressure: {
    far: async p => { const open = async d => { await p.locator('#live .bob-btn').nth(d / 5 - 1).click(); if (await p.evaluate(() => pressure.state.set.phase === 'rest')) await p.click('#btnGo'); await p.waitForFunction(() => pressure.state.set.phase === 'done'); }; await refused(p, async () => {}, 'no hole'); await refused(p, () => open(5), 'the top hole'); await refused(p, () => open(25), 'the lowest hole'); await open(15); },
    heavy: async (p, tested) => { await p.click('#btnGo'); await until('the funnel at rest', tested, () => p.waitForTimeout(100)); return p.evaluate(() => { const q = pressure.K.arms(pressure.state.set); return q.b - q.a; }); },
    even: async p => { const all = async () => { await p.locator('#inSet').evaluate(e => { e.value = 30; e.dispatchEvent(new Event('input')); }); if (await p.evaluate(() => pressure.state.set.phase === 'rest')) await p.click('#btnGo'); await p.waitForFunction(() => pressure.state.set.phase === 'done'); }; await refused(p, async () => {}, 'no liquid'); await refused(p, all, 'cooking oil'); await p.selectOption('#selLiquid', 'paraffin'); await all(); },
    spray: async p => { const run = async () => { await p.locator('#inSet').evaluate(e => { e.value = 100; e.dispatchEvent(new Event('input')); }); if (await p.evaluate(() => pressure.state.set.phase === 'rest')) await p.click('#btnGo'); await p.waitForFunction(() => pressure.state.set.phase === 'done'); }; await refused(p, run, 'a pipe that is hardly narrow'); await refused(p, async () => { await p.selectOption('#selThin', '8'); await run(); }, 'a pipe that is still too wide'); await p.selectOption('#selThin', '7'); await run(); },
    kiss: async p => { const blow = async v => { await p.locator('#inSet').evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input')); }, v); if (await p.evaluate(() => pressure.state.set.phase === 'rest')) await p.click('#btnGo'); await p.waitForFunction(() => pressure.state.set.phase === 'done'); }; await refused(p, async () => {}, 'no air'); await refused(p, () => blow(2), 'a weak stream'); await blow(6); }
  },
  forces: {
    lift: async p => { await refused(p, async () => {}, 'a mass too near the pivot'); await refused(p, () => slide(p, 95), 'a mass too far out'); await slide(p, 90); },
    heavy: async (p, tested) => { let at = 60; await until('a level rule', tested, async () => { await slide(p, at += 2); await p.waitForTimeout(350); }); return at; },
    slip: async (p, tested) => { await p.click('#btnGo'); await until('the slip', tested, () => p.waitForTimeout(100)); return -await read(p, 1); },
    steep: async p => { await refused(p, async () => {}, 'a steep slope'); await refused(p, () => p.selectOption('#selAngle', '10'), 'a slope that is too gentle'); await p.selectOption('#selAngle', '20'); },
    middle: async p => { for (const n of [2, 3]) { await p.selectOption('#selHole', String(n)); await until('the card at rest', async () => (await state(p)).seen.length === n, () => p.waitForTimeout(100)); } return 2; }
  },
  motion: {
    race: async (p, tested) => { await film(p); await p.click('#btnGo'); await until('the end of the slope', tested, () => p.waitForTimeout(100)); return -await p.evaluate(() => motion.state.set.watch.sum); },
    steady: async (p, tested) => { await film(p); await p.click('#btnGo'); await until('the end of the tape', tested, () => p.waitForTimeout(100)); return -await p.evaluate(() => { const { K, state } = motion; return Math.abs(K.strip(state.set, 1) - K.strip(state.set, K.HOOK)); }); },
    coin: async p => {
      const pull = async v => { await p.locator('#inPull').evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input')); }, v); await film(p); await p.click('#btnGo'); await rests(p); };
      await refused(p, async () => {}, 'no pull'); await refused(p, () => pull(2), 'a slow pull'); await refused(p, () => pull(4), 'a pull that drags the coin along'); await pull(15);
    },
    far: async p => {
      const fire = async v => { await p.locator('#inTurn').evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input')); }, v); await film(p); await p.click('#btnGo'); await rests(p); };
      await refused(p, () => fire(20), 'a flat shot'); await refused(p, () => fire(70), 'a steep shot'); await fire(44);
    },
    long: async p => { const roll = async () => { await film(p); await p.click('#btnGo'); await rests(p); }; await refused(p, roll, 'a steep board'); await p.selectOption('#selRight', '5'); await roll(); }
  },
  mirrors: {
    gem: async (p, tested) => { await p.locator('.slide .btn').last().click(); await p.locator('.slide .btn').last().click(); await until('the lamp turned', tested, () => p.waitForTimeout(50)); return p.evaluate(() => mirrors.state.set.n); },
    trap: async p => { await refused(p, async () => {}, 'light that gets out'); for (let i = 0; i < 7; i++) await p.locator('.slide .btn').last().click(); },
    corner: async p => { await refused(p, async () => {}, 'too narrow'); await refused(p, () => p.locator('#inX').evaluate(e => { e.value = 9; e.dispatchEvent(new Event('input')); }), 'too wide'); await p.locator('#inX').evaluate(e => { e.value = 5; e.dispatchEvent(new Event('input')); }); },
    short: async p => { await refused(p, async () => {}, 'a lens that spreads'); await refused(p, () => p.selectOption('#selLens1', '20'), 'a weak pair'); await p.selectOption('#selLens0', '10'); },
    wide: async p => { await refused(p, async () => {}, 'a wide slit'); await refused(p, () => p.selectOption('#selSlit', '0.05'), 'a screen that is too near'); await p.selectOption('#selFar', '2'); }
  },
  magnets: {
    same: async (p, tested) => { await p.click('#btnGo'); await until('the ball near the cap', tested, () => p.waitForTimeout(100)); return p.evaluate(() => magnets.K.leaf(magnets.state.set)); },
    round: async p => { await refused(p, async () => {}, 'the old way round'); await refused(p, async () => { await p.selectOption('#selWay', 'down'); await p.selectOption('#selAmps', '0'); }, 'no current'); await p.selectOption('#selAmps', '3'); },
    hold: async p => {
      const pull = async () => { await p.click('#btnGo'); await until('the plate to come off', () => p.evaluate(() => magnets.state.set.phase === 'stopped'), () => p.waitForTimeout(100)); };
      await refused(p, pull, 'a wooden core'); await refused(p, async () => { await p.selectOption('#selCore', 'iron'); await pull(); }, 'too few turns'); await refused(p, () => p.selectOption('#selAmps', '2.5'), 'too much current'); await p.selectOption('#selTurns', '400'); await refused(p, () => p.selectOption('#selAmps', '1.5'), 'no pull yet'); await pull();
    },
    left: async p => {
      const push = async () => { await p.click('#btnGo'); await until('the magnet at the end', () => p.evaluate(() => magnets.state.set.phase === 'stopped'), () => p.waitForTimeout(100)); };
      await refused(p, push, 'the north pole first'); await refused(p, async () => { await p.selectOption('#selLead', 'S'); await push(); }, 'too slow'); await p.selectOption('#selTurns', '600'); await refused(p, () => p.selectOption('#selSpeed', '0.5'), 'no push yet'); await push();
    },
    light: async p => { await refused(p, async () => {}, 'heavier magnets'); await refused(p, () => p.selectOption('#selWay', 'down'), 'too little'); await p.selectOption('#selMags', '80'); await p.selectOption('#selAmps', '5'); }
  },
  transfer: {
    rod: async (p, tested) => { await p.click('#btnGo'); await until('the end of the melting', tested, () => p.waitForTimeout(200)); return p.evaluate(() => transfer.K.wax(transfer.state.set)); },
    can: async (p, tested) => { await p.click('#btnGo'); await until('five minutes', tested, () => p.waitForTimeout(100)); await p.click('#btnGo'); return -await p.evaluate(() => { const s = transfer.state.set; return (transfer.K.sunned(s) - s.room) / s.time; }); },
    round: async p => { await refused(p, async () => { await p.click('#btnGo'); await p.waitForTimeout(1500); }, 'heat on the same side'); await refused(p, () => p.selectOption('#selAt', 'top'), 'heat at the top'); await refused(p, () => p.selectOption('#selAt', 'right'), 'no waiting'); await p.click('#btnGo'); await until('half a turn', () => p.evaluate(() => transfer.K.turns(transfer.state.set) < -0.6), () => p.waitForTimeout(200)); },
    alarm: async p => {
      const heat = async () => { await p.click('#btnGo'); await until('a strip at rest', () => p.evaluate(() => transfer.state.set.phase === 'stopped'), () => p.waitForTimeout(100)); };
      await refused(p, heat, 'one metal'); await refused(p, async () => { await p.selectOption('#selPair', 'alIron'); await p.selectOption('#selTemp', '80'); await heat(); }, 'aluminium and iron'); await refused(p, async () => { await p.selectOption('#selPair', 'brassInvar'); await p.selectOption('#selTemp', '110'); await heat(); }, 'too hot'); await refused(p, () => p.selectOption('#selTemp', '80'), 'no waiting'); await heat();
    },
    dip: async p => { await p.click('#btnGo'); await until('one minute', async () => (await state(p)).seen.length === 1, () => p.waitForTimeout(200)); return 2; }
  },
  heat: {
    warm: async p => { await refused(p, async () => { await p.selectOption('#selWater', '300'); await p.selectOption('#selLid', 'on'); }, 'no waiting'); await run(p, solved(p)); },
    metal: async (p, tested) => { await run(p, tested); return read(p, 0); },
    cold: async p => { await refused(p, () => run(p, async () => await read(p, 0) > 26), 'acid and alkali'); await p.selectOption('#selChange', 'nitrate'); await refused(p, async () => { await p.selectOption('#selMol', '0.04'); await run(p, async () => await read(p, 0) < 14); }, 'too little salt'); await p.selectOption('#selMol', '0.05'); await run(p, solved(p)); },
    candle: async (p, tested) => { await run(p, tested); return read(p, 0); }
  },
  rates: {
    hide: async p => { await refused(p, async () => { await run(p, async () => true); await p.waitForTimeout(900); }, 'a slow cross'); await p.selectOption('#selAmount', '50'); await p.selectOption('#selTemp', '50'); await run(p, solved(p)); },
    chips: async p => { await refused(p, async () => { await p.selectOption('#selAcid', '0.3'); await run(p, async () => true); await p.waitForTimeout(2300); }, 'large chips'); await refused(p, async () => { await p.selectOption('#selAcid', '0.2'); await p.selectOption('#selSize', 'small'); await run(p, async () => true); await p.waitForTimeout(2300); }, 'weak acid'); await p.selectOption('#selAcid', '0.3'); await run(p, solved(p)); },
    spit: async (p, tested) => { await run(p, tested); return -await read(p, 0); },
    most: async (p, tested) => { await run(p, tested); return read(p, 0); }
  },
  plants: {
    gas: async p => { await refused(p, async () => { await p.selectOption('#selD', '8'); await p.selectOption('#selSoda', 'plenty'); }, 'green light'); await refused(p, () => p.selectOption('#selColour', 'white').then(() => p.selectOption('#selSoda', 'little')), 'little carbon dioxide'); await refused(p, async () => { await p.selectOption('#selSoda', 'plenty'); await p.selectOption('#selD', '15'); }, 'a lamp far away'); await p.selectOption('#selD', '10'); },
    alive: async (p, tested) => { await run(p, tested); return -await read(p, 0); },
    thirst: async p => { await refused(p, () => p.selectOption('#selAir', 'still'), 'still air'); await p.selectOption('#selAir', 'humid'); await p.selectOption('#selGrease', 'lower'); },
    need: async p => { const out = []; for (const q of ['water', 'light', 'air']) { const k = out.length + 1; await p.selectOption('#selMissing', q); await run(p, async () => (await state(p)).seen.length === k); out.push(await read(p, 0)); } return out.indexOf(Math.max(...out)); }
  },
  quadrat: {
    rich: async p => {   // taps the map where the yellow plants stand closest
      const at = async (x, y) => { const b = await p.locator('#benchCanvas').boundingBox(), [mx, my, a, w] = await p.evaluate(() => { const e = document.getElementById('bench'), g = e.clientWidth >= 560 ? QuadratDraw.WIDE : QuadratDraw.TALL; return [...g.map, g.w]; }), k = b.width / w; await p.locator('#benchCanvas').click({ position: { x: (mx + (x + 0.5) / 20 * a) * k, y: (my + a - (y + 0.5) / 20 * a) * k } }); };
      const list = (n => n.sort((a, b) => b.n - a.n))(await p.evaluate(() => { const s = quadrat.state.set, out = []; for (let x = 0; x < 20; x++) for (let y = 0; y < 20; y++) out.push({ x, y, n: quadrat.K.count(s, 'B', x, y) }); return out; }));
      await refused(p, async () => {}, 'no frame'); await refused(p, () => at(list[399].x, list[399].y), 'an empty square'); const few = list.find(q => q.n === 7); await refused(p, () => at(few.x, few.y), 'seven plants'); await at(list[0].x, list[0].y);
    },
    most: async (p, tested) => { await until('five squares', tested, () => p.click('#btnGo')); await clicks(p, '#btnTen', 2); return read(p, 1); },
    fair: async p => { await until('five squares', async () => (await state(p)).seen.length === 1, () => p.click('#btnGo')); await p.selectOption('#selWay', 'lot'); await until('five squares by lot', async () => (await state(p)).seen.length === 2, () => p.click('#btnGo')); return 1; },
    shade: async p => { await refused(p, async () => {}, 'no place'); await refused(p, () => p.click('#live .bob-btn >> nth=0'), 'the dark'); await refused(p, () => p.click('#live .bob-btn >> nth=9'), 'far out in the sun'); let i = 1; await until('half covered', solved(p), () => p.click('#live .bob-btn >> nth=' + i++), 9); }
  },
  meters: {
    zero: async p => { await refused(p, async () => {}, 'the first place'); await refused(p, () => range(p, 0, 20), 'the other side'); const at = await p.evaluate(() => meters.K.bridgeAt(meters.state.set)); await range(p, 0, at.toFixed(1)); },
    tired: async (p, tested) => { await p.waitForTimeout(200); assert.ok(!await tested(), 'a resting battery is not a test'); await p.selectOption('#selLoad', '3'); return -await read(p, 1); },
    oneway: async (p, tested) => {   // what the display says one way round and then the other
      const ol = () => p.evaluate(() => meters.K.probe(meters.state.set).ol); await p.waitForTimeout(200); const one = await ol(); assert.ok(!await tested(), 'one way round is not a test');
      await p.click('#btnSwap'); await until('both ways', tested, () => p.waitForTimeout(100), 90); return one !== await ol() ? 1 : 0;
    },
    hot: async p => -await p.evaluate(() => parseFloat(meters.K.meters(meters.state.set)[0].text)),
    lamps: async p => { await refused(p, async () => {}, 'lamps in a row'); await refused(p, () => p.selectOption('#selWiring', 'parallel'), 'one lamp off'); await refused(p, async () => { await p.click('#live .bob-btn >> nth=2'); await p.click('#btnKettle'); }, 'a melted fuse'); await p.click('#btnKettle'); await p.click('#btnFuse'); },
    mend: async p => { await refused(p, async () => {}, 'the wrong circuit'); await refused(p, () => p.selectOption('#selAmp', 'row'), 'the voltmeter in the way'); await refused(p, () => p.selectOption('#selVolt', 'side'), 'the cell the wrong way round'); await p.selectOption('#selTurn', ''); }
  },
  electro: {
    volt: async p => { await refused(p, () => p.selectOption('#selLeft', 'zinc').then(() => p.selectOption('#selRight', 'silver')), 'no salt bridge'); await refused(p, async () => { await p.selectOption('#selBridge', 'on'); await p.selectOption('#selRight', 'copper'); }, 'zinc and copper'); await p.selectOption('#selRight', 'silver'); },
    salt: async (p, tested) => { await run(p, tested); return read(p, 1); },
    polish: async (p, tested) => { await run(p, tested); return read(p, 0); },
    silver: async p => { await refused(p, async () => { await p.selectOption('#selMetal', 'silver'); await p.selectOption('#selAmps', '2'); }, 'no waiting'); await run(p, solved(p)); }
  },
  callipers: {
    exact: async p => { const to = v => p.locator('#inOpen').evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input')); }, v); await refused(p, async () => {}, 'jaws that are far off'); await refused(p, () => to(2.31), 'the wrong line of the vernier'); await to(2.37); },
    thick: async (p, tested) => { await p.click('#btnGo'); await until('the ratchet', tested, () => p.waitForTimeout(100)); return p.evaluate(() => callipers.E.shown(callipers.state.set)); },
    bulge: async (p, tested) => { await p.click('#btnGo'); await until('the tip on the glass', tested, () => p.waitForTimeout(100)); return p.evaluate(() => callipers.E.shown(callipers.state.set)); },
    cheat: async p => { await p.click('#btnGo'); await p.waitForFunction(() => callipers.state.set.phase === 'done'); return 0; },
    giant: async p => { const fall = async () => { await p.click('#btnGo'); await p.waitForFunction(() => callipers.state.set.phase === 'done'); }; await refused(p, async () => {}, 'no patch'); await refused(p, fall, 'a small drop'); await p.selectOption('#selDrop', '0.5'); await refused(p, fall, 'a drop that is still too small'); await p.selectOption('#selDrop', '0.6'); await fall(); }
  },
  metals: {
    copper: async p => { await refused(p, async () => {}, 'no strip'); await refused(p, () => react(p), 'silver'); await p.click('#live .chip:has-text("Iron")'); await react(p); },
    lilac: async p => { await refused(p, () => react(p), 'copper'); await p.click('#live .chip:has-text("Sodium")'); await refused(p, () => react(p), 'sodium'); await p.click('#live .chip:has-text("Potassium")'); await react(p); },
    sour: async (p, tested) => { await react(p); await until('the paper', tested, () => p.waitForTimeout(100)); return -(await p.evaluate(() => metals.K.SAMPLES[metals.state.free.w.ph.sample])); },
    fizz: async (p, tested) => { await react(p); await until('limewater', tested, () => p.waitForTimeout(100)); return /turns milky/.test(await p.innerText('#seen')) ? 1 : 0; },
    rust: async p => { await react(p); await p.waitForTimeout(1200); return 1; }
  },
  weigh: {
    lighter: async p => { await refused(p, async () => {}, 'nothing mixed'); await refused(p, () => weigh(p), 'a closed bottle'); await p.click('.row-neck .chip:has-text("Open")'); await weigh(p); },
    white: async p => { await refused(p, () => weigh(p, 3), 'a strong flame'); await p.click('.row-flame .chip:has-text("small")'); await refused(p, () => weigh(p, 3), 'too early'); await weigh(p, 2); },
    hot: async p => { await weigh(p); return parseFloat(/([\d.]+)\s*°C/.exec(await p.innerText('#seen'))[1]); },
    fifth: async p => { await weigh(p, 6); return 0; }
  },
  osmosis: {
    hurry: async p => { await refused(p, async () => {}, 'no cube'); await refused(p, () => soak(p), 'a large cold cube'); await p.click('.row-side .chip:has-text("5 mm")'); await p.click('.row-temp .chip:has-text("40")'); await refused(p, () => soak(p), 'weak acid'); await p.click('.row-acid .chip:has-text("0.5")'); await soak(p); },
    still: async p => { await refused(p, async () => {}, 'no strip'); await refused(p, () => soak(p), 'water'); await p.click('.row-c .chip:has-text("0.6")'); await refused(p, () => soak(p), 'a strong solution'); await p.click('.row-c .chip:has-text("0.3")'); await soak(p); },
    sea: async p => { await soak(p); await p.click('.row-c .chip:has-text("1.0")'); await soak(p); return 0; },
    goat: async p => { await p.click('.row-look .chip:has-text("Leaves")'); await soak(p); await p.click('.row-look .chip:has-text("Bark")'); await soak(p); return 0; }
  },
  respire: {
    paint: async p => { await refused(p, async () => {}, 'no waiting'); await refused(p, () => live(p), 'only the indicator'); await p.click('.row-what .chip:has-text("snail")'); await refused(p, () => live(p), 'a snail'); await p.click('.row-what .chip:has-text("plant")'); await refused(p, () => live(p), 'weak light'); await p.click('.row-d .chip:has-text("10 cm")'); await live(p); },
    dough: async p => { await refused(p, async () => {}, 'no waiting'); await refused(p, () => live(p), 'cold water'); await p.click('.row-t .chip:has-text("60")'); await refused(p, () => live(p), 'hot water'); await p.click('.row-t .chip:has-text("40")'); await live(p); },
    alive: async p => { await live(p); return parseFloat(/([\d.]+)\s*°C/.exec(await p.innerText('#seen'))[1]); },
    night: async p => { await p.click('.row-d .chip:has-text("foil")'); await live(p); return 0; }
  },
  environ: {
    equal: async p => { await refused(p, async () => {}, 'dry air'); await refused(p, () => p.click('.row-rh .chip:has-text("70")'), '70 %'); await p.click('.row-rh .chip:has-text("100")'); },
    leaves: async p => { await p.click('.row-from .chip:has-text("north")'); await p.click('.row-force .chip:has-text("Strong")'); return 1; },
    castle: async p => { for (const x of ['Clay', 'Loam', 'Sand']) { await p.click(`.row-type .chip:has-text("${x}")`); await seep(p); } return 0; },
    deep: async p => { for (const x of ['river', 'pond', 'lake']) { await p.click(`.row-place .chip:has-text("${x}")`); await seep(p); } return 2; }
  },
  traits: {
    hidden: async p => { const gene = (row, i) => p.locator(`.row-${row} .chip`).nth(i).click(); await refused(p, async () => {}, 'no cross'); await refused(p, () => sow(p), 'two pure plants'); await gene('b', 2); await refused(p, () => sow(p), 'a green parent'); await gene('b', 1); await refused(p, () => sow(p), 'one parent without y'); await gene('a', 1); await sow(p); },
    pink: async p => { const gene = (row, i) => p.locator(`.row-${row} .chip`).nth(i).click(); await refused(p, async () => {}, 'no cross'); await refused(p, () => sow(p), 'two pink plants'); await gene('a', 0); await refused(p, () => sow(p), 'red and pink'); await gene('b', 2); await sow(p); },
    gaps: async p => { for (const x of ['Blood', 'Hand', 'tongue']) { await p.click(`.row-feature .chip:has-text("${x}")`); await p.waitForTimeout(400); } return 1; },
    carrier: async p => { await p.click('.row-view .chip:has-text("genes")'); return 1; }
  },
  slides: {
    shell: async p => { await refused(p, async () => {}, 'thin walls'); await refused(p, () => p.click('.chip[data-v="col"]'), 'thick corners'); await p.click('.chip[data-v="scl"]'); },
    egg: async p => { await refused(p, async () => {}, 'no tap'); await refused(p, () => tapOn(p, 'antrum', 700), 'the space with liquid'); await tapOn(p, 'eggcell', 500); },
    ill: async p => { await refused(p, async () => {}, 'no tap'); await refused(p, () => tapOn(p, 'whitecell', 60), 'a white cell'); await refused(p, () => tapOn(p, 'redcell', 40), 'a healthy red cell'); await tapOn(p, 'malariaring', 40); },
    maize: async p => { await refused(p, async () => {}, 'a ring of bundles'); await refused(p, () => p.click('.chip[data-v="mroot"]'), 'a root'); await p.click('.chip[data-v="mstem"]'); }
  },
  body: {
    balloons: async p => { await refused(p, async () => {}, 'no movement'); await refused(p, () => beat(p), 'a jar with a hole'); await p.click('.row-type .chip:has-text("blocked")'); await refused(p, () => beat(p), 'a blocked tube'); await p.click('.row-type .chip:has-text("airtight")'); await refused(p, () => beat(p), 'the sheet pushed up'); await p.click('.row-push .chip:has-text("down")'); await beat(p); },
    kick: async p => { await refused(p, async () => {}, 'no tap'); await refused(p, () => beat(p), 'a tight leg'); await p.click('.row-leg .chip:has-text("loosely")'); await refused(p, () => beat(p), 'the kneecap'); await p.click('.row-spot .chip:has-text("below")'); await beat(p); },
    braille: async p => { for (const x of ['forearm', 'palm', 'fingertip']) { await p.click(`.row-place .chip:has-text("${x}")`); await beat(p); } return 1; },
    dot: async p => { await beat(p); return 2; }
  },
  animals: {
    dolphin: async p => { for (const x of ['breathes', 'young']) { await p.click(`.row-look .chip:has-text("${x}")`); await glass(p); await p.waitForTimeout(500); } return 2; },
    rings: async p => { await refused(p, async () => {}, 'no look'); await refused(p, () => glass(p), 'the skin'); await refused(p, () => p.click('.row-look .chip:has-text("ings")'), 'a roundworm'); await p.click('.row-of .chip:has-text("earthworm")'); await p.waitForTimeout(100); },
    pad: async p => { await refused(p, async () => {}, 'no look'); await refused(p, () => glass(p), 'the back teeth'); await refused(p, () => p.click('.row-look .chip:has-text("upper jaw")'), 'a rat'); await p.click('.row-of .chip:has-text("sheep")'); await p.waitForTimeout(100); },
    wing: async p => { await p.click('.row-look .chip:has-text("upper part")'); for (const x of ['bird', 'bat', 'butterfly']) { await p.click(`.row-of .chip:has-text("${x}")`); await glass(p); await p.waitForTimeout(500); } return 1; },
    pump: async p => { await refused(p, async () => {}, 'no look'); await refused(p, () => glass(p), 'the blood vessel'); await refused(p, () => p.click('.row-look .chip:has-text("wall")'), 'a thin wall'); await p.click('.row-of .chip:has-text("left ventricle")'); await p.waitForTimeout(100); }
  },
  flowers: {
    night: async p => { await refused(p, async () => {}, 'no look'); await refused(p, () => lens(p), 'the petals'); await refused(p, () => p.click('.row-look .chip:has-text("scent")'), 'a flower that smells by day'); await p.click('.row-of .chip:has-text("baobab")'); await p.waitForTimeout(100); },
    stone: async p => { await refused(p, async () => {}, 'no look'); await refused(p, () => lens(p), 'the wall'); await refused(p, () => p.click('.row-look .chip:has-text("cut open")'), 'a tomato'); await p.click('.row-of .chip:has-text("mango")'); await p.waitForTimeout(100); },
    travel: async p => { for (const x of ['guava', 'dandelion', 'maple']) { await p.click(`.row-of .chip:has-text("${x}")`); await lens(p); await p.waitForTimeout(500); } return 1; },
    blue: async p => { await refused(p, async () => {}, 'no look'); await refused(p, () => lens(p), 'the shape'); await refused(p, () => p.click('.row-look .chip:has-text("iodine")'), 'the young root'); await p.click('.row-of .chip:has-text("food store")'); await p.waitForTimeout(100); },
    hidden: async p => { await refused(p, async () => {}, 'no look'); await refused(p, () => lens(p), 'the number'); await refused(p, () => p.click('.row-look .chip:has-text("where the seed leaves")'), 'castor'); await p.click('.row-of .chip:has-text("pea")'); await p.waitForTimeout(100); }
  },
  dna: {
    unseen: async p => { await refused(p, async () => {}, 'no look'); await refused(p, () => scope(p), 'the alcohol'); await p.click('.row-look .chip:has-text("diphenylamine")'); await p.waitForTimeout(100); },
    quiet: async p => { await refused(p, async () => {}, 'no look'); await refused(p, () => scope(p), 'the letters'); await refused(p, () => p.click('.row-look .chip:has-text("chain")'), 'another amino acid'); await refused(p, () => p.click('.row-of .chip b:text-is("GAG")'), 'no change'); await p.click('.row-of .chip b:text-is("GAA")'); await p.waitForTimeout(100); },
    comma: async p => { await refused(p, async () => {}, 'no look'); await refused(p, () => scope(p), 'the colour'); await refused(p, () => p.click('.row-look .chip:has-text("shape")'), 'a round one'); await p.click('.row-of .chip:has-text("Vibrio")'); await p.waitForTimeout(100); },
    water: async p => { await refused(p, async () => {}, 'no look'); await refused(p, () => scope(p), 'water that was not boiled'); await refused(p, () => p.click('.row-of .chip:has-text("never opened")'), 'a closed dish'); await p.click('.row-of .chip:has-text("boiled")'); await p.waitForTimeout(100); },
    jar: async p => { await p.click('.row-look .chip:has-text("warm room")'); for (const x of ['canned', 'fridge', 'vinegar']) { await p.click(`.row-of .chip:has-text("${x}")`); await scope(p); await p.waitForTimeout(500); } return 1; }
  },
  leaves: {
    gone: async p => { await refused(p, async () => {}, 'no look'); await refused(p, () => leaf(p), 'the stem of a bean'); await refused(p, () => p.click('.row-look .chip >> nth=0'), 'the leaf of a bean'); await p.click('.row-of .chip:has-text("prickly pear")'); await p.waitForTimeout(100); },
    tank: async p => { await refused(p, async () => {}, 'no look'); await refused(p, () => leaf(p), 'the wax of a bean'); await refused(p, () => p.click('.row-look .chip:has-text("inside")'), 'the inside of a bean'); await p.click('.row-of .chip:has-text("aloe")'); await p.waitForTimeout(100); },
    raft: async p => { await refused(p, async () => {}, 'no look'); await refused(p, () => leaf(p), 'one pore'); await refused(p, () => p.click('.row-look .chip:has-text("upper")'), 'the upper side of a bean'); await p.click('.row-of .chip:has-text("water lily")'); await p.waitForTimeout(100); },
    cork: async p => { await p.click('.row-look .chip:has-text("glass of water")'); for (const x of ['prickly pear', 'bean', 'hyacinth']) { await p.click(`.row-of .chip:has-text("${x}")`); await leaf(p); await p.waitForTimeout(500); } return 0; },
    slow: async p => { await p.click('.row-look .chip:has-text("5 hours")'); for (const x of ['water lily', 'bean', 'oleander']) { await p.click(`.row-of .chip:has-text("${x}")`); await leaf(p); await p.waitForTimeout(500); } return 2; }
  },
  growth: {
    lean: async p => { await refused(p, async () => {}, 'no waiting'); await refused(p, () => sprout(p), 'a foil cap'); await p.click('.row-seed .chip:has-text("nothing")'); await refused(p, () => sprout(p), 'a turning pot'); await p.click('.row-light .chip:has-text("still")'); await sprout(p); },
    stone: async p => { await sprout(p); await p.click('.row-run .chip:has-text("2")'); await sprout(p); return 0; },
    bush: async p => { await refused(p, async () => {}, 'no waiting'); await refused(p, () => sprout(p), 'a plant with its tip'); await p.click('.row-plant .chip:has-text("plain")'); await refused(p, () => sprout(p), 'too few days'); await p.click('.row-day .chip:has-text("12")'); await sprout(p); },
    bean: async p => { await sprout(p); await p.click('.row-part .chip:has-text("Shoot")'); await p.waitForTimeout(400); return 0; }
  },
  organic: {
    vinegar: async p => { await test(p); return (await p.innerText('#seen')).includes('fizz') ? 1 : 0; },
    mirror: async p => { await refused(p, async () => {}, 'no test'); await refused(p, () => test(p), 'ethanol'); await p.click('#live [data-v=propanone]'); await refused(p, () => test(p), 'propanone'); await p.click('#live [data-v=ethanal]'); await test(p); },
    sweet: async p => { await refused(p, () => test(p), 'sucrose without acid'); await p.click('#live [data-v=iodine]'); await refused(p, () => test(p), 'iodine'); await p.click('#live [data-v=hydro]'); await test(p); },
    foam: async p => { await refused(p, () => test(p), 'water'); await p.click('#live [data-v=naoh]'); await refused(p, () => test(p), 'not long enough'); await p.click('#live [data-v="30"]'); await test(p); },
    bright: async p => { await refused(p, () => test(p), 'a warm beaker'); await p.click('#live [data-v="15"]'); await refused(p, () => test(p), 'a cool beaker'); await p.click('#live [data-v="3"]'); await test(p); }
  },
  equilibrium: {
    mood: async p => { await refused(p, () => tipped(p), 'ice water'); await p.click('.row-t .chip:has-text("30")'); await refused(p, () => tipped(p), 'warm water'); await p.click('.row-add .chip >> nth=1'); await tipped(p); },
    fade: async p => { await refused(p, async () => {}, 'no drops'); await refused(p, () => tipped(p), 'water'); await p.click('.row-add .chip >> nth=0'); await refused(p, () => tipped(p), 'more iron'); await p.click('.row-add .chip >> nth=2'); await tipped(p); },
    return: async p => { await p.click('.row-stage .chip >> nth=2'); await tipped(p); return (await p.innerText('#seen')).trim() === 'Blue' ? 1 : 0; },
    softer: async p => { await p.click('.row-g .chip:has-text("2")'); await tipped(p); return parseFloat(/([\d.]+)\s*$/.exec(await p.innerText('#seen'))[1]); }
  },
  hardwater: {
    bubbles: async p => { await refused(p, async () => {}, 'no shaking'); await refused(p, () => shaken(p), 'soap'); await p.click('.row-wash .chip >> nth=1'); await shaken(p); },
    rain: async p => { await shaken(p); return parseFloat(/([\d.]+)\s*\S*$/.exec((await p.innerText('#seen')).trim())[1]); },
    kettle: async p => { await refused(p, () => shaken(p), 'permanent'); await p.click('.row-water .chip >> nth=2'); await refused(p, () => shaken(p), 'both'); await p.click('.row-water .chip >> nth=0'); await shaken(p); },
    thrift: async p => { for (const i of [0, 1, 2]) { await p.click(`.row-how .chip >> nth=${i}`); await refused(p, () => shaken(p), 'treatment ' + i); } await p.click('.row-how .chip >> nth=3'); await shaken(p); }
  },
  electrodes: {
    wake: async p => { await refused(p, () => flowed(p), 'cold'); await p.click('.row-check .chip >> nth=1'); await flowed(p); },
    bleach: async p => { await flowed(p); return electrodesSeen(p); },
    coat: async p => { await refused(p, async () => {}, 'no current'); for (const i of [0, 1, 2]) { await p.click(`.row-liquid .chip >> nth=${i}`); await refused(p, () => flowed(p), 'solution ' + i); } await p.click('.row-liquid .chip >> nth=3'); await flowed(p); },
    blue: async p => { await refused(p, () => flowed(p), 'carbon'); await p.click('.row-pair .chip >> nth=1'); await flowed(p); }
  },
  gases: {
    float: async p => { await refused(p, async () => {}, 'no gas yet'); await refused(p, () => caught(p), 'over water'); await p.click('.row-check .chip >> nth=4'); await refused(p, () => caught(p), 'mouth up'); await p.click('.row-check .chip >> nth=5'); await caught(p); },
    heavy: async p => { await caught(p); return (await p.innerText('#seen')).includes('whole jar') ? 1 : 0; },
    dew: async p => { for (const i of [0, 1, 3, 4]) { await p.click(`.row-dryer .chip >> nth=${i}`); await refused(p, () => caught(p), 'tube ' + i); } await p.click('.row-dryer .chip >> nth=2'); await caught(p); },
    double: async p => { await refused(p, () => caught(p), '10 mL'); await p.click('.row-powder .chip >> nth=1'); await refused(p, () => caught(p), 'more powder'); await p.click('.row-ml .chip >> nth=3'); await caught(p); }
  },
  plan: {
    fair: async p => { await refused(p, async () => {}, 'nothing changed'); await refused(p, () => carried(p), 'different volumes'); await p.click('.row-keep .chip:has-text("volume")'); await refused(p, async () => {}, 'not done yet'); await carried(p); },
    salty: async p => { await carried(p); return -await p.evaluate(() => { const r = plan.K.carry('dough', plan.state.free.h, plan.state.free.plan).runs[0].read; return r[1] - r[0]; }); },
    blue: async p => { await refused(p, async () => {}, 'a white powder'); await p.click('.plan-list .chip:has-text("all the water")'); await refused(p, () => carried(p), 'no crystals yet'); await p.click('.row-steps .chip:has-text("at the edge")'); await carried(p); },
    dark: async p => { await refused(p, async () => {}, 'dark'); await p.click('.row-circuit .chip:has-text("all in one loop")'); await refused(p, () => carried(p), 'all in one loop'); await p.click('.row-circuit .chip:has-text("Ammeter in one loop")'); await carried(p); }
  },
  catalyst: {
    quick: async p => {
      const clock = async s => { await p.click('#btnGo'); await p.waitForTimeout(s * 1000); await p.click('#btnGo'); };
      await refused(p, () => clock(1), 'a clear liquid'); await p.click('.row-v .chip:has-text("25")'); await p.click('.row-t .chip:has-text("40")'); await clock(8); await p.click('#btnPuzzle');
    },
    stain: async p => { await refused(p, async () => {}, 'no washing'); await refused(p, () => mixed(p), 'soap in cold water'); await p.click('.row-soap .chip >> nth=0'); await refused(p, () => mixed(p), 'enzymes in cold water'); await p.click('.row-t .chip:has-text("80")'); await refused(p, () => mixed(p), 'enzymes in hot water'); await p.click('.row-t .chip:has-text("50")'); await mixed(p); },
    speedy: async p => { await mixed(p); return parseFloat(/([\d.]+)\s*cm³/.exec(await p.innerText('#seen'))[1]); },
    cooked: async p => { await mixed(p); return parseFloat(/([\d.]+)\s*mm/.exec(await p.innerText('#seen'))[1]); }
  },
  crystals: {
    snow: async p => { await refused(p, async () => {}, 'nothing mixed'); await refused(p, () => grow(p), 'sodium nitrate'); await p.click('#live [data-v=chloride]'); await refused(p, () => grow(p), 'sodium chloride'); await p.click('#live [data-v=sulfate]'); await grow(p); },
    black: async p => { await refused(p, async () => {}, 'nothing stirred'); await refused(p, () => grow(p), 'too little powder'); await p.click('#live [data-v="4"]'); await grow(p); },
    giant: async p => { await refused(p, async () => {}, 'nothing cooled'); await refused(p, () => grow(p), 'ice water'); await p.click('#live [data-v=slow]'); await grow(p); },
    early: async p => { await grow(p); return -await p.evaluate(() => parseFloat(document.querySelector('#seen').innerText.match(/(\d+)\D*°C/)[1])); },
    save: async p => { await refused(p, async () => {}, 'nothing weighed'); await refused(p, () => grow(p), 'far too much water'); await p.click('#live [data-v=ice]'); await refused(p, () => grow(p), 'too much water'); await p.click('#live [data-v="20"]'); await grow(p); }
  },
  synthesis: {
    gold: async p => { await refused(p, async () => {}, 'nothing mixed'); await refused(p, () => made(p), 'too much benzaldehyde'); await p.click('#live [data-v=ketone]'); await refused(p, () => made(p), 'too much propanone'); await p.click('#live [data-v=two]'); await made(p); },
    white: async p => { await refused(p, async () => {}, 'nothing done'); await refused(p, () => made(p), 'no zinc'); await p.click('#live [data-v=with]'); await made(p); },
    fade: async p => { await refused(p, async () => {}, 'nothing added'); await refused(p, () => made(p), 'a few drops'); await p.click('#live [data-v=enough]'); await made(p); },
    bottle: async p => { await made(p); return (await p.innerText('#seen')).includes('yellow solid') ? 1 : 0; }
  },
  mixtures: {
    ghost: async p => { await mix(p); return (await p.innerText('#seen')).includes('bright path') ? 1 : 0; },
    ink: async p => { await mix(p); return p.evaluate(() => (mixtures.state.free.w.dyes.ink === 3 ? 1 : 0)); },
    frost: async p => { await refused(p, async () => {}, 'nothing done'); await refused(p, () => mix(p), 'a separating funnel'); await p.click('#live [data-v=sublime]'); await mix(p); },
    friends: async p => { await refused(p, () => mix(p), 'nothing added'); await p.click('#live [data-v=sugar]'); await refused(p, () => mix(p), 'sugar'); await p.click('#live [data-v=eggYolk]'); await mix(p); },
    mud: async p => { await refused(p, () => mix(p), 'no alum'); await p.click('#live [data-v="60"]'); await refused(p, () => mix(p), 'too much alum'); await p.click('#live [data-v="30"]'); await mix(p); }
  },
  columns: {
    empty: async p => { await refused(p, async () => {}, 'no plate yet'); await refused(p, () => plate(p), 'daylight'); await p.click('#live [data-v=iodine]'); await plate(p); },
    awake: async p => { await plate(p); return p.evaluate(() => (columns.state.free.w.tablet.x === 1 ? 1 : 0)); },
    climb: async p => { await refused(p, () => plate(p), 'a weak solvent'); await p.click('#live [data-v="20"]'); await refused(p, () => plate(p), 'nearly half'); await p.click('#live [data-v="40"]'); await plate(p); },
    squeeze: async p => { await refused(p, () => plate(p), 'a strong solvent'); await p.click('#live [data-v="40"]'); await refused(p, () => plate(p), 'two peaks touch'); await p.click('#live [data-v="20"]'); await plate(p); },
    gone: async p => { await refused(p, () => plate(p), 'too early'); await p.click('#live [data-v="25"]'); await refused(p, () => plate(p), 'not the first plate'); await p.click('#live [data-v="20"]'); await plate(p); }
  },
  testtube: {
    gold: async p => { await refused(p, async () => { await p.click('.bottle.naoh'); await clicks(p, '#btnDrop', 3); await p.waitForTimeout(500); }, 'a white solid'); await p.click('#btnPuzzleAgain'); await p.click('.bottle.ki'); await clicks(p, '#btnDrop', 3); await p.waitForTimeout(500); },
    deep: async p => { await refused(p, async () => { await p.click('.bottle.ammonia'); await clicks(p, '#btnDrop', 2); await p.waitForTimeout(500); }, 'a pale blue solid'); await until('deep blue', solved(p), async () => { await p.click('#btnDrop'); await p.waitForTimeout(350); }); },
    fire: async (p, tested) => { await p.click('#btnStart'); await p.click('#probes .btn:has-text("Glowing splint")'); await until('the splint', tested, () => p.waitForTimeout(100)); return (await p.locator('#result.none').count()) ? 0 : 1; },
    starch: async (p, tested) => { await clicks(p, '#btnDrop', 4); await until('iodine', tested, () => p.waitForTimeout(100)); return /blue-black/.test(await p.innerText('#seen')) ? 1 : 0; }
  }
};
async function weigh(p, times = 1) { for (let i = 0; i < times; i++) { await p.click('#btnGo'); await p.waitForFunction(() => !weigh.state.free.busy, null, { timeout: SLOW }); } }
async function soak(p) { await p.click('#btnGo'); await p.waitForFunction(() => !osmosis.state.free.busy, null, { timeout: SLOW }); await p.waitForTimeout(400); }
async function seep(p) { await p.click('#btnGo'); await p.waitForFunction(() => !environ.state.free.busy, null, { timeout: SLOW }); await p.waitForTimeout(400); }
async function sow(p) { await p.click('#btnGo'); await p.waitForFunction(() => !traits.state.free.busy, null, { timeout: SLOW }); await p.waitForTimeout(200); }
// Prepared slides: bring a part under the middle of the eyepiece and tap it
async function tapOn(p, part, width) { await p.evaluate(([part, width]) => slides.look(...slides.place(part), width), [part, width]); const b = await p.locator('#viewHit').boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); }
async function beat(p) { await p.click('#btnGo'); await p.waitForFunction(() => !body.state.free.busy, null, { timeout: SLOW }); await p.waitForTimeout(400); }
async function live(p) { await p.click('#btnGo'); await p.waitForFunction(() => !respire.state.free.busy, null, { timeout: SLOW }); await p.waitForTimeout(400); }
async function sprout(p) { await p.click('#btnGo'); await p.waitForFunction(() => !growth.state.free.busy, null, { timeout: SLOW }); await p.waitForTimeout(400); }
async function tipped(p) { await p.click('#btnGo'); await p.waitForFunction(() => !equilibrium.state.free.busy, null, { timeout: SLOW }); await p.waitForTimeout(300); }
async function shaken(p) { await p.click('#btnGo'); await p.waitForFunction(() => !hardwater.state.free.busy, null, { timeout: SLOW }); await p.waitForTimeout(300); }
async function flowed(p) { await p.click('#btnGo'); await p.waitForFunction(() => !electrodes.state.free.busy, null, { timeout: SLOW }); await p.waitForTimeout(300); }
async function caught(p) { await p.click('#btnGo'); await p.waitForFunction(() => !gases.state.free.busy, null, { timeout: SLOW }); await p.waitForTimeout(300); }
async function carried(p) { await p.click('#btnGo'); await p.waitForFunction(() => !plan.state.free.busy, null, { timeout: SLOW }); await p.waitForTimeout(300); }
async function electrodesSeen(p) { return (await p.innerText('#seen')).includes('bleached') ? 1 : 0; }
async function mixed(p) { await p.click('#btnGo'); await p.waitForFunction(() => !catalyst.state.free.busy, null, { timeout: SLOW }); await p.waitForTimeout(400); }
async function react(p) { await p.click('#btnGo'); await p.waitForFunction(() => metals.state.free.phase === 'done', null, { timeout: SLOW }); }
async function test(p) { await p.click('#btnGo'); await p.waitForFunction(() => organic.state.free.phase === 'done', null, { timeout: SLOW }); }
async function grow(p) { await p.click('#btnGo'); await p.waitForFunction(() => crystals.state.free.phase === 'done', null, { timeout: SLOW }); }
async function made(p) { await p.click('#btnGo'); await p.waitForFunction(() => synthesis.state.free.phase === 'done', null, { timeout: SLOW }); }
async function plate(p) { await p.click('#btnGo'); await p.waitForFunction(() => columns.state.free.phase === 'done', null, { timeout: SLOW }); }
async function mix(p) { await p.click('#btnGo'); await p.waitForFunction(() => mixtures.state.free.phase === 'done', null, { timeout: SLOW }); }
async function seen(p, words) { await p.waitForTimeout(3500); const s = await p.innerText('#panelSalt'); return words.test(s) ? 1 : 0; }
async function loudest(p, from, to) {
  for (let at = from; at <= to; at += 0.5) { await range(p, 0, at); await p.click('#btnPuzzle'); if (await p.locator('.told.good').count()) return; }
  assert.fail('no loud place between ' + from + ' and ' + to);
}

const look = p => p.evaluate(() => { const s = q => [...document.querySelectorAll(q)].map(e => e.innerText).join('\n'); return { goal: s('#panelDiscover'), reply: s('#panelAnswer'), live: s('#live, #more') }; });
const still = b => JSON.stringify(b, (k, v) => (['th', 'om', 't', 'time', 'from', 'sum', 'start', 'f'].includes(k) && typeof v !== 'string' ? undefined : v));   // without what goes on moving

(async () => {
  const browser = await chromium.launch(), only = process.argv[2], part = /^(\d+)\/(\d+)$/.exec(only);
  // Part 2/3 is every third lab, from the second one on. GitHub runs the parts side by side (.github/workflows/test.yml).
  const chosen = Object.keys(SOLVE).filter((id, i) => part ? i % part[2] === part[1] - 1 : !only || only === id);
  assert.ok(chosen.length, `no lab for "${only}"`);
  let count = 0;
  for (const id of chosen) {
    const url = pathToFileURL(path.join(site, 'public', labs[id].file)).href;
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } }), errors = []; context.setDefaultTimeout(8000);
    if (HURRY[id]) await context.addInitScript(hurry, HURRY[id]);
    const p = await context.newPage(); p.on('pageerror', e => errors.push(e.message));
    await p.goto(url + '#explore');
    if (await p.getAttribute('body', 'data-mode') !== 'explore') await p.click('#tabExplore');
    await p.waitForTimeout(400);   // some labs write their first readings only when the first picture is drawn
    const before = await p.locator('main').innerText();
    await p.click('#tabDiscover');
    const ids = await p.$$eval('[data-puzzle]', x => x.map(e => e.dataset.puzzle));
    assert.deepStrictEqual(ids, Object.keys(SOLVE[id]), id + ': every puzzle needs a solution here');

    for (const name of ids) {
      const at = id + ' ' + name, solve = SOLVE[id][name];
      if ((await state(p)).now !== name) await p.click(`[data-puzzle=${name}]`);
      const things = await p.locator('[data-thing]').count(), good = () => p.locator('.told.good').count();
      if (!things && !await p.locator('[data-answer]').count()) {
        await solve(p);
        if (!await good()) await p.click('#btnPuzzle');
        assert.ok(await good(), `${at}: not solved. It says: ${await said(p)}`);
      } else {
        let right;
        await p.click('[data-answer="0"]');
        assert.ok(await said(p) && !await good(), at + ': an answer before testing was not refused');
        if (things) {
          const found = [];
          for (let i = 0; i < things; i++) {
            if (i) await p.click(`[data-thing="${i}"]`);
            found.push(await solve(p, async () => /✓/.test(await p.locator(`[data-thing="${i}"]`).innerText())));
          }
          right = found.indexOf(Math.max(...found));
          assert.strictEqual(found.filter(x => x === found[right]).length, 1, `${at}: the test does not tell them apart: ${found}`);
        } else right = await solve(p);
        await p.waitForTimeout(400);
        const wrong = right ? 0 : 1;
        await p.click(`[data-answer="${wrong}"]`);
        assert.ok(await said(p) && !await good() && await p.locator(`[data-answer="${wrong}"]`).isDisabled(), at + ': a wrong answer was taken');
        const was = await look(p), b = still(await bench(p));
        await p.reload(); await p.waitForTimeout(200);
        assert.deepStrictEqual((await look(p)).goal + (await look(p)).reply, was.goal + was.reply, at + ': a reload changed the puzzle');
        assert.strictEqual(still(await bench(p)), b, at + ': a reload changed the bench');
        await p.click(`[data-answer="${right}"]`);
        assert.ok(await good(), `${at}: the right answer was refused: ${await said(p)}`);
      }
      count++;
      const was = await look(p);
      await p.reload();
      assert.deepStrictEqual((await look(p)).reply, was.reply, at + ': a reload lost the solved puzzle');
    }
    assert.strictEqual(await p.locator('.puzzle.won').count(), ids.length, id + ': all puzzles should be ticked');

    // Leaving gives back the bench of Explore Mode. A practical is left as it was.
    await p.click('#tabExplore'); await p.waitForTimeout(400);
    assert.strictEqual(await p.locator('main').innerText(), before, id + ': the Explore bench changed');
    await p.click('#tabExam');
    await p.locator('#st0 input[type=radio]').first().check();
    for (const e of await p.locator('#st0 input[type=number]').all()) if (await e.isVisible()) await e.fill('3');
    await p.click('#btnLock');
    const step = () => p.evaluate(() => [document.body.dataset.step, document.body.dataset.mode, document.getElementById('panelExam').innerText].join('\n')), work = await step();
    await p.click('#tabDiscover'); await p.click('#btnPuzzleAgain'); await p.reload();
    assert.ok(await p.isVisible('#panelDiscover'), id + ': a reload left Discover');
    assert.strictEqual(await p.isVisible('#panelExam'), false, id + ': the practical shows in Discover');
    await p.click('#tabExam');
    assert.strictEqual(await step(), work, id + ': Discover changed the practical');
    assert.strictEqual(await p.isVisible('#panelDiscover'), false);

    // A new visit through a link to one puzzle; the ticks are still there
    await p.close();
    const q = await context.newPage(); q.on('pageerror', e => errors.push(e.message));
    await q.goto(url + '#discover-' + ids[1]);
    assert.strictEqual((await state(q)).now, ids[1], id + ': the link did not open its puzzle');
    assert.strictEqual(await q.locator('.puzzle.won').count(), ids.length, id + ': the ticks were lost');

    // Nothing is cut off on a small phone, in any language
    await q.setViewportSize({ width: 360, height: 740 });
    for (const lang of await q.$$eval('#langSelect option, select.lang option, header select option', o => o.map(x => x.value))) {
      await q.locator('header select').selectOption(lang);
      for (const name of ids) {
        await q.click(`[data-puzzle=${name}]`);
        const wide = await q.evaluate(() => [document.documentElement.scrollWidth > innerWidth && 'page', ...[...document.querySelectorAll('.mode-tab, #panelDiscover *, #panelAnswer *')].filter(e => e.scrollWidth > e.clientWidth + 1 && e.clientWidth && getComputedStyle(e).display !== 'inline').map(e => e.className + ': ' + e.innerText)].filter(Boolean));
        assert.deepStrictEqual(wide, [], `${id} ${name} in ${lang}: too wide`);
      }
    }
    assert.deepStrictEqual(errors, [], id);
    await context.close();
    console.log('ok', id, ids.join(', '));
  }
  await browser.close();
  console.log(count + ' puzzles solved');
})().catch(e => { console.error(e); process.exit(1); });
