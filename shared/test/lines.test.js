// "Good lab work" needs a line that the student laid. In the labs that keep their rings in practicals.js: a ring that nobody has moved
// always lies away from the readings, whatever the hidden values, and a line that was laid well never does.
const test = require('node:test');
const assert = require('node:assert');
const DONE = require('./done.js');
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

const lineOf = q => { const m = (q[1].y - q[0].y) / (q[1].x - q[0].x); return { m, c: q[0].y - m * q[0].x }; }, zero = q => q[0].x === 0 && q[0].y === 0;
// The line L, turned until it lies 7% of the height of the graph from the best one at the first and the last point (a line through zero: at the last one)
const tilted = (L, xs, a, zero) => { const x = Math.min(...xs), w = Math.max(...xs), up = 0.07 * (a.y - a.y0); return [1, -1].map(d => (zero ? { m: L.m + d * up / w, c: 0 } : { m: L.m + 2 * d * up / (w - x), c: L.c - d * up * (w + x) / (w - x) })); };
// Lines that lie 5 to 8% of the height of the graph from the best one L, up at one end and down at the other or both on the same side
const leaning = (L, xs, a, zero) => { const x = Math.min(...xs), w = Math.max(...xs), H = a.y - a.y0; return [0.052, 0.06, 0.07, 0.078].flatMap(k => [[k, -k], [-k, k], [k, 0], [-k, 0], [0, k], [0, -k]]).filter(([, e]) => !zero || e).map(([d, e]) => { const m = zero ? L.m + e * H / w : L.m + (e - d) * H / (w - x); return { m, c: zero ? 0 : L.c + L.m * x + d * H - m * x }; }); };
let seen = 0, leant = 0;
for (const lab of ['heat', 'fluids', 'rates', 'electro', 'plants', 'meters', 'quadrat']) {
  const E = require(`../../${lab}-lab/src/practicals.js`), { list, fill } = DONE[lab]();
  for (const id of list.filter(q => E.PRACTICALS[q].line !== 'none')) test(`${lab} ${id}: rings that nobody has moved are seen, and a line that was laid is not blamed`, () => {
    const p = E.PRACTICALS[id];
    for (let n = 1; n <= 60; n++) {
      const h = p.make(seeded(n * 7919)), e = { id, h }, what = `${lab} ${id} ${JSON.stringify(h)}`; fill(e);
      // also with fewer readings: any that follow each other and are enough for the graph
      for (let from = 0; from < e.rows.length; from++) for (let to = from + E.LEAST; to <= e.rows.length; to++) {
        const rows = e.rows.slice(from, to); if (E.missing(id, rows, h)) continue;
        assert.ok(E.away(id, rows, h, E.start(id, rows, h)), `${what}: not moved, readings ${from + 1} to ${to}`);
      }
      const a = p.range(e.rows, h), px = (a.y - a.y0) / 230; E.start(id, e.rows, h).forEach(q => assert.ok(q.x >= a.x0 && q.x <= a.x && q.y >= a.y0 && q.y <= a.y, what + ': a ring starts off the graph'));
      assert.ok(!E.away(id, e.rows, h, e.line), what + ': the best line');
      if (e.line.length === 2 && p.line !== 'curve') for (const d of [2, -2]) assert.ok(!E.away(id, e.rows, h, [e.line[0], { x: e.line[1].x, y: e.line[1].y + d * px }]), what + ': a line 2 pixels off on a small phone');
      // one reading written down wrongly, and a line that rightly passes it by
      if (p.line !== 'curve' && !p.sampled) e.rows.forEach((o, i) => {
        const rows = e.rows.slice(); rows[i] = Object.assign({}, o, { r: o.r.map((v, k) => (k === o.r.length - 1 ? v * 0.8 : v)) }); if (E.missing(id, rows, h)) return;
        assert.ok(!E.away(id, rows, h, e.line), `${what}: reading ${i + 1} is a slip`);
      });
      // a line near every point, but tilted so far that its answer is not even fair
      if (e.line.length === 2 && p.line !== 'curve' && id !== 'bridge') {
        const L = lineOf(e.line), xs = (E.points ? E.points(id, e.rows, h) : e.rows.map(o => p.point(o, h))).map(q => q.x);
        const share = l => p.answers(h).filter(q => !q.table).map(q => [q.from(l, ...(['heat', 'rates'].includes(lab) ? [{ h, rows: e.rows }] : [h, e.rows])) / q.value, (q.tol || p.tol)[1] / 100]);
        // however it leans: leaving out one point that is no slip does not make such a line right
        const best = share(L); leaning(L, xs, a, zero(e.line)).forEach(l => { if (share(l).some(([v, fair], i) => [1, best[i][0]].every(w => Math.abs(v / w - 1) > 1.05 * fair))) { leant++; assert.ok(E.away(id, e.rows, h, [0.3, 0.8].map(k => { const x = a.x0 + k * (a.x - a.x0); return { x: zero(e.line) && k === 0.3 ? 0 : x, y: zero(e.line) && k === 0.3 ? 0 : l.m * x + l.c }; })), `${what}: leaning ${JSON.stringify(l)}`); } });
        tilted(L, xs, a, zero(e.line)).forEach(l => { if (share(l).some(([v, fair]) => Math.abs(v - 1) > 1.4 * fair)) { seen++; assert.ok(E.away(id, e.rows, h, [0.3, 0.8].map(k => { const x = a.x0 + k * (a.x - a.x0); return { x: zero(e.line) && k === 0.3 ? 0 : x, y: zero(e.line) && k === 0.3 ? 0 : l.m * x + l.c }; })), what + ': tilted'); } });
      }
    }
  });
}
test('the lines tilted too far were really tried', () => { assert.ok(seen > 300, String(seen)); assert.ok(leant > 3000, String(leant)); });

