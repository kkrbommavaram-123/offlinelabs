// The eight practicals and their marking. Run: node --test metals-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const { PRACTICALS: P } = E;
function seeded(a) { return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; }
const begin = (id, h) => ({ id, h, rows: [], answers: Object.fromEntries(P[id].ask(h).map(([q, , truth]) => [q, truth])) });
const note = (x, w, say) => x.rows.push(E.row(x.id, x.h, w, say || E.truthOf(P[x.id].bench(x.h, w))));
const all = p => p.fields(p.h).reduce((list, [name, values]) => list.flatMap(w => values.map(v => Object.assign({}, w, { [name]: v }))), [{}]);
const proved = x => E.mark(x).map(m => m.proved);

test('hidden values are fair and always different', () => {
  for (const id in P) for (let i = 1; i < 500; i++) {
    const h = P[id].make(seeded(i * 7919)), v = Object.values(h);
    if (id !== 'rust') assert.strictEqual(new Set(v).size, v.length, id);
    if (id === 'order') assert.ok(!(v.includes('Mg') && v.includes('Al')));
    if (id === 'acid') assert.ok(new Set(v.map(x => K.SOLIDS[x].sort)).size > 1);
    if (id === 'ph') { const p = v.map(x => K.SAMPLES[x]); assert.ok(Math.min(...p) < 6 && Math.max(...p) > 8); }
    for (const [q, list, truth] of P[id].ask(h)) assert.ok(list.includes(truth), id + ' ' + q);
  }
});

test('everything that a bench can show can be written down, and the other way round', () => {
  for (const id in P) {
    const p = P[id], met = new Set();
    for (let i = 1; i < 200; i++) { const h = p.make(seeded(i * 104729)); for (const w of all({ h, fields: p.fields })) { const t = K.truths(p.bench(h, w)); t.forEach(k => { if (k !== 'none' && k !== 'ph.0') { assert.ok(p.says.includes(k) || k === 'cloud', id + ' ' + k); met.add(k); } }); const best = E.truthOf(p.bench(h, w)); assert.ok(best === 'none' || p.says.includes(best), best); assert.ok(t.has(best), id + ' ' + best); } }
    if (id === 'order') { K.truths({ kind: 'strip', metal: 'Mg', salt: 'Al', rubbed: true }).forEach(k => met.add(k)); }   // only a teacher can put these two together
    assert.deepStrictEqual(p.says.filter(k => !met.has(k) && !k.startsWith('ph.')), [], id);   // the chart has every pH, also those that no bottle has
  }
});

test('a careful student proves everything, and without notes nothing is proved', () => {
  for (const id in P) for (let i = 1; i < 60; i++) {
    const h = P[id].make(seeded(i * 7919)), x = begin(id, h);
    assert.ok(proved(x).every(v => !v), id);
    all({ h, fields: P[id].fields }).forEach(w => note(x, w));
    E.mark(x).forEach(m => assert.ok(m.right && m.proved && !m.help, `${id} ${JSON.stringify(h)} ${m.id}`));
    x.rows.forEach(r => assert.ok(r.ok));
  }
});

test('the order of the metals: three good tests are enough, wrong notes prove nothing', () => {
  const x = begin('order', { A: 'Cu', B: 'Zn', C: 'Ag', D: 'Fe' });
  assert.deepStrictEqual(E.ranking(x.h), ['B', 'D', 'A', 'C']);
  note(x, { metal: 'B', salt: 'D' }); assert.deepStrictEqual(proved(x), [true, false, false, false]);
  note(x, { metal: 'D', salt: 'A' }); assert.deepStrictEqual(proved(x), [true, true, false, false]);
  note(x, { metal: 'C', salt: 'A' }, 'none'); assert.deepStrictEqual(proved(x), [true, true, true, true]);   // no change is a result too
  const y = begin('order', x.h); note(y, { metal: 'B', salt: 'D' }, 'none'); assert.ok(!y.rows[0].ok); assert.ok(proved(y).every(v => !v)); assert.strictEqual(y.rows[0].truth, 'coat.dark');
  const z = begin('order', x.h); ['A', 'B', 'C', 'D'].forEach(u => note(z, { metal: u, salt: 'H' })); assert.deepStrictEqual(proved(z), [false, false, false, false]);   // acid parts them into two groups only
  note(z, { metal: 'B', salt: 'D' }); note(z, { metal: 'A', salt: 'C' }); assert.deepStrictEqual(proved(z), [true, true, true, true]);
});

