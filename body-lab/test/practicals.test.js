// Nine practicals: careful students are praised, careless ones are not and hear why. Run: node --test body-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS;
const seeded = s => () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
const setups = p => p.fields.reduce((all, [f, list]) => all.flatMap(w => list.map(v => ({ ...w, [f]: v }))), [{}]);
// Every reading of a careful student. off(): how far the eye is off, from -0.5 to 0.5 of the smallest step that can be read. Beats and breaths are counted.
const notes = (id, h, off = () => 0) => setups(P[id]).map(w => { const b = P[id].bench(h, w, 1), inst = K.inst(b), step = K.STEP[inst], v = K.reading(b), eye = inst === 'beats' || inst === 'count' ? 0 : step; return E.row(id, h, w, 1, typeof v === 'number' ? Number((Math.round((v + off() * eye * 0.99) / step) * step).toFixed(2)) : v); });
const answers = (id, h, rows) => { const own = P[id].own(h, rows); return Object.fromEntries(P[id].ask(h).map(([q, a, truth, d]) => [q, typeof a === 'string' ? String(Number(own[q].toFixed(d))) : truth])); };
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
test('pulse: the recovery time needs the minute before it too', () => {
  const h = { rest: 18, top: 35, back: 5 }, all = notes('pulse', h), a = answers('pulse', h, all), back = (...when) => judge('pulse', h, all.filter(r => when.includes(r.w.when)), a).marks.find(m => m.id === 'back').proved;
  assert.ok(back('rest', 4, 5)); assert.ok(!back('rest', 5)); assert.ok(!back(4, 5));
});
test('jars: balloons that fill are enough, the other two need the bent tube', () => {
  const h = { P: 'tight', Q: 'hole', R: 'blocked' }, all = notes('jar', h), a = answers('jar', h, all), one = (u, part) => judge('jar', h, all.filter(r => r.w.jar === u && r.w.part === part), a).marks.find(m => m.id === u).proved;
  assert.deepStrictEqual([one('P', 'balloons'), one('Q', 'balloons'), one('Q', 'tube'), one('R', 'balloons'), one('R', 'tube')], [true, false, true, false, true]);
});
test('urine: there is always water and healthy urine, never two samples alike, and healthy needs all four tests', () => each((id, h) => {
  if (id !== 'urine') return; const l = ['P', 'Q', 'R', 'S'].map(u => h[u]); assert.strictEqual(new Set(l).size, 4); assert.ok(l.includes('water') && l.includes('healthy')); assert.ok(!['water', 'protein'].includes(h[h.salts]));
  const all = notes(id, h), a = answers(id, h, all), u = ['P', 'Q', 'R', 'S'].find(x => h[x] === 'healthy'), proved = tests => judge(id, h, all.filter(r => r.w.tube === u && tests.includes(r.w.test)), a).marks.find(m => m.id === u).proved; assert.ok(proved(K.TESTS)); K.TESTS.forEach(t => assert.ok(!proved(K.TESTS.filter(x => x !== t))));
}));
test('skin: the smallest distance counts only when the next smaller one was tried', () => {
  const h = { edge: { finger: 3, palm: 10, arm: 35 } }, all = notes('skin', h), a = answers('skin', h, all), proved = (place, gaps) => judge('skin', h, all.filter(r => r.w.place === place && gaps.includes(r.w.gap)), a).marks.find(m => m.id === place).proved;
  assert.ok(proved('palm', [8, 10])); assert.ok(!proved('palm', [6, 10, 12])); assert.ok(!proved('arm', [35, 40]));
});
test('no single number is right for every set-up', () => {
  const span = { pulse: ['rest', [16, 18, 20].map(rest => ({ rest, top: 35, back: 5 }))], breath: ['calm1', [0.4, 0.5, 0.6].map(d => ({ c: { rest: 8, run: 16 }, d: { rest: d, run: 2 } })).filter((_, i) => i !== 1)], ruler: ['mean', [12, 14, 17].map(m => ({ list: { calm: [m, m, m, m, m] } }))], eye: ['mm', [4.3, 4.6, 4.9].filter((_, i) => i !== 1).map(f => ({ f }))] };
  for (const [id, [q, hs]] of Object.entries(span)) { const t = hs.map(h => { const [, , truth, , tol] = P[id].ask(h).find(x => x[0] === q); return [truth, tol()]; }); for (let i = 1; i < t.length; i++) assert.ok(Math.abs(t[i][0] - t[i - 1][0]) > t[i][1] + t[i - 1][1], id); }
});
test('wrong working never gives a right number, and always gets a reason', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows), read = w => rows.find(r => Object.keys(w).every(k => r.w[k] === w[k])).read;
  const wrong = {
    pulse: () => [['rest', h.rest], ['rest', 15 * h.rest], ['rest', 2 * h.rest], ['after', h.top], ['after', 4 * read({ when: 1 })], ['back', h.back - 1], ['back', h.back + 1]],
    air: () => [['milky', h.m - 2], ['milky', h.m + 2], ['milky', 12 === h.m ? 0 : 12]],
    breath: () => [['rate', h.c.rest], ['rate', 4 * h.c.rest], ['calm1', h.c.rest * h.d.rest], ['calm1', 2 * h.c.walk * h.d.walk], ['run1', h.c.run * h.d.run], ['run1', 2 * h.c.run * h.d.rest], ['run1', 2 * h.c.walk * h.d.walk]],
    ruler: () => { const m = a.mean; return [['mean', 5 * m], ['mean', read({ how: 'busy', try: 1 })], ['time', m / 490], ['time', Math.sqrt(m / 4.9)], ['time', Math.sqrt(m / 980)], ['time', Math.sqrt(m * 490)]]; },
    eye: () => [['times', 1 / h.f], ['times', read({ eye: 'right', gap: 12 })], ['mm', 17 * h.f], ['mm', h.f], ['mm', 17 / read({ eye: 'right', gap: 12 })]],
    skin: () => K.PLACES.flatMap(p => [[p, E.APART[E.APART.indexOf(h.edge[p]) - 1]], [p, E.APART[E.APART.indexOf(h.edge[p]) + 1]]])
  }[id];
  for (const [q, v] of wrong ? wrong() : []) { const x = judge(id, h, rows, { ...a, [q]: v.toFixed(3) }), m = x.marks.find(m => m.id === q); assert.ok(!m.right, id + ' ' + q + ' ' + v + JSON.stringify(h)); assert.ok(x.slips.length, id + q + v); }
}, 200));
test('the answers are the ones in the books', () => each((id, h) => {
  const a = Object.fromEntries(P[id].ask(h).map(([q, , truth]) => [q, truth])), is = (...l) => l.forEach(([q, v]) => assert.strictEqual(a[q], v, q));
  ({ pulse: () => { is(['why', 'muscles'], ['short', 'falls']); assert.ok(a.after > 1.5 * a.rest); }, air: () => is(['gas', 'co2'], ['fresh', 'little']), breath: () => { is(['change', 'both'], ['calm', 'repay']); assert.ok(a.calm1 >= 4.5 && a.calm1 <= 10 && a.run1 > 4 * a.calm1); }, jar: () => is(['sheet', 'muscle'], ['air', 'lower']), urine: () => is(['acid', 'salts']),
    ruler: () => { is(['busy', 'longer'], ['many', 'chance'], ['brain', 'brain']); assert.ok(a.time > 0.15 && a.time < 0.2); assert.ok(Math.max(...h.list.calm, ...h.list.busy) <= 30 && Math.min(...h.list.busy) > Math.min(...h.list.calm)); }, eye: () => { is(['nerve', 'nerve'], ['both', 'other']); assert.ok(a.mm > 3.4 && a.mm < 4); }, skin: () => { is(['why', 'sensors']); assert.ok(a.finger < a.palm && a.palm < a.arm); },
    knee: () => { is(['leg', 'loose'], ['cord', 'spine'], ['nerve', 'sensory'], ['good', 'stand']); assert.strictEqual(h[a.spot], 'below'); } })[id]();
}));
test('a student who skipped a step hears that a test is missing, not that a reading was wrong', () => {
  const play = (id, h, keep, a) => { const rows = notes(id, h).filter(r => keep(r.w)), ans = Object.assign(Object.fromEntries(P[id].ask(h).map(([q, l, truth]) => [q, truth])), a), x = { id, h, rows, answers: ans }; return [E.mark(x), E.slips(x), rows]; };
  let [m, s] = play('air', { out: 'Q', m: 10 }, w => [2, 4, 12].includes(w.breaths), { milky: 12 }), k = m.find(x => x.id === 'milky'); assert.deepStrictEqual([k.right, k.own, k.gap, k.proved], [false, false, true, false]); assert.ok(!s.some(x => x.startsWith('how.')), s);
  [m] = play('pulse', { rest: 18, top: 35, back: 5 }, w => ![4, 5].includes(w.when), { back: 6 }); k = m.find(x => x.id === 'back'); assert.deepStrictEqual([k.right, k.own, k.gap], [false, false, true]);
  // With a wrong reading in the notes it is the reading that is to blame
  const h = { out: 'Q', m: 10 }, rows = notes('air', h).map(r => (r.w.flask === 'Q' && r.w.breaths === 8 ? E.row('air', h, r.w, 1, 'milky') : r)), x = { id: 'air', h, rows, answers: Object.assign(Object.fromEntries(P.air.ask(h).map(([q, l, truth]) => [q, truth])), { milky: 8 }) };
  k = E.mark(x).find(y => y.id === 'milky'); assert.deepStrictEqual([k.right, k.own, k.gap], [false, true, false]);
});
test('working that follows from the notes is never blamed, whatever is missing or misread', () => each((id, h, rnd) => {
  const all = notes(id, h), rows = rnd() < 0.5 ? all.filter(() => rnd() > 0.25) : all.map(r => (typeof r.read === 'number' && rnd() < 0.15 ? E.row(id, h, r.w, r.n, Number((r.read * (0.7 + 0.6 * rnd()) + 1).toFixed(Number.isInteger(r.truth) ? 0 : 1))) : r)), own = P[id].own(h, rows);
  const a = Object.fromEntries(P[id].ask(h).map(([q, l, truth, d]) => [q, typeof l === 'string' ? String(Number((Number.isFinite(own[q]) ? own[q] : truth).toFixed(d))) : truth])), x = judge(id, h, rows, a), numbers = P[id].slips(h, rows, own).map(([, , k]) => k);
  for (const m of x.marks) if (m.num && !m.right) { assert.ok(m.own || m.gap || m.close, id + m.id + JSON.stringify([own[m.id], m.truth])); if (rows.every(r => r.ok)) assert.ok(!m.own && m.gap === !!m.help, id + m.id); }
  if (x.marks.some(m => m.own || m.gap) && !x.marks.some(m => m.num && !m.right && !m.own && !m.gap)) assert.deepStrictEqual(x.slips.filter(k => numbers.includes(k) || k.startsWith('how.')), [], id);
}, 600));
test('with every test done, nobody hears that a test is missing or that a reading was wrong', () => each((id, h, rnd) => {
  const rows = notes(id, h), a = answers(id, h, rows), off = (rnd() - 0.5) * 4; for (const [q, l, truth, d, tol] of P[id].ask(h)) if (typeof l === 'string') { const m = judge(id, h, rows, { ...a, [q]: String(Number((Number(a[q]) + off * Math.max(tol(truth), 0.1)).toFixed(d + 1))) }).marks.find(k => k.id === q); assert.ok(!m.own && !m.gap, id + q + JSON.stringify([a[q], m.got, truth])); }
}, 400));

test('a wrong reading that is written over a right one counts, and the right one can be written again', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows), i = rows.length - 1, r = rows[i], bad = E.row(id, h, r.w, r.n, typeof r.read === 'number' ? r.read + 1000 : 'nothing');
  assert.deepStrictEqual(E.kept([...rows, bad]), [...rows.slice(0, i), bad]); assert.notStrictEqual(judge(id, h, [...rows, bad], a).grade, 'all', id);
  assert.deepStrictEqual(E.kept([...rows, bad, r]), rows); const v = judge(id, h, [...rows, bad, r], a); assert.strictEqual(v.grade, 'all', id + JSON.stringify(h)); assert.deepStrictEqual(v.slips, []);
}, 20));
