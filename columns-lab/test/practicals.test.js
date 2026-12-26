// The five practicals and their marking. Run: node --test columns-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const { PRACTICALS: P } = E;
function seeded(a) { return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; }
const typed = (q, truth) => (typeof truth === 'number' ? truth.toFixed(q === 'share' ? 1 : 2) : truth);
const begin = (id, h) => ({ id, h, rows: [], answers: Object.fromEntries(P[id].ask(h).map(([q, , truth]) => [q, typed(q, truth)])) });
// A person reads the ruler to a whole millimetre and the recorder to a whole millilitre; the balance shows digits
const read = b => (/^m[mL]$/.test(K.unit(b)) ? Math.round(K.value(b)) : E.truthOf(b));
const note = (x, w, say) => x.rows.push(E.row(x.id, x.h, w, say === undefined ? read(P[x.id].bench(x.h, w)) : say));
function all(p, h) {   // every test of a practical; what can be chosen may hang on the first choice
  const go = w => { const next = p.fields(h, w).find(([f]) => !(f in w)); return next ? next[1].flatMap(v => go(Object.assign({}, w, { [next[0]]: v }))) : [w]; };
  return go({}).filter(w => { const b = p.bench(h, w); return K.unit(b) !== 'mm' || (K.seenOn(b) && K.there(b)); });
}
const proved = x => Object.fromEntries(E.mark(x).map(m => [m.id, m.proved])), slip = (x, answers) => E.slips(Object.assign({}, x, { answers: Object.assign({}, x.answers, answers) }));
const right = (x, q, v) => E.mark(Object.assign({}, x, { answers: Object.assign({}, x.answers, { [q]: v }) })).find(m => m.id === q).right;
const many = (id, n, f) => { for (let i = 1; i < n; i++) f(P[id].make(seeded(i * 7919))); };

test('hidden values stay in their ranges, and every right answer can be chosen', () => {
  for (const id in P) many(id, 400, h => { for (const [q, list, truth] of P[id].ask(h)) assert.ok(list ? list.includes(truth) : truth > 0, id + ' ' + q); if (h.front) assert.ok(h.front >= 80 && h.front <= 94 && h.front * 2 % 1 === 0); });
});

test('Rf of a peak is right when both volumes are read 1 mL wrong in opposite directions, and still differs from the other peaks', () => {
  many('order', 300, h => {
    const x = begin('order', h), v = P.order.ask(h)[3][2], peak = h.hold / v;
    for (const e of [-1, 1]) assert.ok(right(x, 'rfcol', ((h.hold + e) / (peak - e)).toFixed(2)), JSON.stringify([h, e]));
    for (const s of [0, 2]) assert.ok(!right(x, 'rfcol', (h.hold / K.volume(h.mix.split('+')[s], h.hold, K.SHARE)).toFixed(2)), JSON.stringify(h));
  });
});

test('everything that a bench can show can be written down, and the other way round', () => {
  for (const id in P) { const met = new Set(); many(id, 200, h => { for (const w of all(P[id], h)) K.truths(P[id].bench(h, w)).forEach(k => met.add(k)); }); met.delete('tube.none'); assert.deepStrictEqual([...met].sort(), P[id].says.slice().sort(), id); }
});

test('a careful student proves everything, and without notes nothing is proved', () => {
  for (const id in P) many(id, 200, h => {
    const x = begin(id, h); assert.ok(Object.values(proved(x)).every(v => !v), id); all(P[id], h).forEach(w => note(x, w));
    const marks = E.mark(x); marks.forEach(m => assert.ok(m.right && m.proved && !m.help, `${id} ${JSON.stringify(h)} ${m.id}`)); assert.strictEqual(E.grade(x, marks), 'all'); assert.deepStrictEqual(E.slips(x), []);
  });
});

test('Rf worked out by hand from readings to a whole millimetre or millilitre is right, with two and with three digits', () => {
  const rf = (id, h, q, a, b) => { const x = begin(id, h), v = w => Math.round(K.value(P[id].bench(h, w))); for (const d of [2, 3]) assert.ok(right(x, q, (v(a) / v(b)).toFixed(d)), id + ' ' + JSON.stringify(h)); };
  many('tablet', 300, h => rf('tablet', h, 'rf', { lamp: 'uv', read: 'high' }, { lamp: 'uv', read: 'front' })); many('solvent', 300, h => rf('solvent', h, 'rfbest', { share: h.best, read: 'low' }, { share: h.best, read: 'front' }));
  many('order', 300, h => rf('order', h, 'rfcol', { run: 'blank' }, { run: 'X', peak: 2 })); many('watch', 300, h => K.TIMES.slice(1).forEach(time => rf('watch', h, 'rfnew', { time, read: 'low' }, { time, read: 'front' })));
});

