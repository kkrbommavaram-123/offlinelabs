// Plays the labs whose practicals end in one graph: rates, heat, fluids, electro, plants, quadrat and meters.
// Each play reads what the scales show, rounded as far as a student can read them.
const DONE = require('../done.js'), { rings } = DONE;
const use = f => ({ E: require(`../../../${f}-lab/src/practicals.js`), K: require(`../../../${f}-lab/src/kernel.js`) });
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));

const choose = (s, i) => s.p.locator('#live .bobs').first().locator('.bob-btn').nth(i).click(), go = s => s.p.click('#btnGo');
const fastest = s => s.p.locator('#live .seg-btn').last().click();
// Lets the clock of the bench run until test says that it is time, or until the bench stops by itself
async function until(s, test, arg, tick = 17) {
  for (let i = 0; i < 20000; i++) { if (await s.see(([f, a]) => L.state.set.phase !== 'running' || (0, eval)('(' + f + ')')(L.state.set, a), [String(test), arg])) return; await s.wait(tick); }
  await s.stop('the clock of the bench never got there');
}
const untilTime = async (s, t) => { for (;;) { const [left, speed, on] = await s.see(t => { const q = L.state.set; return [t - q.time, q.speed || 1, q.phase === 'running']; }, t); if (left <= 0 || !on) return; await s.wait(Math.max(17, left / speed * 1000)); } };

async function finish(s, E, line, from) {
  const { p } = s; await p.click('#btnToPlot'); const e = await s.see(() => { const { id, h, rows } = L.state.exam; return { id, h, rows }; }), P = E.PRACTICALS[s.id]; let L = null;
  if (P.line !== 'none') { await s.at(3); const own = await s.lay(line(e)); L = !E.drawn ? E.bestLine(s.id, own) : E.drawn.length > 1 ? E.drawn(s.id, own) : E.drawn(own); await p.click('#btnToCalc'); }
  await s.at(4); await s.answer(Object.fromEntries(P.answers(e.h).map(a => [a.id, from(a, L, e), s.minus(a)]).filter(a => a[1] != null).map(([q, v, minus]) => [q, minus + v]))); return e;
}
const fixed = f => (a, L, e) => Number(f(a, L, e)).toFixed(a.digits);

const rates = async s => {
  const { E } = use('rates'), { id, see } = s, P = E.PRACTICALS[id]; await s.begin(20); await fastest(s);
  if (id === 'gas') {
    await go(s);
    for (const t of [10, 20, 30, 45, 60, 90, 120, 180, 240]) { await untilTime(s, t); await go(s); const r = await see(() => { const q = L.state.set; return [q.time, L.K.gas(q, q.time)]; }); await s.row(bad => s.type([r[0].toFixed(1), (r[1] + (bad ? 15 : 0)).toFixed(1)])); await go(s); }
    await go(s);
  } else for (const i of range(id === 'conc' ? E.AMOUNTS.length : id === 'temp' ? E.BATHS.length : E.WARM.length, i => i)) await s.row(async bad => {
    await choose(s, i); await go(s); const due = await see(limit => Math.min(limit, L.E.due(L.state.set)), E.LIMIT); await untilTime(s, due); if (await see(() => L.state.set.phase === 'running')) await go(s);
    const [t, time, never] = await see(() => { const q = L.state.set; return [q.t, q.time, L.E.due(q) === Infinity]; }), read = (id !== 'starch' ? Number(time.toFixed(1)) : never ? 0 : Math.floor(time / E.DROP.starch + 1e-6) * E.DROP.starch) + (bad ? 40 : 0);
    await s.type(P.inputs.length > 1 ? [t, read] : [read]);
  });
  await finish(s, E, e => rings(E, e), fixed((a, L, e) => a.from(L, e)));
};

const heat = async s => {
  const { E, K } = use('heat'), { id, see } = s, P = E.PRACTICALS[id]; await s.begin(20); await fastest(s); const temp = () => see(() => L.K.temp(L.state.set, L.state.set.time));
  if (!P.top) {
    await go(s);
    for (const t of id === 'cool' ? [3, 6, 10, 15, 20, 25, 30, 35] : range(16, i => 3 * i + 2)) { await untilTime(s, t * 60 + 1); await go(s); const r = [await see(() => Math.floor(L.state.set.time / 6 + 1e-6) / 10), await temp()]; await s.row(bad => s.type([r[0], (r[1] + (bad ? 9 : 0)).toFixed(1)])); await go(s); }
    await go(s);
  } else if (id === 'dissolve') for (const i of range(6, i => i)) await s.row(async bad => {   // five masses of the blue salt, and then 12 g of the white one
    if (i === 5) await choose(s, 1); await s.p.locator('#live .bobs').nth(1).locator('.bob-btn').nth(i === 5 ? 2 : i).click(); await go(s); await untilTime(s, K.topTime(K.SALT)); await go(s);
    await s.type([(await see(() => L.K.extreme(L.state.set)) + (bad ? 3 : 0)).toFixed(2)]);
  });
  else for (const i of range(5, i => i)) await s.row(async bad => { await choose(s, i); await go(s); await untilTime(s, K.topTime(id === 'mix' ? K.POT : K.FOAM)); await go(s); await s.type([(await see(() => L.K.extreme(L.state.set)) + (bad ? 3 : 0)).toFixed(1)]); });
  await finish(s, E, e => rings(E, e), fixed((a, L, e) => a.from(L, e)));
};