// The older labs, where a practical can have several graphs. The readings are those of a careful student.
const readings = require('./readings.js');
const use = (lab, f = 'practicals') => require(`../../${lab}-lab/src/${f}.js`);
const flat = rows => rows.map(list => list.map(o => o.r));   // the circuit lab wants the values of every stage
// of: what away() takes as readings. all, s: the rows of every stage, and the stage
const OLDER = {
  circuit: { least: 2, of: (all, s) => flat(all), range: (E, id, all) => Object.assign({ x0: 0, y0: 0 }, E.axes(id, flat(all))), best: (E, id, all, h, s) => E.bestLine(id, flat(all)[s], s), dia: h => (h.diameter || []).map(d => d * 1000),
    answers: (E, p, h, L, all) => p.answers(h).map(a => a.from(L, OLDER.circuit.dia(h), flat(all)) / a.value) },
  optics: { least: 3, of: (all, s) => all[s], range: (E, id, all, h, s) => E.PRACTICALS[id].range(all[s].map((o, n) => E.PRACTICALS[id].point(o.r, s, n))), best: (E, id, all, h, s) => E.bestLine(id, all[s], s),
    answers: (E, p, h, L) => p.answers(h).map(a => a.from(L) / a.value) },
  microscope: { least: 3, of: (all, s) => all[s], range: (E, id, all, h, s) => E.PRACTICALS[id].range(E.points(E.PRACTICALS[id], all[s], s), s), best: (E, id, all, h, s) => E.best(E.PRACTICALS[id], s, E.points(E.PRACTICALS[id], all[s], s)),
    answers: (E, p, h, L, all) => p.answers(h, all).map(a => a.from(L) / a.value) },
  pendulum: { least: 3, of: all => all[0], range: (E, id, all, h) => E.PRACTICALS[id].range(E.points(id, all[0], h.d)), best: (E, id, all, h) => E.bestLine(id, E.points(id, all[0], h.d)),
    answers: (E, p, h, [L], all) => p.answers(h, all[0]).map(a => a.from(L, all[0].map(o => p.point(o.r, h.d, p.swings))) / a.value) },
  sound: { least: 3, of: all => all[0], range: (E, id, all) => E.PRACTICALS[id].range(E.points(id, all[0])), best: (E, id, all) => use('sound', 'kernel').fit(E.points(id, all[0])),
    answers: (E, p, h, [L], all) => p.answers(h).map(a => a.from(L, { h, rows: all[0], read: h.level }) / a.value) }
};
const kindOf = (p, s) => (typeof p.line === 'function' ? p.line(s) : p.line || 'slope');
// The rings of a student who lays the line b, d parts of the height of the graph too high
const rings = (kind, b, a, d = 0) => {
  const up = d * (a.y - a.y0);
  if (kind === 'cross') return [{ x: b.x, y: 50 }];
  if (kind === 'bars') return b.bars.map((y, i) => ({ x: i + 1, y: y + up }));
  return (kind === 'level' ? [0.5] : [0.1, 0.9]).map(k => { const x = a.x0 + k * (a.x - a.x0); return { x, y: b.m * x + b.c + up }; });
};
const graphPoints = (lab, E, id, all, h, s) => (lab === 'circuit' ? flat(all)[s].map(r => E.PRACTICALS[id].point(r, s)) : lab === 'optics' ? all[s].map((o, n) => E.PRACTICALS[id].point(o.r, s, n)) : lab === 'microscope' ? E.points(E.PRACTICALS[id], all[s], s) : lab === 'pendulum' ? E.points(id, all[0], h.d) : E.points(id, all[0]));
let tried = 0, leant2 = 0;
for (const lab in OLDER) {
  const E = use(lab), at = OLDER[lab], drawn = (p, L, s) => (lab === 'microscope' ? E.drawn(p.line(s), L) : E.drawn(L));
  for (const id in E.PRACTICALS) test(`${lab} ${id}: rings that nobody has moved are seen, and a line that was laid is not blamed`, () => {
    const p = E.PRACTICALS[id], stages = p.stages || ['one'];
    for (let n = 1; n <= 60; n++) {
      const rnd = seeded(n * 7919), h = p.make(rnd), what = `${lab} ${id} ${JSON.stringify(h)}`, all = readings[lab](id, h, d => (rnd() * 2 - 1) * d), only = (s, list) => all.map((q, i) => (i === s ? list : q));
      const away = (rows, L, s) => E.away(id, at.of(rows, s), h, L, s), begin = stages.map((_, s) => E.start(id, at.of(all, s), h, s));
      stages.forEach((_, s) => {
        if (!begin[s]) return;   // a stage without a line of its own
        const kind = kindOf(p, s), a = at.range(E, id, all, h, s), rows = all[s], best = list => at.best(E, id, only(s, list), h, s);
        begin[s].forEach(q => assert.ok(q.x >= a.x0 && q.x <= a.x && q.y >= a.y0 && q.y <= a.y, what + ': a ring starts off the graph'));
        for (let from = 0; from < rows.length; from++) for (let to = from + at.least; to <= rows.length; to++) {
          const some = only(s, rows.slice(from, to)); if (id === 'fork' && !some[0].slice(0, at.least).every(o => !o.unknown)) continue;
          assert.ok(away(some, E.start(id, at.of(some, s), h, s), s), `${what}: not moved, stage ${s}, readings ${from + 1} to ${to}`);
        }
        for (const d of [0, 0.01, -0.01]) assert.ok(!away(all, rings(kind, best(rows), a, d), s), `${what}: a line that was laid, ${d}, stage ${s}`);
        // a line near every point, but tilted so far that its answer is not even fair
        if (kind === 'slope') {
          const b = best(rows), pts = graphPoints(lab, E, id, all, h, s), fair = (p.tol || E.TOL || (lab === 'microscope' ? [10, 20] : [5, 10]))[1] / 100;
          // the same for a line that leans in another way: one point that is no slip may not be left out for it
          if (id !== 'diode') { const says = l => (id === 'bridge' ? [l.m / h.X] : lab === 'microscope' ? [l.m / b.m] : at.answers(E, p, h, stages.map((_, k) => (k === s ? l : at.best(E, id, all, h, k))), all)), at0 = says(b); leaning(b, pts.map(q => q.x), a).forEach(l => { if (says(l).some((v, i) => [1, at0[i]].every(w => Math.abs(v / w - 1) > 1.05 * fair))) { leant2++; assert.ok(away(all, rings('slope', l, a), s), `${what}: leaning, stage ${s}`); } }); }
          if (id !== 'diode') tilted(b, pts.map(q => q.x), a).forEach(l => { if (id === 'bridge' ? Math.abs(l.m / h.X - 1) > 1.4 * fair : lab === 'microscope' ? Math.abs(l.m / b.m - 1) > 1.4 * fair : at.answers(E, p, h, stages.map((_, k) => (k === s ? l : at.best(E, id, all, h, k))), all).some(x => Math.abs(x - 1) > 1.6 * fair)) { tried++; assert.ok(away(all, rings('slope', l, a), s), `${what}: tilted, stage ${s}`); } });
        }
        // one reading written down wrongly, and a line that rightly passes it by
        if (id !== 'damping' && kind !== 'bars' && rows.length > 3) rows.forEach((o, i) => {
          if (o.unknown) return;
          const slip = rows.map((q, k) => (k === i ? Object.assign({}, q, { r: q.r.map((v, j) => (j === q.r.length - 1 ? v * 0.9 : v)) }) : q));
          assert.ok(!away(only(s, slip), rings(kind, best(rows.filter(q => q !== o)), a), s), `${what}: stage ${s}, reading ${i + 1} is a slip`);
        });
      });
      const good = L => at.answers(E, p, h, L.map((q, s) => q && drawn(p, q, s)), all).every(x => Math.abs(x - 1) <= (p.tol || E.TOL || [5])[0] / 100);
      // The answer of the bridge comes from the table, and the line of the prism starts at the foot of the graph, just under the curve.
      if (id !== 'bridge' && id !== 'prism') assert.ok(!good(begin), what + ': rings that nobody has moved give the right answer');
    }
  });
}

