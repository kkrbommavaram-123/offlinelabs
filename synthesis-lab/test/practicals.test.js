// The six practicals and their marking. Run: node --test synthesis-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const { PRACTICALS: P } = E;
function seeded(a) { return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; }
const DIGITS = { need: 2, yield: 0, mp: 0 }, typed = (q, truth) => (typeof truth === 'number' ? truth.toFixed(DIGITS[q]) : truth);
const begin = (id, h) => ({ id, h, rows: [], answers: Object.fromEntries(P[id].ask(h).map(([q, , truth]) => [q, typed(q, truth)])) });
const note = (x, w, say) => x.rows.push(E.row(x.id, x.h, w, say === undefined ? E.truthOf(P[x.id].bench(x.h, w)) : say));
function all(p, h) {   // every test of a practical; what can be chosen may hang on the first choice
  const go = w => { const next = p.fields(h, w).find(([f]) => !(f in w)); return next ? next[1].flatMap(v => go(Object.assign({}, w, { [next[0]]: v }))) : [w]; }; return go({});
}
const marks = (x, answers) => Object.fromEntries(E.mark(Object.assign({}, x, { answers: Object.assign({}, x.answers, answers) })).map(m => [m.id, m])), slip = (x, answers) => E.slips(Object.assign({}, x, { answers: Object.assign({}, x.answers, answers) }));
const many = (id, n, f) => { for (let i = 1; i < n; i++) f(P[id].make(seeded(i * 7919))); };

test('hidden values are fair, and every right answer can be chosen', () => {
  for (const id in P) many(id, 500, h => { for (const [q, list, truth, far] of P[id].ask(h)) assert.ok(list ? list.includes(truth) : truth > 0 && far > 0, `${id} ${q} ${JSON.stringify(h)}`); });
  many('dba', 500, h => assert.ok(h.m >= 1 && h.m <= 2 && h.y >= 60 && h.y <= 85)); many('amide', 500, h => assert.ok(h.size in K.FIRSTS && h.y >= 55 && h.y <= 80)); many('iodoform', 500, h => assert.ok(h.m >= 7 && h.m <= 10 && h.y >= 50 && h.y <= 80));
  many('nitro', 500, h => assert.ok(h.m >= 3 && h.m <= 5 && h.y >= 50 && h.y <= 75)); many('yellow', 500, h => assert.ok(h.m >= 2 && h.m <= 4 && h.y >= 40 && h.y <= 65));
});

test('everything that a bench can show can be written down, and the other way round', () => {
  for (const id in P) {
    const met = new Set(); many(id, 200, h => { for (const w of all(P[id], h)) K.truths(P[id].bench(h, w)).forEach(k => { assert.ok(P[id].says.includes(k), id + ' ' + k); met.add(k); }); });
    assert.deepStrictEqual(P[id].says.filter(k => !met.has(k)), [], id);
  }
});

test('a careful student proves everything, and without notes nothing is proved', () => {
  for (const id in P) many(id, 200, h => {
    const x = begin(id, h); assert.ok(E.mark(x).every(m => !m.proved && m.help), id); all(P[id], h).forEach(w => note(x, w));
    const done = E.mark(x); done.forEach(m => assert.ok(m.right && m.proved && !m.help, `${id} ${JSON.stringify(h)} ${m.id}`)); assert.strictEqual(E.grade(x, done), 'all'); assert.deepStrictEqual(E.slips(x), []); assert.ok(x.rows.length >= P[id].need, id);
  });
});