test('magnesium and aluminium together, as a teacher can choose them', () => {
  const x = begin('order', { A: 'Mg', B: 'Al', C: 'Cu', D: 'Fe' });
  note(x, { metal: 'A', salt: 'B' }); assert.ok(x.rows[0].ok); assert.ok(!E.mark(x)[0].proved); assert.deepStrictEqual(E.mark(x)[0].help, { k: 'help.order', a: 'B', b: 'A' }); assert.deepStrictEqual(E.slips(x), ['slip.odd']);
  note(x, { metal: 'B', salt: 'A' }); assert.ok(E.mark(x)[0].proved);
});

test('the advice always ends in proof', () => {
  for (let i = 1; i < 80; i++) for (const id in P) {
    const h = P[id].make(seeded(i * 7919)), x = begin(id, h); let n = 0;
    for (let m; (m = E.mark(x).find(q => !q.proved)); n++) {
      assert.ok(m.help && n < 9, id + ' ' + JSON.stringify(h)); const { k, a, b } = m.help;
      const w = { 'help.order': { metal: a, salt: b }, 'help.metal': { solid: m.id, tool: 'litSplint' }, 'help.carbonate': { solid: m.id, tool: 'limewater' }, 'help.oxide': { solid: m.id, tool: 'none' }, 'help.ph': { sample: m.id }, 'help.types': { r: m.id }, 'help.halogen': { salt: m.id, water: 'Cl', hexane: 'yes' }, 'help.zn': { bottle: a, test: 'zinc', tool: 'litSplint' }, 'help.co': { bottle: a, test: 'carbonate', tool: 'limewater' }, 'help.heat': { stuff: a, check: 'hot' }, 'help.weigh': { stuff: a, check: 'scale' }, 'help.cool': { stuff: a, check: 'cold' } }[k];
      if (k === 'help.bottle') ['litmusRed', 'litmusBlue'].forEach(q => note(x, { bottle: m.id, test: q, tool: 'none' })); else if (k === 'help.all') E.letters(h).forEach(u => note(x, { sample: u })); else if (k === 'help.rust') [a, b].forEach(nail => note(x, { nail })); else note(x, w);
    }
  }
});

test('kinds of solid, bottles of salt and nails are not proved by half a test', () => {
  const x = begin('acid', { P: 'Zn', Q: 'CuO', R: 'CuCO3' });
  note(x, { solid: 'P', tool: 'none' }, 'fizz'); assert.ok(!E.mark(x)[0].proved); note(x, { solid: 'P', tool: 'limewater' }, 'sign.clear'); assert.ok(E.mark(x)[0].proved);   // bubbles that leave limewater clear
  note(x, { solid: 'R', tool: 'none' }, 'turn.blue'); assert.ok(!E.mark(x)[2].proved); note(x, { solid: 'R', tool: 'litSplint' }, 'sign.out'); assert.ok(E.mark(x)[2].proved);
  const y = begin('halogen', { P: 'Cl', Q: 'I', R: 'Br' });
  note(y, { salt: 'Q', water: 'Br', hexane: 'no' }); assert.deepStrictEqual(proved(y), [false, true, false]); note(y, { salt: 'P', water: 'Cl', hexane: 'yes' }); assert.deepStrictEqual(proved(y), [true, true, true]);   // the last one is left over
  const z = begin('rust', { seed: 1 });
  note(z, { nail: 'dry' }); assert.deepStrictEqual(proved(z), [false, false, false, false]); assert.deepStrictEqual(E.slips(z), ['slip.control']); note(z, { nail: 'wet' }); assert.deepStrictEqual(proved(z), [false, true, false, false]);
  note(z, { nail: 'zinc' }); note(z, { nail: 'salt' }); note(z, { nail: 'boiled' }); assert.deepStrictEqual(proved(z), [true, true, true, true]);
});

test('a pH one step away on the chart is close enough, two steps are not', () => {
  const x = begin('ph', { A: 'lemon', B: 'water', C: 'soap', D: 'naoh' });
  for (const [say, ok] of [['ph.1', false], ['ph.2', true], ['ph.3', true], ['ph.4', false]]) assert.strictEqual(E.row('ph', x.h, { sample: 'A' }, say).ok, ok, say);
  assert.strictEqual(E.truthOf({ kind: 'ph', sample: 'soap' }), 'ph.10'); assert.strictEqual(E.mark(x).find(m => m.id === 'low').truth, 'A');
});

