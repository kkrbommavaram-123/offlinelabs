// Four practicals: careful students are praised, careless ones are not and hear why. Run: node --test hardwater-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS;
const seeded = s => () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
const setups = p => p.fields.reduce((all, [f, list]) => all.flatMap(w => list.map(v => ({ ...w, [f]: v }))), [{}]);
const FINE = { foam: 10, titre: 20 };   // marks for each unit: 0.1 cm and 0.05 mL
// Every reading of a student who reads each scale to its smallest mark. off: how far the eye is off
const notes = (id, h, off = () => 0) => setups(P[id]).map(w => { const b = E.run(id, h, w), i = K.inst(b), v = K.reading(b); return E.row(id, h, w, typeof v === 'number' ? Math.round((v + off(i)) * FINE[i]) / FINE[i] : v); });
const answers = (id, h, rows) => { const own = P[id].own(h, rows); return Object.fromEntries(P[id].ask(h).map(([q, a, truth, d]) => [q, typeof a === 'string' ? own[q].toFixed(d) : truth])); };
const judge = (id, h, rows, a) => { const x = { id, h, rows, answers: a }, marks = E.mark(x); return { marks, grade: E.grade(x, marks), slips: E.slips(x) }; };
const each = (f, times = 150) => { for (const id in P) { const rnd = seeded(id.length * 97 + id.charCodeAt(0)); for (let i = 0; i < times; i++) f(id, P[id].make(rnd), rnd); } };
const only = (want, f, times) => each((id, h, rnd) => { if (id === want) f(h, rnd); }, times);

