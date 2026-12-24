// The eight practicals and their marking. Run: node --test mixtures-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const { PRACTICALS: P } = E;
function seeded(a) { return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; }
const typed = (q, truth) => (typeof truth === 'number' ? truth.toFixed(q === 'rf' ? 2 : 1) : truth);
const begin = (id, h) => ({ id, h, rows: [], answers: Object.fromEntries(P[id].ask(h).map(([q, , truth]) => [q, typed(q, truth)])) });
// A person reads the ruler to a whole millimetre; the clock and the meter show digits
const read = b => (K.unit(b) === 'mm' ? Math.round(K.value(b)) : E.truthOf(b));
const note = (x, w, say) => x.rows.push(E.row(x.id, x.h, w, say === undefined ? read(P[x.id].bench(x.h, w)) : say));
function all(p, h) {   // every test of a practical; what can be chosen may hang on the first choice
  const go = w => { const next = p.fields(h, w).find(([f]) => !(f in w)); return next ? next[1].flatMap(v => go(Object.assign({}, w, { [next[0]]: v }))) : [w]; };
  return go({}).filter(w => K.unit(p.bench(h, w)) !== 'mm' || K.seenOn(p.bench(h, w)));
}
const proved = x => Object.fromEntries(E.mark(x).map(m => [m.id, m.proved])), slip = (x, answers) => E.slips(Object.assign({}, x, { answers: Object.assign({}, x.answers, answers) }));
const right = (x, q, v) => E.mark(Object.assign({}, x, { answers: Object.assign({}, x.answers, { [q]: v }) })).find(m => m.id === q).right;
const many = (id, n, f) => { for (let i = 1; i < n; i++) f(P[id].make(seeded(i * 7919))); };

test('hidden values are fair, and every right answer can be chosen', () => {
  for (const id in P) many(id, 500, h => {
    const v = E.letters(h).map(u => h[u]); assert.strictEqual(new Set(v).size, v.length, id);
    if (id === 'tell') assert.strictEqual(new Set(v.map(s => K.TYPE[s])).size, 3); if (id === 'emulsion') assert.strictEqual(new Set(v.map(K.holds)).size, 2); if (h.front) assert.ok(h.front >= 80 && h.front <= 94 && h.front * 2 % 1 === 0);
    for (const [q, list, truth] of P[id].ask(h)) assert.ok(list ? list.includes(truth) : truth > 0, id + ' ' + q);
  });
});

test('everything that a bench can show can be written down, and the other way round', () => {
  for (const id in P) {
    const met = new Set();
    many(id, 200, h => { for (const w of all(P[id], h)) K.truths(P[id].bench(h, w)).forEach(k => { assert.ok(k === 'none' || P[id].says.includes(k), id + ' ' + k); met.add(k); }); });
    assert.deepStrictEqual(P[id].says.filter(k => !met.has(k)), [], id);
  }
});

test('a careful student proves everything, and without notes nothing is proved', () => {
  for (const id in P) many(id, 200, h => {
    const x = begin(id, h); assert.ok(Object.values(proved(x)).every(v => !v), id); all(P[id], h).forEach(w => note(x, w));
    const marks = E.mark(x); marks.forEach(m => assert.ok(m.right && m.proved && !m.help, `${id} ${JSON.stringify(h)} ${m.id}`)); assert.strictEqual(E.grade(x, marks), 'all'); assert.deepStrictEqual(E.slips(x), []);
  });
});

test('Rf and the ratio of times worked out by hand from the readings are right, at both ends too', () => {
  for (const id of ['dyes', 'ions']) for (const pair of K.pairs(id)) for (let front = 80; front <= 94; front += 0.5) {
    const h = { mix: pair.join('+'), front }, x = begin(id, h), mm = r => Math.round(K.travel(P[id].bench(h, { spray: 'ammonia', read: r }))); for (const digits of [2, 3]) assert.ok(right(x, 'rf', (mm('high') / mm('front')).toFixed(digits)), JSON.stringify(h));
  }
  many('emulsion', 300, h => { const at = agent => K.apart(P.emulsion.bench(h, { agent, oil: 'mustard' })), best = Math.max(...E.letters(h).map(at)); for (const d of [0, 1, 2]) assert.ok(right(begin('emulsion', h), 'times', (best / at('nothing')).toFixed(d)), JSON.stringify(h)); });
});