test('the share of pure substance from masses read to 0.1 mg is right, and with the mixed tube it is wrong', () => {
  for (const load of K.LOADS) for (const hold of K.COLUMNS) {
    const h = { load, hold }, x = begin('tubes', h), sum = K.pure(h, 1).reduce((a, t) => a + Number(K.mass(h, t).toFixed(1)), 0); assert.ok(right(x, 'share', (sum / 2).toFixed(1)));
    const both = K.TUBES.find(t => K.holds(h, t) === 'tube.both'), more = ((sum + K.mass(h, both)) / 2).toFixed(1); assert.ok(!right(x, 'share', more), JSON.stringify(h)); assert.deepStrictEqual(slip(x, { share: more }), ['slip.with'], JSON.stringify(h));
    assert.ok(!right(x, 'share', sum.toFixed(1))); assert.deepStrictEqual(slip(x, { share: sum.toFixed(1) }), ['slip.sum'], JSON.stringify(h));
  }
});

// What the advice asks for, as tests
const plate = share => ['front', 'low'].map(read => ({ share, read })), lanes = list => list.map(read => ({ lamp: 'uv', read }));
const ASKS = {
  'help.rf': () => lanes(['front', 'high']), 'help.low': m => lanes(['low', m.s]), 'help.high': m => lanes(['high', m.s]), 'help.best': m => [m.a, m.b, m.c].flatMap(plate), 'help.rfbest': m => plate(m.b), 'help.more': () => [5, 80].flatMap(plate), 'help.polar': () => ['low', 'high'].map(read => ({ share: 5, read })),
  'help.rfcol': () => [{ run: 'X', peak: 2 }, { run: 'blank' }], 'help.peak': m => [{ run: 'X', peak: m.n }, { run: m.s }], 'help.tubes': m => [m.a, m.b].map(tube => ({ tube, look: 'spot' })), 'help.weigh': m => K.TUBES.filter(t => t >= m.a && t <= m.b).map(tube => ({ tube, look: 'weigh' })),
  'help.time': m => [m.a, m.b].map(time => ({ time, read: 'lane' })), 'help.product': m => [5, m.b].map(time => ({ time, read: 'lane' })), 'help.rfnew': m => ['front', 'low'].map(read => ({ time: m.b, read }))
};
test('the advice always ends in proof', () => {
  for (const id in P) for (const from of [0, 1, 2, 3]) many(id, 60, h => {
    const x = begin(id, h), p = P[id].ask(h).length; let n = 0; for (let m; (m = E.mark(x).filter(q => !q.proved)[from % Math.max(1, E.mark(x).filter(q => !q.proved).length)]); n++) { assert.ok(m.help && n < p + 1, id + ' ' + JSON.stringify(h)); ASKS[m.help.k](m.help).forEach(w => note(x, w)); }
  });
});

test('a wrong note proves nothing', () => {
  const h = { done: 20, share: 30, front: 88 }, x = begin('watch', h); note(x, { time: 15, read: 'lane' }, 'lane.low'); note(x, { time: 20, read: 'lane' }); assert.ok(!x.rows[0].ok); assert.strictEqual(x.rows[0].truth, 'lane.both'); assert.ok(!proved(x).time); assert.strictEqual(E.grade(x, E.mark(x)), 'some');
  const y = begin('tablet', { mix: 'caffeine+aspirin', front: 80 }); note(y, { lamp: 'uv', read: 'high' }, 60); note(y, { lamp: 'uv', read: 'aspirin' }); assert.ok(!proved(y).high);
});

