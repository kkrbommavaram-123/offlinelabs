// Eight practicals: careful students are praised, careless ones are not and hear why. Run: node --test slides-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS;
const seeded = s => () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
const setups = p => p.fields.reduce((all, [f, list]) => all.flatMap(w => list.map(v => ({ ...w, [f]: v }))), [{}]);
const notes = (id, h) => setups(P[id]).map(w => E.row(id, h, w, K.reading(P[id].bench(h, w))));
const answers = (id, h) => Object.fromEntries(P[id].ask(h).map(([q, a, truth]) => [q, typeof a === 'string' ? String(truth) : truth]));
const judge = (id, h, rows, a) => { const x = { id, h, rows, answers: a }, marks = E.mark(x); return { marks, grade: E.grade(x, marks), slips: E.slips(x) }; };
const each = (f, times = 60) => { for (const id in P) { const rnd = seeded(id.length * 97 + id.charCodeAt(0)); for (let i = 0; i < times; i++) f(id, P[id].make(rnd), rnd); } };

test('a careful student is always right', () => each((id, h) => { const v = judge(id, h, notes(id, h), answers(id, h)); assert.strictEqual(v.grade, 'all', id); assert.deepStrictEqual(v.slips, []); }));
test('right answers without notes are not proved', () => each((id, h) => { const v = judge(id, h, [], answers(id, h)); assert.strictEqual(v.grade, 'some'); for (const m of v.marks) assert.strictEqual(m.proved, m.know, id + m.id); }));
test('a wrong note is never praised', () => each((id, h) => { const rows = notes(id, h); rows.forEach((r, i) => { const bad = rows.slice(); bad[i] = E.row(id, h, r.w, K.says(P[id].bench(h, r.w)).find(v => v !== r.truth)); assert.strictEqual(judge(id, h, bad, answers(id, h)).grade === 'all', false); }); }, 5));
test('every wrong answer is wrong, and gets a reason', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h); for (const [q, list, right] of P[id].ask(h)) for (const v of typeof list === 'string' ? ['1', String(2 * right), String(right + 1)] : list.filter(v => v !== right)) { const x = judge(id, h, rows, { ...a, [q]: v }); assert.strictEqual(x.grade, 'not', id + q + v); assert.strictEqual(x.slips.length, 1, id + q + v); }
}, 5));
test('what tells a slide is shown by no other slide of the practical', () => {
  for (const id in P) if (id !== 'meiosis') for (const type of K.GROUPS[id]) for (const set of E.TELLS[type]) {
    const show = t => ['A', 'B'].map(up => set.map(look => K.reading({ type: t, look, up })).join()), mine = show(type), others = K.GROUPS[id].filter(t => t !== type).flatMap(show); assert.ok(!mine.some(m => others.includes(m)), `${type}: ${set}`);
  }
});
test('every look has a place on the slide, and at least two answers to choose from', () => {
  for (const g in K.GROUPS) for (const type of K.GROUPS[g]) { const s = K.S.slide(type, 5, {}); assert.ok(K.START[type]); for (const look of K.looks(g)) { const [at, f] = K.VIEW[type][look]; assert.ok(Array.isArray(at) || s.find[at] || s.spots[at], `${type} ${look} ${at}`); assert.ok(f >= K.CLOSEST && f <= K.WIDEST); const list = K.says({ type, look }); assert.ok(list.length > 1, type + look); assert.ok(list.includes(K.reading({ type, look, up: 'A', order: [0, 1, 2, 3, 4], cell: 'P' }))); } }
});
test('letters never repeat, and the stages of meiosis are all there', () => each((id, h) => { if (id === 'meiosis') assert.deepStrictEqual(h.order.slice().sort(), [0, 1, 2, 3, 4]); else if (id !== 'leaf') assert.deepStrictEqual(K.GROUPS[id].map((_, i) => h['PQRS'[i]]).sort(), K.GROUPS[id].slice().sort()); }));
test('every practical has a right prediction and a right set-up, and its table can be filled', () => { for (const id in P) { assert.ok([0, 1, 2].includes(P[id].right) && [0, 1, 2].includes(P[id].cfg), id); assert.ok(P[id].need <= setups(P[id]).length, id); } });