test('numbers worked out by hand from the readings are right, also with a mass rounded to 0.1 g', () => {
  const ok = (id, h, q, v) => { for (const digits of [q === 'need' ? 1 : 0, 2]) assert.ok(marks(begin(id, h), { [q]: v.toFixed(digits) })[q].right, `${id} ${JSON.stringify(h)} ${q} ${v}`); };
  const g = (id, h, w) => K.value(P[id].bench(h, w)), masses = v => [v - 0.05, v, v + 0.05];
  for (let i = 10; i <= 20; i++) { const m = i / 10, n = Number((m / 58.08).toFixed(4)); ok('dba', { m, y: 70 }, 'need', 2 * n * 106.12); for (let y = 60; y <= 85; y++) { const h = { m, y }, w = g('dba', h, { step: 'weigh' }); for (const v of masses(w)) ok('dba', h, 'yield', v / (m / 58.08 * 234.29) * 100); ok('dba', h, 'yield', w / (n * 234.29) * 100); } }
  for (let size = 0; size < 4; size++) for (let y = 55; y <= 80; y++) { const h = { size, y }, w = g('amide', h, { step: 'weigh', second: K.fits(h) }), a = K.firstOf(h); for (const v of masses(w)) ok('amide', h, 'yield', v / (a / 93.13 * 135.17) * 100); ok('amide', h, 'yield', w / (Number((a / 93.13).toFixed(3)) * 135.17) * 100); }
  for (let i = 70; i <= 100; i++) for (let y = 50; y <= 80; y++) { const h = { m: i / 10, y }, w = g('iodoform', h, { step: 'weigh' }); for (const v of masses(w)) ok('iodoform', h, 'yield', v / (h.m / 253.8 / 3 * 393.7) * 100); ok('iodoform', h, 'yield', w / (Number((h.m / 253.8 / 3).toFixed(4)) * 394) * 100); }
  for (const [id, from, to, low, high, start, end] of [['nitro', 30, 50, 50, 75, 135.17, 180.16], ['yellow', 20, 40, 40, 65, 93.13, 197.24]]) for (let i = from; i <= to; i++) for (let y = low; y <= high; y++) { const h = { m: i / 10, y, para: 'A' }, w = g(id, h, { step: 'weigh' }); for (const v of masses(w)) ok(id, h, 'yield', v / (h.m / start * end) * 100); ok(id, h, 'yield', w / (Number((h.m / start).toFixed(4)) * end) * 100); }
});

// What the advice asks for, as tests
const ASKS = {
  'help.dba.ratio': () => K.RATIOS.map(ratio => ({ step: 'mix', ratio })), 'help.dba.mp': () => [{ step: 'melt', sample: 'pure' }], 'help.dba.yield': () => [{ step: 'weigh' }],
  'help.pair.sub': m => [{ step: 'test', sub: m.s }], 'help.pair.melt': () => [{ step: 'melt', made: 'XY' }],
  'help.amide.agent': () => ['anhydride', 'acid'].map(agent => ({ step: 'pour', agent })), 'help.amide.zinc': () => ['with', 'without'].map(zinc => ({ step: 'colour', zinc })), 'help.amide.second': m => [m.a, m.b].map(second => ({ step: 'weigh', second })), 'help.amide.yield': m => [{ step: 'weigh', second: m.b }],
  'help.iodoform.alcohol': () => [{ step: 'test', liquid: 'P' }], 'help.iodoform.ketone': () => [{ step: 'test', liquid: 'S' }], 'help.iodoform.amount': () => ['few', 'enough'].map(amount => ({ step: 'alkali', amount })), 'help.iodoform.yield': () => [{ step: 'weigh' }],
  'help.nitro.start': () => K.STARTS.map(start => ({ step: 'nitrate', start })), 'help.nitro.para': () => [{ step: 'melt', powder: 'B' }], 'help.nitro.yield': () => [{ step: 'weigh' }],
  'help.yellow.medium': () => K.MEDIA.map(medium => ({ step: 'couple', medium })), 'help.yellow.stage': () => [{ step: 'melt', stage: 'warmed' }], 'help.yellow.yield': () => [{ step: 'weigh' }]
};
test('the advice always leads to a proof', () => {
  for (const id in P) many(id, 120, h => {
    const x = begin(id, h);
    for (let i = 0; i < 20; i++) { const m = E.mark(x).find(y => !y.proved); if (!m) return; assert.ok(ASKS[m.help.k], m.help.k); ASKS[m.help.k](m.help).forEach(w => note(x, w)); } assert.fail(id + ' ' + JSON.stringify(h));
  });
});

test('wrong notes prove nothing', () => {
  for (const id in P) many(id, 60, h => { const x = begin(id, h); all(P[id], h).forEach(w => { const b = P[id].bench(h, w); note(x, w, K.unit(b) ? K.value(b) + 9 : P[id].says.find(k => !K.truths(b).has(k))); }); assert.ok(x.rows.every(r => !r.ok)); assert.ok(E.mark(x).every(m => !m.proved), id); assert.strictEqual(E.grade(x, E.mark(x)), 'some'); });
});

