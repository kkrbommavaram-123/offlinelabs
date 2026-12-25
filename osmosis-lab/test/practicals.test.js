// Seven practicals: careful students are praised, careless ones are not and hear why. Run: node --test osmosis-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS;
const seeded = s => () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
const setups = p => p.fields.reduce((all, [f, list]) => all.flatMap(w => list.map(v => ({ ...w, [f]: v }))), [{}]);
const early = p => p.kind === 'bag' || p.kind === 'cup', scale = p => p.kind === 'cube' || p.kind === 'cup';
// Every reading of a student who reads a scale to half a millimetre. off(): how far the eye is off, at most a quarter of a millimetre
const notes = (id, h, off = () => 0) => setups(P[id]).flatMap(w => (early(P[id]) ? [0, 1] : [1]).map(n => { const v = K.reading(P[id].bench(h, w, n)); return E.row(id, h, w, n, scale(P[id]) ? Math.max(0, Math.round((v + off()) * 2) / 2) : v); }));
const answers = (id, h, rows) => { const own = P[id].own(h, rows); return Object.fromEntries(P[id].ask(h).map(([q, a, truth, d]) => [q, typeof a === 'string' ? String(Number(own[q].toFixed(d))) : truth])); };
const judge = (id, h, rows, a) => { const x = { id, h, rows, answers: a }, marks = E.mark(x); return { marks, grade: E.grade(x, marks), slips: E.slips(x) }; };
const each = (f, times = 150) => { for (const id in P) { const rnd = seeded(id.length * 97 + id.charCodeAt(0)); for (let i = 0; i < times; i++) f(id, P[id].make(rnd), rnd); } };

