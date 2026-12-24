// Seven practicals: careful students are praised, careless ones are not and hear why. Run: node --test growth-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS;
const seeded = s => () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
const setups = p => p.fields.reduce((all, [f, list]) => all.flatMap(w => list.map(v => ({ ...w, [f]: v }))), [{}]);
// Every reading of a careful student. off(): how far the eye is off, from -0.5 to 0.5 of the smallest step that can be read. Animals are counted, and a film clock is only copied.
const notes = (id, h, off = () => 0) => { const inst = K.INST[P[id].kind], step = K.STEP[inst], eye = inst === 'count' || inst === 'time' ? 0 : step; return setups(P[id]).map(w => { const v = K.reading(P[id].bench(h, w, 1)); return E.row(id, h, w, 1, typeof v === 'number' ? Number(Math.max(0, Math.round((v + off() * eye) / step) * step).toFixed(2)) : v); }); };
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
test('light: the foil cap and the collar are both needed to find the part that sees the light', () => {
  const h = { a: 42 }, all = notes('tip', h), a = answers('tip', h, all), sense = (...seeds) => judge('tip', h, all.filter(r => r.w.light === 'side' && seeds.includes(r.w.seed)), a).marks.find(m => m.id === 'sense').proved;
  assert.ok(sense('whole', 'cap', 'collar')); assert.ok(!sense('whole', 'cap')); assert.ok(!sense('whole', 'collar', 'cut'));
});
test('light: the seedling with a collar is never taken for the whole one', () => each((id, h) => { if (id === 'tip') assert.ok(Math.abs(Math.round(0.8 * h.a) / 6 - h.a / 6) > 0.5); }));
test('dishes: a root that bends and a shoot that stays level need one look each, the root without a tip needs two', () => each((id, h) => {
  if (id !== 'down') return; const all = notes(id, h), a = answers(id, h, all), one = (type, part) => { const u = 'PQR'.split('').find(x => h[x] === type); return judge(id, h, all.filter(r => r.w.dish === u && (!part || r.w.part === part)), a).marks.find(m => m.id === u).proved; };
  assert.deepStrictEqual([one('still', 'root'), one('still', 'shoot'), one('turn', 'shoot'), one('turn', 'root'), one('cut', 'root'), one('cut', 'shoot'), one('cut')], [true, false, true, false, false, false, true]);
}, 6));
test('root: a sum of eight accepted readings is accepted too, but only the sum that the notes give', () => {
  const h = { peak: 4, total: 17 }, all = notes('zones', h), off = n => all.map((r, i) => E.row('zones', h, r.w, 1, r.read + (i < n ? 0.5 : 0))), total = rows => { const v = judge('zones', h, rows, { ...answers('zones', h, all), total: String(P.zones.own(h, rows).total) }); return [v.marks.find(m => m.id === 'total').right, v.grade]; };
  for (const n of [4, 8]) assert.deepStrictEqual(total(off(n)), [true, 'all']);
  const v = judge('zones', h, all, { ...answers('zones', h, all), total: '19' }); assert.strictEqual(v.grade, 'not');   // not what the notes say
});
test('no single number is right for every set-up', () => {
  const span = { tip: ['rate', [30, 42, 54].map(a => ({ a }))], zones: ['total', [12, 17, 22].map(total => ({ total, peak: 4 }))], touch: ['speed', [20, 25, 30].map(v => ({ v }))], side: ['rate', [3.5, 4.5, 5.5].map(r => ({ r, start: 10 }))], warm: ['times', [1.6, 2, 2.4].map(f => ({ f, d: 20 }))] };
  for (const [id, [q, hs]] of Object.entries(span)) { const t = hs.map(h => { const [, , truth, , tol] = P[id].ask(h).find(x => x[0] === q); return [truth, tol()]; }); for (let i = 1; i < t.length; i++) assert.ok(t[i][0] - t[i][1] > t[i - 1][0] + t[i - 1][1], id); }
});
test('wrong working never gives a right number, and always gets a reason', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows), read = w => rows.find(r => Object.keys(w).every(k => r.w[k] === w[k])).read;
  const wrong = {
    tip: () => [['rate', h.a], ['rate', h.a / 24], ['rate', h.a / 60], ['rate', read({ seed: 'collar', light: 'side' }) / 6]],
    zones: () => [['total', h.total + 8], ['total', Math.max(...rows.map(r => r.read))], ['total', (h.total + 8) / 8], ['total', h.total - read({ gap: 1 })], ['peak', 1], ['peak', 8], ['peak', 9 - h.peak]],
    crawl: () => ['maggot', 'same'].map(who => ['mean', h.counts[who].reduce((x, y) => x + y, 0) / 4]).concat([['mean', h.counts.lice.reduce((x, y) => x + y, 0)], ['mean', 10 - h.counts.lice.reduce((x, y) => x + y, 0) / 4]]),
    touch: () => [['speed', 1 / h.v], ['speed', 50 * h.v], ['speed', 50 / h.v], ['speed', h.v * 60]],
    side: () => [['rate', 12 * h.r / 13], ['rate', read({ plant: 'cut', day: 12 }) / 12], ['rate', read({ plant: 'cut', day: 12 }) - h.start], ['rate', read({ plant: 'cut', day: 12 })], ['rate', (read({ plant: 'whole', day: 12 }) - h.start) / 12], ['rate', read({ plant: 'cut', day: 3 }) - h.start]],
    warm: () => [['times', 1 / h.f], ['times', read({ t: 30 }) - read({ t: 20 })], ['times', read({ t: 35 }) / read({ t: 10 })], ['times', read({ t: 30 }) / read({ t: 10 })], ['rate', read({ t: 30 })], ['rate', read({ t: 20 }) / 5]]
  }[id];
  for (const [q, v] of wrong ? wrong() : []) { const x = judge(id, h, rows, { ...a, [q]: v.toFixed(2) }), m = x.marks.find(m => m.id === q); if (id === 'crawl' && Math.abs(v - m.truth) < 0.16) continue; assert.ok(!m.right, id + ' ' + q + ' ' + v + JSON.stringify(h)); assert.ok(x.slips.length, id + q + v); }
}, 200));
test('the answers are the ones in the books', () => each((id, h) => {
  const a = Object.fromEntries(P[id].ask(h).map(([q, , truth]) => [q, truth])), is = (...l) => l.forEach(([q, v]) => assert.strictEqual(a[q], v, q));
  ({ tip: () => is(['sense', 'tip'], ['shady', 'shaded'], ['turn', 'allround']), down: () => is(['feel', 'tip'], ['dark', 'nobend']), zones: () => { is(['old', 'stays'], ['cells', 'stretch']); assert.ok(a.peak >= 3 && a.peak <= 5); }, crawl: () => is(['maggot', 'away'], ['name', 'taxis'], ['slow', 'slowly']),
    touch: () => { is(['fold', 'upwards'], ['work', 'water'], ['kind', 'nastic']); assert.ok(a.speed >= 20 && a.speed <= 30); }, side: () => is(['paste', 'holds'], ['before', 'auxin'], ['hedge', 'bushy']), warm: () => is(['why', 'evaporates'], ['means', 'uptake']) })[id]();
}));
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