test('each typical mistake is wrong, and gets its own advice', () => {
  const t = begin('tablet', { mix: 'caffeine+aspirin', front: 86 }); assert.deepStrictEqual(slip(t, { low: 'aspirin', high: 'caffeine' }), ['slip.swap']); assert.deepStrictEqual(slip(t, { low: 'paracetamol' }), ['slip.match']); assert.deepStrictEqual(slip(t, { rf: '0.08' }), ['slip.lower']); assert.deepStrictEqual(slip(t, { rf: '39' }), ['slip.distance']);
  for (const [a, b] of K.PAIRS) { const x = begin('tablet', { mix: a + '+' + b, front: 86 }); assert.deepStrictEqual(slip(x, { rf: (1 / K.PILLS[b]).toFixed(2) }), ['slip.turned']); }
  many('solvent', 200, h => {
    const x = begin('solvent', h), b = P.solvent.bench(h, { share: h.best }), at = K.SHARES.indexOf(h.best); assert.deepStrictEqual(slip(x, { best: String(K.SHARES[at + 1]) }), ['slip.strong']); assert.deepStrictEqual(slip(x, { best: String(K.SHARES[at - 1]) }), ['slip.weak']);
    assert.deepStrictEqual(slip(x, { more: 'down', polar: 'high' }), ['slip.more', 'slip.polar']); assert.deepStrictEqual(slip(x, { rfbest: (100 / h.rf).toFixed(2) }), ['slip.turned']);
    for (const v of [K.rfIn(b, h.best, 'high'), ...[-1, 1].map(d => K.rfIn(b, K.SHARES[at + d], 'low'))]) { assert.ok(!right(x, 'rfbest', v.toFixed(2)), JSON.stringify(h)); assert.match(slip(x, { rfbest: v.toFixed(2) }).join(), /^slip\.(upper|plate)$/); }
  });
  many('order', 200, h => {
    const x = begin('order', h), [a, b, c] = h.mix.split('+'), other = K.SUBS.find(s => !h.mix.includes(s)), v = s => K.volume(s, h.hold, K.SHARE); assert.deepStrictEqual(slip(x, { first: c, third: a }), ['slip.reverse']); assert.deepStrictEqual(slip(x, { first: b, second: a }), ['slip.mixed']); assert.deepStrictEqual(slip(x, { second: other }), ['slip.known']);
    assert.deepStrictEqual(slip(x, { rfcol: v(b).toFixed(1) }), ['slip.volume']); for (const s of [a, c]) if (!right(x, 'rfcol', (h.hold / v(s)).toFixed(2))) assert.deepStrictEqual(slip(x, { rfcol: (h.hold / v(s)).toFixed(2) }), ['slip.peak']); else assert.fail(JSON.stringify(h));
    const up = (v(b) / h.hold).toFixed(2); assert.ok(!right(x, 'rfcol', up), JSON.stringify(h)); assert.deepStrictEqual(slip(x, { rfcol: up }), ['slip.volume'], JSON.stringify(h));
  });
  for (const load of K.LOADS) for (const hold of K.COLUMNS) {
    const h = { load, hold }, x = begin('tubes', h), both = K.TUBES.find(t => K.holds(h, t) === 'tube.both'); assert.deepStrictEqual(slip(x, { last: String(both) }), ['slip.both']); assert.deepStrictEqual(slip(x, { start: String(both) }), ['slip.both']); assert.deepStrictEqual(slip(x, { start: String(both + 2) }), ['slip.late']); if (both > 2) assert.deepStrictEqual(slip(x, { last: String(both - 2) }), ['slip.early']);
  }
  const w = begin('watch', { done: 20, share: 30, front: 88 }); assert.deepStrictEqual(slip(w, { time: '15', product: 'high' }), ['slip.soon', 'slip.product']); assert.deepStrictEqual(slip(w, { time: '30' }), ['slip.long']);
  many('watch', 200, h => { const x = begin('watch', h), v = K.rfOf(10, h.share).toFixed(2); assert.ok(!right(x, 'rfnew', v)); assert.deepStrictEqual(slip(x, { rfnew: v }), ['slip.start']); });
});

test('numbers may be typed in many ways', () => { for (const [s, v] of [['0.45', 0.45], ['0,45', 0.45], ['.45', 0.45], ['٠٫٤٥', 0.45], [' 12 mL', 12], ['82 mm', 82], ['54.0 %', 54], ['٥٤٪', 54], ['50.8 mg', 50.8]]) assert.strictEqual(E.number(s), v, s); for (const s of ['', '-1', 'x', '1/2']) assert.ok(!(E.number(s) >= 0), s); });

test('the ruler and the recorder are read to one and a half, the balance as it shows', () => {
  for (const [v, ok] of [[86, true], [85, true], [87, true], [84, false], [88, false]]) assert.strictEqual(E.row('tablet', { mix: 'caffeine+aspirin', front: 86 }, { lamp: 'uv', read: 'front' }, v).ok, ok);
  for (const [v, ok] of [[20, true], [21, true], [22, false]]) assert.strictEqual(E.row('order', { mix: 'naph+ketone+aniline', hold: 20 }, { run: 'blank' }, v).ok, ok);
  const h = { load: 120, hold: 12.5 }; for (const [d, ok] of [[0, true], [0.4, true], [1, false]]) assert.strictEqual(E.row('tubes', h, { tube: 5, look: 'weigh' }, K.mass(h, 5) + d).ok, ok);
});