test('a careful student is always right', () => each((id, h, rnd) => {
  let rows; do rows = notes(id, h, () => (rnd() - 0.5) * (id === 'size' ? 0.3 : 0.5)); while (!rows.every(r => r.ok));
  const v = judge(id, h, rows, answers(id, h, rows)); assert.strictEqual(v.grade, 'all', id + JSON.stringify(h) + JSON.stringify(v.marks)); assert.deepStrictEqual(v.slips, []);
}));
test('right answers without readings are not proved', () => each((id, h) => { const v = judge(id, h, [], answers(id, h, notes(id, h))); assert.strictEqual(v.grade, 'some'); for (const m of v.marks) assert.strictEqual(m.proved, !m.help); }, 20));
test('a wrong note is never praised', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); rows.forEach((r, i) => { const bad = rows.slice(); bad[i] = E.row(id, h, r.w, r.n, typeof r.read === 'number' ? r.read + 5 : 'something else'); assert.notStrictEqual(judge(id, h, bad, a).grade, 'all'); });
}, 10));
test('every known slip is wrong, and is named', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); for (const [q, v, key] of P[id].slips(h, rows, P[id].own(h, rows))) { const x = judge(id, h, rows, { ...a, [q]: String(Number(v.toFixed(2))) }); assert.strictEqual(x.grade, 'not', id + q + key); assert.ok(x.slips.includes(key), id + ' ' + q + ' ' + key + ' ' + v); }
}, 60));
test('every wrong choice is wrong, and gets a reason', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); for (const [q, list, right] of P[id].ask(h)) if (typeof list !== 'string') { assert.ok(list.includes(right)); for (const v of list) if (v !== right) { const x = judge(id, h, rows, { ...a, [q]: v }); assert.strictEqual(x.grade, 'not'); assert.ok(x.slips.length, id + q + v); } }
}, 10));
test('diffusion: only pairs that differ in one thing count', () => {
  const h = { gel: 1 }, row = (side, temp, acid) => { const w = { side, temp, acid }; return E.row('speed', h, w, 1, K.reading(P.speed.bench(h, w, 1))); }, right = { warm: 'faster', strong: 'faster', wide: 'slower', times: '4' };
  const fair = [row(5, 20, 0.1), row(5, 40, 0.1), row(5, 20, 0.5), row(10, 20, 0.1)], unfair = [row(5, 20, 0.1), row(5, 40, 0.5), row(10, 20, 0.5), row(10, 40, 0.1)];
  assert.strictEqual(judge('speed', h, fair, right).grade, 'all'); const v = judge('speed', h, unfair, right); assert.strictEqual(v.grade, 'some'); assert.ok(v.slips.includes('slip.unfair'));
});
test('bags: in 0.5 mol/L each bag speaks for itself, in water all three must be compared', () => each((id, h) => {
  if (id !== 'bag') return; const all = notes(id, h), a = answers(id, h, all), mark = rows => judge(id, h, rows, a).marks.filter(m => 'PQR'.includes(m.id)).map(m => m.proved);
  assert.deepStrictEqual(mark(all.filter(r => r.w.out === 0.5)), [true, true, true]); assert.deepStrictEqual(mark(all.filter(r => r.w.out === 0)), [true, true, true]); assert.deepStrictEqual(mark(all.filter(r => r.w.out === 0 && r.w.bag !== 'R')), [false, false, false]); assert.deepStrictEqual(mark(all.filter(r => r.w.out === 0.5 && r.w.bag === 'Q')), [false, true, false]);
}, 6));
test('potato: the answer is proved by the two solutions on both sides of it', () => each((id, h) => {
  if (id !== 'strip' || h.iso === 0.4) return; const rows = notes(id, h), a = answers(id, h, rows), zero = l => judge(id, h, l, a).marks.find(m => m.id === 'zero').proved, low = E.C.filter(c => c < h.iso).pop(), high = E.C.find(c => c > h.iso);
  assert.ok(zero(rows.filter(r => r.w.c === low || r.w.c === high))); assert.ok(!zero(rows.filter(r => r.w.c !== high))); assert.ok(!zero(rows.filter(r => r.w.c !== low)));
}));
test('a slip is named as the student writes it, with the digits that the lab asks for', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows), own = P[id].own(h, rows), digits = Object.fromEntries(P[id].ask(h).map(([q, , , d]) => [q, d]));
  for (const [q, v, key] of P[id].slips(h, rows, own)) if (key === 'slip.end') assert.ok(judge(id, h, rows, { ...a, [q]: v.toFixed(digits[q]) }).slips.includes(key), id + ' ' + v);
  if (id === 'cup') for (const d of [1, 2]) assert.ok(judge(id, h, rows, { ...a, rise: (own.rise / 10).toFixed(d) }).slips.includes('slip.cm'));
  if (id === 'strip') assert.ok(judge(id, h, rows, { ...a, zero: '0.5' }).slips.includes('slip.zero'));
}, 200));
test('cubes: the question speaks only of the two that are not clear yet', () => {
  const S = JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname, '../src/strings.json'), 'utf8'));
  for (const code in S) for (const k of ['q.size', 'ask.size.even']) assert.ok(/10 mm/.test(S[code][k]) && /20 mm/.test(S[code][k]) && !/(^|\D)5 mm/.test(S[code][k]), code + k);
  for (const temp of [15, 20, 25, 30]) for (const acid of [0.05, 0.1, 0.2]) for (const side of [10, 20]) assert.ok(K.pink({ side, temp, acid }, K.SOAK) > 3);
});
test('the answers are the ones in the books', () => each((id, h) => {
  const a = Object.fromEntries(P[id].ask(h).map(([q, , truth]) => [q, truth]));
  if (id === 'size') { assert.strictEqual(a.ratio, 3); assert.ok(a.dist > 1.2 && a.dist < 3); assert.ok(a.half > 60 && a.half < 96); } if (id === 'speed') assert.strictEqual(a.times, 4);
  if (id === 'bag') assert.ok(Math.abs(a.gain - K.GAIN) < 0.1); if (id === 'strip') assert.ok(a.zero >= 0.24 && a.zero <= 0.42 && a.gain > 9 && a.gain < 20); if (id === 'stem') assert.deepStrictEqual([a.water, a.sugar], ['wood', 'bark']);
}));
test('a student who skipped a step hears that a test is missing, not that a reading was wrong', () => each((id, h) => {
  if (id !== 'strip') return; const all = notes(id, h), few = all.filter(r => ![0.2, 0.3, 0.4].includes(r.w.c)), a = answers(id, h, all), own = P[id].own(h, few).zero; if (Math.abs(own - a.zero) <= 0.045) return;   // by chance the right number
  let m = judge(id, h, few, { ...a, zero: String(Number(own.toFixed(3))) }).marks.find(k => k.id === 'zero'); assert.deepStrictEqual([m.right, m.own, m.gap, m.proved], [false, false, true, false]);
  // With a wrong reading in the notes it is the reading that is to blame
  const bad = all.map(r => (r.w.c === 0.2 ? E.row(id, h, r.w, r.n, r.read - 1.5) : r)), then = P[id].own(h, bad).zero; if (Math.abs(then - a.zero) <= 0.045) return; m = judge(id, h, bad, { ...a, zero: String(Number(then.toFixed(3))) }).marks.find(k => k.id === 'zero'); assert.deepStrictEqual([m.right, m.own, m.gap], [false, true, false]);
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
