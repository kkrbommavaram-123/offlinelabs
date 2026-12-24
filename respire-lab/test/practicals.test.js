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
test('the answers are the ones in the books', () => each((id, h) => {
  const a = Object.fromEntries(P[id].ask(h).map(([q, , truth]) => [q, truth])); if (id === 'warm') { assert.ok(a.best >= 28 && a.best <= 36); assert.ok(Math.abs(a.times - 2) < 0.2); assert.strictEqual(a.gas, 'oxygen'); }
  if (id === 'shade') assert.deepStrictEqual([a.purple, a.red, a.dark], ['takes', 'even', 'respires']); if (id === 'heat') assert.ok(a.rise >= 6 && a.rise <= 11); if (id === 'yeast') { assert.ok(a.best >= 35 && a.best <= 42); assert.deepStrictEqual([a.sugar, a.hot], ['hardly', 'killed']); }
}));
