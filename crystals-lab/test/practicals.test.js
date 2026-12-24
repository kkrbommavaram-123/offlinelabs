// The eight practicals and their marking. Run: node --test crystals-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const { PRACTICALS: P } = E;
function seeded(a) { return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; }
const DIGITS = { volume: 1, mass: 2, yield: 0, share: 0, mp: 0 }, typed = (q, truth) => (typeof truth === 'number' ? truth.toFixed(DIGITS[q]) : truth);
const begin = (id, h) => ({ id, h, rows: [], answers: Object.fromEntries(P[id].ask(h).map(([q, , truth]) => [q, typed(q, truth)])) });
const note = (x, w, say) => x.rows.push(E.row(x.id, x.h, w, say === undefined ? E.truthOf(P[x.id].bench(x.h, w)) : say));
function all(p, h) {   // every test of a practical; what can be chosen may hang on the first choice
  const go = w => { const next = p.fields(h, w).find(([f]) => !(f in w)); return next ? next[1].flatMap(v => go(Object.assign({}, w, { [next[0]]: v }))) : [w]; }; return go({});
}
const marks = (x, answers) => Object.fromEntries(E.mark(Object.assign({}, x, { answers: Object.assign({}, x.answers, answers) })).map(m => [m.id, m])), slip = (x, answers) => E.slips(Object.assign({}, x, { answers: Object.assign({}, x.answers, answers) }));
const many = (id, n, f) => { for (let i = 1; i < n; i++) f(P[id].make(seeded(i * 7919))); };

test('hidden values are fair, and every right answer can be chosen', () => {
  for (const id in P) many(id, 500, h => { for (const [q, list, truth, far] of P[id].ask(h)) assert.ok(list ? list.includes(truth) : truth > 0 && far > 0, `${id} ${q} ${JSON.stringify(h)}`); });
  many('melt', 100, h => assert.deepStrictEqual([h.A, h.B].sort(), ['clean', 'crude'])); many('neutral', 500, h => { assert.ok(h.V >= 18 && h.V <= 28 && h.s0 >= 0 && h.s0 <= 3); assert.ok(h.V + h.s0 <= 50); });
});

test('everything that a bench can show can be written down, and the other way round', () => {
  for (const id in P) {
    const met = new Set(); many(id, 200, h => { for (const w of all(P[id], h)) K.truths(P[id].bench(h, w)).forEach(k => { assert.ok(k === 'none' || P[id].says.includes(k), id + ' ' + k); met.add(k); }); });
    assert.deepStrictEqual(P[id].says.filter(k => !met.has(k)), [], id);
  }
});

test('a careful student proves everything, and without notes nothing is proved', () => {
  for (const id in P) many(id, 200, h => {
    const x = begin(id, h); assert.ok(E.mark(x).every(m => !m.proved && m.help), id); all(P[id], h).forEach(w => note(x, w));
    const done = E.mark(x); done.forEach(m => assert.ok(m.right && m.proved && !m.help, `${id} ${JSON.stringify(h)} ${m.id}`)); assert.strictEqual(E.grade(x, done), 'all'); assert.deepStrictEqual(E.slips(x), []); assert.ok(x.rows.length >= P[id].need, id);
  });
});

test('numbers worked out by hand from the readings are right, at both ends too', () => {
  const ok = (id, h, q, v) => { for (const digits of [q === 'mass' ? 2 : 0, 2]) if (!(q === 'volume' && !digits)) assert.ok(marks(begin(id, h), { [q]: v.toFixed(digits) })[q].right, `${id} ${JSON.stringify(h)} ${q} ${v}`); };
  const g = (id, h, w) => K.value(P[id].bench(h, w)), eye = v => Math.round(v * 20) / 20;
  for (const c of K.ACIDS) for (let y = 60; y <= 88; y++) { const h = { c, y }; ok('excess', h, 'yield', g('excess', h, { step: 'weigh', powder: K.least(c) }) / Number((0.05 * c * 249.7).toFixed(2)) * 100); }
  for (let V = 18; V < 28.05; V += 0.1) for (const s0 of [0, 1.3, 3]) for (const off of [-0.05, 0, 0.05]) { const h = { V: Math.round(V * 10) / 10, s0 }, v = eye(g('neutral', h, { run: 'indicator', see: 'after' }) + off) - eye(g('neutral', h, { run: 'indicator', see: 'before' })); ok('neutral', h, 'volume', v); ok('neutral', h, 'mass', Number((v / 1000 * 0.4).toFixed(5)) * 58.44); }
  for (const what of K.PURES) { const h = { what }, x = E.what(h); ok('clean', h, 'share', Number(g('clean', h, { step: 'weigh', volume: K.volumeFor(x.sample, x.pure), cool: 'ice' }).toFixed(1)) / K.IMPURE[x.sample].total * 100); }
  for (const salt of K.DOUBLES) for (let size = 0; size < 4; size++) for (let y = 60; y <= 88; y++) { const h = { salt, size, y }, d = K.DOUBLE[salt]; ok('double', h, 'yield', g('double', h, { step: 'weigh', second: K.fits(h) }) / (Number((d.first[size] / d.a).toFixed(4)) * d.c) * 100); }
  for (let m = 3; m < 4.55; m += 0.1) for (const y of [60, 74, 88]) { const h = { m: Math.round(m * 10) / 10, y }; ok('oxalate', h, 'yield', g('oxalate', h, { step: 'weigh' }) / (Number((h.m / 162.2).toFixed(4)) * 491.2) * 100); }
  for (const X of K.SUBSTANCES) for (const v of [K.MELT[X][0] - 2, K.MELT[X][0] - 1, K.MELT[X][0], K.MELT[X][0] + 1]) ok('melt', { X, A: 'crude', B: 'clean', imp: 8 }, 'mp', v);
});