test('X and Y: the product of both names both, a product of one names only that one', () => {
  for (const X of K.ALDS) for (const Y of K.KETS) for (const off of [-1.5, 0, 1.5]) {
    const at = made => { const x = begin('pair', { X, Y }); [].concat(made).forEach(m => note(x, { step: 'melt', made: m }, K.value(P.pair.bench(x.h, { step: 'melt', made: m })) + off)); assert.ok(x.rows.every(r => r.ok)); const q = marks(x); return [q.X.proved, q.Y.proved]; };
    assert.deepStrictEqual(at('XY'), [true, true]); assert.deepStrictEqual(at('X'), [true, false]); assert.deepStrictEqual(at('Y'), [false, true]); assert.deepStrictEqual(at(['X', 'Y']), [true, true]);
  }
});

test('typical slips are named', () => {
  const each = (id, h, rows) => { const x = begin(id, h); for (const [q, v, ...k] of rows) { assert.ok(!marks(x, { [q]: v })[q].right, q + v); assert.deepStrictEqual(slip(x, { [q]: v }), k.map(z => 'slip.' + z), q + v); } };
  each('dba', { m: 1.5, y: 72 }, [['ratio', 'ketone', 'oil'], ['ratio', 'aldehyde', 'sticky'], ['need', '2.74', 'one'], ['need', '1.5', 'equal'], ['need', '3', 'equal'], ['need', '0.82', 'turned'], ['need', '1.64', 'turned'], ['mp', '107', 'crude'], ['mp', '105.5', 'crude'], ['yield', '36', 'half']]);
  each('pair', { X: 'benzal', Y: 'hexanone' }, [['propanone', 'no', 'has'], ['acetophenone', 'no', 'has'], ['benzophenone', 'yes', 'none'], ['dimethyl', 'yes', 'none'], ['X', 'tolual', 'table'], ['Y', 'propanone', 'table']]);
  each('amide', { size: 2, y: 70 }, [['agent', 'acid', 'slow'], ['zinc', 'without', 'zinc'], ['second', '6', 'equal'], ['second', '4', 'short'], ['second', '9', 'over']]);
  each('iodoform', { alcohol: 'P', ketone: 'S', m: 8, y: 66 }, [['alcohol', 'Q', 'alcohol'], ['ketone', 'R', 'ketone'], ['amount', 'few', 'few'], ['yield', '22', 'three'], ['yield', '33', 'atoms'], ['yield', '0.66', 'fraction']]);
  each('nitro', { para: 'B', m: 4, y: 65 }, [['start', 'aniline', 'tar'], ['para', 'A', 'ortho'], ['yield', '0.65', 'fraction'], ['yield', '115', 'swapped'], ['yield', '45', 'aniline']]);
  each('yellow', { m: 3, y: 50 }, [['medium', 'hcl', 'salt'], ['stage', 'first', 'first'], ['yield', '100', 'twice'], ['yield', '224', 'swapped'], ['yield', '0.5', 'fraction']]);
});

test('yields: a fraction upside down, grams, and the wrong substance are never right, and mostly named', () => {
  let named = 0, all = 0;
  for (const id of ['dba', 'amide', 'iodoform', 'nitro', 'yellow']) many(id, 150, h => {
    const x = begin(id, h), g = E.weighed(id, h), F = E.full(id, h), first = id === 'amide' ? K.firstOf(h) : h.m, wrong = { upside: F / g * 100, grams: g, moles: g / first * 100 }; if (id === 'amide') wrong.limit = g / (K.fits(h) / K.M.anhydride * K.M.amide) * 100;
    for (const k in wrong) { const s = wrong[k].toFixed(1); if (Math.abs(Number(s) - h.y) <= 2.05) continue; all++; assert.ok(!marks(x, { yield: s }).yield.right, id + k); const found = slip(x, { yield: s }); assert.strictEqual(found.length, 1, `${id} ${k} ${JSON.stringify(h)}`); if (found[0] === 'slip.' + k) named++; }
  });
  assert.ok(named / all > 0.9, named + ' of ' + all);
});

