// Six practicals: careful students are praised, careless ones are not and hear why. Run: node --test respire-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS;
const seeded = s => () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
const setups = p => p.fields.reduce((all, [f, list]) => all.flatMap(w => list.map(v => ({ ...w, [f]: v }))), [{}]);
// Every reading of a student who reads a scale to half a mark. off(): how far the eye is off, at most a quarter of a mark
const notes = (id, h, off = () => 0) => setups(P[id]).map(w => { const v = K.reading(P[id].bench(h, w, 1)); return E.row(id, h, w, 1, typeof v === 'number' ? Math.max(0, Math.round((v + off()) * 2) / 2) : v); });
const answers = (id, h, rows) => { const own = P[id].own(h, rows); return Object.fromEntries(P[id].ask(h).map(([q, a, truth, d]) => [q, typeof a === 'string' ? String(Number(own[q].toFixed(d))) : truth])); };
const judge = (id, h, rows, a) => { const x = { id, h, rows, answers: a }, marks = E.mark(x); return { marks, grade: E.grade(x, marks), slips: E.slips(x) }; };
const each = (f, times = 150) => { for (const id in P) { const rnd = seeded(id.length * 97 + id.charCodeAt(0)); for (let i = 0; i < times; i++) f(id, P[id].make(rnd), rnd); } };

test('a careful student is always right', () => each((id, h, rnd) => { const rows = notes(id, h, () => (rnd() - 0.5) * 0.5), v = judge(id, h, rows, answers(id, h, rows)); assert.strictEqual(v.grade, 'all', id + JSON.stringify(h) + JSON.stringify(v.marks)); assert.deepStrictEqual(v.slips, []); }));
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
test('starch: each answer needs the full leaf and the leaf that lacks one thing', () => {
  const all = notes('starch', {}), a = answers('starch', {}, all), row = (light, air, part) => all.find(r => r.w.light === light && r.w.air === air && r.w.part === part), proved = rows => judge('starch', {}, rows, a).marks.filter(m => m.proved && !m.know).map(m => m.id);
  assert.deepStrictEqual(proved([row('on', 'air', 'green'), row('off', 'air', 'green')]), ['dark']); assert.deepStrictEqual(proved([row('on', 'air', 'green'), row('off', 'none', 'white')]), []); assert.deepStrictEqual(proved([row('off', 'air', 'green'), row('on', 'none', 'green'), row('on', 'air', 'white')]), []);
});
test('the best temperature is proved only when the notes show the fall behind the top', () => each((id, h) => {
  if (id !== 'warm' && id !== 'yeast') return; const all = notes(id, h).filter(r => r.w.food !== 'none'), a = answers(id, h, all), best = rows => judge(id, h, rows, a).marks.find(m => m.id === 'best').proved, over = all.filter(r => r.w.t >= h.best).map(r => r.w.t);
  assert.ok(best(all)); assert.ok(!best(all.filter(r => r.w.t <= h.best))); assert.ok(!best(all.filter(r => r.w.t !== over[1])));
}, 40));
test('flasks: living seeds and seeds without potash need one test, dead seeds need both', () => each((id, h) => {
  if (id !== 'seeds') return; const all = notes(id, h), a = answers(id, h, all), one = (type, t) => { const u = 'PQR'.split('').find(x => h[x] === type); return judge(id, h, all.filter(r => r.w.flask === u && (!t || r.w.test === t)), a).marks.find(m => m.id === u).proved; };
  assert.deepStrictEqual([one('live', 'level'), one('live', 'lime'), one('bare', 'lime'), one('bare', 'level'), one('dead', 'level'), one('dead', 'lime'), one('dead')], [true, false, true, false, false, false, true]);
}, 6));
test('heat: an earlier day, or another flask, is never taken for the rise in 3 days', () => each((id, h) => {
  if (id !== 'heat') return; const rows = notes(id, h), a = answers(id, h, rows), at = (type, day) => rows.find(r => h[r.w.flask] === type && r.w.day === day).read;
  for (const [type, day] of [['alive', 1], ['alive', 2], ['mould', 3], ['boiled', 3]]) { const v = judge(id, h, rows, { ...a, rise: String(at(type, day) - at(type, 0)) }); assert.strictEqual(v.grade, 'not', type + day + JSON.stringify(h)); assert.ok(v.slips.includes('slip.days')); }
}, 300));
test('water plant: no single temperature is right for every plant', () => { for (let t = 10; t <= 45; t++) assert.ok([24, 30, 36].some(best => Math.abs(best - t) > 4), t + ' °C'); });
test('a wrong ratio or rate always gets a reason', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows), read = w => rows.find(r => Object.keys(w).every(k => r.w[k] === w[k])).read;
  const wrong = { warm: () => [['times', read({ t: 20 }) - read({ t: 10 })], ['times', 0.5], ['times', 3]], yeast: () => [['rate', read({ t: 30, food: 'none' }) / 10], ['rate', read({ t: 30, food: 'sugar' })], ['rate', read({ t: 30, food: 'sugar' }) / 60]] }[id];
  for (const [q, v] of wrong ? wrong() : []) { const x = judge(id, h, rows, { ...a, [q]: v.toFixed(2) }), m = x.marks.find(m => m.id === q); if (!m.right) assert.ok(x.slips.length, id + q + v); }
}, 40));
test('the answers are the ones in the books', () => each((id, h) => {
  const a = Object.fromEntries(P[id].ask(h).map(([q, , truth]) => [q, truth])); if (id === 'warm') { assert.ok(a.best >= 24 && a.best <= 36); assert.ok(Math.abs(a.times - 2) < 0.3); assert.strictEqual(a.gas, 'oxygen'); }
  if (id === 'shade') assert.deepStrictEqual([a.purple, a.red, a.dark], ['takes', 'even', 'respires']); if (id === 'heat') assert.ok(a.rise >= 6 && a.rise <= 11); if (id === 'yeast') { assert.ok(a.best >= 35 && a.best <= 42); assert.deepStrictEqual([a.sugar, a.hot], ['hardly', 'killed']); }
}));
test('a student who skipped a step hears that a test is missing, not that a reading was wrong', () => each((id, h) => {
  if (id !== 'warm') return; const all = notes(id, h), few = all.filter(r => ![20, 25, 30, 35, 40].includes(r.w.t)), a = answers(id, h, all), own = P[id].own(h, few).best; if (Math.abs(own - a.best) <= 4) return;   // by chance the right number
  let m = judge(id, h, few, { ...a, best: String(Number(own.toFixed(0))) }).marks.find(k => k.id === 'best'); assert.deepStrictEqual([m.right, m.own, m.gap, m.proved], [false, false, true, false]);
  // With a wrong reading in the notes it is the reading that is to blame
  const bad = all.map(r => (r.w.t === 10 ? E.row(id, h, r.w, r.n, r.read + 200) : r)), then = P[id].own(h, bad).best; if (Math.abs(then - a.best) <= 4) return; m = judge(id, h, bad, { ...a, best: String(Number(then.toFixed(0))) }).marks.find(k => k.id === 'best'); assert.deepStrictEqual([m.right, m.own, m.gap], [false, true, false]);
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
