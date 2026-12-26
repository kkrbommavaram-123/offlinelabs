// Plays the microscope: focuses, moves the slide by dragging, measures with the scale in the eyepiece, and taps the cells it counts.
const E = require('../../../microscope-lab/src/practicals.js'), K = require('../../../microscope-lab/src/kernel.js');

const play = async s => {
  const { p, id, see, wait } = s, P = E.PRACTICALS[id], F = K.field(K.OBJECTIVES[P.obj]); await s.begin(5);   // F: how wide the field of view is
  const eye = async () => { await p.locator('#viewHit').scrollIntoViewIfNeeded(); const b = await p.locator('#viewHit').boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }, slide = () => see(() => ({ x: L.state.bench.x, y: L.state.bench.y }));
  let perPixel = 0; const drag = async (dx, dy) => { const e = await eye(); await p.mouse.move(e.x - dx / 2, e.y - dy / 2); await p.mouse.down(); await p.mouse.move(e.x, e.y); await p.mouse.move(e.x + dx / 2, e.y + dy / 2); await p.mouse.up(); await wait(50); };
  const go = async (x, y) => {
    if (!perPixel) { const a = await slide(); await drag(60, 0); perPixel = ((await slide()).x - a.x) / 60; if (!perPixel) await s.stop('the slide does not move'); }
    for (let i = 0; i < 60; i++) { const a = await slide(), dx = (x - a.x) / perPixel, dy = (y - a.y) / perPixel; if (Math.hypot(dx, dy) < 3) return; const far = Math.max(1, Math.abs(dx) / 150, Math.abs(dy) / 150); await drag(dx / far, dy / far); }
    await s.stop('the slide does not get there');
  };
  const cells = () => see(F => { const b = L.state.bench; return b.set.within(b.x, b.y, F / 2).map(c => { const w = b.set.world(c.x, c.y); return { x: w[0] - b.x, y: w[1] - b.y, state: c.state || 0 }; }); }, F);
  const tap = async list => { const e = await eye(); for (const c of list) await p.mouse.click(e.x - c.x / perPixel, e.y - c.y / perPixel); }, inside = c => Math.hypot(c.x, c.y) < F * 0.44;
  // Every kind of cell gets its own mark. Wrong: all of them get the first one.
  const mark = async (kinds, bad) => { const all = (await cells()).filter(inside); for (let k = 0; k < kinds; k++) { const mine = all.filter(c => (bad ? k === 0 : c.state === k)); if (mine.length) { await p.locator('#tools .mark').nth(k).click(); await tap(mine); } } await p.click('#btnLog'); };
  const long = async bad => { const v = await see(() => { const b = L.state.bench; return b.set.hitAt(b.x, b.y).len / 10 / b.cal; }); await s.type([(v + (bad ? 9 : 0)).toFixed(1)]); };
  const work = {
    size: async n => {
      if (!n) { for (const N of [20, 40, 60, 80]) await s.row(async bad => s.type([N, Math.round(N * await see(() => L.state.exam.h.cal) * (bad ? 0.7 : 1) * 2) / 2])); return; }
      const used = []; for (let i = 0; i < 5; i++) {
        const c = await see(used => { const b = L.state.bench, c = b.set.within(b.x, b.y, 900).find(c => c.len && !used.includes(c.id)), w = c && b.set.world(c.x, c.y); return c && { id: c.id, x: w[0], y: w[1] }; }, used);
        if (!c) await s.stop('no cell is left'); used.push(c.id); await go(c.x, c.y); await s.row(long);
      }
    },
    pollen: async () => {
      let mine; for (let i = 0; i < 7; i++) {   // the same grain each time, while its tube grows
        await p.locator('#tools .btn-pour').click();
        const c = await see(mine => { const b = L.state.bench, l = b.set.cells.filter(c => c.len > 0).map(c => { const w = b.set.world(c.x, c.y); return { id: c.id, x: w[0], y: w[1], d: Math.hypot(w[0] - b.x, w[1] - b.y) }; }); return l.find(c => c.id === mine) || l.sort((a, b) => a.d - b.d)[0]; }, mine);
        if (!c) continue; mine = c.id; await go(c.x, c.y); await s.row(long);
      }
    },
    plasmolysis: async () => { const a = await slide(); await go(a.x + 40, a.y); for (let i = 0; i < await p.locator('#selSugar option').count(); i++) { await p.selectOption('#selSugar', { index: i }); await wait(100); await s.row(bad => mark(2, bad)); } },
    stomata: async () => { const a = await slide(); for (let i = 0; i < 5; i++) { await go(a.x + (i % 3) * F * 1.05, a.y + Math.floor(i / 3) * F * 1.05); await s.row(async bad => { const all = await cells(); await tap(bad ? all.slice(0, 1) : all); await p.click('#btnLog'); }); } },
    // Patches side by side, two in a row, first below and then above. How many are needed hangs on the cells.
    mitosis: async () => { const a = await slide(); for (const [x, y] of [[-1, 0], [0, 0], [0, 1], [-1, 1], [-1, -1], [0, -1]]) { if (/ok/.test(await p.getAttribute('#needNote', 'class'))) return; await go(a.x + x * F * 0.95, a.y + y * F * 0.95); await s.row(bad => mark(5, bad)); } }
  }[id];
  if (!work) await s.stop('nobody has shown the student how to do this one');
  for (let n = 0; n < P.stages.length; n++) {
    s.count = 0; if (await s.step() === '1') await s.setUp(); await s.at(2); await p.click('.lens-btn >> nth=' + P.obj); await p.click('#btnFocus'); await wait(200);
    await work(n); await p.click('#btnStage');
  }
  await s.at(3); const e = await see(() => ({ h: L.state.exam.h, rows: L.state.exam.rows })), lines = [];
  for (let n = 0; n < P.stages.length; n++) {
    if (n) await p.locator('#lineTabs button').nth(n).click(); const how = P.line(n), pts = E.points(P, e.rows[n], n), b = E.best(P, n, pts), xs = pts.map(q => q.x);
    const to = { cross: () => [{ x: b.x, y: 50 }], bars: () => b.bars.map((y, i) => ({ x: i + 1, y })), level: () => [{ x: 0, y: b.c }], slope: () => [Math.min(...xs), Math.max(...xs)].map(x => ({ x, y: b.c + b.m * x })) }[how]();
    lines.push(E.drawn(how, await s.lay(to)));
  }
  await p.click('#btnToCalc'); await s.at(4); await s.answer(Object.fromEntries(P.answers(e.h, e.rows).map(a => [a.id, s.minus(a) + a.from(lines).toFixed(a.digits)])));
};
module.exports = { microscope: { play, list: Object.keys(E.PRACTICALS) } };
