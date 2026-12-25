// Five practicals: careful students are praised, careless ones are not and hear why. Run: node --test traits-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS;
const seeded = s => () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
const setups = p => p.fields.reduce((all, [f, list]) => all.flatMap(w => list.map(v => ({ ...w, [f]: v }))), [{}]);
// Every reading of a careful student. off(): how far the eye is off, from -0.5 to 0.5 of the smallest step that can be read. Beats and breaths are counted.
const notes = (id, h, off = () => 0) => setups(P[id]).map(w => { const b = P[id].bench(h, w, 1), inst = K.inst(b), step = K.STEP[inst], v = K.reading(b), eye = inst === 'span' ? step : 0; return E.row(id, h, w, 1, typeof v === 'number' ? Number((Math.round((v + off() * eye * 0.99) / step) * step).toFixed(2)) : v); });
const answers = (id, h, rows) => { const own = P[id].own(h, rows); return Object.fromEntries(P[id].ask(h).map(([q, a, truth, d]) => [q, typeof a === 'string' ? (own[q] == null ? String(truth) : String(Number(own[q].toFixed(d)))) : truth])); };
const judge = (id, h, rows, a) => { const x = { id, h, rows, answers: a }, marks = E.mark(x); return { marks, grade: E.grade(x, marks), slips: E.slips(x) }; };
const each = (f, times = 150) => { for (const id in P) { const rnd = seeded(id.length * 97 + id.charCodeAt(0)); for (let i = 0; i < times; i++) f(id, P[id].make(rnd), rnd); } };

