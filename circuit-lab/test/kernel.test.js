// Physics checks for the solver. Run: node --test circuit-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const close = (a, b, tol = 1e-9, msg) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), (msg || '') + ' ' + a + ' vs ' + b);
const R = (a, b, ohm) => ({ type: 'R', a, b, ohm });
const V = (a, b, emf, ohm) => ({ type: 'V', a, b, emf, ohm });

test('series, parallel and divider match hand calculation', () => {
  let s = K.solve([V('p', '0', 6, 1), R('p', 'q', 2), R('q', '0', 3)]);
  close(s.i[1], 1); close(s.v.q - s.v['0'], 3);
  s = K.solve([V('p', '0', 6, 1), R('p', '0', 3), R('p', '0', 6)]);
  close(s.i[1], 4 / 3); close(s.i[2], 2 / 3);
});

test('Wheatstone bridge: zero at balance, Thevenin value off balance', () => {
  const g = x => K.solve([V('a', 'c', 2, 1e-9), R('a', 'b', 10), R('b', 'c', 20), R('a', 'd', 5), R('d', 'c', x), R('b', 'd', 100)]).i[5];
  close(g(10), 0, 1e-9);
  const vth = 2 * (20 / 30 - 12 / 17), rth = 200 / 30 + 60 / 17;
  close(g(12), vth / (rth + 100), 1e-7);
});

test('random networks obey Kirchhoff and conserve energy, with diodes and lamps', () => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 300; n++) {
    const N = 3 + Math.floor(rnd() * 8), el = [];
    for (let k = 0; k < N * 2; k++) {
      const a = 'n' + Math.floor(rnd() * N), b = 'n' + Math.floor(rnd() * N), t = rnd();
      if (a === b) continue;
      if (t < 0.2) el.push(V(a, b, rnd() * 24, 0.05 + rnd()));
      else if (t < 0.4) el.push({ type: 'D', a, b, model: K.DIODES[['si', 'ge', 'led'][Math.floor(rnd() * 3)]] });
      else if (t < 0.5) el.push({ type: 'L', a, b, model: K.filament({ volts: 2.5, amps: 0.3 }) });
      else el.push(R(a, b, Math.pow(10, rnd() * 8 - 3)));
    }
    const s = K.solve(el);
    assert.ok(s.converged, 'network ' + n + ' did not converge');
    const net = {}; let power = 0, scale = 1e-6;
    el.forEach((e, k) => {
      net[e.a] = (net[e.a] || 0) + s.i[k]; net[e.b] = (net[e.b] || 0) - s.i[k];
      power += (s.v[e.a] - s.v[e.b]) * s.i[k]; scale = Math.max(scale, Math.abs(s.i[k]));
    });
    for (const q in net) assert.ok(Math.abs(net[q]) < 1e-8 * scale + 1e-10, 'charge at ' + q + ': ' + net[q]);
    assert.ok(Math.abs(power) < 1e-6 * scale + 1e-8, 'power ' + power);
  }
});

test('open circuits and separate islands have a solution', () => {
  const s = K.solve([V('a', 'b', 3, 1), R('c', 'd', 5), V('e', 'f', 9, 1), R('e', 'f', 8)]);
  close(s.i[0], 0); close(s.v.a - s.v.b, 3); close(s.i[1], 0); close(s.i[3], 1);
});

test('diode follows the Shockley equation and leaks a little in reverse', () => {
  const d = K.DIODES.si, [i] = K.diodeLaw(d, 0.65);
  const vj = 0.65 - i * d.rs;
  close(i, d.Is * (Math.exp(vj / (d.n * K.VT)) - 1) + vj / d.leak, 1e-9);
  assert.ok(i > 0.005 && i < 0.02);
  assert.ok(Math.abs(K.diodeLaw(d, -20)[0]) < 1e-6);
  const ge = -K.diodeLaw(K.DIODES.ge, -20)[0]; assert.ok(ge > 5e-6 && ge < 3e-5);
});

test('each law: the slope is the derivative of the current', () => {
  const lamp = K.filament({ volts: 2.5, amps: 0.3 });
  for (const v of [-3, -0.4, 0.05, 0.3, 0.7, 2, 4]) for (const f of [x => K.lampLaw(lamp, x), x => K.diodeLaw(K.DIODES.ge, x)]) {
    const h = 1e-5, num = (f(v + h)[0] - f(v - h)[0]) / (2 * h);
    assert.ok(Math.abs(num - f(v)[1]) < 1e-3 * Math.abs(num) + 1e-9, 'at ' + v + ': ' + num + ' vs ' + f(v)[1]);
  }
  close(K.lampLaw(lamp, 2.5)[0], 0.3, 1e-6);   // rated point
  assert.ok(K.lampLaw(lamp, 0.01)[1] > 5 * K.lampLaw(lamp, 2.5)[0] / 2.5, 'cold filament resists less');
});

test('a short circuit blows the fuse but not at normal current', () => {
  const b = ohm => ({ parts: { cell: { type: 'cell', emf: 6, ohm: 0.4 }, f: { type: 'fuse', amps: 1 }, r: { type: 'resistor', ohm } }, meters: [null, null],
    wires: [['cell.+', 'f.a'], ['f.b', 'r.a'], ['r.b', 'cell.-']] });
  const go = x => K.overloaded(x, K.run(x));
  assert.deepStrictEqual(go(b(20)), []);
  assert.deepStrictEqual(go(b(0.01)), ['f']);
});

test('a diode straight across a cell burns out, and one behind a resistor does not', () => {
  for (const model of ['si', 'ge', 'led']) {
    const bench = ohm => ({ parts: { cell: { type: 'cell', emf: 6, ohm: 0.5 }, R: { type: 'resistor', ohm }, D: model === 'led' ? { type: 'led' } : { type: 'diode', model } }, meters: [], wires: [['cell.+', 'R.a'], ['R.b', 'D.a'], ['D.k', 'cell.-']] });
    const go = x => K.overloaded(x, K.run(x));
    assert.deepStrictEqual(go(bench(0.01)), ['D'], model);
    assert.deepStrictEqual(go(bench(330)), [], model);
  }
});
