// Six practicals: careful students are praised, careless ones are not and hear why. Run: node --test weigh-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS;
const seeded = s => () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
const read = (i, v) => (i === 'mass' ? Number(v.toFixed(2)) : Math.round(v * 2) / 2);
const setups = id => (id === 'mass' ? [{ mix: 'soda', neck: 'open' }, { mix: 'soda', neck: 'closed' }, { mix: 'barium', neck: 'closed' }] : [{}]);

// Every reading of every instrument, off by at most err
function notes(id, h, err = () => 0) {
  const p = P[id], out = [];
  for (const w of setups(id)) for (let n = 0; n <= K.LAST[p.kind]; n++) for (const i of K.INST[p.kind]) out.push(E.row(id, h, w, n, i, read(i, K.reading(p.bench(h, w, n), i) + (i === 'mass' ? 0 : err(i)))));
  return out;
}
function answers(id, h, rows) {   // what the student works out from the notes
  const p = P[id], r = p.slots.map(([n, inst, w]) => { const l = rows.filter(x => x.inst === inst && (!w || E.same(x.w, w)) && (n === 'end' || x.n === n)); return l.length ? l[l.length - 1].read : NaN; }), a = p.work(h, r);
  return Object.fromEntries(p.ask.map(([q, u, d]) => [q, typeof u === 'string' ? String(Number(a[q].toFixed(d))) : d]));
}
const judge = (id, h, rows, a) => { const x = { id, h, rows, answers: a }, marks = E.mark(x); return { marks, grade: E.grade(x, marks), slips: E.slips(x) }; };
const each = (f, times = 150) => { for (const id in P) { const rnd = seeded(id.length * 97 + id.charCodeAt(0)); for (let i = 0; i < times; i++) f(id, P[id].make(rnd), rnd); } };

test('a careful student is always right, even when each reading is a little off', () => each((id, h, rnd) => {
  let rows; do rows = notes(id, h, i => (rnd() * 2 - 1) * K.NEAR[i]); while (!rows.every(r => r.ok));
  const v = judge(id, h, rows, answers(id, h, rows)); assert.strictEqual(v.grade, 'all', id + JSON.stringify(h) + JSON.stringify(v.marks)); assert.deepStrictEqual(v.slips, []);
}));
test('whoever stops too early proves nothing, and hears that the change was still going on', () => each((id, h) => {
  if (!P[id].slots.some(s => s[0] === 'end')) return; let n = 0; while (!E.steady(id, h, n)) n++;
  const rows = notes(id, h).filter(r => r.n < n), v = judge(id, h, rows, answers(id, h, notes(id, h))); assert.strictEqual(v.grade, 'some'); assert.ok(v.slips.includes(id === 'air' ? 'slip.early' : 'slip.wet'));
}));
test('the share of oxygen: reading to whole marks and stopping at two equal readings is right, for every volume at the start', () => {
  for (let air = 60; air <= 80; air++) for (const step of [1, 0.5]) {
    const h = { air }, rows = []; let n = -1;
    do { n++; const v = K.reading(P.air.bench(h, {}, n), 'vol'); rows.push(E.row('air', h, {}, n, 'vol', Math.round(v / step) * step)); } while (n < 1 || rows[n].read !== rows[n - 1].read);
    const a = answers('air', h, rows), v = judge('air', h, rows, a); assert.strictEqual(v.grade, 'all', air + ' ' + step); assert.deepStrictEqual(v.slips, []); assert.ok(a.share >= 19 && a.share <= 23, a.share);
    const mixed = judge('air', h, rows, { ...a, share: a.used }); assert.strictEqual(mixed.grade, 'not', 'cm³ written as the percentage, ' + air); assert.ok(mixed.slips.includes('slip.volume'));
  }
});
test('right answers without the readings are not proved', () => each((id, h) => {
  const all = notes(id, h), a = answers(id, h, all); assert.strictEqual(judge(id, h, all.filter(r => r.n > 0), a).grade, 'some'); assert.strictEqual(judge(id, h, [], a).grade, 'some');
}));
test('a wrong note is never praised, even when nothing depends on it', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); for (const i of [0, rows.length - 1, Math.floor(rows.length / 2)]) { const bad = rows.slice(), r = bad[i]; bad[i] = E.row(id, h, r.w, r.n, r.inst, r.read + 7); assert.notStrictEqual(judge(id, h, bad, a).grade, 'all'); }
}, 20));
test('every known slip is wrong, and is named', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows), r = P[id].slots.map(([n, inst, w]) => { const l = rows.filter(x => x.inst === inst && (!w || E.same(x.w, w)) && (n === 'end' || x.n === n)); return l[l.length - 1].read; });
  for (const [q, v, key] of P[id].slips(h, r, P[id].work(h, r))) { const x = judge(id, h, rows, { ...a, [q]: String(Number(v.toPrecision(4))) }); assert.strictEqual(x.grade, 'not', id + q + key); assert.ok(x.slips.includes(key), id + ' ' + q + ' ' + key); }
}, 40));
test('every wrong choice is wrong, and gets a reason', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); for (const [q, list, right] of P[id].ask) if (typeof list !== 'string') for (const v of list) if (v !== right) { const x = judge(id, h, rows, { ...a, [q]: v }); assert.strictEqual(x.grade, 'not'); assert.ok(x.slips.length, id + q + v); }
}, 5));
test('a heat for 1 mol may be written with a minus sign, as ΔH, but no other number', () => each((id, h) => {
  const rows = notes(id, h), a = answers(id, h, rows); for (const [q, u] of P[id].ask) if (typeof u === 'string') { const v = judge(id, h, rows, { ...a, [q]: String(-a[q]) }); assert.strictEqual(v.grade, q === P[id].minus ? 'all' : 'not', id + q); if (q !== P[id].minus) assert.ok(v.slips.includes('slip.minus')); }
}, 10));
test('working that follows from a wrong reading is seen', () => {
  const h = P.swap.make(seeded(3)), rows = [E.row('swap', h, {}, 0, 'temp', h.room), E.row('swap', h, {}, 1, 'temp', 60)], v = judge('swap', h, rows, answers('swap', h, rows)); assert.ok(v.marks[0].own && !v.marks[0].right); assert.strictEqual(v.grade, 'not');
});
test('the answers are the ones in the books', () => {
  each((id, h) => {
    const a = E.solution(id, h);
    if (id === 'air') assert.ok(Math.abs(a.share - 21) < 0.5); if (id === 'crystal') assert.ok(Math.abs(a.x - K.SALTS[h.salt].x) < 0.15, h.salt + a.x);
    if (id === 'oxide') assert.ok(Math.abs(a.nMg / a.nO - 1) < 0.03); if (id === 'swap') assert.ok(a.perMol < K.SWAP[h.metal] && a.perMol > 0.9 * K.SWAP[h.metal]);
    if (id === 'fuel') { assert.ok(a.perMol > 0.5 * K.FUELS[h.fuel].burns && a.perMol < 0.65 * K.FUELS[h.fuel].burns); assert.ok(h.room + h.warm < 70); }
  });
});