test('instruments: the thermometer within a degree and a half, the balance as it shows', () => {
  const at = (id, h, w, v) => E.row(id, h, w, v).ok, d = { m: 1.5, y: 72 }; for (const [v, ok] of [[111, true], [110, true], [112, true], [109, false], [113, false]]) assert.strictEqual(at('dba', d, { step: 'melt', sample: 'pure' }, v), ok, v);
  const g = K.value(P.dba.bench(d, { step: 'weigh' })); assert.ok(at('dba', d, { step: 'weigh' }, Number(g.toFixed(1)))); assert.ok(!at('dba', d, { step: 'weigh' }, g + 0.2));
});

test('a reading that counts as right in the notes is also a right melting point, and the washed crystals never are', () => {
  for (const off of [-1.5, -1, -0.5, 0, 0.5, 1, 1.5]) for (const sample of ['pure', 'crude']) {
    const x = begin('dba', { m: 1.5, y: 72 }), w = { step: 'melt', sample }, v = K.value(P.dba.bench(x.h, w)) + off; note(x, w, v); x.answers.mp = String(v); const m = marks(x).mp;
    assert.ok(x.rows[0].ok); assert.strictEqual(m.right, sample === 'pure', v); assert.strictEqual(m.proved, sample === 'pure'); assert.deepStrictEqual(E.slips(x), sample === 'pure' ? [] : ['slip.crude']);
  }
});

test('numbers may be typed in many ways', () => { for (const [s, v] of [['0.52', 0.52], ['0,52', 0.52], ['.52', 0.52], ['٠٫٥٢', 0.52], ['111 °C', 111], ['75 %', 75], ['6.55 g', 6.55]]) assert.strictEqual(E.number(s), v, s); for (const s of ['', '-1', 'x', '1/2']) assert.ok(!(E.number(s) >= 0), s); });

test('the page uses only functions and values that exist', () => {
  for (const file of ['app', 'draw']) {
    const code = require('fs').readFileSync(require('path').join(__dirname, '../src', file + '.js'), 'utf8');
    for (const [letter, api] of [['K', K], ['E', E]]) {
      if (!code.includes(letter + ' = window.') && !code.includes(letter + ' = root.')) continue;
      const used = [...new Set([...code.matchAll(new RegExp(`(?<![\\w.$])${letter}\\.([A-Za-z_]\\w*)`, 'g'))].map(m => m[1]))]; assert.ok(used.length > 2, file + ' ' + letter); assert.deepStrictEqual(used.filter(name => !(name in api)), [], file + '.js ' + letter);
    }
  }
});

test('acetanilide: working with the substance left over is wrong for every hidden set, and is named', () => {
  for (let size = 0; size < 4; size++) for (let y = 55; y <= 80; y++) for (const second of K.SECONDS.filter(m => m >= K.fits({ size }))) for (const digits of [0, 1, 2]) {
    const h = { size, y }, x = begin('amide', h), g = E.weighed('amide', h); x.rows = [...x.rows.filter(r => r.w.step !== 'weigh'), E.row('amide', h, { step: 'weigh', second }, g)];
    const v = (g / (second / 102.09 * 135.17) * 100).toFixed(digits); assert.ok(!marks(x, { yield: v }).yield.right, `${size} ${y} ${second} ${v}`); assert.deepStrictEqual(slip(x, { yield: v }), ['slip.limit'], `${size} ${y} ${second} ${v}`);
  }
});

test('p-nitroacetanilide: one melting point names both powders, whichever letter it has', () => {
  for (const para of ['A', 'B']) for (const powder of ['A', 'B']) for (const off of [-1.5, 0, 1.5]) {
    const x = begin('nitro', { para, m: 4, y: 65 }), v = (powder === para ? 215 : 93) + off; note(x, { step: 'melt', powder }, v); assert.ok(x.rows[0].ok); assert.ok(marks(x).para.proved && marks(x).para.right);
  }
});

test('aniline yellow: the melting point of the first solid alone does not prove which solid is the dye', () => {
  const x = begin('yellow', { m: 3, y: 50 }); note(x, { step: 'melt', stage: 'first' }); assert.ok(!marks(x).stage.proved); note(x, { step: 'melt', stage: 'warmed' }); assert.ok(marks(x).stage.proved);
});

test('the page may ask every practical for its full mass, also one in which nothing is weighed', () => {
  for (const id in P) { const h = P[id].make(() => 0.5), g = all(P[id], h).some(w => K.unit(P[id].bench(h, w)) === 'g'); assert.strictEqual(E.full(id, h) > 0, g, id); }
});