// What the advice asks for, as tests
const ASKS = {
  'help.way': m => [{ target: m.s, method: m.w }], 'help.excess.least': m => [m.a, m.b].map(powder => ({ step: 'stir', powder })), 'help.excess.rest': () => [{ step: 'stir', powder: 4 }], 'help.excess.how': () => ['cool', 'dry'].map(how => ({ step: 'heat', how })), 'help.excess.yield': m => [{ step: 'weigh', powder: m.b }],
  'help.neutral.volume': () => ['before', 'after'].map(see => ({ run: 'indicator', see })), 'help.neutral.run': () => [{ run: 'indicator', see: 'salt' }, { run: 'plain' }],
  'help.precip.maker': () => [{ do: 'mix', with: 'sulfate' }, { do: 'acid', with: 'sulfate' }, { do: 'acid', with: 'carbonate' }], 'help.precip.washes': m => [m.a, m.b].map(n => ({ do: 'wash', n })), 'help.precip.away': () => [{ do: 'wash', n: 1 }],
  'help.clean.volume': m => [m.a, m.b].map(volume => ({ step: 'hot', volume })), 'help.clean.dirt': (m, v) => [{ step: 'paper', volume: v }], 'help.clean.tint': (m, v) => [{ step: 'crystals', volume: v, cool: 'ice' }], 'help.clean.share': m => [{ step: 'weigh', volume: m.b, cool: 'ice' }],
  'help.melt.purer': () => ['A', 'B'].flatMap(tube => ['start', 'end'].map(read => ({ tube, rate: 'slow', read }))), 'help.melt.mp': m => [{ tube: m.u, rate: 'slow', read: 'end' }], 'help.melt.who': m => [{ tube: m.s, rate: 'slow', read: 'end' }],
  'help.double.second': m => [m.a, m.b].map(second => ({ step: 'weigh', second })), 'help.double.acid': () => ['with', 'without'].map(acid => ({ step: 'colour', acid })), 'help.double.speed': () => ['slow', 'fast'].map(speed => ({ step: 'size', speed })), 'help.double.yield': m => [{ step: 'weigh', second: m.b }],
  'help.oxalate.liquid': () => ['water', 'oxalate'].map(liquid => ({ step: 'dissolve', liquid })), 'help.oxalate.place': () => ['dark', 'light'].map(place => ({ step: 'grow', place })), 'help.oxalate.yield': () => [{ step: 'weigh' }]
};
test('the advice always leads to a proof', () => {
  for (const id in P) many(id, 120, h => {
    const x = begin(id, h), v = id === 'clean' ? K.IMPURE[E.what(h).sample].volumes[3] : 0;
    for (let i = 0; i < 20; i++) { const m = E.mark(x).find(y => !y.proved); if (!m) return; assert.ok(ASKS[m.help.k], m.help.k); ASKS[m.help.k](m.help, v).forEach(w => note(x, w)); } assert.fail(id + ' ' + JSON.stringify(h));
  });
});

test('wrong notes prove nothing', () => {
  for (const id in P) many(id, 60, h => { const x = begin(id, h); all(P[id], h).forEach(w => { const b = P[id].bench(h, w); note(x, w, K.unit(b) ? K.value(b) + 9 : [...P[id].says, 'none'].find(k => !K.truths(b).has(k))); }); assert.ok(x.rows.every(r => !r.ok)); assert.ok(E.mark(x).every(m => !m.proved), id); assert.strictEqual(E.grade(x, E.mark(x)), 'some'); });
});

