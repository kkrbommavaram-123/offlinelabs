// Six practicals: a sound plan is praised, every fault costs something and is named. Run: node --test plan-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS;
const seeded = s => () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
const FINE = { thermo: 0.5, bubble: 1, dough: 1 };   // how finely a scale is read by eye
const notes = (id, h, plan, off = () => 0) => K.carry(id, h, plan).runs.map(r => E.row(id, h, plan, r.key, r.look ? r.read : r.read.map((v, j) => (FINE[r.inst[j]] ? Math.round((v + off(r.inst[j])) / FINE[r.inst[j]]) * FINE[r.inst[j]] : v))));
const answers = (id, h, plan, rows) => Object.fromEntries(P[id].ask.map(([q, a, d]) => [q, typeof a === 'string' ? E.number(id, h, plan, rows).toFixed(d) : a[0]]));
const judge = (id, h, plan, rows, a) => { const x = { id, h, plan, rows, answers: a }, marks = E.mark(x); return { marks, grade: E.grade(x, marks), slips: E.slips(x) }; };
const each = (f, times = 150) => { for (const id in P) { const rnd = seeded(id.length * 97 + id.charCodeAt(0)); for (let i = 0; i < times; i++) f(id, P[id].make(rnd), rnd); } };
// Every sound plan of a practical
const sounds = id => {
  if (id === 'solub') return [['water', 'warm', 'lot', 'filter', 'left'], ['water', 'warm', 'lot', 'filter', 'dish'], ['water', 'lot', 'warm', 'filter', 'left', 'dish'], ['lot', 'water', 'warm', 'filter', 'left'], ['warm', 'water', 'few'], ['water', 'warm', 'few', 'filter', 'dish']].map(steps => ({ steps }));
  if (id === 'make') return [['acid', 'warm', 'lots', 'filter', 'edge', 'blot'], ['acid', 'lots', 'warm', 'filter', 'slow', 'blot'], ['acid', 'warm', 'pinch', 'lots', 'filter', 'edge', 'blot']].map(steps => ({ steps }));
  const { fields, keep } = K.FAIR[id]; return Object.entries(fields).reduce((all, [f, [list, good]]) => all.flatMap(p => list.slice(0, good).map(v => ({ ...p, [f]: v }))), [keep ? { keep: keep[0].slice().reverse() } : {}]);
};

