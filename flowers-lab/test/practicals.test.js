// Eleven practicals: careful students are praised, careless ones are not and hear why. Run: node --test flowers-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS, isU = q => /^[P-T]$/.test(q);
const seeded = s => () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
const setups = p => p.fields.reduce((all, [f, list]) => all.flatMap(w => list.map(v => ({ ...w, [f]: v }))), [{}]);
// A reading of a careful student. off(): from -0.5 to 0.5, how far the eye is off, as far as the lab still accepts it. 
const note = (id, h, w, off = () => 0) => { const b = P[id].bench(h, w, 1), inst = K.inst(b), v = K.reading(b), read = typeof v === 'number' ? Math.max(0, Number((v + 2 * off() * K.NEAR[inst]).toFixed(inst === 'ruler' ? 0 : 2))) : v; return E.row(id, h, w, 1, K.near(inst, read, v) ? read : v); };
const notes = (id, h, off) => setups(P[id]).map(w => note(id, h, w, off));
const answers = (id, h, rows) => { const own = P[id].own(h, rows); return Object.fromEntries(P[id].ask(h).map(([q, a, truth, d]) => [q, typeof a === 'string' ? String(Number(own[q].toFixed(d))) : truth])); };
const judge = (id, h, rows, a) => { const x = { id, h, rows, answers: a }, marks = E.mark(x); return { marks, grade: E.grade(x, marks), slips: E.slips(x), of: q => marks.find(m => m.id === q) }; };
const each = (f, times = 150) => { for (const id in P) { const rnd = seeded(id.length * 97 + id.charCodeAt(0)); for (let i = 0; i < times; i++) f(id, P[id].make(rnd), rnd); } };
const proves = (id, h, q, rows) => judge(id, h, rows.map(([u, look]) => note(id, h, { u, look })), answers(id, h, notes(id, h))).of(q).proved;