const fluids = async s => {
  const { E } = use('fluids'), { p, id, see } = s, P = E.PRACTICALS[id], digits = { spring: [2], float: [2], tube: [2], gas: [0], warm: [2], density: [1, 1] }[id]; await s.begin(20);
  for (const i of range(P.list.length, i => i)) await s.row(async bad => {
    await choose(s, i); let r;
    if (id === 'ball') {
      const [top, gap] = await see(() => [L.K.passTop(L.state.set), L.K.between(L.state.set)]);
      await go(s); await untilTime(s, top); await go(s); await untilTime(s, top + gap); await go(s); r = [(await see(() => L.state.set.watch) + (bad ? 4 : 0)).toFixed(2)];
    } else {
      r = [].concat(await see(() => L.E.reading(L.state.set))).map((v, n) => (v * (bad ? 1.3 : 1)).toFixed(digits[n]));
      if (id === 'density') await p.locator('#live .seg-btn').last().click();   // into the water
    }
    await s.type(r);
  });
  await finish(s, E, e => rings(E, e), fixed((a, L, e) => a.from(L, e.h)));
};

const electro = async s => {
  const { E } = use('electro'), { id, see } = s, P = E.PRACTICALS[id], digits = { cell: [3], plate: [3], water: [1, 1], distil: [1, 1], crystal: [1] }[id]; await s.begin(20); if (P.run !== 'none') await fastest(s);
  const read = async bad => s.type((await see(() => L.truth(L.state.set))).map((v, n) => (v * (bad ? 1.2 : 1)).toFixed(digits[n])));
  if (id === 'distil') { await go(s); for (const v of range(12, i => 3 * i + 2)) { await until(s, '(q, v) => L.K.collected(q, q.time) >= v', v, 50); await go(s); await s.row(read); await go(s); } await go(s); }
  else for (const i of range(P.list.length, i => i)) await s.row(async bad => { await choose(s, i); if (P.run !== 'none') { await go(s); if (P.run === 'stop') { await untilTime(s, await see(() => L.K.startAt(L.state.set)) + 1); await go(s); } else await until(s, 'q => false', 0, 1000); } await read(bad); });
  await finish(s, E, e => rings(E, e), fixed((a, L, e) => a.from(L, e.h)));
};

const plants = async s => {
  const { E } = use('plants'), { id, see } = s, P = E.PRACTICALS[id]; await s.begin(20); await fastest(s);
  const read = async bad => s.type((await see(() => L.truth(L.state.set))).map((v, n) => (v * (bad && n === P.inputs.length - 1 ? 1.4 : 1)).toFixed(1)));
  if (P.run === 'read') {
    const far = id === 'shoot' ? '(q, v) => L.K.bubble(q, q.time) >= v' : '(q, v) => L.K.front(q.time) >= v'; await go(s);
    for (const v of range(7, i => (id === 'shoot' ? 22 * i + 20 : 10 * i + 15))) { await until(s, far, v); await go(s); await s.row(read); await go(s); } await go(s);
  } else for (const i of range(P.list.length, i => i)) await s.row(async bad => {
    await choose(s, i); await go(s); if (P.run === 'stop') { await untilTime(s, await see(() => { let t = 0; while (L.K.sprouted(L.state.set, t) < 10) t += 600; return t; })); await go(s); } else await until(s, 'q => false', 0, 1000); await read(bad);
  });
  await finish(s, E, e => rings(E, e), fixed((a, L, e) => a.from(L, e.h)));
};

const quadrat = async s => {
  const { E, K } = use('quadrat'), { p, id, see } = s, P = E.PRACTICALS[id]; await s.begin(2400);
  for (const i of range(id === 'shade' ? K.STATIONS.length : 20, i => i)) await s.row(async bad => {
    if (id === 'shade') await choose(s, i); else if (await see(() => { const { exam, set } = L.state; return set.places.length === exam.rows.length; })) await p.click('#btnGo');
    const r = await see(() => L.truth());
    if (id === 'frequency') { for (const [n, there] of r.entries()) if (!!there !== bad) await p.locator('#found button').nth(n).click(); await p.click('#btnLog'); }
    else await s.type(r.map((v, n) => Math.round(v) + (bad && n === 0 ? 7 : 0)));
  });
  await finish(s, E, e => { const pts = E.points(id, e.rows, e.h), b = E.bestLine(id, pts); return { level: () => [{ x: 6, y: b.c }], bars: () => pts, free: () => [20, 70].map(x => ({ x, y: b.c + b.m * x })) }[P.line](); }, fixed((a, L, e) => a.from(L, e.h, e.rows)));
};

