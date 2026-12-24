// Two practicals: careful students are praised, careless ones are not and hear why. Run: node --test environ-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS;
const seeded = s => () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
// Every reading of a careful student. off(): how far the eye is off: one step on the light meter at most, everything else is read on a line
const notes = (id, h, off = () => 0) => E.setups(id).map(w => { const b = P[id].bench(h, w), v = K.reading(b); return E.row(id, h, w, 1, K.inst(b) === 'light' ? v + Math.round(off() * 2) : v); });
// The answers that this student works out: the humidity from the printed table, everything else on paper
const answers = (id, h, rows) => {
  const own = P[id].own(h, rows), read = (place, what) => rows.find(r => r.w.place === place && r.w.what === what).read;
  return Object.fromEntries(P[id].ask(h).map(([q, a, truth, d]) => [q, typeof a !== 'string' ? truth : String(q.startsWith('hum') ? K.table(read(q[3], 'dry'), read(q[3], 'dry') - read(q[3], 'wet')) : Number(own[q].toFixed(d)))]));
};
const judge = (id, h, rows, a) => { const x = { id, h, rows, answers: a }, marks = E.mark(x); return { marks, grade: E.grade(x, marks), slips: E.slips(x) }; };
const each = (f, times = 150) => { for (const id in P) { const rnd = seeded(id.length * 97 + id.charCodeAt(0)); for (let i = 0; i < times; i++) f(id, P[id].make(rnd), rnd); } };

