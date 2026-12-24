// Seven practicals: careful students are praised, careless ones are not and hear why. Run: node --test catalyst-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS;
const seeded = s => () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
const setups = p => p.fields.reduce((all, [f, list]) => all.flatMap(w => list.map(v => ({ ...w, [f]: v }))), [{}]);
const DIGITS = { time: 1, gas: 0, mass: 2, foam: 0, shade: 0 };
// Every reading of a student who reads each scale to its smallest mark. late(d): how many seconds after the blue the clock is stopped
const notes = (id, h, late = () => 0.3) => setups(P[id]).map(w => { const b = P[id].bench(h, w), time = E.TIMED[b.kind] ? K.due(b) + late(K.due(b)) : undefined, r = E.run(id, h, w, time), v = K.reading(r); return E.row(id, h, w, typeof v === 'number' ? Number(v.toFixed(DIGITS[K.inst(r)])) : v, time); });
const answers = (id, h, rows) => { const own = P[id].own(h, rows); return Object.fromEntries(P[id].ask(h).map(([q, a, truth, d]) => [q, typeof a === 'string' ? own[q].toFixed(d) : truth])); };
const judge = (id, h, rows, a) => { const x = { id, h, rows, answers: a }, marks = E.mark(x); return { marks, grade: E.grade(x, marks), slips: E.slips(x) }; };
const each = (f, times = 150) => { for (const id in P) { const rnd = seeded(id.length * 97 + id.charCodeAt(0)); for (let i = 0; i < times; i++) f(id, P[id].make(rnd), rnd); } };
const only = (want, f, times) => each((id, h, rnd) => { if (id === want) f(h, rnd); }, times);

