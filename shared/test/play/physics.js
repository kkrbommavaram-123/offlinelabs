// Plays circuits, optics, the pendulum and the resonance tube.
const use = f => ({ E: require(`../../../${f}-lab/src/practicals.js`), K: require(`../../../${f}-lab/src/kernel.js`) });
const ends = (xs, b) => [Math.min(...xs), Math.max(...xs)].map(x => ({ x, y: b.c + b.m * x }));   // the best line, from the first point to the last
const exam = s => s.see(() => { const { h, rows, dia, d, read } = L.state.exam; return { h, rows, dia, d, read }; });
// Two sets of readings: the second may need the bench to be set up once more
const stage = async (s, n) => { s.count = 0; if (await s.step() === '1') await s.setUp(); await s.at(2); return n; };

const circuits = async s => {
  const { E, K } = use('circuit'), { p, id, see } = s, P = E.PRACTICALS[id], range = p.locator('#live input[type=range]').first(), dial = () => see(() => L.result.dial); await s.begin(5);
  for (let n = 0; n < P.stages.length; n++) {
    await stage(s); const M = P.meters(n).map(m => K.METERS[m]), read = (v, m) => Number((Math.round(v / m.div * 2) * m.div / 2).toFixed(4));   // to half a division
    if (!await see(() => L.state.bench.parts.key.on)) await p.locator('#live .btn-pour').first().click();
    if (P.gauge) await p.fill('#inDia', String(await see(n => Number((L.state.exam.h.diameter[n] * 1000).toFixed(2)), n)));
    const put = (a, b, bad) => s.type([a, Number((b * (bad ? 0.6 : 1)).toPrecision(4))]);
    if (id === 'bridge') for (const R of [2, 4, 6, 9]) await s.row(async bad => {
      for (let q; (q = await see(() => L.state.bench.parts.box.ohm)) !== R;) await p.locator('#live button', { hasText: R > q ? '+1 Ω' : '−1 Ω' }).click();
      const at = async x => { await s.slide(range, x); return (await dial())[0]; }, left = Math.sign(await at(0.5)); let lo = 0.5, hi = 99.5;   // where the needle stands at zero
      while (hi - lo > 0.15) { const m = Math.round((lo + hi) * 5) / 10; if (Math.sign(await at(m)) === left) lo = m; else hi = m; }
      await at(Math.abs(await at(lo)) < Math.abs(await at(hi)) ? lo : hi); await put(R, await see(() => L.state.bench.parts.wire.at), bad);
    });
    else for (const x of id !== 'diode' ? [0, 0.15, 0.3, 0.5, 0.7, 0.85, 1] : n ? [0.15, 0.3, 0.45, 0.6, 0.75, 0.95] : [0.12, 0.18, 0.22, 0.25, 0.3, 0.4, 0.5, 0.65, 0.8, 0.95]) {
      await s.slide(range, x); const d = await dial(); if (d[0] > M[0].max || d[1] > M[1].max) continue;   // off the scale
      await s.row(bad => put(read(d[1], M[1]), read(d[0], M[0]), bad));
    }
    await p.click('#btnStage');
  }
  await s.at(3); const e = await exam(s), rows = e.rows.map(l => l.map(q => q.r)), lines = [];
  for (let n = 0; n < (P.ruled || P.stages.length); n++) {
    if (n) await p.locator('#lineTabs button').nth(n).click(); const b = E.bestLine(id, rows[n].slice(), n);
    lines.push(E.drawn(await s.lay(id === 'diode' ? [0.1, 28].map(y => ({ x: (y - b.c) / b.m, y })) : ends(b.pts.map(q => q.x), b))));
  }
  await p.click('#btnToCalc'); await s.at(4); await s.answer(Object.fromEntries(P.answers(e.h).map(a => [a.id, a.from(lines, e.dia, rows).toFixed(a.digits)])));
  if (id === 'diode') await p.locator('#answers select').first().selectOption(e.h.model);
};

const optics = async s => {
  const { E } = use('optics'), { p, id, see } = s, P = E.PRACTICALS[id], set = (k, v) => s.slide(p.locator('#live input[type=range]').nth(k), v), shown = () => see(() => L.shownNow());
  const nudge = async (k, d) => {   // the small buttons beside the slider: 0.1 each
    const b = p.locator('#live .live-row, #live > div').filter({ has: p.locator('input[type=range]') }).nth(k).locator('button'), i = (await b.allTextContents()).findIndex(x => (d > 0 ? /\+0\.[15]/ : /−0\.[15]/).test(x));
    if (i < 0) await s.stop('no button for a small step'); for (let n = Math.round(Math.abs(d) * 10); n > 0; n--) await b.nth(i).click();
  };
  await s.begin(30);
  for (let n = 0; n < P.stages.length; n++) {
    await stage(s);
    for (const v of { focal: [18, 26, 34, 42], slab: [20, 30, 40, 50, 60, 70], prism: [36, 40, 45, 50, 55, 60, 65] }[id] || [22, 28, 35, 45, 60, 80]) {
      await set(0, v); let r;
      if (id === 'slab' || id === 'prism') {
        await set(1, Math.round((await shown())[1] * 2) / 2);
        if (id === 'slab') { await p.locator('#live .seg-btn').nth(1).click(); await set(1, v); await p.locator('#live .seg-btn').nth(0).click(); }
        r = (await shown()).map(x => Math.round(x * 2) / 2);
      } else {   // the screen goes where the picture is sharp, if it is sharp on this bench at all
        const off = () => see(() => { const s = L.state.set; return [L.sharpAt(s) - L.D.distances(s).v, s.pos[s.move[1]]]; }), [d, at] = await off(); if (!(at + d > 0 && at + d < 120)) continue;
        await set(1, Math.round((at + d) * 2) / 2); const [rest] = await off(); if (Math.abs(rest) > 0.05) await nudge(1, Math.round(rest * 10) / 10); r = (await shown()).map(x => Number(x.toFixed(1)));
      }
      await s.row(bad => s.type(r.map((x, i) => x + (bad && i === 1 ? 6 : 0))));
    }
    await p.click('#btnStage');
  }
  await s.at(3); const e = await exam(s), lines = [];
  for (let n = 0; n < P.stages.length; n++) {
    if (n) await p.locator('#lineTabs button').nth(n).click(); const b = E.bestLine(id, e.rows[n], n);
    lines.push(E.drawn(await s.lay(P.line === 'level' ? [{ x: 0, y: b.c }] : ends(e.rows[n].map((o, i) => P.point(o.r, n, i).x), b))));
  }
  await p.click('#btnToCalc'); await s.at(4); await s.answer(Object.fromEntries(P.answers(e.h).map(a => [a.id, s.minus(a) + a.from(lines).toFixed(a.digits)])));
};

