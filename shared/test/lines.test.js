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