test('a careful student is always right', () => each((id, h, rnd) => { const rows = notes(id, h, () => 0.1 + rnd() * 0.7), v = judge(id, h, rows, answers(id, h, rows)); assert.strictEqual(v.grade, 'all', id + JSON.stringify(h) + JSON.stringify(v.marks)); assert.deepStrictEqual(v.slips, []); }, 400));
test('a student who stops every clock as late as is allowed is still right', () => each((id, h) => { const rows = notes(id, h, d => K.slack(d) - 0.05); assert.strictEqual(judge(id, h, rows, answers(id, h, rows)).grade, 'all', id + JSON.stringify(h)); }));
test('a clock stopped too early or too late is noticed', () => each((id, h) => {
  if (!E.TIMED[P[id].kind]) return; const w = { v: 10 }, d = K.due(P[id].bench(h, w)), off = s => { const r = E.row(id, h, w, Number((d + s).toFixed(1)), d + s); assert.strictEqual(r.ok, !r.off); return r.off; };
  assert.deepStrictEqual([off(-0.5), off(0.2), off(K.slack(d) + 0.2)], [-1, 0, 1]);
}, 30));
test('right answers without readings are not proved', () => each((id, h) => { const v = judge(id, h, [], answers(id, h, notes(id, h))); assert.strictEqual(v.grade, 'some'); for (const m of v.marks) { assert.strictEqual(m.proved, !m.help); assert.strictEqual(m.proved, m.know); } }, 20));
test('the help leads to a full proof', () => each((id, h) => {
  const all = notes(id, h), a = answers(id, h, all), rows = []; let v, n = 0;
  while ((v = judge(id, h, rows, a)).grade === 'some' && n++ < 12) {
    const x = v.marks.find(m => !m.proved).help, add = w => { const r = all.find(q => !rows.includes(q) && Object.keys(w).every(k => q.w[k] === w[k])); assert.ok(r, id + JSON.stringify(x)); rows.push(r); }, f = P[id].fields[0][0];
    if (x.k === 'help.x') add({ [f]: 'X' }); else if (x.k === 'help.pair') { assert.strictEqual(x.b, 2 * x.a); [x.a, x.b].forEach(v => { assert.ok(P[id].fields[0][1].includes(v), id + v); if (!rows.some(r => r.w[f] === v)) add({ [f]: v }); }); }
    else if (x.k === 'help.three') add({}); else if (x.k === 'help.gas') add({ p: x.u, see: x.w }); else if (x.k === 'help.mass') add({ p: 'PQR'.split('').find(u => h[u] === 'good'), see: 'mass' });
    else if (x.k === 'help.minute') add({ t: x.t }); else if (x.k === 'help.splint') add({ tube: K.TISSUES.find(u => u !== h.boiled), see: 'splint' }); else if (x.k === 'help.foam') add({ tube: x.u, see: 'foam' });
    else if (x.k === 'help.both') ['A', 'B'].forEach(box => { if (!rows.some(r => r.w.box === box && r.w.t === x.t)) add({ box, t: x.t }); }); else if (x.k === 'help.wash') add({ box: x.u, t: x.t }); else assert.fail(x.k);
  }
  assert.strictEqual(v.grade, 'all', id);
}, 25));
test('a wrong note is never praised', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); rows.forEach((r, i) => { const bad = rows.slice(); bad[i] = E.row(id, h, r.w, typeof r.read === 'number' ? r.read + 5 : 'dies', r.time); assert.notStrictEqual(judge(id, h, bad, a).grade, 'all'); });
}, 10));
test('a reading that is taken again replaces the bad one', () => only('iodide', h => {
  const rows = notes('iodide', h), a = answers('iodide', h, rows), early = E.row('iodide', h, { v: 5 }, 3, 3); assert.strictEqual(judge('iodide', h, [early, ...rows], a).grade, 'all'); assert.notStrictEqual(judge('iodide', h, [...rows, early], a).grade, 'all');
}, 10));
test('every known slip is wrong, and is named', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); for (const [q, v, key] of P[id].slips(h, rows, P[id].own(h, rows))) {
    const x = judge(id, h, rows, { ...a, [q]: String(Number(v.toFixed(3))) });
    assert.strictEqual(x.grade, 'not', id + ' ' + q + ' ' + key + ' ' + v + JSON.stringify(h)); assert.ok(x.slips.includes(key), id + ' ' + q + ' ' + key + ' ' + v);
  }
}, 100));
test('every wrong choice is wrong, and gets a reason', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); for (const [q, list, right] of P[id].ask(h)) if (typeof list !== 'string') { assert.ok(list.includes(right)); for (const v of list) if (v !== right) { const x = judge(id, h, rows, { ...a, [q]: v }); assert.strictEqual(x.grade, 'not'); assert.ok(x.slips.length && x.slips.every(Boolean), id + q + v); } }
}, 10));
test('every wrong number gets a reason, or is said to follow from the notes', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); for (const [q, unit, right] of P[id].ask(h)) if (typeof unit === 'string') for (const f of [0.3, 0.7, 1.4, 4]) { const x = judge(id, h, rows, { ...a, [q]: String(right * f) }); assert.ok(x.grade === 'not' && x.slips.length, id + q + f); }
}, 10));
test('iodide: the strength of X follows from three volumes and X, and never from the wrong side of the division', () => only('iodide', h => {
  const all = notes('iodide', h), rows = all.filter(r => [5, 15, 25, 'X'].includes(r.w.v)), two = all.filter(r => [10, 15, 'X'].includes(r.w.v)), v = judge('iodide', h, rows, { c: P.iodide.own(h, rows).c.toFixed(3), twice: 'double', job: 'eats' }); assert.ok(v.marks[0].right && v.marks[0].proved && v.marks[1].proved);   // three points on a line through zero also show what twice as much does
  const w = judge('iodide', h, two, { twice: 'double' }); assert.ok(!w.marks[1].proved && w.marks[1].help.k === 'help.pair');
}));
test('tissue: the tallest foam is not the best enzyme for each gram, unless it is said why', () => only('tissue', h => {
  const f = u => K.foam(P.tissue.bench(h, { tube: u, see: 'foam' })); assert.strictEqual(f(h.boiled), 0); K.TISSUES.forEach(u => { if (u !== h.boiled) assert.ok(f(u) >= 14 && f(u) <= 60, u + f(u)); });
  if (h.boiled !== 'potato') { assert.strictEqual(K.TISSUES.reduce((a, u) => (f(u) > f(a) ? u : a)), 'potato'); assert.notStrictEqual(E.top(h), 'potato'); } assert.strictEqual(E.top(h), h.boiled === 'liver' ? 'leaf' : 'liver');
}));
test('wash: the best temperature stands out from the ones beside it, even when a shade is misread by one', () => only('wash', h => {
  const s = t => K.shade({ t, bio: true, best: h.best }), other = t => K.shade({ t, bio: false }); assert.ok(s(h.best - 10) - s(h.best) > 1.7 && s(h.best + 10) - s(h.best) > 1.7, h.best); E.WARM.forEach(t => { assert.ok(s(t) >= 0.5 && other(t) <= 10); }); assert.ok(other(h.best) - s(h.best) > 4); assert.ok(other(80) < other(20));
}, 20));
test('the answers fit on the bench', () => {
  only('iodate', h => { const v = P.iodate.ask(h)[0][2]; assert.ok(v > 10.5 && v < 39.5, 'volume ' + v); E.IODATE.forEach(x => assert.ok(K.flashTime({ v: x, f: h.f }) < 110)); });
  only('iodide', h => { assert.ok(h.c * 250 >= 7 && h.c * 250 <= 23); E.VOL.forEach(v => { const t = K.blueTime({ v, c: 0.1, t: h.t }); assert.ok(t > 14 && t < 150, 'time ' + t); }); });
  only('powder', h => { const V = k => s => K.oxygen({ top: h.top, k }, s); assert.ok(V(h.fast)(60) > 5 * V(h.slow)(60) && V(h.slow)(60) >= 4, 'minute'); assert.ok(h.top - V(h.slow)(3600) < 0.5); });
  only('loss', h => { const g = t => K.grams({ start: h.start, lost: h.lost, k: h.k }, t); assert.ok(Math.abs(g(8) - g(10)) < 0.0101); assert.ok(Math.abs(h.start - g(8) - h.lost) < 0.0101, 'not finished'); assert.ok(h.lost * 100 / 44 < 2.8); });
  only('discs', h => { assert.ok(h.x % 2 === 1 && h.a * 12 < 32); });
});