const pendulum = async s => {
  const { E } = use('pendulum'), { p, id, see, wait } = s, P = E.PRACTICALS[id], en = require('../../../pendulum-lab/src/strings.json').en, set = (name, v) => s.slide(p.locator(`#live input[aria-label="${name}"]`), v), press = () => s.hold('#btnWatch', true); await s.begin(2);
  if (id === 'damping') {
    await set(en.pull, 6); await press(); await p.click('#btnGo');
    for (let i = 0, first, last; i < 9 || last * last > 0.4 * first * first; i++) {   // photos at the end of a swing, until the swings have grown small
      if (i) await p.click('#btnPause'); await wait(i ? 6000 : 400); await p.click('#btnPhoto');
      for (let k = 0; !await see(() => L.state.set.shot); k++) { if (k > 40) await s.stop('the camera takes no photo'); await wait(200); }
      const r = await see(() => { const q = L.state.set; return [L.E.watchOf(q), Math.abs(L.E.lengthOf(q) * Math.sin(q.th))]; }); last = r[1]; if (!i) first = last; await s.row(bad => s.type([r[0].toFixed(1), (r[1] + (bad ? 3 : 0)).toFixed(1)]));
    }
  } else for (const v of id === 'mass' ? [...Array(await p.locator('.bob-btn').count()).keys()] : [25, 40, 55, 70, 90, 110]) await s.row(async bad => {
    if (id === 'mass') await p.locator('.bob-btn').nth(v).click(); else await set(en.length, v);
    await set(en.pull, 5); await p.locator('#live .seg-btn', { hasText: '×4' }).click(); await p.click('#btnGo'); await wait(500);
    const T = await see(() => L.K.period(L.E.systemOf(L.state.set), 0.05)), now = () => see(() => L.state.set.t); await press(); const end = await now() + T * P.swings;
    for (let left; (left = end - await now()) > 0.03;) await wait(Math.max(5, left / 4 * 1000)); await press();
    const [x, sum] = await see(() => { const q = L.state.set; return [L.state.exam.id === 'mass' ? L.E.massOf(q.bob, q.d) : q.top, q.watch.sum]; }); await s.type([x.toFixed(1), (sum + (bad ? 6 : 0)).toFixed(2)]);
  });
  await p.click('#btnToPlot'); await s.at(3); const e = await exam(s), pts = E.points(id, e.rows, e.d), b = E.bestLine(id, pts), line = E.drawn(await s.lay(P.line === 'level' ? [{ x: 0, y: b.c }] : ends(pts.map(q => q.x), b)));
  await p.click('#btnToCalc'); await s.at(4); await s.answer(Object.fromEntries(P.answers(e.h, e.rows).map(a => [a.id, a.from(line, pts).toFixed(a.digits)])));
};

const sound = async s => {
  const { E, K } = use('sound'), { p, id, see, wait } = s, P = E.PRACTICALS[id], set = v => s.slide(p.locator('#live input[type=range]').first(), v), put = (r, bad) => s.type([r[0], Number((r[1] + (bad ? 9 : 0)).toFixed(1))]); await s.begin(400);
  if (id === 'modes') for (const k of [1, 2, 3, 4, 5]) {
    const f = Math.round(await see(k => { const q = L.state.set; return L.K.note(L.E.systemOf(q), q.level / 100, k); }, k)); if (f > 1200) break;   // higher than the speaker goes
    await s.row(async bad => { await set(f); await wait(300); await put([2 * k - 1, f], bad); });
  } else for (let i = 0; i < await p.locator('.bob-btn').count(); i++) await s.row(async bad => {
    await p.locator('.bob-btn').nth(i).click(); await p.click('#btnGo'); const at = (await see(() => L.E.loudPlaces(L.state.set))).map(x => Number(x.toFixed(1)));
    for (const n of [0, 1]) { await set(at[n]); await wait(300); await p.click('#btnRing' + n); } await put(at, bad);
  });
  await p.click('#btnToPlot'); await s.at(3); const e = await exam(s), pts = E.points(id, e.rows), line = E.drawn(await s.lay(ends(pts.map(q => q.x), K.fit(pts))));
  await p.click('#btnToCalc'); await s.at(4); await s.answer(Object.fromEntries(P.answers(e.h).map(a => [a.id, a.from(line, e).toFixed(a.digits)])));
};

const list = f => Object.keys(use(f).E.PRACTICALS);
module.exports = {
  circuits: { play: circuits, list: list('circuit'), tick: 40 },
  optics: { play: optics, list: list('optics') },
  pendulum: { play: pendulum, list: list('pendulum') },
  sound: { play: sound, list: list('sound') }
};