// What the advice asks for, as tests
const ASKS = {
  'help.test': (m, x) => [{ sample: m.u, test: m.test }], 'help.split': m => [{ mixture: m.m, method: m.w }], 'help.rf': () => ['high', 'front'].map(read => ({ spray: 'ammonia', read })),
  'help.low': m => ['low', m.s].map(read => ({ spray: 'ammonia', read })), 'help.high': m => ['high', m.s].map(read => ({ spray: 'ammonia', read })), 'help.drops': m => [{ what: m.u, look: 'drops' }],
  'help.iron': () => ['boil', 'cold'].map(water => ({ what: 'iron', water, look: 'beam' })), 'help.starch': () => ['boil', 'cold'].map(water => ({ what: 'starch', water, look: 'see' })),
  'help.time': m => [m.a, m.b].map(n => ({ trough: 'fresh', n, test: 'silver' })), 'help.change': m => ['fresh', 'same'].map(trough => ({ trough, n: m.b, test: 'silver' })), 'help.stays': () => ['silver', 'colour'].map(test => ({ trough: 'fresh', n: 1, test })),
  'help.agent': m => ['nothing', m.u].map(agent => ({ agent, oil: 'castor' })), 'help.times': (m, x) => ['nothing', ...E.letters(x.h).filter(u => K.holds(x.h[u]))].map(agent => ({ agent, oil: 'mustard' })),
  'help.dose': m => [m.a, m.b, m.c].map(dose => ({ dose, step: 'stand', test: 'ntu' })), 'help.smell': () => ['sand', 'carbon'].map(step => ({ dose: 20, step, test: 'smell' })), 'help.germs': () => ['carbon', 'chlorine'].map(step => ({ dose: 20, step, test: 'germs' }))
};
test('the advice always ends in proof', () => {
  for (const id in P) many(id, 80, h => {
    const x = begin(id, h); let n = 0; for (let m; (m = E.mark(x).find(q => !q.proved)); n++) { assert.ok(m.help && n < 12, id + ' ' + JSON.stringify(h)); ASKS[m.help.k](m.help, x).forEach(w => note(x, w)); }
  });
});

test('a wrong note proves nothing', () => {
  const h = { A: 'starch', B: 'salt', C: 'soil', D: 'sugar' }, x = begin('tell', h); note(x, { sample: 'A', test: 'beam' }, 'beam.none'); assert.ok(!x.rows[0].ok); assert.strictEqual(x.rows[0].truth, 'beam.path'); assert.ok(!proved(x).A);
  const y = begin('water', { best: 30 }); [20, 30, 40].forEach(dose => note(y, { dose, step: 'stand', test: 'ntu' }, 50)); assert.ok(!proved(y).dose); assert.strictEqual(E.grade(y, E.mark(y)), 'some');
});

test('a test that comes out the same for both proves nothing', () => {
  // A beam shows in a colloid and in a suspension, and thin starch can look clear
  const x = begin('tell', { A: 'starch', B: 'salt', C: 'soil', D: 'sugar' }); note(x, { sample: 'A', test: 'beam' }); note(x, { sample: 'B', test: 'look' }, 'clear'); assert.ok(!proved(x).A && !proved(x).B); note(x, { sample: 'A', test: 'filter' }); note(x, { sample: 'B', test: 'beam' }); assert.ok(proved(x).A && proved(x).B);
  // Starch: the beam shows in hot and in cold water, so it does not say which one makes the sol
  const y = begin('sol', { P: 'ironSol', Q: 'gumSol' }); ['boil', 'cold'].forEach(water => note(y, { what: 'starch', water, look: 'beam' })); assert.ok(!proved(y).starch); ['boil', 'cold'].forEach(water => note(y, { what: 'starch', water, look: 'see' })); assert.ok(proved(y).starch);
  note(y, { what: 'iron', water: 'boil', look: 'beam' }); assert.ok(!proved(y).iron); note(y, { what: 'iron', water: 'cold', look: 'see' }); assert.ok(!proved(y).iron); note(y, { what: 'iron', water: 'cold', look: 'beam' }); assert.ok(proved(y).iron);
  note(y, { what: 'P', look: 'beam' }); assert.ok(!proved(y).P); note(y, { what: 'P', look: 'drops' }); assert.ok(proved(y).P);
});

test('each typical mistake is wrong, and gets its own advice', () => {
  const t = begin('tell', { A: 'starch', B: 'salt', C: 'soil', D: 'sugar' }); assert.deepStrictEqual(slip(t, { A: 'solution' }), ['slip.beam']); assert.deepStrictEqual(slip(t, { A: 'suspension' }), ['slip.settle']); assert.deepStrictEqual(slip(t, { B: 'suspension' }), ['slip.filter']);
  const s = begin('split', {}); for (const [q, v, k] of [['amSalt', 'filter', 'dissolve'], ['oilWater', 'filter', 'paper'], ['oilWater', 'extract', 'oil'], ['chalkWater', 'extract', 'extract'], ['nuts', 'funnel', 'funnel'], ['chalkWater', 'sublime', 'heat']]) assert.deepStrictEqual(slip(s, { [q]: v }), ['slip.' + k]);
  const l = begin('sol', { P: 'ironSol', Q: 'gumSol' }); assert.deepStrictEqual(slip(l, { P: 'philic' }), ['slip.phobic']); assert.deepStrictEqual(slip(l, { iron: 'cold' }), []); note(l, { what: 'iron', water: 'cold', look: 'beam' }); assert.deepStrictEqual(slip(l, { iron: 'cold' }), ['slip.cold']);   // the advice speaks of what was seen in cold water
  const d = begin('dialysis', { need: 5 }); assert.deepStrictEqual(slip(d, { time: '4' }), ['slip.early']); assert.deepStrictEqual(slip(d, { time: '7' }), ['slip.late']); assert.deepStrictEqual(slip(d, { change: 'no', stays: 'both' }), ['slip.same', 'slip.bag']);
  const w = begin('water', { best: 30 }); assert.deepStrictEqual(slip(w, { dose: '60' }), ['slip.more']); assert.deepStrictEqual(slip(w, { dose: '20' }), ['slip.less']); assert.deepStrictEqual(slip(w, { smell: 'sand', germs: 'carbon' }), ['slip.smell', 'slip.germs']);
});

