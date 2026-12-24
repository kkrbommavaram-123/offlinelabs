// Three practicals: careful students are praised, careless ones are not and hear why. Run: node --test electrodes-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS;
const seeded = s => () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
const setups = p => p.fields.reduce((all, [f, list]) => all.flatMap(w => list.map(v => ({ ...w, [f]: v }))), [{}]);
const FINE = { temp: 1, mass: 100 };   // marks for each unit: 1 °C, half of a small line, and 0.01 g
// Every reading of a student who reads each scale to its smallest mark. off: how far the eye is off
const notes = (id, h, off = () => 0) => setups(P[id]).map(w => { const b = E.run(id, h, w), i = K.inst(b), v = K.reading(b); return E.row(id, h, w, typeof v === 'number' ? Math.round((v + off(i)) * FINE[i]) / FINE[i] : v); });
const answers = (id, h, rows) => { const own = P[id].own(h, rows); return Object.fromEntries(P[id].ask(h).map(([q, a, truth, d]) => [q, typeof a === 'string' ? own[q].toFixed(d) : truth])); };
const judge = (id, h, rows, a) => { const x = { id, h, rows, answers: a }, marks = E.mark(x); return { marks, grade: E.grade(x, marks), slips: E.slips(x) }; };
const each = (f, times = 150) => { for (const id in P) { const rnd = seeded(id.length * 97 + id.charCodeAt(0)); for (let i = 0; i < times; i++) f(id, P[id].make(rnd), rnd); } };
const only = (want, f, times) => each((id, h, rnd) => { if (id === want) f(h, rnd); }, times);

test('a careful student is always right', () => each((id, h) => { const rows = notes(id, h), v = judge(id, h, rows, answers(id, h, rows)); assert.strictEqual(v.grade, 'all', id + JSON.stringify(h) + JSON.stringify(v.marks)); assert.deepStrictEqual(v.slips, []); }, 400));
test('a student whose eye is a little off is still right', () => each((id, h, rnd) => { const rows = notes(id, h, i => ({ temp: 1.5, mass: 0 })[i] * (2 * rnd() - 1)), v = judge(id, h, rows, answers(id, h, rows)); assert.strictEqual(v.grade, 'all', id + JSON.stringify(h) + JSON.stringify(v.marks)); }, 400));
test('right answers without readings are not proved', () => each((id, h) => { const v = judge(id, h, [], answers(id, h, notes(id, h))); assert.strictEqual(v.grade, 'some'); for (const m of v.marks) { assert.strictEqual(m.proved, !m.help); assert.strictEqual(m.proved, m.know); } }, 20));
test('the help leads to a full proof', () => each((id, h) => {
  const all = notes(id, h), a = answers(id, h, all), rows = []; let v, n = 0;
  while ((v = judge(id, h, rows, a)).grade === 'some' && n++ < 20) {
    const { k, ...w } = v.marks.find(m => !m.proved).help, r = all.find(q => !rows.includes(q) && Object.keys(w).every(f => q.w[f] === w[f])); assert.strictEqual(k, 'help.test'); assert.ok(r, id + JSON.stringify(w)); rows.push(r);
  }
  assert.strictEqual(v.grade, 'all', id);
}, 25));
test('a wrong note is never praised', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); rows.forEach((r, i) => { const list = K.LOOKS[K.inst(E.run(id, h, r.w))], bad = rows.slice(); bad[i] = E.row(id, h, r.w, list ? list.find(v => v !== r.truth) : r.read + 7); assert.ok(!bad[i].ok); assert.notStrictEqual(judge(id, h, bad, a).grade, 'all'); });
}, 10));
test('the copper that settles is proved by any pair of electrodes, and the alkali by any bottle of salty water', () => {
  only('copper', h => { for (const pair of K.PAIRS) { const rows = notes('copper', h).filter(r => r.w.pair === pair), v = judge('copper', h, rows, { gain: P.copper.own(h, rows).gain.toFixed(2) }).marks.find(m => m.id === 'gain'); assert.ok(v.right && v.proved, pair); } }, 20);
  only('gases', h => { for (const u of ['X', 'Y']) { const v = judge('gases', h, notes('gases', h).filter(r => r.w.liquid === u && r.w.check === 'paper'), {}).marks.find(m => m.id === 'left'); assert.strictEqual(v.proved, E.inside(h, u) === 'brine'); } }, 40);
});
test('a reading that is taken again replaces the bad one', () => only('copper', h => {
  const rows = notes('copper', h), a = answers('copper', h, rows), bad = E.row('copper', h, { pair: 'raw', check: 'gain' }, 10); assert.strictEqual(judge('copper', h, [bad, ...rows], a).grade, 'all'); assert.notStrictEqual(judge('copper', h, [...rows, bad], a).grade, 'all');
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
test('melt: there is always a salt among the bottles, and never three', () => only('melt', h => { const n = ['P', 'Q', 'R'].filter(u => K.SOLIDS[h[u]].type === 'salt').length; assert.ok(n === 1 || n === 2); assert.strictEqual(new Set([h.P, h.Q, h.R]).size, 3); }));
test('melt: three salts, as a teacher may set them, can be told apart too', () => { const h = { P: 'leadIodide', Q: 'leadBromide', R: 'zincChloride' }, rows = notes('melt', h); assert.strictEqual(judge('melt', h, rows, answers('melt', h, rows)).grade, 'all'); });
test('melt: the lamp alone does not say which salt it is, but the vapour does', () => {
  const h = { P: 'tin', Q: 'leadBromide', R: 'wax' }, a = answers('melt', h, notes('melt', h)), rows = ['cold', 'hot'].flatMap(check => ['P', 'Q', 'R'].map(stuff => { const w = { stuff, check }; return E.row('melt', h, w, K.reading(E.run('melt', h, w))); })), of = q => judge('melt', h, rows, a).marks.find(m => m.id === q).proved;
  assert.ok(of('P') && of('R') && !of('Q')); rows.push(E.row('melt', h, { stuff: 'Q', check: 'plus' }, 'brown')); assert.ok(of('Q'));
});
test('gases: oxygen alone does not tell acid from very dilute salt, but the indicator paper does', () => {
  const h = { XY: 'weak-acid', Z: 'copperSulfate' }, a = answers('gases', h, notes('gases', h)), rows = [E.row('gases', h, { liquid: 'X', check: 'splint' }, 'relights')], of = q => judge('gases', h, rows, a).marks.find(m => m.id === q).proved;
  assert.ok(!of('X')); rows.push(E.row('gases', h, { liquid: 'X', check: 'paper' }, 'purple')); assert.ok(of('X'));
});
test('gases: X and Y never hold the same solution', () => { assert.strictEqual(E.TWO.length, 6); for (const x of E.TWO) assert.notStrictEqual(...x.split('-')); });
test('copper: the share of copper is right for every current and every piece', () => { for (let pure = 80; pure <= 95; pure++) for (let k = 0; k <= 12; k++) { const h = { amps: 1.2 + 0.05 * k, pure }, rows = notes('copper', h), v = judge('copper', h, rows, answers('copper', h, rows)); assert.strictEqual(v.grade, 'all', JSON.stringify(h)); assert.deepStrictEqual(v.slips, []); } });