test('melting point: two substances that melt at 133 °C are told apart only by a mixture', () => {
  for (const X of ['urea', 'cinnamic']) {
    const h = { X, A: 'crude', B: 'clean', imp: 8 }, x = begin('melt', h), other = X === 'urea' ? 'cinnamic' : 'urea', slow = (tube, read) => note(x, { tube, rate: 'slow', read }); slow('B', 'start'); slow('B', 'end'); assert.ok(!marks(x).who.proved); assert.deepStrictEqual(E.suspects(h, x.rows).sort(), ['cinnamic', 'urea']);
    note(x, { tube: other, rate: 'fast', read: 'end' }); assert.ok(!marks(x).who.proved, 'fast heating proves nothing'); slow(other, 'end'); assert.ok(marks(x).who.proved); assert.deepStrictEqual(slip(x, { who: other }), ['slip.twin']);
  }
  const x = begin('melt', { X: 'benzoic', A: 'clean', B: 'crude', imp: 8 }); note(x, { tube: 'A', rate: 'slow', read: 'end' }); assert.ok(marks(x).who.proved && marks(x).mp.proved); assert.ok(!marks(x).purer.proved);
});

test('typical slips are named', () => {
  const s = begin('way', {}); for (const [q, v, k] of [['copperSulfate', 'mix', 'ions'], ['magnesiumSulfate', 'titrate', 'base'], ['sodiumChloride', 'excess', 'soluble'], ['silverChloride', 'excess', 'silver'], ['leadSulfate', 'excess', 'coat']]) assert.deepStrictEqual(slip(s, { [q]: v }), ['slip.' + k]);
  const e = begin('excess', { c: 0.7, y: 70 }); assert.deepStrictEqual(slip(e, { least: '2.5', rest: 'vitriol', how: 'dry' }), ['slip.few', 'slip.rest', 'slip.dry']); assert.deepStrictEqual(slip(e, { least: '4' }), ['slip.many']);
  const n = begin('neutral', { V: 22.4, s0: 1.3 }); for (const [q, v, k] of [['run', 'indicator', 'indicator'], ['volume', '23.7', 'after'], ['volume', '25', 'alkali'], ['mass', '523.6', 'litre'], ['mass', '0.58', 'alkali'], ['mass', '0.36', 'salt'], ['mass', '0.33', 'salt']]) assert.deepStrictEqual(slip(n, { [q]: v }), ['slip.' + k], q + v);
  const p = begin('precip', { need: 4 }); for (const [q, v, k] of [['maker', 'carbonate', 'carbonate'], ['maker', 'nitrate', 'nosolid'], ['washes', '3', 'early'], ['washes', '6', 'late'], ['away', 'barium', 'away']]) assert.deepStrictEqual(slip(p, { [q]: v }), ['slip.' + k]);
  const c = begin('clean', { what: 'vitriol-74' }); for (const [q, v, k] of [['volume', '10', 'little'], ['volume', '50', 'much'], ['dirt', 'liquid', 'dirt'], ['tint', 'paper', 'tint']]) assert.deepStrictEqual(slip(c, { [q]: v }), ['slip.' + k]);
  const m = begin('melt', { X: 'benzoic', A: 'clean', B: 'crude', imp: 8 }); for (const [q, v, k] of [['purer', 'B', 'purer'], ['mp', '129', 'fast'], ['mp', '124', 'fast'], ['mp', '116', 'crude'], ['who', 'urea', 'table']]) assert.deepStrictEqual(slip(m, { [q]: v }), ['slip.' + k], v);
  const d = begin('double', { salt: 'mohr', size: 2, y: 70 }); for (const [q, v, k] of [['second', '3', 'short'], ['second', '4.5', 'over'], ['acid', 'without', 'acid'], ['speed', 'fast', 'speed']]) assert.deepStrictEqual(slip(d, { [q]: v }), ['slip.' + k]);
  const o = begin('oxalate', { m: 3.5, y: 70 }); assert.deepStrictEqual(slip(o, { liquid: 'water', place: 'light' }), ['slip.liquid', 'slip.light']);
});