test('Rf: swapped spots, the wrong spot and a fraction upside down are found for every pair', () => {
  for (const id of ['dyes', 'ions']) for (const [a, b] of K.pairs(id)) {
    const rf = K.PAPER[id].rf, x = begin(id, { mix: a + '+' + b, front: 86 }); assert.deepStrictEqual(slip(x, { low: b, high: a }), ['slip.swap']);
    assert.ok(!right(x, 'rf', rf[a].toFixed(2))); assert.deepStrictEqual(slip(x, { rf: rf[a].toFixed(2) }), ['slip.lower']);
    if (b !== 'Fe') { assert.ok(!right(x, 'rf', (1 / rf[b]).toFixed(2))); assert.deepStrictEqual(slip(x, { rf: (1 / rf[b]).toFixed(2) }), ['slip.turned']); }   // for iron both ways are close to 1
  }
});

test('clear liquid over sand is a right note, but it does not prove a solution or hide the sand', () => {
  const x = begin('tell', { A: 'sand', B: 'salt', C: 'milk', D: 'sugar' }); note(x, { sample: 'A', test: 'look' }, 'clear'); assert.ok(x.rows[0].ok); assert.ok(!proved(x).A);
  note(x, { sample: 'A', test: 'look' }, 'grains'); assert.ok(proved(x).A);
});

test('a distance typed as Rf, and times from two oils, get their own advice', () => {
  const x = begin('dyes', { mix: K.pairs('dyes')[0].join('+'), front: 86 }); for (const mm of ['12', '35', '60']) assert.deepStrictEqual(slip(x, { rf: mm }), ['slip.distance']);
  many('emulsion', 100, h => {
    const y = begin('emulsion', h), a = E.bestTime(h), b = K.apart({ kind: 'emulsion', agent: 'nothing', oil: 'castor', speed: h.speed }), v = a / b; if (right(y, 'times', v.toFixed(1))) return;
    assert.ok(!slip(y, { times: v.toFixed(1) }).includes('slip.oils')); ['mustard', 'castor'].forEach(oil => note(y, { agent: 'nothing', oil })); assert.deepStrictEqual(slip(y, { times: v.toFixed(1) }), ['slip.oils']);
  });
});

test('without alum most of the fine mud runs through the sand; with the best dose the water is clear', () => {
  for (const best of [20, 30, 40]) { const at = dose => K.value({ kind: 'water', best, dose, step: 'sand', test: 'ntu' }), stand = K.value({ kind: 'water', best, dose: 0, step: 'stand', test: 'ntu' }); assert.ok(at(0) > stand / 2 && at(0) < stand, `${at(0)} of ${stand}`); assert.ok(at(best) < 5); assert.ok(at(best) < at(best - 10) && at(best) < at(best + 10)); }
});

test('how many times longer: subtracting, dividing the wrong way and no sum at all are found', () => {
  many('emulsion', 200, h => {
    const x = begin('emulsion', h), a = E.bestTime(h), b = K.apart(P.emulsion.bench(h, { agent: 'nothing', oil: 'mustard' })), f = a / b;
    for (const [v, k] of [[b / a, 'upside'], [a - b, 'minus'], [a, 'divide']]) { const s = v.toFixed(k === 'upside' ? 3 : 1); if (Math.abs(v - f) <= 0.08 * f) continue; assert.ok(!right(x, 'times', s)); assert.deepStrictEqual(slip(x, { times: s }), ['slip.' + k], JSON.stringify(h)); }
  });
});

test('numbers may be typed in many ways', () => { for (const [s, v] of [['0.88', 0.88], ['0,88', 0.88], ['.88', 0.88], ['٠٫٨٨', 0.88], [' 12 min', 12], ['82 mm', 82], ['4.0 NTU', 4]]) assert.strictEqual(E.number(s), v, s); for (const s of ['', '-1', 'x', '1/2']) assert.ok(!(E.number(s) >= 0), s); });

test('the ruler is read to a millimetre and a half, the clock and the meter as they show', () => {
  const x = begin('dyes', { mix: 'tartrazine+brilliant', front: 86 }); for (const [v, ok] of [[86, true], [85, true], [87, true], [84, false], [88, false]]) assert.strictEqual(E.row('dyes', x.h, { read: 'front' }, v).ok, ok);
  const h = { best: 30 }, w = { dose: 30, step: 'stand', test: 'ntu' }; for (const [v, ok] of [[4, true], [4.5, false]]) assert.strictEqual(E.row('water', h, w, v).ok, ok);
});