const meters = async s => {
  const { E } = use('meters'), { p, id, see } = s, P = E.PRACTICALS[id], digits = { length: [2], cell: [3, 2], potent: [1, 1], bridge: [1], galv: [1, 0], convert: [1, 2], thermo: [1, 3], light: [2] }[id]; await s.begin(20);
  const seg = i => p.locator('#live .seg-btn').nth(i).click(), slider = (name, v) => s.slide(p.locator('#live #' + name), v);
  for (const i of range(P.list.length, i => i)) await s.row(async bad => {
    await choose(s, i);
    if (id === 'parts') { await p.click('#btnSwap'); const saw = await see(() => L.E.SIGN[L.state.set.part]); await p.selectOption('#selObs', bad ? Object.values(E.SIGN).find(v => v !== saw) : saw); return p.click('#btnLog'); }
    if (id === 'bridge') await p.locator('#live .bobs').nth(1).locator('.bob-btn').nth([1, 2, 3, 0][i]).click();
    const r = await see(id => L.E.PRACTICALS[id].truth(L.state.set), id);
    if (id === 'bridge') await slider('at', r[0].toFixed(1));
    if (id === 'potent') for (const n of [0, 1]) { await seg(n); await slider('at', r[n].toFixed(1)); }
    if (id === 'galv') { await seg(1); await slider('shunt', r[1].toFixed(0)); }
    await s.type(r.map((v, n) => (v * (bad ? 1.2 : 1)).toFixed(digits[n])));
  });
  const e = await finish(s, E, e => { const b = E.bestLine(id, E.points(id, e.rows, e.h)), a = P.range(e.rows, e.h); return [P.line === 'free' ? 0.2 : 0, 0.7].map(q => { const x = a.x0 + (a.x - a.x0) * q; return { x, y: b.c + b.m * x }; }); },
    (a, L, e) => { const v = a.from(L, e.h, e.rows); return v == null ? a.value : v.toFixed(a.digits); });
  if (id === 'parts') for (const [i, tube] of E.TUBES.entries()) await p.selectOption('#ans-' + tube, e.h.order[i]);
};

const electronics = async s => {
  const { E } = use('electronics'), { p, id, see } = s, P = E.PRACTICALS[id], press = (row, n) => p.locator('#live .bobs').nth(row).locator('button').nth(n).click(); await s.begin(20);
  for (const [i, x] of P.list.entries()) await s.row(async bad => {
    if (P.gates) {
      await press(0, E.CHIPS.indexOf(x[0])); for (const n of [0, 1]) if (await see(n => L.state.set['AB'[n]], n) !== Number(x[n + 1])) await press(1, n);
      await p.click((await see(() => L.K.logic(L.state.set)) === 1) !== !!bad ? '#btnOn' : '#btnOff'); return;
    }
    await press(0, i); if (id === 'charge') { await go(s); for (let k = 0; await see(() => L.state.set.phase !== 'done'); k++) { if (k > 100) await s.stop('the capacitor never stops'); await s.wait(200); } }
    if (id === 'rect') for (const [row, n] of await see(() => [[1, [1, 2, 5].findIndex(v => L.K.peak(L.state.set) <= 4 * v)], [2, [1, 2, 5, 10].findIndex(v => 1.02 * L.K.period(L.state.set) <= 10 * v)]])) await press(row, n);
    const r = await see(() => L.E.row(L.state.exam.id, L.state.set, 0).truth); await s.type(r.map((v, n) => (v * (bad ? 1.5 : 1)).toFixed(P.digits[n])));
  });
  await p.click('#btnToPlot'); const e = await see(() => { const { id, h, rows } = L.state.exam; return { id, h, rows }; }); let line = null;
  if (E.graphed(id)) { await s.at(3); const all = {}; DONE.electronics().fill(Object.assign(all, e)); line = E.drawn(id, await s.lay(all.line)); await p.click('#btnToCalc'); }
  await s.at(4); if (P.gates) for (const c of E.CHIPS) await p.selectOption('#ans-' + c, E.table(id, e.rows, c, 'r')[0]); else await s.answer(Object.fromEntries(E.answers(id, e.h).map(a => [a.id, s.minus(a) + a.from(line, e.h, e.rows).toFixed(a.digits)])));
};

module.exports = Object.fromEntries(Object.entries({ rates, heat, fluids, electro, plants, quadrat, meters, electronics }).map(([lab, play]) => [lab, { play, list: Object.keys(use(lab).E.PRACTICALS) }]));
module.exports.quadrat.luck = true;   // the places are drawn by lot