test('yields: a fraction upside down, grams, the wrong molar mass and the wrong substance are never right, and mostly named', () => {
  const check = (id, h, w, full, wrong) => {
    const x = begin(id, h), g = K.value(P[id].bench(h, w)), y = g / full * 100;
    for (const [k, v] of [['upside', full / g * 100], ['grams', g], ...wrong(g)]) { if (Math.abs(v - y) <= 2.5) continue; const s = v.toFixed(1); assert.ok(!marks(x, { yield: s }).yield.right, id + k); const found = slip(x, { yield: s }); assert.ok(found.length === 1 && /^slip\.(upside|grams|water|limit|moles)$/.test(found[0]), `${id} ${k} ${JSON.stringify(h)} ${found}`); if (k === 'upside' && id === 'oxalate') assert.strictEqual(found[0], 'slip.upside'); }
  };
  many('excess', 100, h => check('excess', h, { step: 'weigh', powder: K.least(h.c) }, 0.05 * h.c * 249.7, g => [['water', g / (0.05 * h.c * 159.6) * 100], ['limit', g / (K.least(h.c) / 79.55 * 249.7) * 100]]));
  many('double', 100, h => check('double', h, { step: 'weigh', second: K.fits(h) }, K.fullDouble(h), g => [['limit', g / (K.fits(h) / K.DOUBLE[h.salt].b * K.DOUBLE[h.salt].c) * 100]])); many('oxalate', 100, h => check('oxalate', h, { step: 'weigh' }, K.fullOxalate(h), g => [['moles', g / h.m * 100]]));
});

test('crystals weighed at room temperature are never the right share, and are told by name', () => {
  for (const what of K.PURES) {
    const h = { what }, x = begin('clean', h), T = K.IMPURE[E.what(h).sample].total, volume = K.volumeFor(E.what(h).sample, E.what(h).pure), g = cool => K.value(P.clean.bench(h, { step: 'weigh', volume, cool }));
    const s = (g('room') / T * 100).toFixed(1); assert.ok(!marks(x, { share: s }).share.right, what); assert.deepStrictEqual(slip(x, { share: s }), ['slip.room'], what);
    const few = (K.value(P.clean.bench(h, { step: 'weigh', volume: K.IMPURE[E.what(h).sample].volumes[K.IMPURE[E.what(h).sample].volumes.indexOf(volume) - 1], cool: 'ice' })) / T * 100).toFixed(1); assert.ok(!marks(x, { share: few }).share.right, what + ' too little water');
    // The next larger volume. For benzoic acid it takes less than 0.05 g away, which the balance and the notes allow; there the question about the volume finds it.
    const V = K.IMPURE[E.what(h).sample].volumes, more = (K.value(P.clean.bench(h, { step: 'weigh', volume: V[V.indexOf(volume) + 1], cool: 'ice' })) / T * 100).toFixed(1); if (!what.startsWith('benzoic')) { assert.ok(!marks(x, { share: more }).share.right, what); assert.deepStrictEqual(slip(x, { share: more }), ['slip.other'], what); }
    for (const off of [-0.05, 0, 0.05]) for (const digits of [0, 1]) assert.ok(marks(x, { share: ((g('ice') + off) / T * 100).toFixed(digits) }).share.right, what + off);   // every mass that the notes accept
  }
});

test('a practical that was saved with the old alum value loses only the rows that are no longer true', () => {
  const h = { what: 'alum-75' }, x = Object.assign(begin('clean', h), { step: 3, maxStep: 3, result: { share: '69' } }); note(x, { step: 'hot', volume: 20 }); note(x, { step: 'weigh', volume: 20, cool: 'ice' }); assert.strictEqual(E.current(x), x);
  const old = Object.assign({}, x, { rows: [x.rows[0], Object.assign({}, x.rows[1], { v: 13.87, truth: 13.87 })] }), now = E.current(old); assert.deepStrictEqual(now.rows, [x.rows[0]]); assert.deepStrictEqual([now.step, now.maxStep, now.result, now.h], [2, 2, null, h]);
  for (const id in P) { const y = begin(id, P[id].make(seeded(77))); all(P[id], y.h).forEach(w => note(y, w)); const z = JSON.parse(JSON.stringify(y)); assert.strictEqual(E.current(z), z, id); }   // nothing else is touched
});

test('alum: forgetting that one gives two; oxalate: forgetting the water', () => {
  for (let size = 0; size < 4; size++) for (let y = 60; y <= 88; y++) { const h = { salt: 'alum', size, y }, s = (K.value(P.double.bench(h, { step: 'weigh', second: K.fits(h) })) / (K.firstOf(h) / 174.3 * 474.4) * 100).toFixed(1); assert.ok(!marks(begin('double', h), { yield: s }).yield.right); assert.deepStrictEqual(slip(begin('double', h), { yield: s }), ['slip.two'], JSON.stringify(h)); }
  for (const m of [3, 3.7, 4.5]) for (let y = 60; y <= 88; y++) { const h = { m, y }, s = (K.value(P.oxalate.bench(h, { step: 'weigh' })) / (m / 162.2 * 437.2) * 100).toFixed(1); assert.ok(!marks(begin('oxalate', h), { yield: s }).yield.right); assert.deepStrictEqual(slip(begin('oxalate', h), { yield: s }), ['slip.ferric'], JSON.stringify(h)); }
});