test('a careful student is always right', () => each((id, h, rnd) => { const rows = notes(id, h, () => rnd() - 0.5), v = judge(id, h, rows, answers(id, h, rows)); assert.strictEqual(v.grade, 'all', id + JSON.stringify(h) + JSON.stringify(v.marks)); assert.deepStrictEqual(v.slips, []); }, 1000));
test('right answers without readings are not proved', () => each((id, h) => { const v = judge(id, h, [], answers(id, h, notes(id, h))); assert.strictEqual(v.grade, 'some'); for (const m of v.marks) { assert.strictEqual(m.proved, !m.help); assert.strictEqual(m.proved, !!m.know); assert.ok(!m.own); } }, 20));
test('a wrong note is never praised', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); rows.forEach((r, i) => { const bad = rows.slice(); bad[i] = E.row(id, h, r.w, r.n, typeof r.read === 'number' ? r.read + 5 : 'something else'); assert.notStrictEqual(judge(id, h, bad, a).grade, 'all'); });
}, 10));
test('every known slip is wrong, and is named', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); for (const [q, v, key] of P[id].slips(h, rows, P[id].own(h, rows))) {
    if (key === 'slip.row' && Math.abs(v - Number(a[q])) <= 2) { assert.notStrictEqual(q[3], h.field); continue; }   // under the trees the rows of the table are nearly the same
    const x = judge(id, h, rows, { ...a, [q]: String(Number(v.toFixed(2))) }); assert.strictEqual(x.grade, 'not', id + q + key + v + JSON.stringify(h)); assert.ok(x.slips.includes(key), id + ' ' + q + ' ' + key + ' ' + v); }
}, 300));
test('every wrong choice is wrong, and gets a reason', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); for (const [q, list, right] of P[id].ask(h)) if (typeof list !== 'string') { assert.ok(list.includes(right)); for (const v of list) if (v !== right) { const x = judge(id, h, rows, { ...a, [q]: v }); assert.strictEqual(x.grade, 'not'); assert.ok(x.slips.length, id + q + v); } }
}, 10));
const proved = (id, h, all, keep, q) => judge(id, h, all.filter(keep), answers(id, h, all)).marks.find(m => m.id === q).proved;
test('an answer needs just its own readings', () => {
  const rnd = seeded(5), one = id => { const h = P[id].make(rnd); return [id, h, notes(id, h)]; }, at = (...l) => r => l.includes(Object.values(r.w).join(' '));
  let x = one('air'); assert.ok(proved(...x, at('P dry', 'P wet'), 'humP')); assert.ok(!proved(...x, at('P dry', 'Q wet'), 'humP')); assert.ok(proved(...x, at('P wind', 'Q wind'), 'speed')); assert.ok(!proved(...x, at('P wind'), 'speed')); assert.ok(proved(...x, at('P light', 'Q light'), 'trees')); assert.ok(!proved(...x, at('Q light'), 'lux')); assert.ok(!proved(...x, at('P dry', 'P wet', 'Q dry', 'Q wet'), 'leaf'));
  x = one('soil'); assert.ok(proved(...x, at('P roll'), 'P')); assert.ok(proved(...x, at('P water'), 'P')); assert.ok(!proved(...x, at('P oven', 'P ph'), 'P')); assert.ok(proved(...x, at('P water', 'Q water', 'R water'), 'kept')); assert.ok(!proved(...x, at('P water', 'Q water'), 'kept')); assert.ok(!proved(...x, at('P ph', 'Q ph'), 'acid'));
});
test('the numbers stay in the range that the lab needs', () => each((id, h) => ({
  air: () => { for (const s of [h.open, h.trees]) { assert.ok(K.DRY.includes(s.dry) && K.DIFF.includes(s.dry - s.wet)); const v = K.reading({ kind: 'air', what: 'light', light: s.light }); assert.ok(Number.isInteger(v) && v >= 10 && v <= 95); } assert.ok(h.open.dry - h.trees.dry >= 3 && h.open.dry - h.trees.dry <= 7 && h.open.turns > 10 * 3 && h.trees.turns < 15 && h.open.light > 8 * h.trees.light); const hum = s => K.table(s.dry, s.dry - s.wet); assert.ok(hum(h.trees) - hum(h.open) > 10); },
  soil: () => { assert.deepStrictEqual(['P', 'Q', 'R'].map(u => h[u]).sort(), ['clay', 'loam', 'sand']); assert.ok(h.drain.sand > h.drain.loam + 5 && h.drain.loam > h.drain.clay + 5 && h.drain.clay < 24); assert.ok(h.mass.sand > h.mass.loam && h.mass.loam > h.mass.clay); assert.deepStrictEqual(['P', 'Q', 'R'].map(u => h.ph[u]).sort(), [5, 7, 8]); }
})[id](), 1000));
test('no single answer is right for every set-up', () => {
  const rnd = seeded(8), seen = {}; for (const id in P) for (let i = 0; i < 60; i++) P[id].ask(P[id].make(rnd)).forEach(([q, , truth]) => { if (!(P[id].know || []).includes(q)) (seen[id + q] = seen[id + q] || new Set()).add(truth); });
  for (const k in seen) assert.ok(seen[k].size > 1, k);
});
test('wrong working never gives a right number, and always gets a reason', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows);
  const wrong = {
    air: () => { const s = u => (u === h.field ? h.open : h.trees), damp = u => [s(u).dry - s(u).wet, 100 * s(u).wet / s(u).dry, 100 - a['hum' + u], K.humidity(s(u).dry, s(u).wet - 1)].map(v => ['hum' + u, v]); return [...damp('P'), ...damp('Q'), ['speed', K.speed(h.trees.turns)], ['speed', h.open.turns / 2 / 30], ['speed', h.open.turns], ['lux', h.trees.light], ['lux', h.open.light / 1000]]; },
    soil: () => [['kept', h.drain.clay], ['kept', K.POUR - h.drain.loam], ['kept', K.POUR - h.drain.sand], ['content', 100 * (20 - h.mass.loam) / 20], ['content', 20 - h.mass.clay], ['content', 100 * h.mass.clay / 20]]
  }[id]();
  for (const [q, v] of wrong) { if (q.startsWith('hum') && Math.abs(v - Number(a[q])) <= 2) continue;   // by chance the right humidity
    const x = judge(id, h, rows, { ...a, [q]: String(Number(Number(v).toFixed(3))) }), m = x.marks.find(k => k.id === q); assert.ok(!m.right, id + ' ' + q + ' ' + v + JSON.stringify(h)); assert.ok(x.slips.length, id + q + v); }
}, 300));
test('the answers are the ones in the books', () => each((id, h) => {
  const a = Object.fromEntries(P[id].ask(h).map(([q, , truth]) => [q, truth])), other = h.field === 'P' ? 'Q' : 'P';
  if (id === 'air') { assert.strictEqual(a.trees, other); assert.strictEqual(a.leaf, h.field); assert.strictEqual(a.cold, 'takes'); assert.ok(a['hum' + other] > a['hum' + h.field]); }
  else { assert.strictEqual(h.ph[a.acid], 5); assert.strictEqual(a.crops, 'loam'); assert.strictEqual(a.why, 'small'); assert.strictEqual(a.kept, 50 - h.drain.clay); }
}));
test('a wrong reading is named, and the working that follows from it is praised', () => {
  const h = { field: 'P', open: { dry: 30, wet: 22, turns: 60, light: 70000 }, trees: { dry: 25, wet: 23, turns: 8, light: 3000 } }, rows = notes('air', h).map(r => (r.w.place === 'P' && r.w.what === 'wet' ? E.row('air', h, r.w, 1, 24) : r)), a = { ...answers('air', h, notes('air', h)), humP: String(K.table(30, 6)) };
  const x = judge('air', h, rows, a), m = x.marks.find(k => k.id === 'humP'); assert.ok(!m.right && m.own); assert.ok(!x.slips.some(s => s.startsWith('how.') || s === 'slip.row')); assert.strictEqual(rows.filter(r => !r.ok).length, 1);
});
test('a student whose working follows from a wrong reading never hears that the working was wrong', () => {
  const rnd = seeded(77); for (let i = 0; i < 400; i++) { const h = P.air.make(rnd), all = notes('air', h), u = i % 2 ? 'P' : 'Q'; for (const off of [-2, -1, 1, 2]) { const rows = all.map(r => (r.w.place === u && r.w.what === 'wet' ? E.row('air', h, r.w, 1, r.read + off) : r)), x = judge('air', h, rows, { ...answers('air', h, all), ['hum' + u]: String(P.air.own(h, rows)['hum' + u]) }); if (x.marks.find(m => m.id === 'hum' + u).own) assert.ok(!x.slips.includes('slip.row')); } }
});

test('a wrong reading that is written over a right one counts, and the right one can be written again', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows), i = rows.length - 1, r = rows[i], bad = E.row(id, h, r.w, r.n, typeof r.read === 'number' ? r.read + 1000 : 'nothing');
  assert.deepStrictEqual(E.kept([...rows, bad]), [...rows.slice(0, i), bad]); assert.notStrictEqual(judge(id, h, [...rows, bad], a).grade, 'all', id);
  assert.deepStrictEqual(E.kept([...rows, bad, r]), rows); const v = judge(id, h, [...rows, bad, r], a); assert.strictEqual(v.grade, 'all', id + JSON.stringify(h)); assert.deepStrictEqual(v.slips, []);
}, 20));