test('a careful student is always right', () => each((id, h, rnd) => { const rows = notes(id, h, () => rnd() - 0.5), v = judge(id, h, rows, answers(id, h, rows)); assert.strictEqual(v.grade, 'all', id + JSON.stringify(h) + JSON.stringify(v.marks)); assert.deepStrictEqual(v.slips, []); }));
test('right answers without readings are not proved', () => each((id, h) => { const v = judge(id, h, [], answers(id, h, notes(id, h))); assert.strictEqual(v.grade, 'some'); for (const m of v.marks) { assert.strictEqual(m.proved, !m.help); assert.strictEqual(m.proved, !!m.know); } }, 20));
test('a wrong note is never praised', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); rows.forEach((r, i) => { const bad = rows.slice(); bad[i] = E.row(id, h, r.w, r.n, typeof r.read === 'number' ? r.read + 5 : 'something else'); assert.notStrictEqual(judge(id, h, bad, a).grade, 'all'); });
}, 10));
test('every known slip is wrong, and is named', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); for (const [q, v, key] of P[id].slips(h, rows, P[id].own(h, rows))) { const x = judge(id, h, rows, { ...a, [q]: String(Number(v.toFixed(2))) }); assert.strictEqual(x.grade, 'not', id + q + key); assert.ok(x.slips.includes(key), id + ' ' + q + ' ' + key + ' ' + v); }
}, 60));
test('every wrong choice is wrong, and gets a reason', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); for (const [q, list, right] of P[id].ask(h)) if (typeof list !== 'string') { assert.ok(list.includes(right)); for (const v of list) if (v !== right) { const x = judge(id, h, rows, { ...a, [q]: v }); assert.strictEqual(x.grade, 'not'); assert.ok(x.slips.length, id + q + v); } }
}, 10));
const proved = (id, h, all, keep, q) => judge(id, h, all.filter(r => keep.includes(Object.values(r.w)[0])), answers(id, h, all)).marks.find(m => m.id === q).proved;
test('an answer needs just its own readings', () => {
  const rnd = seeded(5), one = id => { const h = P[id].make(rnd); return [id, h, notes(id, h)]; };
  let x = one('peas'); assert.ok(proved(...x, [1, 2, 3, 4], 'ratio')); assert.ok(!proved(...x, [1, 2, 3], 'ratio')); assert.ok(proved(...x, ['P'], 'P')); assert.ok(!proved(...x, ['P'], 'Q')); assert.ok(proved(...x, [3], 'strong')); assert.ok(!proved(...x, ['P'], 'strong'));
  x = one('two'); assert.ok(!proved(...x, ['RY', 'Ry', 'rY'], 'fits')); const [, h] = x; assert.ok(proved(...x, h.first === 'same' ? ['Ry', 'rY'] : ['RY', 'ry'], 'new')); assert.ok(!proved(...x, h.first === 'same' ? ['RY', 'ry'] : ['Ry', 'rY'], 'new'));
  x = one('family'); assert.ok(proved(...x, K.PEOPLE, 'way')); K.PEOPLE.forEach(p => assert.ok(!proved(...x, K.PEOPLE.filter(o => o !== p), 'way')));
  x = one('heights'); assert.ok(proved(...x, ['short', 'tall'], 'range')); assert.ok(!proved(...x, ['short'], 'range')); assert.ok(proved(...x, [0, 1, 2, 3, 4, 5, 6], 'most')); assert.ok(!proved(...x, [0, 1, 2, 3, 4, 5], 'most'));
  x = one('kinds'); assert.ok(proved(...x, ['O'], 'share')); assert.ok(!proved(...x, ['A', 'B', 'AB'], 'share')); assert.ok(proved(...x, ['O', 'A', 'B', 'AB'], 'blood')); assert.ok(!proved(...x, ['can'], 'tongue'));
});
test('the numbers stay in the range that the lab needs', () => each((id, h) => ({
  peas: () => { const g = h.f2.reduce((a, b) => a + b); assert.ok((160 - g) / g > 2.5 && (160 - g) / g < 3.6); ['P', 'Q'].forEach(u => assert.ok(h.half[u] >= 15 && h.half[u] <= 25)); },
  two: () => { const c = h.count; assert.strictEqual(c.RY + c.Ry + c.rY + c.ry, 160); assert.deepStrictEqual([c.RY, c.Ry, c.rY, c.ry].map(n => Math.round(n / 10)).map((n, i) => Math.abs(n - [9, 3, 3, 1][i]) <= 1), [true, true, true, true]); [(c.RY + c.Ry) / (c.rY + c.ry), (c.RY + c.rY) / (c.Ry + c.ry)].forEach(r => assert.ok(r > 2.5 && r < 3.6)); },
  family: () => assert.ok(K.WAYS.includes(h.way)), heights: () => assert.ok([125, 130, 135].includes(h.base)),
  kinds: () => { const b = h.blood; assert.strictEqual(b.O + b.A + b.B + b.AB, K.CLASS); assert.ok(b.B >= 3 && h.can >= 15 && h.can <= 20); assert.strictEqual(E.PRACTICALS.kinds.ask(h).find(a => a[0] === 'share')[2], 4 * b.O); }
})[id]()));
test('no single number is right for every set-up', () => {
  const rnd = seeded(8), seen = {}; for (const id in P) for (let i = 0; i < 60; i++) P[id].ask(P[id].make(rnd)).forEach(([q, a, truth]) => { if (typeof a === 'string' || (/^[PQ]$/.test(q)) || ['new', 'way', 'genes', 'most'].includes(q)) (seen[id + q] = seen[id + q] || new Set()).add(truth); });
  for (const k in seen) assert.ok(seen[k].size > 1, k);
});
test('wrong working never gives a right number, and always gets a reason', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows), read = v => rows.find(r => Object.values(r.w)[0] === v).read;
  const wrong = {
    peas: () => { const g = h.f2.reduce((x, y) => x + y); return [['ratio', g / (160 - g)], ['ratio', 160 / g], ['ratio', g], ['ratio', 160 - g]]; },
    two: () => { const c = h.count; return [['shape', (c.rY + c.ry) / (c.RY + c.Ry)], ['shape', 160 / (c.rY + c.ry)], ['shape', 9], ['colour', (c.Ry + c.ry) / (c.RY + c.rY)], ['colour', 9]]; },
    family: () => [0, 25, 50, 75, 100].filter(v => v !== Number(a.chance)).map(v => ['chance', v]),
    heights: () => [['share', a.share / 4], ['share', 100 / 7], ['range', read('tall')], ['range', read('short')], ['range', read('tall') + read('short')]],
    kinds: () => [['share', read('O')], ['share', 4 * read('A') === Number(a.share) ? 1 : 4 * read('A')], ['range', read('large')], ['range', read('small')]]
  }[id]();
  for (const [q, v] of wrong) { const x = judge(id, h, rows, { ...a, [q]: String(Number(v.toFixed(3))) }), m = x.marks.find(m => m.id === q); assert.ok(!m.right, id + ' ' + q + ' ' + v + JSON.stringify(h)); assert.ok(x.slips.length, id + q + v); }
}, 200));
test('the answers are the ones in the books', () => each((id, h) => {
  const a = Object.fromEntries(P[id].ask(h).map(([q, , truth]) => [q, truth])), is = (...l) => l.forEach(([q, v]) => assert.strictEqual(a[q], v, q));
  ({ peas: () => is(['near', 'r31'], ['strong', 'yellow'], ['exact', 'chance']), two: () => is(['fits', 'r9331'], ['alone', 'alone'], ['new', h.first === 'same' ? 'newcross' : 'newpure']), family: () => is(['pair', 'couple'], ['men', 'onex'], ['way', h.way]), heights: () => is(['shape', 'hump'], ['why', 'mixed']), kinds: () => is(['hand', 'smooth'], ['blood', 'groups'], ['tongue', 'groups'], ['graph', 'gaps'], ['food', 'span']) })[id]();
}));
test('a wrong count is named, and the working that follows from it is praised', () => {
  const h = { f2: [10, 9, 11, 10], P: 'Yy', Q: 'YY', half: { P: 20, Q: 20 }, seed: 5 }, rows = notes('peas', h).map(r => (r.w.tray === 2 ? E.row('peas', h, r.w, 1, 14) : r)), a = { ...answers('peas', h, notes('peas', h)), ratio: (115 / 45).toFixed(1) };
  const x = judge('peas', h, rows, a), m = x.marks.find(k => k.id === 'ratio'); assert.ok(!m.right && m.own); assert.ok(!x.slips.some(s => s.startsWith('how.'))); assert.strictEqual(rows.filter(r => !r.ok).length, 1);
});

test('a wrong reading that is written over a right one counts, and the right one can be written again', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows), i = rows.length - 1, r = rows[i], bad = E.row(id, h, r.w, r.n, typeof r.read === 'number' ? r.read + 1000 : 'nothing');
  assert.deepStrictEqual(E.kept([...rows, bad]), [...rows.slice(0, i), bad]); assert.notStrictEqual(judge(id, h, [...rows, bad], a).grade, 'all', id);
  assert.deepStrictEqual(E.kept([...rows, bad, r]), rows); const v = judge(id, h, [...rows, bad, r], a); assert.strictEqual(v.grade, 'all', id + JSON.stringify(h)); assert.deepStrictEqual(v.slips, []);
}, 20));
