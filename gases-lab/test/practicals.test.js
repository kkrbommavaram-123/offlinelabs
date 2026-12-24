// Three practicals: careful students are praised, careless ones are not and hear why. Run: node --test gases-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS;
const seeded = s => () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
const setups = p => p.fields.reduce((all, [f, list]) => all.flatMap(w => list.map(v => ({ ...w, [f]: v }))), [{}]);
const FINE = { mass: 1000, syringe: 1, cylinder: 1, powder: 100 };   // marks for each unit: 0.001 g, 1 mL, half of a small line (1 mL) and 0.01 g
// Every reading of a student who reads each scale to its smallest mark. off: how far the eye is off
const notes = (id, h, off = () => 0) => setups(P[id]).map(w => { const b = E.run(id, h, w), i = K.inst(b), v = K.reading(b); return E.row(id, h, w, typeof v === 'number' ? Math.round((v + off(i)) * FINE[i]) / FINE[i] : v); });
const answers = (id, h, rows) => { const own = P[id].own(h, rows); return Object.fromEntries(P[id].ask(h).map(([q, a, truth, d]) => [q, typeof a === 'string' ? [].concat(own[q])[0].toFixed(d) : truth])); };
const judge = (id, h, rows, a) => { const x = { id, h, rows, answers: a }, marks = E.mark(x); return { marks, grade: E.grade(x, marks), slips: E.slips(x) }; };
const each = (f, times = 150) => { for (const id in P) { const rnd = seeded(id.length * 97 + id.charCodeAt(0)); for (let i = 0; i < times; i++) f(id, P[id].make(rnd), rnd); } };
const only = (want, f, times) => each((id, h, rnd) => { if (id === want) f(h, rnd); }, times);

