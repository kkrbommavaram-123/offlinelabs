// "Good lab work" needs a line that the student laid. In the labs that keep their rings in practicals.js: a ring that nobody has moved
// always lies away from the readings, whatever the hidden values, and a line that was laid well never does.
const test = require('node:test');
const assert = require('node:assert');
const DONE = require('./done.js');
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

for (const lab of ['heat', 'fluids', 'rates', 'electro', 'plants']) {
  const E = require(`../../${lab}-lab/src/practicals.js`), { list, fill } = DONE[lab]();
  for (const id of list) test(`${lab} ${id}: rings that nobody has moved are seen, and a line that was laid is not blamed`, () => {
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
      if (p.line !== 'curve') e.rows.forEach((o, i) => {
        const rows = e.rows.slice(); rows[i] = Object.assign({}, o, { r: o.r.map((v, k) => (k === o.r.length - 1 ? v * 0.8 : v)) }); if (E.missing(id, rows, h)) return;
        assert.ok(!E.away(id, rows, h, e.line), `${what}: reading ${i + 1} is a slip`);
      });
    }
  });
}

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

const redox = use('redox');
for (const id in redox.PRACTICALS) test(`redox ${id}: a line that nobody has moved is seen, and a line that was laid is not blamed`, () => {
  for (let n = 1; n <= 60; n++) {
    const rnd = seeded(n * 7919), V = 8 + rnd() * 30, [rows] = readings.redox(id, {}, d => (rnd() * 2 - 1) * d); rows.forEach((o, i) => { o.r = [o.r[0], o.r[1] - 20 + V]; });
    if (redox.missing(rows)) continue;
    assert.ok(redox.away(rows, redox.start(rows)), 'not moved, ' + V);
    for (const d of [0, 0.05, -0.05]) assert.ok(!redox.away(rows, redox.mean(rows) + d), 'laid, ' + V);
  }
});
