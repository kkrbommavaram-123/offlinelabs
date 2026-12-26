// Five practicals: careful students are praised, careless ones are not and hear why. Run: node --test leaves-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS, isU = q => /^[P-T]$/.test(q);
const seeded = s => () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
const setups = p => p.fields.reduce((all, [f, list]) => all.flatMap(w => list.map(v => ({ ...w, [f]: v }))), [{}]);
// A reading of a careful student. off(): from -0.5 to 0.5, how far the eye is off, as far as the lab still accepts it.
const note = (id, h, w, off = () => 0) => { const b = P[id].bench(h, w, 1), v = K.reading(b), read = typeof v === 'number' ? v + Math.round(2 * off() * K.off(K.inst(b), v)) : v; return E.row(id, h, w, 1, read); };
const notes = (id, h, off) => setups(P[id]).map(w => note(id, h, w, off));
const answers = (id, h, rows) => { const own = P[id].own(h, rows); return Object.fromEntries(P[id].ask(h).map(([q, a, truth, d]) => [q, typeof a === 'string' ? String(Number(own[q].toFixed(d))) : truth])); };
const judge = (id, h, rows, a) => { const x = { id, h, rows, answers: a }, marks = E.mark(x); return { marks, grade: E.grade(x, marks), slips: E.slips(x), of: q => marks.find(m => m.id === q) }; };
const each = (f, times = 150) => { for (const id in P) { const rnd = seeded(id.length * 97 + id.charCodeAt(0)); for (let i = 0; i < times; i++) f(id, P[id].make(rnd), rnd); } };
const proves = (id, h, q, rows) => judge(id, h, rows.map(([u, look]) => note(id, h, { u, look })), answers(id, h, notes(id, h))).of(q).proved;