// ---------- found by the verify check: what a careless student reads ----------
const ended = (id, h, plan, answers, says = {}) => { const x = { id, h, rows: [], answers }; plan.forEach((w, i) => x.rows.push(E.row(id, h, w, says[i] || E.truthOf(P[id].bench(h, w))))); return x; };
const METALS4 = { A: 'Ag', B: 'Fe', C: 'Cu', D: 'Mg' }, PAIRS3 = [{ metal: 'D', salt: 'B' }, { metal: 'B', salt: 'C' }, { metal: 'C', salt: 'A' }], RIGHT4 = { 1: 'D', 2: 'B', 3: 'C', 4: 'A' };
test('a wrong note is never praised, even when every answer is right and proved', () => {
  const clean = ended('order', METALS4, PAIRS3, RIGHT4), one = ended('order', METALS4, [...PAIRS3, { metal: 'D', salt: 'A' }], RIGHT4, { 3: 'none' });
  assert.strictEqual(E.grade(clean, E.mark(clean)), 'all'); assert.ok(E.mark(one).every(m => m.right && m.proved)); assert.strictEqual(E.grade(one, E.mark(one)), 'notes');
  const few = ended('order', METALS4, PAIRS3.slice(1), RIGHT4), bad = ended('order', METALS4, PAIRS3, { 1: 'B', 2: 'D', 3: 'C', 4: 'A' });
  assert.strictEqual(E.grade(few, E.mark(few)), 'some'); assert.strictEqual(E.grade(bad, E.mark(bad)), 'not');
});
test('the feedback names the real mistake, and names none when all is right', () => {
  const slips = (...x) => E.slips(ended(...x));
  assert.deepStrictEqual(slips('order', METALS4, PAIRS3, { 1: 'A', 2: 'C', 3: 'B', 4: 'D' }), ['slip.upside']); assert.deepStrictEqual(slips('order', METALS4, PAIRS3, RIGHT4), []);
  const S = { P: 'Zn', Q: 'MgO', R: 'CuCO3' }, gas = ['P', 'Q', 'R'].map(solid => ({ solid, tool: 'litSplint' }));
  assert.deepStrictEqual(slips('acid', S, gas, { P: 'carbonate', Q: 'oxide', R: 'metal' }), ['slip.gas']); assert.deepStrictEqual(slips('acid', S, gas, { P: 'metal', Q: 'oxide', R: 'carbonate' }), []);
  // Bubbles and clear limewater are enough for a metal, so nobody is told to do more
  assert.deepStrictEqual(slips('acid', S, [{ solid: 'P', tool: 'none' }, { solid: 'P', tool: 'limewater' }], { P: 'metal' }, { 0: 'fizz' }), []); assert.deepStrictEqual(slips('acid', S, [{ solid: 'P', tool: 'limewater' }], { P: 'oxide' }), ['slip.clear']);
  const L = { A: 'hcl', B: 'water', C: 'soap', D: 'vinegar' }, dip = ['A', 'B', 'C', 'D'].map(sample => ({ sample }));
  assert.deepStrictEqual(slips('ph', L, dip, { A: 'alkali', B: 'neutral', C: 'acid', D: 'alkali', low: 'C' }), ['slip.scale']); assert.deepStrictEqual(slips('ph', L, dip, { A: 'acid', B: 'neutral', C: 'alkali', D: 'acid', low: 'A' }), []);
  const nails = ['wet', 'dry', 'boiled', 'salt', 'grease', 'zinc'].map(nail => ({ nail })), truth = { air: 'yes', water: 'yes', salt: 'faster', coat: 'stops' };
  assert.deepStrictEqual(slips('rust', { seed: 1 }, nails, Object.assign({}, truth, { air: 'no' })), ['slip.rust']); assert.deepStrictEqual(slips('rust', { seed: 1 }, nails, truth), []);
  const B = { P: 'Cl', Q: 'I', R: 'Br' }, shake = water => ['P', 'Q', 'R'].map(salt => ({ salt, water, hexane: 'yes' }));
  assert.deepStrictEqual(slips('halogen', B, shake('Cl'), { P: 'Cl', Q: 'Br', R: 'I' }), ['slip.colours']); assert.deepStrictEqual(slips('halogen', B, shake('Cl'), B), []);
  assert.deepStrictEqual(slips('halogen', B, shake('Br'), { P: 'Br', Q: 'I', R: 'Br' }), ['slip.bromine']);
});

