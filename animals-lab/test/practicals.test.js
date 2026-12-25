// Nine practicals: careful students are praised, careless ones are not and hear why. Run: node --test animals-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS, isU = q => /^[P-U]$/.test(q);
const seeded = s => () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
const setups = p => p.fields.reduce((all, [f, list]) => all.flatMap(w => list.map(v => ({ ...w, [f]: v }))), [{}]);
// A reading of a careful student. off(): from -0.5 to 0.5, how far the eye is off, as far as the lab still accepts it. Teeth and fingers are counted.
const note = (id, h, w, off = () => 0) => { const b = P[id].bench(h, w, 1), inst = K.inst(b), v = K.reading(b), read = typeof v === 'number' ? Math.max(0, Number((v + 2 * off() * K.NEAR[inst]).toFixed(inst === 'angle' ? 0 : 1))) : v; return E.row(id, h, w, 1, K.near(inst, read, v) ? read : v); };
const notes = (id, h, off) => setups(P[id]).map(w => note(id, h, w, off));
const answers = (id, h, rows) => { const own = P[id].own(h, rows); return Object.fromEntries(P[id].ask(h).map(([q, a, truth, d]) => [q, typeof a === 'string' ? String(Number(own[q].toFixed(d))) : truth])); };
const judge = (id, h, rows, a) => { const x = { id, h, rows, answers: a }, marks = E.mark(x); return { marks, grade: E.grade(x, marks), slips: E.slips(x), of: q => marks.find(m => m.id === q) }; };
const each = (f, times = 150) => { for (const id in P) { const rnd = seeded(id.length * 97 + id.charCodeAt(0)); for (let i = 0; i < times; i++) f(id, P[id].make(rnd), rnd); } };
const proves = (id, h, q, rows) => judge(id, h, rows.map(([u, look]) => note(id, h, { u, look })), answers(id, h, notes(id, h))).of(q).proved;