test('a careful student is always right', () => each((id, h) => { const rows = notes(id, h), v = judge(id, h, rows, answers(id, h, rows)); assert.strictEqual(v.grade, 'all', id + JSON.stringify(h) + JSON.stringify(v.marks)); assert.deepStrictEqual(v.slips, []); }, 400));
test('a student whose eye is a little off is still right', () => each((id, h, rnd) => { const rows = notes(id, h, i => ({ mass: 0, syringe: 1, cylinder: 2, powder: 0 })[i] * (2 * rnd() - 1)), v = judge(id, h, rows, answers(id, h, rows)); assert.strictEqual(v.grade, 'all', id + JSON.stringify(h) + JSON.stringify(v.marks)); }, 400));
test('right answers without readings are not proved', () => each((id, h) => { const v = judge(id, h, [], answers(id, h, notes(id, h))); assert.strictEqual(v.grade, 'some'); for (const m of v.marks) { assert.strictEqual(m.proved, !m.help); assert.strictEqual(m.proved, m.know); } }, 20));
test('the help leads to a full proof', () => each((id, h) => {
  const all = notes(id, h), a = answers(id, h, all), rows = []; let v, n = 0;
  while ((v = judge(id, h, rows, a)).grade === 'some' && n++ < 20) {
    const { k, ...w } = v.marks.find(m => !m.proved).help, r = all.find(q => !rows.includes(q) && Object.keys(w).every(f => q.w[f] === w[f])); assert.strictEqual(k, 'help.test'); assert.ok(r, id + JSON.stringify(w)); rows.push(r);
  }
  assert.strictEqual(v.grade, 'all', id);
}, 25));
test('a wrong note is never praised', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); rows.forEach((r, i) => { const list = K.LOOKS[K.inst(E.run(id, h, r.w))], bad = rows.slice(); bad[i] = E.row(id, h, r.w, list ? list.find(v => v !== r.truth) : r.read + 7 * K.NEAR[K.inst(E.run(id, h, r.w))]); assert.ok(!bad[i].ok); assert.notStrictEqual(judge(id, h, bad, a).grade, 'all'); });
}, 10));
test('a reading that is taken again replaces the bad one', () => only('oxygen', h => {
  const rows = notes('oxygen', h), a = answers('oxygen', h, rows), bad = E.row('oxygen', h, { ml: 20, powder: 0.5, check: 'volume' }, 10); assert.strictEqual(judge('oxygen', h, [bad, ...rows], a).grade, 'all'); assert.notStrictEqual(judge('oxygen', h, [...rows, bad], a).grade, 'all');
}, 10));
test('every known slip is wrong, and is named', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); for (const [q, v, key] of P[id].slips(h, rows, P[id].own(h, rows))) {
    const x = judge(id, h, rows, { ...a, [q]: String(Number(v.toFixed(4))) });
    assert.strictEqual(x.grade, 'not', id + ' ' + q + ' ' + key + ' ' + v + JSON.stringify(h)); assert.ok(x.slips.includes(key), id + ' ' + q + ' ' + key + ' ' + v);
  }
}, 200));
test('every wrong choice is wrong, and gets a reason', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); for (const [q, list, right, all = [right]] of P[id].ask(h)) if (typeof list !== 'string') { assert.ok(list.includes(right)); for (const v of list) if (!all.includes(v)) { const x = judge(id, h, rows, { ...a, [q]: v }); assert.strictEqual(x.grade, 'not'); assert.ok(x.slips.length && x.slips.every(Boolean), id + q + v); } }
}, 10));
test('every wrong number gets a reason, or is said to follow from the notes', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); for (const [q, unit, right] of P[id].ask(h)) if (typeof unit === 'string') for (const f of [0.3, 1.7, 4]) { const x = judge(id, h, rows, { ...a, [q]: String(right * f) }); assert.ok(x.grade === 'not' && x.slips.length, id + q + f + ' ' + right); }
}, 10));
test('every way that fills the jar counts, and no other', () => each((id, h) => {
  if (id !== 'jar') return; const rows = notes(id, h), a = answers(id, h, rows); for (const u of ['P', 'Q', 'R']) for (const w of K.WAYS) { const m = judge(id, h, rows, { ...a, ['way' + u]: w }).marks.find(m => m.id === 'way' + u); assert.strictEqual(m.right, K.filled(h[u], w) === 'all'); if (m.right) assert.ok(m.proved && m.truth === w); }
}, 60));
test('jar: the three gases differ, one is lighter and one heavier than air', () => only('jar', h => { const m = ['P', 'Q', 'R'].map(u => K.GASES[h[u]].m); assert.strictEqual(new Set(m).size, 3); assert.ok(Math.min(...m) < K.AIR && Math.max(...m) > K.AIR); }));
test('jar: any three gases that a teacher sets can be told apart', () => { for (const P of K.SHELF) for (const Q of K.SHELF) for (const R of K.SHELF) if (new Set([P, Q, R]).size === 3) { const h = { P, Q, R }, rows = notes('jar', h); assert.strictEqual(judge('jar', h, rows, answers('jar', h, rows)).grade, 'all', P + Q + R); } });
test('dry: litmus with chlorine does not tell calcium chloride from glass beads, but ammonia does', () => {
  const h = { A: 'chloride', B: 'beads', C: 'lime' }, a = answers('dry', h, []), rows = [E.row('dry', h, { mix: 'manganese', dryer: 'A', check: 'litmus' }, 'white')], of = q => judge('dry', h, rows, a).marks.find(m => m.id === q).proved;
  assert.ok(!of('A')); rows.push(E.row('dry', h, { mix: 'ammonium', dryer: 'A', check: 'litmus' }, 'same')); assert.ok(of('A'));
});
test('oxygen: every strength comes out right, from two readings only', () => { for (let i = 0; i <= 25; i++) for (const e of [-1, 0, 1]) { const h = { c: Number((0.3 + 0.02 * i).toFixed(2)) }, w = [10, 20].map(ml => ({ ml, powder: 0.5, check: 'volume' })), rows = w.map(x => E.row('oxygen', h, x, Math.round(K.reading(E.run('oxygen', h, x))) + e)), a = { ...answers('oxygen', h, notes('oxygen', h)), per: E.slope(rows).toFixed(1), conc: (E.slope(rows) / 12).toFixed(2) }, m = judge('oxygen', h, rows, a).marks; assert.ok(m[0].right && m[1].right && m[0].proved && m[1].proved, h.c + ' ' + e); } });
test('oxygen: right working from an earlier mistake is said to follow, and gets no second reason', () => { const h = { c: 0.5 }, rows = notes('oxygen', h), x = judge('oxygen', h, rows, { ...answers('oxygen', h, rows), per: '9', conc: '0.75' }); assert.ok(x.marks[1].own === 'first' && !x.marks[1].right); assert.deepStrictEqual(x.slips, ['slip.per']); });
test('oxygen: only a student with a wrong reading is sent back to the readings', () => {
  const h = { c: 0.72 }, rows = notes('oxygen', h), a = answers('oxygen', h, rows), own = (rows, a) => judge('oxygen', h, rows, a).marks[1].own;
  assert.strictEqual(own(rows, { ...a, per: '43.2', conc: '3.6' }), 'first');   // every reading is right, and the first answer is the whole volume
  const off = rows.map(r => (r.w.check === 'volume' ? E.row('oxygen', h, r.w, r.read * 1.5) : r)), b = answers('oxygen', h, off); assert.strictEqual(own(off, b), 'notes');
});
test('jar: taking the mass of air away is named also for oxygen, where it comes close to another mistake', () => {
  const h = { P: 'oxygen', Q: 'ammonia', R: 'hydrogen' }, rows = notes('jar', h), a = answers('jar', h, rows);
  for (const molar of ['2.88', '2.9', '3']) assert.deepStrictEqual(judge('jar', h, rows, { ...a, molar }).slips, ['slip.air'], molar);
  assert.deepStrictEqual(judge('jar', h, rows, { ...a, molar: '3.2' }).slips, ['slip.litre']);
});
test('jar: shaking alone does not tell oxygen from hydrogen, because the syringe cannot show the difference', () => {
  const h = { P: 'oxygen', Q: 'ammonia', R: 'hydrogen' }, note = (check, read) => E.row('jar', h, { gas: 'P', check }, read), proved = rows => E.mark({ id: 'jar', h, rows, answers: { P: 'oxygen' } })[0].proved;
  assert.strictEqual(note('shake', 100).ok, true); assert.strictEqual(proved([note('shake', 100)]), false); assert.strictEqual(proved([note('shake', 100), note('mass', 0.133)]), true);
});
test('oxygen: an answer that follows from readings that were all accepted is right', () => {
  const h = { c: 0.4 }, v = (ml, read) => E.row('oxygen', h, { ml, powder: 0.5, check: 'volume' }, read), marks = (rows, a) => E.mark({ id: 'oxygen', h, rows, answers: a }).slice(0, 2).map(m => m.right);
  const off = [v(5, 26), v(10, 50)]; assert.ok(off.every(r => r.ok)); assert.deepStrictEqual(marks(off, { per: '5.1', conc: '0.42' }), [true, true]);
  assert.deepStrictEqual(marks(off, { per: '5.6', conc: '0.47' }), [false, false]);          // follows from nothing in the notes
  assert.deepStrictEqual(marks([v(5, 30), v(10, 50)], { per: '5.3', conc: '0.44' }), [false, false]);   // one reading was wrong
});