test('a careful student is always right', () => each((id, h) => { const rows = notes(id, h), v = judge(id, h, rows, answers(id, h, rows)); assert.strictEqual(v.grade, 'all', id + JSON.stringify(h) + JSON.stringify(v.marks)); assert.deepStrictEqual(v.slips, []); }, 400));
test('a student whose eye is a little off is still right', () => each((id, h, rnd) => { const rows = notes(id, h, i => ({ foam: 0.07, titre: 0.04 })[i] * (2 * rnd() - 1)), v = judge(id, h, rows, answers(id, h, rows)); assert.strictEqual(v.grade, 'all', id + JSON.stringify(h) + JSON.stringify(v.marks)); }, 400));
test('right answers without readings are not proved', () => each((id, h) => { const v = judge(id, h, [], answers(id, h, notes(id, h))); assert.strictEqual(v.grade, 'some'); for (const m of v.marks) { assert.strictEqual(m.proved, !m.help); assert.strictEqual(m.proved, m.know); } }, 20));
test('the help leads to a full proof', () => each((id, h) => {
  const all = notes(id, h), a = answers(id, h, all), rows = []; let v, n = 0;
  while ((v = judge(id, h, rows, a)).grade === 'some' && n++ < 20) {
    const x = v.marks.find(m => !m.proved).help, add = w => { const r = all.find(q => !rows.includes(q) && Object.keys(w).every(k => q.w[k] === w[k])); assert.ok(r, id + JSON.stringify(x)); rows.push(r); };
    if (x.k === 'help.foam') add({ water: x.u, wash: x.wash }); else if (x.k === 'help.salt') add({ salt: x.salt, test: x.test }); else if (x.k === 'help.x') add({ water: 'X' });
    else if (x.k === 'help.near') add({ water: x.hard }); else if (x.k === 'help.treat') add({ water: x.u, how: x.how }); else assert.fail(x.k);
  }
  assert.strictEqual(v.grade, 'all', id);
}, 25));
test('a wrong note is never praised', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); rows.forEach((r, i) => { const list = K.LOOKS[K.inst(E.run(id, h, r.w))], bad = rows.slice(); bad[i] = E.row(id, h, r.w, list ? list.find(v => v !== r.truth) : r.read + 5); assert.ok(!bad[i].ok); assert.notStrictEqual(judge(id, h, bad, a).grade, 'all'); });
}, 10));
test('a reading that is taken again replaces the bad one', () => only('measure', h => {
  const rows = notes('measure', h), a = answers('measure', h, rows), bad = E.row('measure', h, { water: 'X' }, 19); assert.strictEqual(judge('measure', h, [bad, ...rows], a).grade, 'all'); assert.notStrictEqual(judge('measure', h, [...rows, bad], a).grade, 'all');
}, 10));
test('every known slip is wrong, and is named', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); for (const [q, v, key] of P[id].slips(h, rows, P[id].own(h, rows))) {
    const x = judge(id, h, rows, { ...a, [q]: String(Number(v.toFixed(4))) });
    assert.strictEqual(x.grade, 'not', id + ' ' + q + ' ' + key + ' ' + v + JSON.stringify(h)); assert.ok(x.slips.includes(key), id + ' ' + q + ' ' + key + ' ' + v);
  }
}, 200));
test('every wrong choice is wrong, and gets a reason', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); for (const [q, list, right] of P[id].ask(h)) if (typeof list !== 'string') { assert.ok(list.includes(right)); for (const v of list) if (v !== right) { const x = judge(id, h, rows, { ...a, [q]: v }); assert.strictEqual(x.grade, 'not'); assert.ok(x.slips.length && x.slips.every(Boolean), id + q + v); } }
}, 10));
test('every wrong number gets a reason, or is said to follow from the notes', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); for (const [q, unit, right] of P[id].ask(h)) if (typeof unit === 'string') for (const f of [0.3, 1.7, 4]) { const x = judge(id, h, rows, { ...a, [q]: String(right * f) }); assert.ok(x.grade === 'not' && x.slips.length, id + q + f + ' ' + right); }
}, 10));
test('clean: three waters that can be told apart by eye', () => only('clean', h => { const f = ['P', 'Q', 'R'].map(u => K.reading(E.run('clean', h, { water: u, wash: 'soap' }))).sort((a, b) => a - b); assert.ok(f[1] - f[0] > 1 && f[2] - f[1] > 1); }));
test('measure: water X is never close to a limit between two names', () => { for (const x of E.XS) { assert.ok([60, 120, 180].every(l => Math.abs(x - l) > 10), x); assert.ok(!E.KNOWN.includes(x)); assert.strictEqual(K.level(x - 10), K.level(x + 10)); } });
test('measure: plain proportion forgets the soap for distilled water, and is named even when it comes close', () => {
  for (const x of E.XS) for (const blank of [1, 1.4, 1.8]) for (const k of [0.036, 0.046]) {
    const h = { x, blank, k }, rows = notes('measure', h), read = w => rows.find(r => r.w.water === w).read, v = 300 * read('X') / read(300), far = Math.abs(v - x) > 7.5, r = judge('measure', h, rows, { ...answers('measure', h, rows), x: v.toFixed(0) });
    if (Math.abs(v - P.measure.own(h, rows).x) > 3) assert.ok(r.slips.includes('slip.nought'), JSON.stringify(h)); if (far) assert.ok(!r.marks[0].right); if (x < 170) assert.ok(!r.marks[0].right, JSON.stringify(h));
  }
});
test('ions: either calcium salt shows what washing soda does', () => only('ions', h => {
  for (const salt of ['calciumChloride', 'calciumNitrate', 'sodiumChloride', 'magnesiumSulfate']) { const v = judge('ions', h, notes('ions', h).filter(r => r.w.salt === salt), {}); assert.strictEqual(v.marks.find(m => m.id === 'soda').proved, salt.startsWith('calcium'), salt); }
}, 4));
test('soften: boiling tells the three kinds of water apart', () => only('soften', h => {
  const v = (u, how) => K.reading(E.run('soften', h, { water: u, how })); for (const u of ['A', 'B', 'C']) { const drop = v(u, 'none') - v(u, 'boil'), rest = v(u, 'boil') - E.BLANK; assert.strictEqual(h[u], drop < 0.1 ? 'perm' : rest < 1 ? 'temp' : 'both'); if (h[u] === 'both') assert.ok(drop > 3 && rest > 3); assert.ok(Math.abs(v(u, 'filter') - v(u, 'none')) < 1e-9 && v(u, 'soda') < 3.1); }
}));
test('measure: an answer worked out rightly from a wrong hardness is not called a second mistake', () => only('measure', h => {
  const rows = notes('measure', h), a = answers('measure', h, rows), x = h.x + 60, v = judge('measure', h, rows, { ...a, x: String(x), mol: (x / 100).toFixed(2), name: K.level(x) });
  assert.strictEqual(v.grade, 'not'); assert.ok(!v.slips.includes('slip.convert') && !v.slips.includes('slip.name') && v.slips.length === 1, v.slips.join());
}, 40));