test('a careful student with a sound plan is always right', () => each((id, h) => { for (const plan of sounds(id)) { const rows = notes(id, h, plan), v = judge(id, h, plan, rows, answers(id, h, plan, rows)), m = E.marks(id, h, plan); assert.strictEqual(v.grade, 'all', id + JSON.stringify([plan, h, v.marks, E.faults(id, h, plan)])); assert.deepStrictEqual(v.slips, []); assert.strictEqual(m.got, m.most, id + JSON.stringify(plan)); } }, 200));
test('a student whose eye is a little off is still right', () => each((id, h, rnd) => { for (const plan of sounds(id)) { const rows = notes(id, h, plan, i => ({ thermo: 0.4, bubble: 0.49, dough: 0.49 })[i] * (2 * rnd() - 1)), v = judge(id, h, plan, rows, answers(id, h, plan, rows)); assert.strictEqual(v.grade, 'all', id + JSON.stringify([plan, h, v.marks, rows])); } }, 200));
test('two figures are enough, and a zero at the end does no harm', () => each((id, h) => {
  const plan = K.sound(id), rows = notes(id, h, plan), a = answers(id, h, plan, rows), q = E.NUMBER[id], v = E.number(id, h, plan, rows);
  for (const s of [String(Number(v.toPrecision(2))), a[q] + (a[q].includes('.') ? '0' : '.0'), v.toFixed(3)]) assert.strictEqual(judge(id, h, plan, rows, { ...a, [q]: s }).grade, 'all', id + ' ' + s + ' ' + v);
}));
test('every single fault in a fair test is found, and never praised', () => each((id, h) => {
  if (!K.isFair(id)) return; const { fields, keep } = K.FAIR[id], full = K.sound(id);
  const bad = Object.entries(fields).flatMap(([f, [list, good]]) => list.slice(good).map(v => [{ ...full, [f]: v }, `${f}.${v}`])).concat(keep ? [...keep[0].map(k => [{ ...full, keep: full.keep.filter(x => x !== k) }, 'keep.' + k]), ...keep[1].map(k => [{ ...full, keep: [...full.keep, k] }, 'keep.' + k])] : []);
  for (const [plan, fault] of bad) {
    assert.deepStrictEqual(E.faults(id, h, plan), [fault]); const c = K.carry(id, h, plan); if (c.stuck) continue;
    const rows = notes(id, h, plan), v = judge(id, h, plan, rows, answers(id, h, plan, rows)); assert.notStrictEqual(v.grade, 'all', id + fault);
  }
}, 20));
test('an unfair test hides the trend or turns it round, so that the student can see it', () => each((id, h) => {
  if (!K.isFair(id) || !K.FAIR[id].keep) return; const up = id !== 'dough', trend = plan => { const d = E.dots(id, h, plan, notes(id, h, plan)).map(p => p[1]); return d.every((v, i) => !i || (id === 'cool' ? v < d[i - 1] : up ? v > d[i - 1] : v < d[i - 1])); };
  assert.ok(trend(K.sound(id)), id + JSON.stringify(h)); assert.ok(!trend({ ...K.sound(id), keep: [] }), id); if (id !== 'dough') for (const k of K.FAIR[id].keep[0]) assert.ok(!trend({ ...K.sound(id), keep: K.sound(id).keep.filter(x => x !== k) }), id + k);
}));
test('steps: what is left out or done in the wrong order is found', () => {
  const h = { salt: 'chloride', t: 50, y: 70, s: 0.3 }, f = (id, ...steps) => E.faults(id, h, { steps });
  assert.deepStrictEqual(f('solub', 'half', 'warm', 'lot', 'filter', 'dish'), ['half']); assert.deepStrictEqual(f('solub', 'water', 'lot', 'filter', 'left'), ['nowarm']); assert.deepStrictEqual(f('solub', 'water', 'warm', 'lot', 'chill', 'filter', 'left'), ['chill']);
  assert.deepStrictEqual(f('solub', 'water', 'warm', 'little', 'filter', 'dish'), ['unsat']); assert.deepStrictEqual(f('solub', 'water', 'few', 'warm', 'filter', 'dish'), ['unsat']); assert.deepStrictEqual(f('solub', 'water', 'warm', 'lot', 'dish'), ['nofilter']); assert.deepStrictEqual(f('solub', 'water', 'warm', 'lot', 'filter'), ['nomass']);
  assert.deepStrictEqual(f('solub', 'water', 'boil', 'lot', 'filter', 'left'), ['boil']); assert.deepStrictEqual(f('solub', 'lot'), ['nowater']); assert.deepStrictEqual(f('solub', 'water'), ['nosolid']); assert.deepStrictEqual(f('solub', 'water', 'warm', 'filter', 'lot', 'left'), ['idle.filter']);
  assert.deepStrictEqual(f('make', 'tube', 'warm', 'lots', 'filter', 'edge', 'blot'), ['tube']); assert.deepStrictEqual(f('make', 'acid', 'lots', 'filter', 'edge', 'blot'), ['cold']); assert.deepStrictEqual(f('make', 'acid', 'lots', 'filter', 'warm', 'edge', 'blot'), ['idle.warm']); assert.deepStrictEqual(f('make', 'acid', 'warm', 'pinch', 'filter', 'edge', 'blot'), ['pinch']);
  assert.deepStrictEqual(f('make', 'acid', 'warm', 'lots', 'edge', 'blot'), ['nofilter']); assert.deepStrictEqual(f('make', 'acid', 'warm', 'lots', 'paper', 'edge', 'blot'), ['paper']); assert.deepStrictEqual(f('make', 'acid', 'warm', 'lots', 'filter', 'dry'), ['dry']); assert.deepStrictEqual(f('make', 'acid', 'warm', 'lots', 'filter', 'edge'), ['wet']); assert.deepStrictEqual(f('make', 'acid', 'warm', 'lots', 'filter', 'blot'), ['nocrystals']);
  assert.deepStrictEqual(f('make', 'lots'), ['noacid']); assert.deepStrictEqual(f('make', 'acid', 'warm'), ['nooxide']);
});
test('steps: any order of any cards ends in a clear state, and full marks without a fault only for a sound plan', () => {
  const rnd = seeded(5); for (let i = 0; i < 20000; i++) for (const id of ['solub', 'make']) {
    const steps = K.DECK[id].slice().sort(() => rnd() - 0.5).slice(0, 1 + Math.floor(rnd() * 9)), h = P[id].make(rnd), c = K.carry(id, h, { steps }), m = E.marks(id, h, { steps });
    assert.ok(c.runs.every(r => r.look || r.read.every(v => Number.isFinite(v) && v >= 0)), JSON.stringify([steps, c.runs])); if (c.stuck) assert.ok(c.faults.length, JSON.stringify(steps) + c.stuck); if (!c.faults.length) { assert.strictEqual(m.got, 6, id + steps); assert.ok(!c.stuck); const plan = { steps }, rows = notes(id, h, plan); assert.strictEqual(judge(id, h, plan, rows, answers(id, h, plan, rows)).grade, 'all', JSON.stringify([steps, h])); }
  }
});
test('a wrong note is never praised, and a new reading replaces it', () => each((id, h) => {
  const plan = K.sound(id), rows = notes(id, h, plan), a = answers(id, h, plan, rows); K.carry(id, h, plan).runs.forEach((r, i) => {
    const wrong = E.row(id, h, plan, r.key, r.look ? [r.look.find(v => v !== r.read[0])] : r.read.map((v, j) => v + 6 * K.INST[r.inst[j]].near)); assert.ok(!wrong.ok); assert.notStrictEqual(judge(id, h, plan, [...rows, wrong], a).grade, 'all'); assert.strictEqual(judge(id, h, plan, [wrong, ...rows], a).grade, 'all');
  });
}, 10));
test('every known slip is wrong, and is named', () => each((id, h) => { for (const plan of sounds(id)) {
  const rows = notes(id, h, plan), a = answers(id, h, plan, rows), q = E.NUMBER[id]; for (const [v, key] of E.mistakes(id, h, plan, rows)) { const x = judge(id, h, plan, rows, { ...a, [q]: String(Number(v.toFixed(4))) }); assert.strictEqual(x.grade, 'not', `${id} ${key} ${v} ${a[q]} ${JSON.stringify([plan, h])}`); assert.ok(x.slips.includes(`slip.${id}.${key}`), id + key + x.slips); }
} }, 60));
test('every wrong choice and every wild number is wrong, and gets a reason', () => each((id, h) => {
  const plan = K.sound(id), rows = notes(id, h, plan), a = answers(id, h, plan, rows); for (const [q, list] of P[id].ask) for (const v of typeof list === 'string' ? [0.3, 1.7, 4].map(f => String(a[q] * f)) : list.slice(1)) { const x = judge(id, h, plan, rows, { ...a, [q]: v }); assert.ok(x.grade === 'not' && x.slips.length === 1, id + q + v); }
}, 10));
test('a plan at the wrong temperature: the number follows from the notes, but is not right', () => {
  const h = { salt: 'nitrate', t: 50, s: 0.3 }, plan = { steps: ['water', 'lot', 'filter', 'left'] }, rows = notes('solub', h, plan), v = judge('solub', h, plan, rows, { mass: '31.6', sure: 'stays', early: 'low' }); assert.ok(v.marks[0].own && !v.marks[0].right);
});
test('steps: a step at the wrong place is named, and nothing asks for a step that is there already', () => {
  const h = { salt: 'chloride', t: 50, y: 70, s: 0.3 }, f = (id, ...steps) => E.faults(id, h, { steps }), is = (id, steps, ...want) => assert.deepStrictEqual(f(id, ...steps.split(' ')), want, steps);
  is('solub', 'water lot filter warm left', 'idle.warm'); is('solub', 'water warm lot filter left water', 'idle.water'); is('solub', 'water few warm', 'idle.warm'); is('solub', 'water warm lot filter little dish', 'late'); is('solub', 'water lot chill filter left', 'nowarm'); is('solub', 'boil water lot filter left', 'boil'); is('solub', 'water warm lot left filter', 'nomass');
  is('solub', 'water warm few'); is('solub', 'water warm few chill'); is('solub', 'water warm lot filter chill dish'); is('solub', 'warm water lot filter left');   // sound in another way
  is('make', 'warm acid lots filter edge blot', 'idle.warm'); is('make', 'acid lots filter warm edge blot', 'idle.warm'); is('make', 'acid warm lots filter blot edge', 'idle.blot'); is('make', 'acid filter warm lots edge blot', 'idle.filter'); is('make', 'edge acid warm lots filter', 'idle.edge');
  is('make', 'acid warm lots filter pinch edge blot', 'late'); is('make', 'acid warm lots filter edge blot pinch', 'late'); is('make', 'acid warm dry lots filter edge blot', 'danger'); is('make', 'acid edge warm lots filter blot', 'danger'); is('make', 'acid warm pinch lots filter edge blot');
  assert.strictEqual(K.carry('make', h, { steps: ['acid', 'warm', 'lots', 'filter', 'pinch', 'edge', 'blot'] }).runs.find(r => r.key === 'crystals').read[0], 'specks');
});
// The rules of a sound plan once more, written down apart from the kernel
test('steps: whatever is praised follows the rules', () => {
  const rnd = seeded(11), seen = { solub: 0, make: 0 }; for (let i = 0; i < 60000; i++) for (const id of ['solub', 'make']) {
    const steps = [...K.SOUND[id], ...K.DECK[id].filter(k => !K.SOUND[id].includes(k) && rnd() < 0.15)].filter(() => rnd() > 0.05).map((k, n) => [k, n + 2.5 * rnd()]).sort((a, b) => a[1] - b[1]).map(x => x[0]), at = k => (steps.includes(k) ? steps.indexOf(k) : Infinity), h = P[id].make(rnd);
    if (E.faults(id, h, { steps }).length) continue; seen[id]++;
    if (id === 'make') { const end = Math.min(at('edge'), at('slow')); assert.ok(at('acid') < at('warm') && at('warm') < at('filter') && at('lots') < at('filter') && at('filter') < end && end < at('blot') && at('blot') < Infinity && ['tube', 'paper', 'dry'].every(k => at(k) === Infinity) && (at('pinch') === Infinity || at('pinch') < at('filter')), steps.join(' ')); }
    else { const end = Math.min(at('filter'), steps.length), solid = Math.min(at('lot'), at('few')); assert.ok(at('water') < end && solid < end && at('warm') < end && at('half') === Infinity, steps.join(' ')); if (at('filter') === Infinity) assert.ok(at('warm') < at('few') && at('few') < Infinity && at('dish') === Infinity, steps.join(' ')); else assert.ok(Math.min(at('left'), at('dish')) > end && ['lot', 'few', 'little'].every(k => at(k) === Infinity || at(k) < end) && !(at('chill') > at('warm') && at('chill') < end) && !(at('boil') < end), steps.join(' ')); }
  }
  assert.ok(seen.make > 200 && seen.solub > 200, JSON.stringify(seen));
});
test('a plan that gives no result, or that compares nothing, gets at most 3 marks', () => {
  each((id, h, rnd) => {
    if (K.isFair(id)) { const { fields } = K.FAIR[id]; for (const [f, [all]] of Object.entries(fields)) for (const v of all) { const plan = { ...K.sound(id), [f]: v }; if (K.carry(id, h, plan).stuck || v === 'one') assert.ok(E.marks(id, h, plan).got <= 3, id + f + v); } return; }
    const steps = K.DECK[id].slice().sort(() => rnd() - 0.5).slice(0, 7), plan = { steps }; if (K.carry(id, h, plan).stuck) assert.ok(E.marks(id, h, plan).got <= 3, steps);
  }, 400);
  assert.strictEqual(E.marks('solub', { salt: 'chloride', t: 50 }, { steps: ['water', 'warm', 'lot', 'filter'] }).got, 3); assert.strictEqual(E.marks('wind', { base: 50, s: 0 }, { ...K.sound('wind'), how: 'last' }).got, 3); assert.strictEqual(E.marks('lamp', { amps: 0.4, s: 0 }, { ...K.sound('lamp'), circuit: 'swap' }).got, 3);
});
