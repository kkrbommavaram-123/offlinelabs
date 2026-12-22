// The practicals: right wiring passes, wrong wiring is named, and careful readings give the hidden value.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const { PRACTICALS, check, verdict: v, kneeVoltage } = require('../src/practicals.js');
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const bench = (id, s, h) => { const p = PRACTICALS[id]; return { parts: p.parts(h, s), meters: p.meters(s), wires: p.wires(s) }; };
const each = f => { for (const id in PRACTICALS) for (let n = 0; n < 6; n++) { const h = PRACTICALS[id].make(rnd); PRACTICALS[id].stages.forEach((_, s) => f(id, s, h)); } };
const swapEnds = (b, x, y) => { b.wires = b.wires.map(w => w.map(q => (q === x ? y : q === y ? x : q))); return b; };

test('the model wiring passes', () => each((id, s, h) => assert.strictEqual(check(id, s, bench(id, s, h)), null, id + ' ' + s)));

test('no wiring, or any lead missing, is caught', () => each((id, s, h) => {
  const b = bench(id, s, h);
  assert.ok(check(id, s, Object.assign({}, b, { wires: [] })));
  b.wires.forEach((w, k) => assert.ok(check(id, s, Object.assign({}, b, { wires: b.wires.filter((_, j) => j !== k) })), id + ' ' + s + ' without ' + w));
}));

test('common mistakes get the right message', () => {
  const h = { X: 5, label: 5 };
  const ohm = () => bench('ohm', 0, h);
  assert.strictEqual(check('ohm', 0, swapEnds(ohm(), 'm0.+', 'm0.-')), 'chkAmmeterRev');
  assert.strictEqual(check('ohm', 0, swapEnds(ohm(), 'm1.+', 'm1.-')), 'chkVoltRev');
  assert.strictEqual(check('ohm', 0, swapEnds(swapEnds(ohm(), 'm0.+', 'm1.+'), 'm0.-', 'm1.-')), 'chkAmmeter');   // meters exchanged
  let b = ohm(); b.wires.push(['cell.+', 'cell.-']); assert.strictEqual(check('ohm', 0, b), 'chkShort');
  b = ohm(); b.wires.push(['key.a', 'key.b']); assert.strictEqual(check('ohm', 0, b), 'chkKey');
  b = ohm(); b.wires.push(['rheo.a', 'rheo.c']); assert.strictEqual(check('ohm', 0, b), 'chkRheo');
  b = ohm(); b.wires = b.wires.map(w => (w[0] === 'm1.+' ? ['m1.+', 'm0.+'] : w)); assert.strictEqual(check('ohm', 0, b), 'chkVolt');
  const sp = PRACTICALS.series.make(rnd);
  assert.strictEqual(check('series', 0, bench('series', 1, sp)), 'chkSeries');
  assert.strictEqual(check('series', 1, bench('series', 0, sp)), 'chkParallel');
  const br = PRACTICALS.bridge.make(rnd);
  assert.strictEqual(check('bridge', 0, bench('bridge', 1, br)), 'chkSwap');
  const d = { model: 'si' };
  assert.strictEqual(check('diode', 0, swapEnds(bench('diode', 0, d), 'D.a', 'D.k')), 'chkForward');
  assert.strictEqual(check('diode', 1, swapEnds(bench('diode', 1, d), 'D.a', 'D.k')), 'chkReverse');
  b = bench('diode', 1, d); b.wires = b.wires.map(w => (w[0] === 'm1.+' ? ['m1.+', 'D.k'] : w)); assert.strictEqual(check('diode', 1, b), 'chkRevVolt');
});

test('resistors and rheostats work either way round', () => {
  const h = { X: 5, label: 5 };
  assert.strictEqual(check('ohm', 0, swapEnds(bench('ohm', 0, h), 'X.a', 'X.b')), null);
  assert.strictEqual(check('ohm', 0, swapEnds(bench('ohm', 0, h), 'rheo.a', 'rheo.b')), null);
});

// A careful student: reads each dial to half a small division, uses the best line.
test('careful readings recover the hidden value', () => each((id, s, h) => {
  if (s) return;
  const p = PRACTICALS[id], rows = [];
  const lines = p.stages.map((_, st) => {
    if (p.ruled && st >= p.ruled) return null;
    const pts = [];
    rows[st] = [];
    for (let n = 0; n < 6; n++) {
      const b = bench(id, st, h); b.parts.key.on = true;
      if (id === 'bridge') {
        b.parts.box.ohm = 3 + n;
        let lo = 0.5, hi = 99.5; const g = at => { b.parts.wire.at = at; return K.run(b).dial[0]; };
        const up = g(lo) > 0;
        for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; (g(m) > 0) === up ? lo = m : hi = m; }
        const reading = [b.parts.box.ohm, Math.round(lo * 10) / 10];
        rows[st].push(reading); pts.push(p.point(reading, st));
      } else {
        b.parts.rheo.x = id === 'diode' ? 0.02 + n * 0.1 : 0.02 + n * 0.18;
        const d = K.run(b).dial, read = k => Math.round(d[k] / K.METERS[b.meters[k]].div * 2) / 2 * K.METERS[b.meters[k]].div;
        if (d[0] > K.METERS[b.meters[0]].max || d[1] > K.METERS[b.meters[1]].max) continue;
        if (id === 'diode' && d[0] < 8) continue;
        pts.push(p.point([read(1), read(0)], st));
      }
    }
    assert.ok(pts.length >= 3, id + ' has only ' + pts.length + ' usable points');
    return K.fit(pts);
  });
  const dia = h.diameter ? h.diameter.map(d => d * 1000) : [];
  p.answers(h).forEach(a => { const got = a.from(lines, dia, rows), err = Math.abs(got / a.value - 1); assert.ok(err < (id === 'diode' ? 0.08 : 0.03), id + ' ' + a.id + ': ' + got + ' vs ' + a.value); });
}));

test('the diode: half a division of reading error still passes, a wrong material never does', () => {
  const half = 0.01 / kneeVoltage('ge') * 100;   // the voltmeter has 0.02 V divisions
  assert.ok(half < PRACTICALS.diode.tol[0] / 2, 'half a division: ' + half);
  assert.deepStrictEqual([v('diode', { model: 'ge' }, half, 'ge'), v('diode', { model: 'ge' }, half, 'si'), v('diode', { model: 'si' }, 30, 'si')], ['pass', 'warn', 'fail']);
  assert.deepStrictEqual([v('ohm', {}, 5), v('ohm', {}, 7), v('ohm', {}, 11)], ['pass', 'warn', 'fail']);
});
