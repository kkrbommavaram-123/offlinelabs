// Plays the physics labs whose bench is worked by hand, reading by reading: mirrors, motion, waves, pressure, density, stretch, forces, photo, magnets, transfer and callipers.
// Each play works the bench with its own buttons and sliders and reads what the scale shows, rounded as far as a student can read it.
const DONE = require('../done.js');
const use = f => ({ E: require(`../../../${f}-lab/src/practicals.js`), K: require(`../../../${f}-lab/src/kernel.js`) });
const copy = x => JSON.parse(JSON.stringify(x));

const pick = (s, n, row = 0) => s.p.locator('#live .bobs').nth(row).locator('button').nth(n).click(), go = s => s.p.click('#btnGo');
const slide = (s, id, v) => s.slide(s.p.locator('#' + id), v), set = s => s.see(() => L.state.set);
const over = 0.5;   // seconds before the right moment: from here on the clock moves in small steps
// Starts the bench, if it does not run already, and waits until it stops by itself
async function run(s) {
  if (await s.see(() => !['go', 'running'].includes(L.state.set.phase))) await go(s);
  for (let i = 0; !await s.see(() => ['done', 'stopped'].includes(L.state.set.phase)); i++) { if (i > 600) await s.stop('the bench never comes to an end'); await s.wait(1000); }
}
// Stops the watch at the right moment. The film runs slowly when that moment comes soon
async function time(s) {
  const due = await s.see(() => L.E.due(L.state.set)); if (due < 4) await s.p.locator('#live .film button').first().click();
  await go(s); if (!await s.see(() => L.state.set.watch.on)) await s.p.click('#btnWatch');
  for (let left; (left = await s.see(due => { const q = L.state.set; return (due - L.E.watchOf(q)) / q.speed; }, due)) > 0.01;) await s.wait(1000 * (left > over ? left - over / 2 : left));
  await s.p.click('#btnWatch');
}
const wrong = (r, bad) => r.map((v, n) => (bad && !n ? Number((v * 1.1 + 1).toFixed(2)) : v));   // a slip in the first reading
const round = (r, digits) => r.map((v, n) => Number(v.toFixed([].concat(digits)[n])));

// The graph and the answers. The line goes through the readings, and the answers follow from the line as it lies on the page
async function finish(s, lab, E, next) {
  const { p, id } = s, exam = () => s.see(() => L.state.exam); await p.click('#btnToPlot'); const e = await exam(), P = E.PRACTICALS[id]; let line = null;
  if (await s.step() === '3') {
    const ideal = copy(e); DONE[lab]().fill(ideal); if (ideal.by) await p.locator('#scales button').nth(E.SCALES.indexOf(ideal.by)).click();
    const own = await s.lay([].concat(ideal.line), next); line = E.drawn(id, lab === 'mirrors' ? own[0] : own); await p.click('#btnToCalc');
  }
  await s.at(4);
  for (const a of P.answers(e.h, e.rows)) { const box = p.locator(`[id="ans-${a.id}"]`); if (a.list) await box.selectOption(String(a.value)); else await box.fill(s.minus(a) + a.from(line, e.h, e.rows).toFixed(a.digits)); }
}
// The usual practical: for each value of the list, work(x, n) sets the bench up and gives what is read
const usual = (lab, work, next = () => ' ') => async s => {
  const { E, K } = use(lab), P = E.PRACTICALS[s.id]; await s.begin(20); const h = await s.see(() => L.state.exam.h);
  for (const [n, x] of (P.list || []).entries()) await s.row(async bad => { await pick(s, n); await s.type(wrong(await work(s, { E, K, P, x, n, h }), bad)); });
  await finish(s, lab, E, next);
};