test('a careful student is always right', () => each((id, h, rnd) => { const rows = notes(id, h, () => rnd() - 0.5), v = judge(id, h, rows, answers(id, h, rows)); assert.strictEqual(v.grade, 'all', id + JSON.stringify(h) + JSON.stringify(v.marks)); assert.deepStrictEqual(v.slips, []); }));
test('the hidden specimens never have the same name', () => each((id, h) => {
  const l = P[id].letters.map(u => h[u]); assert.strictEqual(new Set(id === 'spread' ? l : l.map(P[id].name)).size, l.length, id + l); P[id].letters.forEach(u => assert.ok(E.could(id, u).includes(h[u])));   // wind carries two of the fruits
  if (id === 'spread') assert.ok(l.includes('parachute') && h.fall >= 4.6 && h.fall <= 5.8 && h.spin >= 1.7 && h.spin <= 2.1);
  if (id === 'sprout') assert.ok(h.start >= 12 && h.start <= 20 && h.rate >= 9 && h.rate <= 13);
  if (id === 'inflo') { const n = l.filter(of => K.RACEMOSE.includes(of)).length; assert.ok(n === 3 || n === 4); }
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
  const h = { family: { P: 'malva', Q: 'solan', R: 'lili', S: 'faba' }, cross: { P: 'clean', Q: 'late', R: 'unbagged', S: 'undusted' }, fruit: { P: 'bean', Q: 'tomato', R: 'mango', S: 'sunflower', T: 'okra' }, sprout: { P: 'maize', Q: 'bean', R: 'onion', S: 'pea', start: 16, rate: 11 }, agent: { P: 'maize', Q: 'baobab', R: 'coral', S: 'sage' } };
  const ok = (id, u, ...looks) => proves(id, h[id], u, looks.map(l => [u, l]));
  assert.ok(ok('family', 'P', 'petals') && ok('family', 'R', 'veins') && !ok('family', 'P', 'veins')); assert.ok(!ok('cross', 'P', 'anthers', 'bag') && ok('cross', 'P', 'anthers', 'bag', 'brush') && ok('cross', 'Q', 'anthers') && ok('cross', 'R', 'bag'));
  assert.ok(ok('fruit', 'P', 'opens') && ok('fruit', 'R', 'inside') && !ok('fruit', 'Q', 'wall', 'opens') && !ok('fruit', 'S', 'wall', 'opens')); assert.ok(!ok('sprout', 'P', 'leaves') && !ok('sprout', 'P', 'd6', 'd8') && ok('sprout', 'P', 'leaves', 'number') && ok('sprout', 'P', 'grew')); assert.ok(ok('agent', 'P', 'petals') && ok('agent', 'Q', 'smell') && !ok('agent', 'Q', 'sweet'));
});
test('the numbers need the right readings', () => {
  const f = { P: 'guava', Q: 'parachute', R: 'burr', S: 'winged', T: 'balsam', fall: 5, spin: 1.9 }, s = { P: 'pea', Q: 'bean', R: 'onion', S: 'maize', start: 16, rate: 11 }, i = { P: 'raceme', Q: 'cyme1', R: 'head', S: 'spike', T: 'umbel' }, tips = ['P', 'Q', 'R', 'S', 'T'].map(u => [u, 'tip']);
  assert.ok(!proves('spread', f, 'speed', [['P', 'drop'], ['Q', 'outside']]) && proves('spread', f, 'speed', [['Q', 'drop']]) && proves('spread', f, 'far', [['Q', 'drop']])); assert.ok(!proves('sprout', s, 'grow', [['P', 'd8']]) && proves('sprout', s, 'grow', [['P', 'd6'], ['P', 'd8']])); assert.ok(!proves('inflo', i, 'race', tips.slice(1)) && proves('inflo', i, 'race', tips));
  const a = answers('spread', f, notes('spread', f)), b = answers('sprout', s, notes('sprout', s)); assert.deepStrictEqual([a.speed, a.far, b.grow, answers('inflo', i, notes('inflo', i)).race], ['0.4', '15', '10', '4']);
});
test('a wrong reading in the notes is to blame for the number, not the working', () => {
  const h = { P: 'pea', Q: 'bean', R: 'onion', S: 'maize', start: 16, rate: 11 }, all = notes('sprout', h), rows = all.map(r => (r.w.u === 'P' && r.w.look === 'd8' ? E.row('sprout', h, r.w, 1, 49) : r)), a = answers('sprout', h, rows), v = judge('sprout', h, rows, a), m = v.of('grow');
  assert.deepStrictEqual([a.grow, m.right, m.own, m.gap], ['15', false, true, false]); assert.ok(!v.slips.some(s => s.startsWith('how.')));
  const twice = judge('sprout', h, all, { ...answers('sprout', h, all), grow: '20' }); assert.ok(twice.slips.includes('slip.twodays')); assert.strictEqual(twice.grade, 'not');
});
test('wrong working never gives a right number, and always gets a reason', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows), wrong = {
    spread: () => [['speed', h.fall / 2], ['speed', h.fall * 2], ['speed', 9.81], ['speed', 3], ['far', 6], ['far', 2 * h.fall], ['far', h.fall / 3], ['far', 3 / h.fall]], sprout: () => [K.tall(h, h.P, 8), K.tall(h, h.P, 6), K.tall(h, h.P, 8) - K.tall(h, h.P, 6), K.tall(h, h.P, 8) + K.tall(h, h.P, 6)].map(v => ['grow', v]), inflo: () => [0, 1, 2, 5].map(v => ['race', v])
  }[id];
  for (const [q, v] of wrong ? wrong() : []) { if (id === 'sprout' && Math.abs(v - Number(a.grow)) <= 1) continue; const x = judge(id, h, rows, { ...a, [q]: v.toFixed(3) }); assert.ok(!x.of(q).right, id + q + v + JSON.stringify(h));   // now and then a height is as large as the growth
    assert.ok(x.slips.length, id + q + v); }
}, 200));
test('the answers are the ones in the books', () => each((id, h) => {
  const a = Object.fromEntries(P[id].ask(h).map(([q, , truth]) => [q, truth])), book = {
    parts: { male: 'stamen', toseed: 'ovule' }, family: { letter: 'sepals', brackets: 'joined', formula: h.P }, inflo: { sun: 'manyflowers' }, agent: { whymuch: 'chance', means: 'tostigma' }, cross: { order: 'cutbag', tag: 'parents' }, fruit: { from: 'theovary', eat: 'base', scars: 'two' },
    spread: { floats: 'airy' }, seed: { cots: 'one', store: 'endosperm' }, sprout: { bend: 'guards', called: 'epigeal' }, kinds: { naked: 'openseeds', small: 'nopipes' }, partner: { gives: 'nitrogen', pair: 'fungusalga' }
  }[id]; for (const q in book) assert.strictEqual(a[q], book[q], q);
  if (id === 'spread') assert.ok(a.speed > 0.33 && a.speed < 0.45 && a.far > 13 && a.far < 18);
}));
test('a wrong reading that is written over a right one counts, and the right one can be written again', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows), i = rows.length - 1, r = rows[i], bad = E.row(id, h, r.w, r.n, typeof r.read === 'number' ? r.read + 1000 : 'no such thing');
  assert.deepStrictEqual(E.kept([...rows, bad]), [...rows.slice(0, i), bad]); assert.notStrictEqual(judge(id, h, [...rows, bad], a).grade, 'all', id); const v = judge(id, h, [...rows, bad, r], a); assert.strictEqual(v.grade, 'all', id); assert.deepStrictEqual(v.slips, []);
}, 20));
