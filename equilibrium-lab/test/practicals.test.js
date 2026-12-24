// Five practicals: careful students are praised, careless ones are not and hear why. Run: node --test equilibrium-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS;
const seeded = s => () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
const setups = p => p.fields.reduce((all, [f, list]) => all.flatMap(w => list.map(v => ({ ...w, [f]: v }))), [{}]);
const FINE = { shade: 2, ph: 100, titre: 20 };   // marks for each unit: half a shade, 0.01 and 0.05 mL
// Every reading of a student who reads each scale to its smallest mark. off: how far the eye is off
const notes = (id, h, off = () => 0) => setups(P[id]).map(w => { const b = E.run(id, h, w), i = K.inst(b), v = K.reading(b); return E.row(id, h, w, typeof v === 'number' ? Math.round((v + off(i)) * FINE[i]) / FINE[i] : v); });
const answers = (id, h, rows) => { const own = P[id].own(h, rows); return Object.fromEntries(P[id].ask(h).map(([q, a, truth, d]) => [q, typeof a === 'string' ? own[q].toFixed(d) : truth])); };
const judge = (id, h, rows, a) => { const x = { id, h, rows, answers: a }, marks = E.mark(x); return { marks, grade: E.grade(x, marks), slips: E.slips(x) }; };
const each = (f, times = 150) => { for (const id in P) { const rnd = seeded(id.length * 97 + id.charCodeAt(0)); for (let i = 0; i < times; i++) f(id, P[id].make(rnd), rnd); } };
const only = (want, f, times) => each((id, h, rnd) => { if (id === want) f(h, rnd); }, times);

