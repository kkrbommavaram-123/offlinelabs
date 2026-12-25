// Kernel tests against textbook answers and conservation laws. Run: node --test test/
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: got ${a.toFixed(4)}, expected ${b} +/- ${tol}`);

test('strong acid with strong base', () => {
  near(K.pH('strong_acid', 0.1, 25, 0.1, 0), 1.0, 0.001, 'initial');
  near(K.pH('strong_acid', 0.1, 25, 0.1, 25), 7.0, 0.001, 'equivalence');
  // 0.1 mL excess NaOH in 50.1 mL: OH = 0.01/50.1 M
  near(K.pH('strong_acid', 0.1, 25, 0.1, 25.1), 14 + Math.log10(0.01 / 50.1), 0.002, 'past equivalence');
});

test('acetic acid with NaOH', () => {
  near(K.pH('weak_acid', 0.1, 25, 0.1, 0), 2.88, 0.01, 'initial');
  near(K.pH('weak_acid', 0.1, 25, 0.1, 12.5), 4.756, 0.01, 'half equivalence = pKa');
  near(K.pH('weak_acid', 0.1, 25, 0.1, 25), 8.72, 0.02, 'equivalence');
});

test('ammonia with HCl', () => {
  near(K.pH('weak_base', 0.1, 25, 0.1, 0), 11.12, 0.02, 'initial');
  near(K.pH('weak_base', 0.1, 25, 0.1, 12.5), 9.245, 0.01, 'half equivalence');
  near(K.pH('weak_base', 0.1, 25, 0.1, 25), 5.28, 0.02, 'equivalence');
});

test('sodium carbonate with HCl, two end points', () => {
  const [e1, e2] = K.equivalences('carbonate', 0.05, 20, 0.1);
  near(e1.V, 10, 1e-9, 'first equivalence volume');
  near(e2.V, 20, 1e-9, 'second equivalence volume');
  near(e1.pH, 8.34, 0.05, 'first equivalence pH');
  near(e2.pH, 3.98, 0.02, 'second equivalence pH (0.025 M H2CO3)');
});

test('phosphoric acid first equivalence near 4.7', () => {
  const [e1, e2] = K.equivalences('phosphoric', 0.1, 25, 0.1);
  near(e1.pH, 4.67, 0.15, 'first');
  near(e2.pH, 9.7, 0.2, 'second');
});

test('charge balance is satisfied at every solved point', () => {
  for (const id of Object.keys(K.SYSTEMS)) {
    for (let v = 0; v <= 50; v += 0.37) {
      const comp = K.flask(id, 0.1, 25, 0.1, v);
      const p = K.solvePH(comp);
      const H = Math.pow(10, -p);
      const scale = H + K.KW / H + comp.cat + comp.an + comp.sys.reduce((s, w) => s + w.C, 0);
      assert.ok(Math.abs(K.charge(comp, H)) / scale < 1e-8, `${id} at ${v} mL`);
    }
  }
});

test('species fractions sum to one (mass balance)', () => {
  for (const id of Object.keys(K.SYSTEMS)) {
    for (let p = 0; p <= 14; p += 0.5) {
      const s = K.species(id, p);
      if (!s) continue;
      near(s.reduce((a, x) => a + x.value, 0), 1, 1e-12, `${id} pH ${p}`);
    }
  }
});

test('pH moves the right way as titrant is added', () => {
  for (const id of Object.keys(K.SYSTEMS)) {
    const up = K.SUBSTANCES[K.SYSTEMS[id].titrant].cat > 0;
    let prev = K.pH(id, 0.1, 25, 0.1, 0);
    for (let v = 0.05; v <= 50; v += 0.05) {
      const p = K.pH(id, 0.1, 25, 0.1, v);
      assert.ok(up ? p >= prev - 1e-9 : p <= prev + 1e-9, `${id} at ${v.toFixed(2)} mL`);
      prev = p;
    }
  }
});

test('indicator colours', () => {
  assert.deepStrictEqual(K.indicatorRGB('phenolphthalein', 4), [255, 255, 255], 'colourless in acid');
  const pink = K.indicatorRGB('phenolphthalein', 12);
  assert.ok(pink[0] > 230 && pink[1] < 40, 'pink in base: ' + pink);
  const mo = K.indicatorRGB('methyl_orange', 1);
  assert.ok(mo[0] > 230 && mo[1] < 60, 'methyl orange red in acid: ' + mo);
});

test('volume at a target pH, and which end point an indicator signals', () => {
  near(K.volumeAtPH('strong_acid', 0.1, 25, 0.1, 7, 50), 25, 1e-6, 'pH 7 at equivalence');
  assert.strictEqual(K.signalledEq('carbonate', 0.05, 20, 0.1, 'phenolphthalein').n, 1);
  assert.strictEqual(K.signalledEq('carbonate', 0.05, 20, 0.1, 'methyl_orange').n, 2);
  // Methyl red changes at 18.4 mL here: a poor choice, but close to the second point (20 mL), not the first (10 mL)
  assert.strictEqual(K.signalledEq('oxalic', 0.1, 10, 0.1, 'methyl_red').n, 2);
  assert.strictEqual(K.signalledEq('oxalic', 0.1, 10, 0.1, 'phenolphthalein').n, 2);
  assert.strictEqual(K.signalledEq('oxalic', 0.1, 10, 0.1, 'methyl_orange').n, 1);
});

test('a drop of base turns the zone it lands in alkaline only near equivalence', () => {
  assert.ok(K.localPH('weak_acid', 0.1, 25, 0.1, 5, 0.05, 0.5) < 6, 'early: no flash');
  assert.ok(K.localPH('weak_acid', 0.1, 25, 0.1, 24.8, 0.05, 0.5) > 9, 'near end point: flash');
});

test('strong acid and base: shares of what is left, what is salt and what is extra', () => {
  const at = v => K.strongShares('strong_acid', 0.1, 25, 0.1, v).map(s => +s.value.toFixed(3));
  assert.deepStrictEqual(at(0), [1, 0, 0]);
  assert.deepStrictEqual(at(10), [0.6, 0.4, 0]);
  assert.deepStrictEqual(at(25), [0, 1, 0]);
  assert.deepStrictEqual(at(50), [0, 0.5, 0.5]);
});

test('good work needs two trials that agree, and an answer that follows from them', () => {
  const T = (a, b, off = 0) => ({ init: a, fin: b, trueInit: a, trueFin: b - off }), right = { M: 0.1, Vm: 20, n1: 2, n2: 1 }, ok = (trials, r) => K.proved(trials, Object.assign({}, right, r), 2, 0.1, 10);
  const good = [T(0.5, 21.3), T(0.2, 20.2), T(0.4, 20.45)];
  assert.deepStrictEqual(K.concordantPair(good).slice(0, 2), [1, 2]);
  assert.ok(ok(good)); assert.ok(ok([...good, T(0.1, 22)]), 'a bad trial after two good ones');
  assert.ok(!ok([]), 'no trial at all'); assert.ok(!ok(good.slice(0, 2)), 'only one trial after the rough one'); assert.ok(!ok([T(0.2, 20.2), T(0.4, 20.4)]), 'the rough one does not count');
  assert.ok(!ok([T(0.5, 21.3), T(0.2, 20.2), T(0.4, 20.8)]), 'two trials that do not agree');
  assert.ok(!ok([T(0.5, 21.3, 20), T(0.2, 20.2, 20), T(0.4, 20.4, 20)]), 'readings that were never on the burette');
  assert.ok(!ok([T(0.5, 21.3), T(0.2, 20.2, 0.2), T(0.4, 20.4, -0.2)]), 'two readings changed so that they agree');
  assert.ok(!ok(good, { Vm: 21, M: 0.0952 }), 'another volume'); assert.ok(!ok(good, { n1: 1 }), 'the wrong ratio'); assert.ok(!ok(good, { M: 0.09 }), 'another sum');
  assert.ok(ok(good, { Vm: 20.03, M: 0.0999 }), 'the mean of both');
});