test('speed of sound: the points lie close together, so a line that is only 3 pixels off at both ends is not blamed, and one 7% off is', () => {
  const E = use('sound'), h = E.PRACTICALS.speed.make(seeded(7919)), [rows] = readings.sound('speed', h, () => 0), pts = E.points('speed', rows), b = use('sound', 'kernel').fit(pts), a = E.PRACTICALS.speed.range(pts), xs = pts.map(q => q.x);
  const at = d => [[Math.min(...xs), d], [Math.max(...xs), -d]].map(([x, up]) => ({ x, y: b.m * x + b.c + up * (a.y - a.y0) }));
  assert.deepStrictEqual([0.013, -0.013, 0.07, -0.07].map(d => E.away('speed', rows, h, at(d))), [false, false, true, true]);
});
test('mitosis: the bars show all fields together, so a bar that is 5 points off is seen however many fields were counted', () => {
  const E = use('microscope'), p = E.PRACTICALS.mitosis, counts = [[40, 3, 1, 1, 1], [30, 6, 1, 1, 0], [44, 2, 2, 0, 1], [25, 5, 2, 1, 1], [38, 3, 0, 1, 2]].map(r => ({ r, truth: r, states: r.flatMap((n, i) => Array(n).fill(i)) }));
  for (const n of [3, 4, 5]) { const rows = counts.slice(0, n), { bars } = E.best(p, 0, E.points(p, rows, 0)), set = d => bars.map((y, i) => ({ x: i + 1, y: i ? y : y + d })); for (const d of [5, -5]) assert.ok(E.away('mitosis', rows, {}, set(d), 0), n + ' fields'); assert.ok(!E.away('mitosis', rows, {}, set(3), 0)); }
});
test('the tilted lines of the older labs were really tried', () => { assert.ok(tried > 300, String(tried)); assert.ok(leant2 > 3000, String(leant2)); });

const redox = use('redox');
for (const id in redox.PRACTICALS) test(`redox ${id}: a line that nobody has moved is seen, and a line that was laid is not blamed`, () => {
  for (let n = 1; n <= 60; n++) {
    const rnd = seeded(n * 7919), V = 8 + rnd() * 30, [rows] = readings.redox(id, {}, d => (rnd() * 2 - 1) * d); rows.forEach((o, i) => { o.r = [o.r[0], o.r[1] - 20 + V]; });
    if (redox.missing(rows)) continue;
    assert.ok(redox.away(rows, redox.start(rows)), 'not moved, ' + V);
    for (const d of [0, 0.05, -0.05]) assert.ok(!redox.away(rows, redox.mean(rows) + d), 'laid, ' + V);
  }
});
