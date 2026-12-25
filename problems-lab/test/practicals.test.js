// Careful students must be marked right, and well-known wrong turns must be named and never pass.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS;
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647, rd = (x, d) => Number(x.toFixed(d));
const right = p => Object.fromEntries(p.choose.map(c => [c.id, c.ok[0]]));

// A student who pours fast, then by drops, stops when the colour changes, and reads to half a division
function trial(id, h, g, R) {
  const p = P[id], s = E.flaskOf(id, h, g, right(p)), f = K.flask(s), ex = K.exact(s), start = 0.1 + R() * 1.3, at = []; let v = 0;
  const drip = mL => { K.pour(f, mL, s.M); v += mL; };
  for (let k = 0; k < (p.ends || 1); k++) {
    while (!K.reached(f, k) && v < 48) { drip(v < ex[k] - 0.8 ? 0.4 : 0.05); if (id === 'iodine' && f.iodine / f.vol < 1.4e-3 * (0.5 + R() / 2)) K.addStarch(f); K.step(f, 3); }
    if (id === 'pair' && !k) { for (let n = Math.round((R() - 0.5) * 6); n > 0; n--) drip(0.05); f.ind.push('mo'); }   // the slow fading of the pink is hard to judge
    at.push(v);
  }
  return { r: [start, ...at.map(x => start + x)].map(x => rd(Math.round((x + (R() - 0.5) * 0.03) * 20) / 20, 2)) };
}
function student(id, R) {
  const p = P[id], h = p.make(R), g = p.weigh ? rd(p.weigh * (1 + (R() - 0.5) * 2 * p.near * 0.99), 3) : 0, rows = [];
  do rows.push(trial(id, h, g, R)); while (E.missing(rows) && rows.length < 12);
  return { p, h, g, rows, v: E.means(rows).map(x => rd(x, 2)) };
}
const value = (a, v) => (a.whole ? Math.round(a.from(v)) : rd(a.from(v), a.digits));

test('sixty careful students in each practical are all marked good, with no complaint about arithmetic', () => {
  for (const id in P) { const R = seeded(4711); for (let n = 0; n < 60; n++) {
    const { p, h, g, v } = student(id, R);
    p.answers(h, g).forEach(a => { const got = value(a, v); assert.strictEqual(E.level(a, got), 0, `${id} ${a.id}: ${got} for ${a.value}`); assert.strictEqual(E.arithmetic(p, a, got, v, h, g), null, `${id} ${a.id}: ${got}`); });
  } }
});
test('an answer rounded to two figures is no slip in the arithmetic', () => {
  for (const id in P) { const R = seeded(12); for (let n = 0; n < 60; n++) {
    const { p, h, g, v } = student(id, R);
    p.answers(h, g).filter(a => !a.whole).forEach(a => { const got = Number(a.from(v).toPrecision(2)); assert.strictEqual(E.arithmetic(p, a, got, v, h, g), null, `${id} ${a.id}: ${got} for ${a.from(v)}`); });
  } }
});
test('the exact titres give the hidden values, and fit the burette', () => {
  for (const id in P) { const R = seeded(99); for (let n = 0; n < 200; n++) {
    const p = P[id], h = p.make(R), g = p.weigh ? p.weigh * (1 + (R() - 0.5) * 2 * p.near) : 0, v = K.exact(E.flaskOf(id, h, g, right(p)));
    assert.ok(v[0] > 4.9 && v[v.length - 1] < 41, `${id}: ${v}`);
    p.answers(h, g).forEach(a => assert.ok(Math.abs(a.from(v) / a.value - 1) < 2e-3, `${id} ${a.id}: ${a.from(v)} for ${a.value}`));
  } }
});
test('no wrong turn is ever marked good, and each is called by its name', () => {
  for (const id in P) { const R = seeded(31), named = {}; for (let n = 0; n < 60; n++) {
    const { p, h, g, v } = student(id, R);
    p.answers(h, g).forEach(a => p.slips(v, h, g).filter(s => s[0] === a.id).forEach(([, x, key]) => {
      const got = rd(x, a.digits), k = key + ' ' + a.id; named[k] = named[k] || [0, 0]; named[k][1]++;
      assert.notStrictEqual(E.level(a, got), 0, `${id} ${k}: ${got} passes for ${a.value}`); if (E.arithmetic(p, a, got, v, h, g) === key) named[k][0]++;
    }));
  } for (const k in named) assert.ok(named[k][0] > 0.9 * named[k][1], `${id} ${k}: named ${named[k]}`); }
});
test('the prediction is what the numbers in its question give', () => {
  const G = { water: 13.99, basic: 20, chalk: 24.02, lime: 23.4, pair: 7.5, iodine: 25, iron: 28.06 };
  for (const id in P) assert.ok(Math.abs(P[id].guess() - G[id]) < 0.05, `${id}: ${P[id].guess()}`);
});
test('trials that agree: the rough one never counts, and both end points must agree', () => {
  const one = (...v) => v.map(x => ({ r: [0.5, 0.5 + x] })), two = (...v) => v.map(([a, b]) => ({ r: [0.5, 0.5 + a, 0.5 + b] }));
  assert.strictEqual(E.missing(one(20, 20)), 'toastThree'); assert.strictEqual(E.missing(one(20.1, 20.1, 20.4)), 'concNo'); assert.strictEqual(E.missing(one(21, 20.05, 20.15)), null);
  assert.ok(Math.abs(E.means(one(21, 20.05, 20.15))[0] - 20.1) < 1e-9);
  assert.strictEqual(E.missing(two([8, 20], [7.5, 20], [7.8, 20])), 'concNoTwo'); assert.strictEqual(E.missing(two([8, 20], [7.5, 20], [7.5, 20.2])), 'concNoTwo'); assert.strictEqual(E.missing(two([8, 20], [7.5, 20], [7.7, 20.1])), null);
});
test('the set-up check accepts a correct set-up only, and has a reason for every other choice', () => {
  for (const id in P) {
    const p = P[id], ok = right(p), g = p.weigh || 0;
    assert.strictEqual(E.check(p, ok, g), null, id);
    if (p.weigh) [1 - 1.1 * p.near, 1 + 1.1 * p.near].forEach(x => assert.strictEqual(E.check(p, ok, g * x), 'chkMass', id));
    p.choose.forEach(c => { assert.strictEqual(E.check(p, Object.assign({}, ok, { [c.id]: '' }), g), 'chkChoose'); c.list.forEach(v => { const say = E.check(p, Object.assign({}, ok, { [c.id]: v }), g); assert.ok(c.ok.includes(v) ? say === null : /^chk/.test(say), `${id} ${v}: ${say}`); }); });
  }
});
