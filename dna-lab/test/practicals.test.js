// Eleven practicals: careful students are praised, careless ones are not and hear why. Run: node --test dna-lab/test/*.test.js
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
  const l = P[id].letters.map(u => h[u]), names = l.map(P[id].name), has = (...a) => a.every(x => l.includes(x)); l.forEach((of, i) => assert.ok(E.could(id, P[id].letters[i]).includes(of)));
  if (['match', 'link', 'finger'].includes(id)) { if (id !== 'finger') assert.strictEqual(new Set(l).size, l.length); } else assert.strictEqual(new Set(names).size, l.length, id + l);
  if (id === 'bases') assert.ok(has('dsdna', 'ssdna', 'dsrna', 'ssrna') && h.a >= 27 && h.a <= 33); if (id === 'who') assert.ok(has('rods') && h.len >= 16 && h.len <= 30); if (id === 'plate') assert.ok(has('pond') && h.m >= 10 && h.m <= 18); if (id === 'keep') assert.ok(has('open') && h.times >= 3 && h.times <= 6);
  if (id === 'match') { assert.strictEqual(names.filter(x => x === 'could').length, 1); assert.ok(['man2', 'man3', 'man4'].some(x => l.includes(x))); }   // one man fits, and one fits in all tests but one
  if (id === 'link') assert.ok(has('near', 'middle', 'far', 'free')); if (id === 'finger') { assert.ok(new Set(l).size >= 3); P.finger.letters.forEach(u => assert.ok(h[u] === 'arch' ? h['c' + u] === 0 : h['c' + u] >= 9 && h['c' + u] <= 17)); }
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
  const rows = notes(id, h), a = answers(id, h, rows); for (const [q, v, key] of P[id].slips ? P[id].slips(h, P[id].own(h, rows)) : []) { const x = judge(id, h, rows, { ...a, [q]: String(Number(v.toPrecision(5))) }); assert.strictEqual(x.grade, 'not', id + q + key); assert.ok(x.slips.includes(key), [id, q, key, v, x.slips].join(' ')); }
}, 60));
test('every wrong choice is wrong, and gets a reason', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); for (const [q, list, right] of P[id].ask(h)) if (typeof list !== 'string') { assert.ok(list.includes(right)); for (const v of list) if (v !== right) { const x = judge(id, h, rows, { ...a, [q]: v }); assert.strictEqual(x.grade, 'not'); assert.ok(x.slips.includes(isU(q) ? `why.${id}.${right}` : `slip.${id}.${q}`), id + q + v); } }
}, 10));
test('one look is enough when it fits one name only, and not when it fits two', () => {
  const h = {
    thread: { P: 'clean', Q: 'nogrind', R: 'noprotease', S: 'noalcohol' }, bases: { P: 'dsdna', Q: 'ssdna', R: 'dsrna', S: 'ssrna', a: 30 }, gene: { P: 'copy', Q: 'silent', R: 'plus', S: 'nonsense', site: 1 }, match: { P: 'man1', Q: 'man2', R: 'man3', S: 'man5', k: 2 },
    link: { P: 'near', Q: 'middle', R: 'far', S: 'free', k: 1, t: 400, r1: 6, r2: 18, r3: 50 }, finger: { P: 'arch', Q: 'loop', R: 'whorl', S: 'double', T: 'loop', cP: 0, cQ: 12, cR: 15, cS: 14, cT: 9 }, who: { P: 'rods', Q: 'osci', R: 'yeast', S: 'virus', len: 24 },
    gram: { P: 'staph', Q: 'coli', R: 'vibrio', S: 'neiss', T: 'bacil' }, plate: { P: 'air', Q: 'finger', R: 'pond', S: 'boiled', m: 14 }, disc: { P: 'killer', Q: 'stopper', R: 'mixed', S: 'useless', d1: 25, d2: 24, d3: 12, d4: 22 }, keep: { P: 'open', Q: 'canned', R: 'pickle', S: 'fridge', times: 4 }
  }, ok = (id, u, ...looks) => proves(id, h[id], u, looks.map(l => [u, l]));
  assert.ok(!ok('thread', 'P', 'cells') && !ok('thread', 'P', 'alcohol') && ok('thread', 'P', 'biuret') && ok('thread', 'Q', 'cells') && ok('thread', 'R', 'biuret') && ok('thread', 'S', 'alcohol') && !ok('thread', 'Q', 'alcohol', 'dpa'));
  assert.ok(!ok('bases', 'P', 'tu') && !ok('bases', 'P', 'at', 'gc', 'a') && ok('bases', 'P', 'tu', 'at') && ok('bases', 'S', 'tu', 'gc'));
  assert.ok(ok('gene', 'P', 'letters') && !ok('gene', 'P', 'chain') && !ok('gene', 'Q', 'letters') && !ok('gene', 'Q', 'chain') && ok('gene', 'Q', 'letters', 'chain') && ok('gene', 'R', 'letters') && ok('gene', 'S', 'chain'));
  assert.ok(!ok('match', 'P', 'one', 'two') && ok('match', 'P', 'one', 'two', 'three') && !ok('match', 'Q', 'one', 'two') && ok('match', 'Q', 'three'));
  assert.ok(ok('link', 'P', 'new') && ok('link', 'S', 'like')); assert.ok(ok('finger', 'P', 'deltas') && ok('finger', 'P', 'ridges') && !ok('finger', 'R', 'deltas') && ok('finger', 'R', 'core') && !ok('finger', 'Q', 'ridges'));
  assert.ok(!ok('who', 'P', 'nucleus') && ok('who', 'P', 'nucleus', 'life') && ok('who', 'S', 'nucleus') && !ok('who', 'R', 'nucleus') && !ok('who', 'P', 'image')); assert.ok(!ok('gram', 'Q', 'colour', 'shape') === false && ok('gram', 'R', 'shape') && !ok('gram', 'P', 'colour', 'shape') && ok('gram', 'P', 'group') && ok('gram', 'S', 'group') && !ok('gram', 'T', 'colour', 'wall'));
  assert.ok(ok('plate', 'S', 'where') && ok('plate', 'S', 'quarter') && ok('plate', 'P', 'colony') && !ok('plate', 'Q', 'colony')); assert.ok(!ok('disc', 'P', 'across', 'inside') && ok('disc', 'P', 'again') && !ok('disc', 'Q', 'again', 'inside') && ok('disc', 'Q', 'again', 'inside', 'across') && ok('disc', 'R', 'inside') && ok('disc', 'S', 'across'));
  assert.ok(ok('keep', 'P', 'day3') && ok('keep', 'Q', 'n0') && ok('keep', 'R', 'ph') && !ok('keep', 'S', 'day3') && !ok('keep', 'S', 'warm') && ok('keep', 'S', 'day3', 'warm'));
  // the numbers need the right readings
  assert.ok(!proves('bases', h.bases, 'g', [['Q', 'a']]) && proves('bases', h.bases, 'g', [['P', 'a']])); assert.ok(!proves('link', h.link, 'share', [['P', 'new']]) && proves('link', h.link, 'share', [['P', 'new'], ['P', 'like']])); assert.ok(!proves('link', h.link, 'mid', [['P', 'new'], ['Q', 'new']]) && proves('link', h.link, 'mid', [['P', 'new'], ['Q', 'new'], ['R', 'new']]));
  assert.ok(!proves('finger', h.finger, 'sum', ['P', 'Q', 'R', 'S'].map(u => [u, 'ridges'])) && proves('finger', h.finger, 'sum', ['P', 'Q', 'R', 'S', 'T'].map(u => [u, 'ridges']))); assert.ok(proves('who', h.who, 'size', [['P', 'image']]) && proves('plate', h.plate, 'perml', [['R', 'quarter']]) && proves('disc', h.disc, 'area', [['P', 'across']]));
  assert.ok(!proves('keep', h.keep, 'double', [['P', 'n2']]) && proves('keep', h.keep, 'double', [['P', 'n0'], ['P', 'n2']]));
  const num = id => answers(id, h[id], notes(id, h[id])); assert.deepStrictEqual([num('bases').g, num('link').share, num('link').mid, num('finger').sum, num('who').size, num('plate').perml, num('disc').area, num('keep').double], ['20', '6', 'C', '50', '2.4', '5600', '491', '30']);
});
test('a wrong reading in the notes is to blame for the number, not the working', () => {
  const h = { P: 'dsdna', Q: 'ssdna', R: 'dsrna', S: 'ssrna', a: 30 }, rows = notes('bases', h).map(r => (r.w.u === 'P' && r.w.look === 'a' ? E.row('bases', h, r.w, 1, 36) : r)), a = answers('bases', h, rows), v = judge('bases', h, rows, a), m = v.of('g');
  assert.deepStrictEqual([a.g, m.right, m.own, m.gap], ['14', false, true, false]); assert.ok(!v.slips.some(s => s.startsWith('how.')));
});
test('wrong working never gives a right number, and always gets a reason', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows), wrong = {
    bases: () => [h.a, 100 - 2 * h.a, 100 - h.a, 25 + (h.a === 27 ? 9 : 0)].map(v => ['g', v]), link: () => { const x = rows.find(r => r.w.u === 'P' && r.w.look === 'new').read; return [['share', x], ['share', 100 * x / (h.t - x)], ['share', 100 * (h.t - x) / h.t]].filter(([, v]) => Math.abs(v - 100 * x / h.t) > 0.1); },
    finger: () => { const s = Number(a.sum); return [s / 5, 2 * s, s + 12].map(v => ['sum', v]); }, who: () => [h.len, h.len * 10000, h.len / 10000, h.len / 1000].map(v => ['size', v]), plate: () => [h.m, 4 * h.m, 40 * h.m, 100 * h.m, 4000 * h.m].map(v => ['perml', v]),
    disc: () => { const d = rows.find(r => r.w.u === 'P' && r.w.look === 'across').read; return [Math.PI * d * d, Math.PI * d, Math.PI * d / 2, d * d].map(v => ['area', v]); }, keep: () => [120 / Math.pow(2, h.times), h.times, 120, 120 * h.times].map(v => ['double', v])
  }[id];
  for (const [q, v] of wrong ? wrong() : []) { const x = judge(id, h, rows, { ...a, [q]: v.toFixed(id === 'who' ? 5 : 3) }); assert.ok(!x.of(q).right, [id, q, v, JSON.stringify(h)].join(' ')); assert.ok(x.slips.length, id + q + v); }
}, 200));
test('the answers are the ones in the books', () => each((id, h) => {
  const a = Object.fromEntries(P[id].ask(h).map(([q, , truth]) => [q, truth])), book = {
    thread: { cold: 'nodissolve', rna: 'ribonuclease' }, bases: { partner: 'T', bonds: '3', g: 50 - h.a }, gene: { copyrna: 'GUA', sickle: 'oneletter' }, match: { faster: 'short', chance: '1000' }, link: { why: 'crossing' }, finger: { twins: 'alike' }, who: { curd: 'bacteria', notliving: 'virus' },
    gram: { order: 'vias', toolong: 'pinkpos' }, plate: { control: 'compare', colony: 'fromone' }, disc: { cold: 'novirus', often: 'selects' }, keep: { boiling: 'spores', fridge: 'slower' }
  }[id]; for (const q in book) assert.strictEqual(a[q], book[q], q);
  if (id === 'who') assert.ok(a.size >= 1 && a.size <= 3);   // a gut bacterium is 1 to 3 µm long
  if (id === 'keep') assert.ok(a.double >= 20 && a.double <= 60);
}));
test('a wrong reading that is written over a right one counts, and the right one can be written again', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows), i = rows.length - 1, r = rows[i], bad = E.row(id, h, r.w, r.n, typeof r.read === 'number' ? r.read + 1000 : 'no such thing');
  assert.deepStrictEqual(E.kept([...rows, bad]), [...rows.slice(0, i), bad]); assert.notStrictEqual(judge(id, h, [...rows, bad], a).grade, 'all', id); const v = judge(id, h, [...rows, bad, r], a); assert.strictEqual(v.grade, 'all', id); assert.deepStrictEqual(v.slips, []);
}, 20));