test('an acid, an alkali and salt water: zinc cannot tell the first two apart', () => {
  const h = { P: 'naoh', Q: 'nacl', R: 'hcl' }, x = begin('bases', h);
  ['P', 'Q', 'R'].forEach(bottle => note(x, { bottle, test: 'zinc', tool: 'litSplint' })); assert.deepStrictEqual(x.rows.map(r => r.say), ['sign.pop', 'sign.burns', 'sign.pop']);
  assert.deepStrictEqual(proved(x), [false, true, false, true, false]);   // the one that does nothing is salt water, and both others give hydrogen
  note(x, { bottle: 'P', test: 'litmusRed', tool: 'none' }); assert.strictEqual(x.rows[3].say, 'lit.blue'); assert.deepStrictEqual(proved(x), [true, true, true, true, false]);
  note(x, { bottle: 'R', test: 'carbonate', tool: 'limewater' }); assert.deepStrictEqual(E.mark(x)[4].help, { k: 'help.co', a: 'P' }); note(x, { bottle: 'P', test: 'carbonate', tool: 'limewater' }, 'quiet'); assert.ok(proved(x).every(Boolean)); assert.strictEqual(E.grade(x, E.mark(x)), 'all');
  assert.ok(E.row('bases', h, { bottle: 'Q', test: 'litmusBlue', tool: 'none' }, 'none').ok && !E.row('bases', h, { bottle: 'Q', test: 'litmusBlue', tool: 'none' }, 'lit.red').ok);
  x.answers = Object.assign({}, x.answers, { P: 'hcl', R: 'naoh' }); assert.deepStrictEqual(E.slips(x), ['slip.litmus']);
  const y = begin('bases', h); note(y, { bottle: 'P', test: 'zinc', tool: 'litSplint' }); y.answers = Object.assign({}, y.answers, { P: 'hcl', R: 'naoh', zn: 'acidOnly' }); assert.deepStrictEqual(E.slips(y), ['slip.zinc']);
  x.answers = Object.assign({}, x.answers, { P: 'naoh', R: 'hcl', co: 'both' }); assert.deepStrictEqual(E.slips(x), ['why.noGas']);
});

test('heating: a new colour in the flame proves nothing about a gas until the tube was weighed', () => {
  for (let i = 1; i < 300; i++) { const h = P.heating.make(seeded(i * 7919)), ways = Object.values(h).map(x => K.STUFF[x].way); assert.strictEqual(new Set(ways).size, 4); assert.ok(ways.some(x => /water|gas/.test(x)) && ways.some(x => !/water|gas/.test(x))); }
  const x = begin('heating', { A: 'malachite', B: 'znO', C: 'wax', D: 'vitriol' }); ['A', 'B', 'C', 'D'].forEach(stuff => note(x, { stuff, check: 'hot' }));
  assert.deepStrictEqual(proved(x), [false, true, true, false, false]); assert.deepStrictEqual(E.mark(x)[0].help, { k: 'help.weigh', a: 'A' });
  note(x, { stuff: 'A', check: 'scale' }); note(x, { stuff: 'D', check: 'scale' }); assert.deepStrictEqual(proved(x), [true, true, true, true, false]);
  note(x, { stuff: 'A', check: 'cold' }); assert.deepStrictEqual(E.mark(x)[4].help, { k: 'help.cool', a: 'B' }); note(x, { stuff: 'B', check: 'cold' }); assert.strictEqual(E.grade(x, E.mark(x)), 'all');
  x.answers = Object.assign({}, x.answers, { B: 'gas' }); assert.deepStrictEqual(E.slips(x), ['slip.heat']);
});
test('the same litmus test counts once, whatever tool was chosen before', () => {
  const p = E.PRACTICALS.bases, h = p.make(() => 0.4), test = K.TESTS.find(x => K.paper({ test: x })), other = K.TESTS.find(x => !K.paper({ test: x }));
  const rows = K.TOOLS.map(tool => E.row('bases', h, { bottle: 'P', test, tool }, 'none')); assert.ok(rows.every(r => E.same(r.w, rows[0].w)));
  const apart = K.TOOLS.map(tool => JSON.stringify(E.row('bases', h, { bottle: 'P', test: other, tool }, 'fizz').w)); assert.strictEqual(new Set(apart).size, K.TOOLS.length);
});
