// A careful student who names every cell correctly and reads to the nearest division must get close to the true answer.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const { PRACTICALS: P, PREP, passed, patches, points, best, number } = require('../src/practicals.js');
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const FIELDS = [[-700, -300], [0, 0], [700, 300], [-100, 480]];

function student(id, h, s) {
  const p = P[id], at = v => p.slide(h, s, v || {});
  if (id === 'size' && !s) return [30, 55, 90].map(n => ({ r: [n, Math.round(n * h.cal)], truth: [n, n * h.cal] }));
  if (id === 'size') return at().cells.slice(40, 240).filter((_, i) => i % 40 === 0).map(c => ({ r: [Math.round(c.len / 10 / h.cal)], truth: [c.len / 10 / h.cal] }));
  if (id === 'stomata') return FIELDS.map(f => at().within(...f, 225).length).map(n => ({ r: [n], truth: [n] }));
  if (id === 'plasmolysis') return [0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map(sugar => { const c = at({ sugar }).within(0, 0, 215), a = c.filter(q => !q.state).length; return { r: [sugar, a, c.length - a], states: [] }; });
  if (id === 'mitosis') return FIELDS.slice(0, 3).map(f => { const c = at().within(f[0] / 2, f[1] / 2, 130), n = [0, 1, 2, 3, 4].map(i => c.filter(q => q.state === i).length); return { r: n, states: c.map(q => q.state) }; });
  const one = at({ t: 60 }).cells.find(g => g.grows && g.lag < 20);
  return [30, 50, 70, 90, 110].map(t => { const len = K.tube(one, t) / 10; return { r: [t, Math.round(len)], truth: [t, len] }; });
}
for (const id in P) test(id + ': careful work gives a good answer', () => {
  const errs = [];
  for (let k = 0; k < 25; k++) {
    const h = P[id].make(rnd), rows = P[id].stages.map((_, s) => student(id, h, s)), lines = rows.map((_, s) => best(P[id], s, points(P[id], rows[s], s)));
    P[id].answers(h, rows).forEach(a => errs.push(Math.abs(a.from(lines) / a.value - 1)));
    rows.forEach((r, s) => { const pts = points(P[id], r, s), g = P[id].range(pts, s); pts.forEach(p => assert.ok(p.x >= g.x0 && p.x <= g.x && p.y >= g.y0 && p.y <= g.y, id + ' point on the graph ' + JSON.stringify(p))); });
  }
  const mean = errs.reduce((a, b) => a + b, 0) / errs.length;
  assert.ok(mean < 0.05 && Math.max(...errs) < 0.13, 'mean ' + mean + ' worst ' + Math.max(...errs));
});

test('every practical has four slide-making steps and a 40x or 10x lens', () => {
  for (const id in P) { P[id].prep.filter(Boolean).forEach(t => assert.strictEqual(PREP[t].length, 4)); assert.ok([1, 2].includes(P[id].obj)); assert.strictEqual(P[id].need.length, P[id].stages.length); }
});
test('root tips in the practical have enough dividing cells to count', () => {
  for (let k = 0; k < 20; k++) { const m = P.mitosis.make(rnd).mix; assert.ok(Math.abs(m.reduce((a, b) => a + b, 0) - 1) < 1e-9); const d = 1 - m[0]; assert.ok(d > 0.1099 && d < 0.1701, 'mitosis takes 2.6 to 4.1 of 24 hours'); assert.ok(m[1] > Math.max(m[2], m[3], m[4])); }
});

// A patch has to be counted whole. Marking only the dividing cells once gave "100% dividing" as the true value.
test('mitosis: cells that were passed over count when the student picked the dividing ones', () => {
  const mark = keep => {
    const h = P.mitosis.make(rnd), set = P.mitosis.slide(h, 0, {}), used = new Set();
    const rows = FIELDS.slice(0, 3).map(f => {
      const c = set.within(f[0] / 2, f[1] / 2, 260).filter(keep), o = { r: [0, 1, 2, 3, 4].map(i => c.filter(q => q.state === i).length), states: c.map(q => q.state), passed: passed(set, c.map(q => q.id), used) };
      c.forEach(q => used.add(q.id));
      return o;
    });
    return { rows, picked: patches(rows).picked, truth: P.mitosis.answers(h, [rows])[0].value };
  };
  for (let k = 0; k < 20; k++) {
    const whole = mark(() => true), slips = mark(() => rnd() > 0.1), gaps = mark(c => Math.abs(Math.round(c.y / 60) % 2) === 1), only = mark(c => c.state > 0);
    assert.ok(!whole.picked && !slips.picked && !gaps.picked, 'a student who skipped cells by chance or left strips out is not told off');
    assert.ok(only.picked && only.truth < 40, 'only dividing cells marked, yet the true value is ' + only.truth);
  }
  assert.deepStrictEqual(patches([{ states: [0, 1] }]).all, [0, 1], 'a practical saved before this change still opens');
});
test('the water potential may be typed with or without its minus sign', () => {
  const signed = Object.keys(P).flatMap(id => P[id].answers(P[id].make(() => 0.5), [[], []]).filter(a => a.signed).map(a => id + ' ' + a.id));
  assert.deepStrictEqual(signed, ['plasmolysis psi']);
  assert.deepStrictEqual(['-0.75', '0.75', '0', ''].map(v => number({ signed: true }, v)), [0.75, 0.75, 0, NaN]); assert.strictEqual(number({}, '-0.75'), -0.75, 'any other answer keeps its sign');
});