test('a careful student is always right', () => each((id, h, rnd) => { const rows = notes(id, h, () => rnd() - 0.5), v = judge(id, h, rows, answers(id, h, rows)); assert.strictEqual(v.grade, 'all', id + JSON.stringify(h) + JSON.stringify(v.marks)); assert.deepStrictEqual(v.slips, []); }));
test('the hidden specimens are never two alike', () => each((id, h) => {
  const l = P[id].letters.map(u => h[u]); assert.strictEqual(new Set(l.map(P[id].name)).size, l.length, id + l); P[id].letters.forEach(u => assert.ok(E.could(id, u).includes(h[u])));
  if (id === 'limbs') assert.ok(l.includes('butterfly') && l.includes('dolphin') && (l.includes('bat') || l.includes('bird')));
  if (id === 'bones') assert.ok(l.includes('femur') && h.femur >= 40 && h.femur <= 49);
}, 400));
test('every specimen can turn up', () => { for (const id in P) { const seen = new Set(), rnd = seeded(7); for (let i = 0; i < 800; i++) { const h = P[id].make(rnd); P[id].letters.forEach(u => seen.add(h[u])); } assert.deepStrictEqual([...seen].sort(), (E.SETS[id] || Object.values(K.HOME).flat()).slice().sort(), id); } });
test('right answers without readings are not proved', () => each((id, h) => { const v = judge(id, h, [], answers(id, h, notes(id, h))); assert.strictEqual(v.grade, 'some'); for (const m of v.marks) { assert.strictEqual(m.proved, !m.help); assert.strictEqual(m.proved, !!m.know); } }, 20));
test('the help leads to a full proof, one look at a time, and never names a look that is done', () => each((id, h) => {
  const a = answers(id, h, notes(id, h)); let rows = [], v = judge(id, h, rows, a), n = 0;
  while (v.grade !== 'all') { const m = v.marks.find(x => x.help).help, w = { u: m.u, look: m.w.slice(5) }; assert.ok(!rows.some(r => E.same(r.w, w)), id + JSON.stringify(w)); rows = [...rows, note(id, h, w)]; v = judge(id, h, rows, a); assert.ok(++n < 40); }
}, 40));
test('a wrong note is never praised', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); rows.forEach((r, i) => { const bad = rows.slice(); bad[i] = E.row(id, h, r.w, r.n, typeof r.read === 'number' ? r.read + 5 : 'something else'); assert.notStrictEqual(judge(id, h, bad, a).grade, 'all'); });
}, 10));
test('every known slip is wrong, and is named', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); for (const [q, v, key] of P[id].slips ? P[id].slips(h, P[id].own(h, rows)) : []) { const x = judge(id, h, rows, { ...a, [q]: String(Number(v.toFixed(2))) }); assert.strictEqual(x.grade, 'not', id + q + key); assert.ok(x.slips.includes(key), [id, q, key, v, x.slips].join(' ')); }
}, 60));
test('every wrong choice is wrong, and gets a reason', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); for (const [q, list, right] of P[id].ask(h)) if (typeof list !== 'string') { assert.ok(list.includes(right)); for (const v of list) if (v !== right) { const x = judge(id, h, rows, { ...a, [q]: v }); assert.strictEqual(x.grade, 'not'); assert.ok(x.slips.includes(isU(q) ? `why.${id}.${right}` : `slip.${id}.${q}`), id + q + v); } }
}, 10));
test('one look is enough when it fits one name only, and not when it fits two', () => {
  const g = { P: 'earthworm', Q: 'bee', R: 'fluke', S: 'hydra', T: 'snail' }, c = { P: 'bat', Q: 'shark', R: 'rohu', S: 'frog', T: 'pigeon' }, ok = (id, h, u, ...looks) => proves(id, h, u, looks.map(l => [u, l]));
  assert.ok(ok('groups', g, 'P', 'rings') && ok('groups', g, 'Q', 'skin') && ok('groups', g, 'R', 'move', 'rings') && ok('groups', g, 'S', 'move')); assert.ok(!ok('groups', g, 'R', 'move') && !ok('groups', g, 'S', 'build') && !ok('groups', g, 'T', 'build'));
  assert.ok(ok('classes', c, 'P', 'young') && ok('classes', c, 'Q', 'air')); assert.ok(!ok('classes', c, 'P', 'pump') && !ok('classes', c, 'Q', 'pump') && !ok('classes', c, 'Q', 'limbs'));
});
test('the height needs the length of the femur, and the comparisons need both limbs', () => {
  const b = { P: 'rib', Q: 'femur', R: 'hip', S: 'shin', T: 'humerus', femur: 45 }, l = { P: 'butterfly', Q: 'dolphin', R: 'bird', S: 'cat' };
  assert.ok(!proves('bones', b, 'height', [['P', 'length'], ['Q', 'shape']])); assert.ok(proves('bones', b, 'height', [['Q', 'length']])); assert.strictEqual(answers('bones', b, notes('bones', b)).height, '168');
  assert.ok(!proves('limbs', l, 'wings', [['P', 'upper']]) && !proves('limbs', l, 'wings', [['P', 'job'], ['R', 'job']]) && proves('limbs', l, 'wings', [['P', 'upper'], ['R', 'upper']]) && proves('limbs', l, 'flipper', [['Q', 'upper'], ['R', 'upper']]));
});
test('height: an honest reading passes, a bone 1 cm too long does not', () => each((id, h) => {
  if (id !== 'bones') return; const rows = notes(id, h), a = answers(id, h, rows), ok = v => judge(id, h, rows, { ...a, height: String(v) }).of('height').right;
  assert.ok(ok(((h.femur + 0.5) * 3.74).toFixed(1)) && ok(Math.round((h.femur - 0.5) * 3.74)) && !ok(((h.femur + 1) * 3.74).toFixed(1)));
}));
test('a wrong reading in the notes is to blame for the number, not the working', () => {
  const h = { P: 'dog', Q: 'cat', R: 'rat' }, all = notes('teeth', h), rows = all.map(r => (r.w.u === 'P' && r.w.look === 'upjaw' ? E.row('teeth', h, r.w, 1, 3132) : r)), a = answers('teeth', h, rows), v = judge('teeth', h, rows, a), m = v.of('nP');
  assert.deepStrictEqual([a.nP, m.right, m.own, m.gap], ['40', false, true, false]); assert.ok(!v.slips.some(s => s.startsWith('how.')));
  const half = judge('teeth', h, all, { ...answers('teeth', h, all), nP: '21' }); assert.ok(half.slips.includes('slip.half')); assert.strictEqual(half.grade, 'not');
});
test('wrong working never gives a right number, and always gets a reason', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows), wrong = {
    bones: () => [h.femur, h.femur / 3.74, h.femur + 3.74, K.half(h.femur * K.PART.shin) * 3.74, h.femur * 4].map(v => ['height', v]),
    teeth: () => ['P', 'Q', 'R'].flatMap(u => [K.total(h[u]) / 2, K.total(h[u]) + 2, K.total(h[u]) - 1].map(v => ['n' + u, v])), heart: () => [['ratio', h.right / h.left], ['ratio', h.left - h.right], ['ratio', h.left / 2]]
  }[id];
  for (const [q, v] of wrong ? wrong() : []) { const x = judge(id, h, rows, { ...a, [q]: v.toFixed(3) }); assert.ok(!x.of(q).right, id + q + v + JSON.stringify(h)); assert.ok(x.slips.length, id + q + v); }
}, 200));
test('the answers are the ones in the books', () => each((id, h) => {
  const a = Object.fromEntries(P[id].ask(h).map(([q, , truth]) => [q, truth])), book = {
    groups: { backbone: 'nospine', legs: 'six' }, classes: { warm: 'birdmam', batwhy: 'furmilk' }, bones: { trunk: 'rib', fits: 'humerus' }, spine: { giraffe: 'seven', no: 'atlasaxis', cord: 'spinalcord' }, joints: { shoulder: 'ball', gristle: 'smooth' },
    limbs: { wings: 'ana', flipper: 'homo', kin: 'ancestor' }, teeth: { canine: 'grip', gap: 'hold' }, heart: { thick: 'farther', oxygen: 'left', valves: 'oneway' }, organs: { long: 'surface', stones: 'noteeth' }
  }[id]; for (const q in book) assert.strictEqual(a[q], book[q], q);
  if (id === 'bones') assert.ok(a.height > 145 && a.height < 190); if (id === 'heart') assert.ok(a.ratio >= 2.4 && a.ratio <= 4.7);
}));
test('a wrong reading that is written over a right one counts, and the right one can be written again', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows), i = rows.length - 1, r = rows[i], bad = E.row(id, h, r.w, r.n, typeof r.read === 'number' ? r.read + 1000 : 'nothing');
  assert.deepStrictEqual(E.kept([...rows, bad]), [...rows.slice(0, i), bad]); assert.notStrictEqual(judge(id, h, [...rows, bad], a).grade, 'all', id); const v = judge(id, h, [...rows, bad, r], a); assert.strictEqual(v.grade, 'all', id); assert.deepStrictEqual(v.slips, []);
}, 20));