test('the other results of the clean sample are told by name', () => { for (const what of K.PURES) { const h = { what }, x = E.what(h), v = K.volumeFor(x.sample, x.pure), T = K.IMPURE[x.sample].total, room = K.value({ kind: 'clean', step: 'weigh', sample: x.sample, pure: x.pure, volume: v, cool: 'room' }) / T * 100; if (E.share(h) - room > 2.6) assert.ok(slip(begin('clean', h), { share: room.toFixed(1) }).some(k => /room|other/.test(k)), what); } });

test('instruments: the burette within a line, the thermometer within a degree and a half, the balance as it shows', () => {
  const at = (id, h, w, v) => E.row(id, h, w, v).ok, n = { V: 22.4, s0: 1.3 }; for (const [v, ok] of [[23.7, true], [23.6, true], [23.8, true], [23.5, false], [24.3, false]]) assert.strictEqual(at('neutral', n, { run: 'indicator', see: 'after' }, v), ok, v);
  const x = begin('neutral', n); note(x, { run: 'indicator', see: 'after' }, 23.3); assert.deepStrictEqual(E.slips(x), ['slip.down']);
  for (const [v, ok] of [[122, true], [121, true], [123, true], [120, false], [124, false]]) assert.strictEqual(at('melt', { X: 'benzoic', A: 'clean', B: 'crude', imp: 8 }, { tube: 'A', rate: 'slow', read: 'end' }, v), ok, v);
  const h = { c: 0.7, y: 70 }, g = K.value(P.excess.bench(h, { step: 'weigh', powder: 3 })); assert.ok(at('excess', h, { step: 'weigh', powder: 3 }, Number(g.toFixed(1)))); assert.ok(!at('excess', h, { step: 'weigh', powder: 3 }, g + 0.2));
});

test('a reading that counts as right in the notes is also a right melting point', () => {
  for (const X of K.SUBSTANCES) for (const read of ['start', 'end']) for (const off of [-1.5, -1, -0.5, 0, 0.5, 1, 1.5]) {
    const h = { X, A: 'crude', B: 'clean', imp: 8 }, w = { tube: 'B', rate: 'slow', read }, x = begin('melt', h), v = K.value(P.melt.bench(h, w)) + off; note(x, w, v); x.answers.mp = String(v);
    assert.ok(x.rows[0].ok && E.mark(x).find(m => m.id === 'mp').right, X + ' ' + v); assert.deepStrictEqual(E.slips(x), []);
  }
  // Fast heating and the impure tube still give a wrong answer
  for (const X of K.SUBSTANCES) for (const imp of [6, 8, 10]) for (const [tube, rate, read] of [['B', 'fast', 'start'], ['B', 'fast', 'end'], ['A', 'slow', 'start'], ['A', 'slow', 'end']]) {
    const h = { X, A: 'crude', B: 'clean', imp }, x = begin('melt', h), v = K.value(P.melt.bench(h, { tube, rate, read })); x.answers.mp = String(v); assert.ok(!E.mark(x).find(m => m.id === 'mp').right, [X, imp, tube, rate, read, v].join(' '));
  }
});

test('numbers may be typed in many ways', () => { for (const [s, v] of [['0.52', 0.52], ['0,52', 0.52], ['.52', 0.52], ['٠٫٥٢', 0.52], [' 23.4 mL', 23.4], ['122 °C', 122], ['75 %', 75], ['6.55 g', 6.55]]) assert.strictEqual(E.number(s), v, s); for (const s of ['', '-1', 'x', '1/2']) assert.ok(!(E.number(s) >= 0), s); });

// The page once called E.same, which was missing here: every notebook stopped at the second row, and no practical could be finished.
test('the page uses only functions and values that exist', () => {
  for (const file of ['app', 'draw']) {
    const code = require('fs').readFileSync(require('path').join(__dirname, '../src', file + '.js'), 'utf8');
    for (const [letter, api] of [['K', K], ['E', E]]) {
      if (!code.includes(letter + ' = window.') && !code.includes(letter + ' = root.')) continue;
      const used = [...new Set([...code.matchAll(new RegExp(`(?<![\\w.$])${letter}\\.([A-Za-z_]\\w*)`, 'g'))].map(m => m[1]))]; assert.ok(used.length > 5, file + ' ' + letter); assert.deepStrictEqual(used.filter(name => !(name in api)), [], file + '.js ' + letter);
    }
  }
});