const mirrors = async s => {
  const { E, K } = use('mirrors'), { p, id } = s, P = E.PRACTICALS[id], digits = { angle: 0, tape: 0, fine: 2 }[P.cfg] ?? 1; await s.begin(20);
  for (const [n, x] of P.list.entries()) {
    await pick(s, n); if (!E.takes(id, x)) { await s.type([45]); await s.want(s.count); continue; }   // no light leaves the block: there is nothing to read
    await s.row(async bad => {
      await pick(s, n); const r = [];
      for (const [i, eye] of E.eyes(P.setup(await s.see(() => L.state.exam.h)).kind).entries()) {
        if (eye) await pick(s, i, 1);
        if (K.FOCUS[id]) { await slide(s, 'inPlace', await s.see(() => L.K.target(L.state.set))); if (!/\bok\b/.test(await p.getAttribute('#tell', 'class'))) await s.stop('the image does not get sharp'); }
        r.push(Number((await s.see(() => L.K.reads(L.state.set))).toFixed(digits)));
      }
      await s.type(wrong(r, bad));
    });
  }
  await finish(s, 'mirrors', E);
};

const motion = usual('motion', async (s, { E, P }) => {
  if (E.timed(s.id)) await time(s); else if (s.id !== 'ticker' || !s.count) await run(s);   // one strip of paper holds all the dots
  return round([await s.see(() => L.E.reads(L.state.set))], P.digits);
});

const waves = usual('waves', async (s, { E, P }) => {
  const { kind, phase } = await set(s);
  if (E.timed(kind)) await time(s);
  else if (E.tuned(kind)) { if (phase === 'rest') await go(s); await slide(s, kind === 'loops' ? 'inTurn' : 'inPos', (await s.see(() => L.E.due(L.state.set))).toFixed(1)); await s.wait(300); }
  else if (phase !== 'done') await run(s);
  return round([await s.see(() => L.E.reads(L.state.set))], P.digits);
});

const pressure = usual('pressure', async (s, { P }) => {
  if ((await set(s)).phase !== 'done') await run(s);
  return (await s.see(() => L.E.reads(L.state.set))).map((v, n) => (P.unit[n] === 'mL' ? Math.round(v / 5) * 5 : Number(v.toFixed(1))));
});

const density = usual('density', async (s, { P }) => { if (s.id === 'bars') await run(s); return round(await s.see(() => L.E.reads(L.state.set)), P.digits); });

const stretch = usual('stretch', async (s, { P }) => {
  const q = await set(s); if (q.phase === 'go' || (q.phase === 'rest' && q.to)) await run(s);
  if (q.kind === 'wire') { await slide(s, 'inScrew', (await s.see(() => L.K.needs(L.state.set))).toFixed(2)); if (!await s.see(() => L.K.level(L.state.set))) await s.stop('the spirit level does not get level'); }
  return round(await s.see(() => L.E.reads(L.state.set)), P.digits);
});

const forces = usual('forces', async (s, { E, h, x }) => {
  const { p, id, see } = s, tell = async () => { if (!/\bok\b/.test(await p.getAttribute('#tell', 'class'))) await s.stop('the bench does not come to rest'); };
  if (id === 'lever') { await slide(s, 'inPos', (await see(() => L.K.needs(L.state.set))).toFixed(1)); await tell(); return [(await set(s)).pos]; }
  if (id === 'beam') {   // from the largest weight to the smallest: what is too much comes off again
    const { used } = await set(s), n = used.length; for (let i = 0; i < n; i++) if (used[i]) await pick(s, i, 1);
    for (let i = 0; i < n; i++) { await pick(s, i, 1); if (await see(() => L.K.over(L.state.set) > 0.01)) await pick(s, i, 1); }
    await tell(); return round([await see(() => L.K.sum(L.state.set))], 1);
  }
  if (id === 'block') await run(s);
  return round([await see(() => L.E.reading(L.state.set))], { knot: 0, block: 2, slope: 2 }[id] ?? 1);
}, () => 'Enter');

const photo = async s => {
  if (s.id !== 'leaf') return usual('photo', async (s, { P }) => {
    if (s.id === 'stop') { const V = await s.see(() => L.K.zero(L.state.set)); await slide(s, 'in-V', V); return [V]; }   // the voltage at which the meter falls to zero
    return round(await s.see(() => L.E.reads(L.state.set)), P.digits);
  })(s);
  const { E, K } = use('photo'); await s.begin(20);
  for (const x of E.PRACTICALS.leaf.list) await s.row(async bad => { await pick(s, E.PLATES.indexOf(x[0])); await pick(s, K.LAMPS.indexOf(Number(x.slice(1))), 1); await run(s); await s.p.click(await s.see(() => L.K.falls(L.state.set)) !== !!bad ? '#btnFalls' : '#btnStays'); });
  await finish(s, 'photo', E);
};

