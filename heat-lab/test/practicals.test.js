// A careful student must reach the marked value from what the lab shows, for any hidden values.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS;
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const each = (id, f) => { for (let n = 1; n <= 40; n++) f(P[id].make(seeded(n * 7919)), n); };
const to = (x, d) => Math.round(x / d) * d;
function marked(id, h, rows, share = 0.8) {
  const p = P[id], pts = rows.map(o => p.point(o, h)), a = p.range(rows, h);
  pts.forEach(q => assert.ok(q.x >= a.x0 && q.x <= a.x && q.y >= a.y0 && q.y <= a.y, `${id}: a point is off the graph: ${q.x}, ${q.y}`));
  assert.strictEqual(E.missing(id, rows, h), null); assert.ok(rows.length >= p.need);
  p.answers(h).forEach(w => { const got = w.from(E.bestLine(id, pts)); assert.ok(Math.abs(got / w.value - 1) <= p.tol[0] / 100 * share, `${id} ${JSON.stringify(h)}: ${got} is not ${w.value}`); });
}
test('cool: a reading every 5 minutes gives the time for half', () => each('cool', h => {
  const s = P.cool.setup(h); marked('cool', h, [0, 5, 10, 15, 20, 25, 30, 40].map(t => ({ r: [t, to(K.temp(s, t * 60), 0.5)] })), 1);
}));
test('melt: readings for the whole hour, down to the temperature of the room, still give the freezing point', () => each('melt', h => {
  const s = P.melt.setup(h); [1, 2, 3, 4].forEach(step => { const rows = []; for (let t = 0; t <= 60; t += step) rows.push({ r: [t, to(K.temp(s, t * 60), 0.5)] }); assert.strictEqual(E.missing('melt', rows, h), null); marked('melt', h, rows); });
}));
test('melt: a reading every 2 minutes gives the freezing point', () => each('melt', h => {
  const s = P.melt.setup(h), rows = []; for (let t = 0; t <= 40; t += 2) rows.push({ r: [t, to(K.temp(s, t * 60), 0.5)] }); marked('melt', h, rows);
  assert.strictEqual(E.missing('melt', rows.slice(0, 2), h), 'toastMore'); assert.strictEqual(E.missing('melt', rows.filter(o => o.r[1] >= K.SAMPLES[h.sample].melt - 0.4), h), 'toastSolid');
  assert.strictEqual(E.missing('melt', [rows[0], rows[1], rows[20]], h), 'toastFlat');
}));
test('mix: five masses give the specific heat', () => each('mix', h => {
  marked('mix', h, E.MASSES.map(mass => { const s = Object.assign(P.mix.setup(h), { mass }), t = K.extreme(s); return { m: mass, r: [to(t, 0.2)] }; }));
}));
test('neut: five strengths give the heat for one mole', () => each('neut', h => {
  marked('neut', h, E.STRENGTHS.map(c => ({ m: c, r: [to(K.extreme(Object.assign(P.neut.setup(h), { c })), 0.2)] })));
}));
test('dissolve: five masses of the blue salt and one of the white give all three heats, for any hidden beaker', () => each('dissolve', h => {
  const row = (salt, m) => ({ m, salt, r: [to(K.extreme(E.pour(P.dissolve.setup(h), salt, m)), 0.05)] }), blue = E.GRAMS.blue.map(m => row('blue', m)), a = P.dissolve.range();
  assert.strictEqual(E.missing('dissolve', blue, h), 'toastWhite'); assert.strictEqual(E.missing('dissolve', E.GRAMS.white.map(m => row('white', m)), h), 'toastMore');
  for (const m of E.GRAMS.white) {
    const rows = blue.concat(row('white', m)), pts = E.points('dissolve', rows, h), L = E.bestLine('dissolve', pts);
    assert.strictEqual(pts.length, 5); assert.strictEqual(E.missing('dissolve', rows, h), null); pts.forEach(q => assert.ok(q.x > 0 && q.x < a.x && q.y > 0 && q.y < a.y));
    P.dissolve.answers(h).forEach(w => { const got = w.from(L, { h, rows }); assert.ok(Math.abs(got / w.value - 1) <= 0.05, w.id + ' ' + JSON.stringify(h) + ': ' + got); });
  }
  // The set-up: the beaker follows from the three temperatures as the picture shows them
  const mixed = Number(K.mixed(h).toFixed(1)), cup = 418 * (h.hot - mixed) / (mixed - h.room) - 418; assert.strictEqual(E.check(P.dissolve, h, Math.round(cup)), null, 'the beaker: ' + cup);
}));
test('dissolve: the three heats fit together, and have the signs of the books', () => {
  const v = Object.fromEntries(P.dissolve.answers({}).map(a => [a.id, a.value]));
  assert.deepStrictEqual([v.blue, v.white, Number(v.water.toFixed(1))], [11.7, -66.5, -78.2]); assert.ok(P.dissolve.answers({}).every(a => a.sign && !a.signed));
});
test('cool: stopping too soon is noticed', () => { const h = { room: 20, water: 300 }, s = P.cool.setup(h); assert.strictEqual(E.missing('cool', [0, 2, 4, 6].map(t => ({ r: [t, K.temp(s, t * 60)] })), h), 'toastLonger'); });
test('the set-up checks accept a correct set-up only', () => {
  const at = (id, h, list) => list.map(x => E.check(P[id], h, x));
  assert.deepStrictEqual(at('cool', { room: 21.5 }, [21.5, 21.7, 22, NaN]), [null, null, 'chkThermo', 'chkEmpty']);
  assert.deepStrictEqual(at('mix', { water: 101.4 }, [101.4, 101.5, 201.4]), [null, null, 'chkWeigh']); assert.deepStrictEqual(at('neut', { take: 1.4 }, [0.035, 35, 1.4]), [null, 'chkMoles', 'chkMoles']);
});
test('a negative number in the set-up is a wrong sum, and only an empty box is called empty', () => {
  // 418 × rise ÷ fall − 418, the two temperature changes the wrong way round
  const h = { room: 22, hot: 60, cup: 60 }, mixed = K.mixed(h), upside = 418 * (mixed - h.room) / (h.hot - mixed) - 418;
  assert.ok(upside < 0); assert.strictEqual(E.check(P.dissolve, h, upside), 'chkBeaker');
  for (const [id, one, key] of [['cool', { room: 21.5 }, 'chkThermo'], ['mix', { water: 101.4 }, 'chkWeigh'], ['neut', { take: 1.4 }, 'chkMoles']]) assert.strictEqual(E.check(P[id], one, -1), key);
  for (const id of ['cool', 'dissolve']) assert.strictEqual(E.check(P[id], h, parseFloat('')), 'chkEmpty');
});
test('the heat of neutralisation may be typed as -57, as ΔH, or as 57', () => {
  const signed = Object.keys(E.PRACTICALS).flatMap(id => E.PRACTICALS[id].answers(E.PRACTICALS[id].make(() => 0.5)).filter(a => a.signed).map(a => id + ' ' + a.id));
  assert.deepStrictEqual(signed, ['neut dh']);
  assert.deepStrictEqual(['-57', '57', '0', ''].map(v => E.number({ signed: true }, v)), [57, 57, 0, NaN]); assert.strictEqual(E.number({}, '-57'), -57, 'any other answer keeps its sign');
});