test('a careful student is always right', () => each((id, h) => { const rows = notes(id, h), v = judge(id, h, rows, answers(id, h, rows)); assert.strictEqual(v.grade, 'all', id + JSON.stringify(h) + JSON.stringify(v.marks)); assert.deepStrictEqual(v.slips, []); }, 400));
test('a student whose eye is a little off is still right', () => each((id, h, rnd) => { const rows = notes(id, h, i => ({ shade: 0.4, ph: 0, titre: 0.03 })[i] * (2 * rnd() - 1)), v = judge(id, h, rows, answers(id, h, rows)); assert.strictEqual(v.grade, 'all', id + JSON.stringify(h) + JSON.stringify(v.marks)); }, 400));
test('right answers without readings are not proved', () => each((id, h) => { const v = judge(id, h, [], answers(id, h, notes(id, h))); assert.strictEqual(v.grade, 'some'); for (const m of v.marks) { assert.strictEqual(m.proved, !m.help); assert.strictEqual(m.proved, m.know); } }, 20));
test('the help leads to a full proof', () => each((id, h) => {
  const all = notes(id, h), a = answers(id, h, all), rows = []; let v, n = 0;
  while ((v = judge(id, h, rows, a)).grade === 'some' && n++ < 20) {
    const x = v.marks.find(m => !m.proved).help, add = w => { const r = all.find(q => !rows.includes(q) && Object.keys(w).every(k => q.w[k] === w[k])); assert.ok(r, id + JSON.stringify(x)); rows.push(r); };
    if (['help.red', 'help.iron', 'help.thio'].includes(x.k)) add({ tube: x.k.slice(5), add: x.u });
    else if (x.k === 'help.bottles') { add({ add: 'none', t: 20 }); add({ add: 'A', t: 20 }); add({ add: 'B', t: 20 }); } else if (x.k === 'help.warm') { add({ add: 'none', t: 0 }); add({ add: 'none', t: 40 }); }
    else if (x.k === 'help.bath') add({ add: 'none', t: 'X' }); else if (x.k === 'help.near') add({ add: 'none', t: x.t });
    else if (x.k === 'help.plain') add({ liquid: x.liquid, g: 0 }); else if (x.k === 'help.dose') add({ liquid: x.liquid, solid: x.u, g: 1 });
    else if (x.k === 'help.blank') add({ flask: 'blank' }); else if (x.k === 'help.wait') { add({ flask: x.flask, day: 7 }); add({ flask: x.flask, day: 10 }); }
    else if (x.k === 'help.stage') add({ tube: x.u, stage: x.stage }); else assert.fail(x.k);
  }
  assert.strictEqual(v.grade, 'all', id);
}, 25));
test('a wrong note is never praised', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); rows.forEach((r, i) => { const list = K.LOOKS[K.inst(E.run(id, h, r.w))], bad = rows.slice(); bad[i] = E.row(id, h, r.w, list ? list.find(v => v !== r.truth) : r.read + 5); assert.ok(!bad[i].ok); assert.notStrictEqual(judge(id, h, bad, a).grade, 'all'); });
}, 10));
test('a reading that is taken again replaces the bad one', () => only('ester', h => {
  const rows = notes('ester', h), a = answers('ester', h, rows), bad = E.row('ester', h, { flask: 'one', day: 10 }, 40); assert.strictEqual(judge('ester', h, [bad, ...rows], a).grade, 'all'); assert.notStrictEqual(judge('ester', h, [...rows, bad], a).grade, 'all');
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
test('iron: a bottle is not proved by the red tube alone when two bottles look the same there', () => only('iron', h => {
  const all = notes('iron', h), a = answers('iron', h, all), red = all.filter(r => r.w.tube === 'red'), v = judge('iron', h, red, a); v.marks.filter(m => 'ABCD'.includes(m.id)).forEach(m => assert.strictEqual(m.proved, ['alkali', 'water'].includes(h[m.id])));
}, 20));
test('cobalt: X stands between two baths whose shades can be told apart', () => only('cobalt', h => {
  const v = t => K.blue({ t, add: 'none' }), low = E.WARM.filter(t => t <= h.x).pop(), high = E.WARM.find(t => t > h.x); assert.ok(v(high) - v(low) > 1, h.x + ' ' + (v(high) - v(low)));
}));
test('ester: two days that give the same prove the end, also before day 7', () => {
  let all = 0, fine = 0;
  only('ester', (h, rnd) => {
    const rows = [E.row('ester', h, { flask: 'blank', day: 0 }, K.reading(E.run('ester', h, { flask: 'blank', day: 0 })))];
    for (const flask of ['one', 'two', 'three']) { let before = NaN; for (const day of [1, 2, 4, 7, 10]) { const v = Math.round((K.reading(E.run('ester', h, { flask, day })) + 0.06 * rnd() - 0.03) * 20) / 20; rows.push(E.row('ester', h, { flask, day }, v)); if (Math.abs(v - before) <= 0.051) break; before = v; } }
    all++; if (judge('ester', h, rows, answers('ester', h, rows)).grade === 'all') fine++;
    const early = rows.filter(r => r.w.flask === 'blank' || r.w.day <= 2); assert.ok(!judge('ester', h, early, {}).marks[0].proved);   // but not while it still changes
  }, 400); assert.ok(fine > 0.97 * all, `${fine} of ${all}`);
});
test('cobalt: any two baths around X will do when the line between them leads to it', () => {
  let all = 0, right = 0;
  only('cobalt', h => {
    const rows = notes('cobalt', h).filter(r => (r.w.add === 'none' && [0, 20, 40, 60, 80, 'X'].includes(r.w.t)) || r.w.t === 20), v = judge('cobalt', h, rows, answers('cobalt', h, rows)), x = v.marks.find(m => m.id === 'x'); all++; if (x.right) { right++; assert.ok(x.proved, JSON.stringify(h)); }
    const cold = rows.filter(r => r.w.t === 'X' || r.w.t <= h.x), y = judge('cobalt', h, cold, {}).marks.find(m => m.id === 'x'); assert.strictEqual(y.help.k, 'help.near');   // all on one side: no line leads to X
  }, 400); assert.ok(right > 0.97 * all, `${right} of ${all}`);
});
test('reverse: copper and chromate are always there, and one or two changes cannot be undone', () => only('reverse', h => { const l = Object.values(h); assert.ok(l.includes('copper') && l.includes('chromate') && new Set(l).size === 4); const n = l.filter(x => !K.undone(x)).length; assert.ok(n >= 1 && n <= 2); }));
test('ester: one filling of the burette is enough, and the last two tubes agree', () => only('ester', h => { for (const flask of E.FLASKS) for (const day of E.DAYS) { const v = K.titre({ flask, day, k: h.k, blank: h.blank }); assert.ok(v > 0.9 && v < 49, flask + day + v); } for (const f of ['one', 'two', 'three']) assert.ok(Math.abs(K.titre({ ...h, flask: f, day: 7 }) - K.titre({ ...h, flask: f, day: 10 })) < 0.05); }));