const magnets = async s => {
  const { E, K } = use('magnets'), { p, id, see } = s;
  if (id === 'map') {   // dot by dot along the field line, until it is back at the magnet
    await s.begin(20); await p.click('#btnLog'); await s.want(0);   // the needle lies beside the dot
    while (!await see(() => L.K.home(L.state.set))) await s.row(async () => { await slide(s, 'inTurn', Math.round(await see(() => L.K.settle(L.state.set))) % 360); await p.click('#btnLog'); });
    return finish(s, 'magnets', E);
  }
  if (id === 'charge') {
    await s.begin(20);
    for (const n of E.BALLS.keys()) for (const m of E.KNOWN.keys()) await s.row(async bad => {
      await pick(s, n); await pick(s, m, 1); if (!(await set(s)).near) await go(s); await s.wait(1000);
      const [saw] = await see(() => L.E.truth('charge', L.state.set)); await p.selectOption('#selObs', bad ? E.SAYS.find(v => v !== saw) : saw); await p.click('#btnLog');
    });
    return finish(s, 'magnets', E);
  }
  return usual('magnets', async s => {
    if (id === 'choke') { const r = []; for (const n of [0, 1]) { await pick(s, n, 1); r.push(await see(() => L.K.current(L.state.set))); } return round(r, [2, 2]); }
    if (['pull', 'push'].includes(id)) await run(s); return round(await see(id => L.E.truth(id, L.state.set), id), { wire: 0, pull: 1 }[id] ?? 2);
  }, j => String(j + 1))(s);
};

const transfer = async s => {
  const { E } = use('transfer'), { p, id, see } = s;
  if (id !== 'dew') return usual('transfer', async s => {
    if (id === 'face') for (const n of [0, 1]) await pick(s, n, 1); else if ((await set(s)).phase !== 'stopped') await run(s);
    return (await see(id => L.E.truth(id, L.state.set), id)).map(v => Number(v.toFixed(id === 'face' ? 2 : 1)));
  }, () => 'Enter')(s);
  await s.begin(20);
  for (const x of E.PRACTICALS.dew.list) await s.row(async bad => {   // cooled until the mist comes, then warmed until it goes
    const { mist } = await set(s); if (x === 'went' && !mist) { await go(s); await until(s, true); await go(s); }   // the mist has gone in the reading that was taken back
    if (x === 'came' && mist) { await p.click('#btnAlt'); await until(s, false); await go(s); }
    await (x === 'came' ? go(s) : p.click('#btnAlt')); await until(s, x === 'came'); await go(s); await s.type(wrong([Number((await set(s)).T.toFixed(1))], bad));
  });
  await finish(s, 'transfer', E);
};
async function until(s, mist) { for (let i = 0; (await set(s)).mist !== mist; i++) { if (i > 2000) await s.stop('the mist never changes'); await s.wait(100); } }

const callipers = async s => {
  const { E } = use('callipers'), { p, id, see } = s, P = E.PRACTICALS[id]; await s.begin(20);
  for (const [g, G] of P.groups.entries()) for (let i = 0; i < G.n; i++) await s.row(async bad => {
    await pick(s, i, g); if (G.tools) await pick(s, G.tools.indexOf(G.tool), P.groups.length);
    if (await p.isVisible('#btnGo') && (await set(s)).phase !== 'done') await run(s);
    const r = await see(() => L.E.reads(L.state.set)); await s.type(r.map((v, n) => (bad && !n ? v + 1 : v)));
  });
  await p.click('#btnToCalc'); await s.at(3); const { h, rows } = await see(() => L.state.exam), means = E.means(id, h, rows);
  await s.answer(Object.fromEntries(P.answers(h).map(a => [a.id, a.from(means).toFixed(a.digits)])));
};

module.exports = Object.fromEntries(Object.entries({ mirrors, motion, waves, pressure, density, stretch, forces, photo, magnets, transfer, callipers }).map(([lab, play]) => [lab, { play, list: Object.keys(use(lab).E.PRACTICALS) }]));