test('a careful student is always right', () => each((id, h, rnd) => { const rows = notes(id, h, () => rnd() - 0.5), v = judge(id, h, rows, answers(id, h, rows)); assert.strictEqual(v.grade, 'all', id + JSON.stringify(h) + JSON.stringify(v.marks)); assert.deepStrictEqual(v.slips, []); }));
test('the hidden specimens fit the question', () => each((id, h) => {
  const l = P[id].letters.map(u => h[u]), names = l.map(P[id].name); l.forEach(of => assert.ok(E.could(id).includes(of))); assert.strictEqual(new Set(l).size, l.length, id + l); if (id !== 'air') assert.strictEqual(new Set(names).size, l.length, id + l);
  if (id === 'pores') assert.ok(l.includes('lily'));
}, 400));
test('every specimen can turn up', () => { for (const id in P) { const seen = new Set(), rnd = seeded(7); for (let i = 0; i < 800; i++) { const h = P[id].make(rnd); P[id].letters.forEach(u => seen.add(h[u])); } assert.deepStrictEqual([...seen].sort(), E.SETS[id].slice().sort(), id); } });
test('right answers without readings are not proved', () => each((id, h) => { const v = judge(id, h, [], answers(id, h, notes(id, h))); assert.strictEqual(v.grade, 'some'); for (const m of v.marks) { assert.strictEqual(m.proved, !m.help); assert.strictEqual(m.proved, !!m.know); } }, 20));
test('the help leads to a full proof, one look at a time, and never names a look that is done', () => each((id, h) => {
  const a = answers(id, h, notes(id, h)); let rows = [], v = judge(id, h, rows, a), n = 0;
  while (v.grade !== 'all') { const m = v.marks.find(x => x.help).help, w = { u: m.u, look: m.w.slice(5) }; assert.ok(!rows.some(r => E.same(r.w, w)), id + JSON.stringify(w)); rows = [...rows, note(id, h, w)]; v = judge(id, h, rows, a); assert.ok(++n < 40); }
}, 40));
test('a wrong note is never praised', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); rows.forEach((r, i) => { const bad = rows.slice(); bad[i] = E.row(id, h, r.w, r.n, typeof r.read === 'number' ? r.read + 5 : 'something else'); assert.notStrictEqual(judge(id, h, bad, a).grade, 'all'); });
}, 10));
test('every known slip is wrong, and is named', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows), all = P[id].slips ? P[id].slips(h, P[id].own(h, rows)) : []; for (const [i, [q, v, key]] of all.entries()) { if (all.slice(0, i).some(s => s[0] === q && Math.abs(s[1] - v) <= s[3])) continue;   // two mistakes can give the same number: then the first one is named
    if (key === 'slip.digits' && judge(id, h, rows, { ...a, [q]: v }).of(q).right) continue;   // rough rates can give the right number by luck
    const x = judge(id, h, rows, { ...a, [q]: String(Number(v.toPrecision(5))) }); assert.strictEqual(x.grade, 'not', id + q + key); assert.ok(x.slips.includes(key), [id, q, key, v, x.slips].join(' ')); }
}, 60));
test('every wrong choice is wrong, and gets a reason', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); for (const [q, list, right] of P[id].ask(h)) if (typeof list !== 'string') { assert.ok(list.includes(right)); for (const v of list) if (v !== right) { const x = judge(id, h, rows, { ...a, [q]: v }); assert.strictEqual(x.grade, 'not'); assert.ok(x.slips.includes(isU(q) ? `why.${id}.${right}` : `slip.${id}.${q}`), id + q + v); } }
}, 10));
test('one look is enough when it fits one name only, and not when it fits two', () => {
  const h = {
    place: { P: 'hyacinth', Q: 'lily', R: 'hydrilla', S: 'orchid', T: 'bean' }, cut: { P: 'oleander', Q: 'marram', R: 'lily', S: 'hydrilla', T: 'bean' }, pores: { P: 'lily', Q: 'bean', R: 'oleander', S: 'hydrilla', up: 15, low: 14, pit: 7 },
    air: { P: 'lily', Q: 'hyacinth', R: 'cactus', S: 'bean', v1: 60, v2: 48, v3: 5, v4: 11 }, loss: { P: 'bean', Q: 'lily', R: 'oleander', s1: 95, s2: 360, s3: 260, r1: 2.9, r2: 1.25, r3: 0.16 }
  }, ok = (id, u, ...looks) => proves(id, h[id], u, looks.map(l => [u, l]));
  assert.ok(ok('place', 'P', 'leaf') && ok('place', 'P', 'root') && !ok('place', 'Q', 'root') && !ok('place', 'R', 'root') && ok('place', 'Q', 'stem') && ok('place', 'Q', 'leaf') && !ok('place', 'S', 'stem') && ok('place', 'S', 'root'));
  assert.ok(!ok('cut', 'P', 'skin') && ok('cut', 'P', 'where') && ok('cut', 'Q', 'inside') && !ok('cut', 'R', 'skin') && ok('cut', 'S', 'skin') && ok('cut', 'T', 'inside'));
  assert.ok(ok('pores', 'P', 'top') && !ok('pores', 'Q', 'top') && ok('pores', 'Q', 'under') && !ok('pores', 'R', 'top') && ok('pores', 'R', 'close') && !ok('pores', 'S', 'top') && ok('pores', 'S', 'top', 'under') && !ok('pores', 'P', 'under'));
  assert.ok(ok('air', 'P', 'swim') && ok('air', 'P', 'm0') && !ok('air', 'P', 'm1'));
  const trio = u => ['area', 'start', 'end'].map(l => [u, l]); assert.ok(!proves('loss', h.loss, 'P', trio('P')) && proves('loss', h.loss, 'P', [...trio('P'), ...trio('Q'), ...trio('R')]));   // a rate says something only beside the others
  // the numbers need the right readings
  assert.ok(proves('pores', h.pores, 'dense', [['P', 'top']]) && !proves('pores', h.pores, 'dense', [['Q', 'under']])); assert.ok(proves('air', h.air, 'share', 'PQRS'.split('').flatMap(u => [[u, 'm0'], [u, 'm1']])) && !proves('air', h.air, 'share', [['Q', 'm0'], ['Q', 'm1']]) && !proves('air', h.air, 'mostair', [['P', 'm0'], ['P', 'm1'], ['Q', 'm0'], ['Q', 'm1']]));
  assert.ok(proves('loss', h.loss, 'rate', trio('P')) && !proves('loss', h.loss, 'rate', trio('P').slice(1)) && proves('loss', h.loss, 'times', [...trio('Q'), ...trio('R')]) && !proves('loss', h.loss, 'times', [...trio('P'), ...trio('Q')]));
  const num = id => answers(id, h[id], notes(id, h[id])); assert.deepStrictEqual([num('pores').dense, num('air').share, num('air').mostair, num('loss').rate, num('loss').times], ['300', '60', 'Q', '1.25', '18']);
});
test('a wrong reading in the notes is to blame for the number, not the working', () => {
  const h = { P: 'lily', Q: 'hyacinth', R: 'cactus', S: 'bean', v1: 60, v2: 48, v3: 5, v4: 11 }, rows = notes('air', h).map(r => (r.w.u === 'Q' && r.w.look === 'm0' ? E.row('air', h, r.w, 1, 10.2) : r)), a = answers('air', h, rows), v = judge('air', h, rows, a), m = v.of('share');
  assert.deepStrictEqual([a.share, m.right, m.own, m.gap], ['50', false, true, false]); assert.ok(!v.slips.some(s => s.startsWith('how.')));
});
test('wrong working never gives a right number, and always gets a reason', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows), at = (u, look) => rows.find(r => r.w.u === u && r.w.look === look).read, wrong = {
    pores: () => [h.up, h.up * 0.05, h.up / 0.5, h.up * 5, h.up * 200].map(v => ['dense', v]), air: () => { const u = E.letterOf(h, 'hyacinth'), m0 = at(u, 'm0'), m1 = at(u, 'm1'); return [m1 - m0, 100 * (m1 - m0) / m0, 100 * m0 / 20, 100 * m0 / m1, m0, h.v2, h.v3, h.v4].map(v => ['share', v]); },
    loss: () => { const s = at('P', 'area'), g = at('P', 'start') - at('P', 'end'); return [...[g, g / 5, 1000 * g, 200 * g, 1000 * g / s, g / s / 5, 1000 * g / 5 / at('P', 'start')].filter(v => Math.abs(v - 200 * g / s) > 0.02 * 200 * g / s).map(v => ['rate', v]), ['times', 1 / Number(a.times)], ['times', K.rate(P.loss.bench(h, { u: E.letterOf(h, 'bean'), look: 'end' })) / K.rate(P.loss.bench(h, { u: E.letterOf(h, 'oleander'), look: 'end' }))]]; }
  }[id];
  for (const [q, v] of wrong ? wrong() : []) { const x = judge(id, h, rows, { ...a, [q]: v.toFixed(5) }); assert.ok(!x.of(q).right, [id, q, v, JSON.stringify(h)].join(' ')); assert.ok(x.slips.length, id + q + v); }
}, 200));
test('the answers are the ones in the books', () => each((id, h) => {
  const a = Object.fromEntries(P[id].ask(h).map(([q, , truth]) => [q, truth])), book = {
    place: { breath: 'airin', food: 'greenstem' }, cut: { pit: 'moistair', nopores: 'allover' }, pores: { ontop: 'meetsair', below: 'cooler', dense: 20 * h.up }, air: { good: 'lightair', mostair: E.letterOf(h, 'hyacinth') }, loss: { night: 'atnight', slower: 'closing' }
  }[id]; for (const q in book) assert.strictEqual(Math.round(a[q]) || a[q], book[q], q);
  if (id === 'air') assert.ok(Math.abs(a.share - h.v1) < 1e-9);
}));
test('a student who rounds each rate to two decimals still gets the comparison right', () => { const rnd = seeded(5); for (let i = 0; i < 2000; i++) { const h = P.loss.make(rnd), r = of => Number(K.rate(P.loss.bench(h, { u: E.letterOf(h, of), look: 'end' }, 1)).toFixed(2)), m = judge('loss', h, [], { times: String(Math.round(r('lily') / r('oleander'))) }).of('times'); assert.ok(m.right, JSON.stringify(h)); } });
test('a wrong reading that is written over a right one counts, and the right one can be written again', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows), i = rows.length - 1, r = rows[i], bad = E.row(id, h, r.w, r.n, typeof r.read === 'number' ? r.read + 1000 : 'no such thing');
  assert.deepStrictEqual(E.kept([...rows, bad]), [...rows.slice(0, i), bad]); assert.notStrictEqual(judge(id, h, [...rows, bad], a).grade, 'all', id); const v = judge(id, h, [...rows, bad, r], a); assert.strictEqual(v.grade, 'all', id); assert.deepStrictEqual(v.slips, []);
}, 20));
test('the mistake with the hours is named for every bunch, also in an answer with two decimals', () => each((id, h) => { if (id !== 'loss') return; const rows = notes(id, h), a = answers(id, h, rows), g = K.rate(P.loss.bench(h, { u: 'P', look: 'end' })); assert.ok(judge(id, h, rows, { ...a, rate: (5 * g).toFixed(2) }).slips.includes('slip.hours')); }, 400));
test('a comparison that is off tells about the comparison, not about the rate', () => each((id, h) => {
  if (id !== 'loss') return; const rows = notes(id, h), a = answers(id, h, rows), r = of => K.rate(P.loss.bench(h, { u: E.letterOf(h, of), look: 'end' }));
  const garden = judge(id, h, rows, { ...a, times: (r('bean') / r('oleander')).toFixed(0) }); assert.ok(!garden.of('times').right && garden.slips.length && !garden.slips.includes('how.loss'));
  const coarse = judge(id, h, rows, { ...a, times: (r('lily').toFixed(1) / r('oleander').toFixed(1)).toFixed(0) }); if (!coarse.of('times').right) assert.ok(coarse.slips.includes('slip.digits'), coarse.slips.join());
}, 400));
