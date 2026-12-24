// The chemistry of the nine benches. Run: node --test mixtures-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');

// Counts the atoms and the charges on one side of an equation. R stands for a long chain, and counts as one atom.
const DIGIT = '₀₁₂₃₄₅₆₇₈₉', POWER = '⁰¹²³⁴⁵⁶⁷⁸⁹', num = s => Number([...(s || '₁')].map(c => DIGIT.indexOf(c)).join(''));
function count(side) {
  const total = {}; let charge = 0;
  for (const part of side.split(' + ')) {
    const [, n, body] = part.match(/^(\d*)(.*)$/), k = Number(n || 1), sign = body.match(/([²³⁴]?)([⁺⁻])$/);
    if (sign) charge += k * (sign[1] ? POWER.indexOf(sign[1]) : 1) * (sign[2] === '⁺' ? 1 : -1);
    const read = (s, f) => {
      for (const open of [/\[([^\]]+)\]([₀-₉]*)/g, /\(([^()]+)\)([₀-₉]*)/g]) s = s.replace(open, (_, a, b) => { read(a, f * num(b)); return ''; });
      for (const [, el, m] of s.matchAll(/([A-Z][a-z]?)([₀-₉]*)/g)) total[el] = (total[el] || 0) + f * num(m);
    };
    read(body.replace(/[²³⁴]?[⁺⁻]$/, ''), k);
  }
  return { total: Object.fromEntries(Object.entries(total).sort()), charge };
}
const balanced = eq => { const [a, b] = eq.split(' → ').map(count); assert.deepStrictEqual(a, b, eq); };

test('every equation has the same atoms and charges on both sides', () => {
  const found = [{ kind: 'split', mixture: 'amSalt', method: 'sublime' }, { kind: 'sol', what: 'iron', water: 'boil', look: 'see' }, { kind: 'dialysis', test: 'silver', water: 'fresh', n: 1, need: 5 }, { kind: 'water', dose: 30, best: 30, step: 'stand', test: 'ntu' }].map(K.equation);
  found.forEach(e => { const sides = e.split(' → '); sides.slice(1).forEach((x, i) => balanced(sides[i] + ' → ' + x)); });
  assert.strictEqual(K.equation({ kind: 'dialysis', test: 'silver', water: 'fresh', n: 5, need: 5 }), null); assert.throws(() => balanced('FeCl₃ + 3H₂O → Fe(OH)₃ + HCl'));
});

test('solution, colloid, suspension: light parts the first two, filter paper and time part the last two', () => {
  for (const s of K.SAMPLES) {
    const type = K.TYPE[s], first = t => K.see(s, t)[0]; assert.strictEqual(first('beam'), type === 'solution' ? 'beam.none' : 'beam.path', s);
    assert.strictEqual(first('filter'), type === 'suspension' ? 'paper.solid' : 'paper.clean', s); assert.strictEqual(first('stand'), type === 'suspension' ? 'sinks' : 'stays', s);
  }
  assert.strictEqual(K.SAMPLES.length, 9); for (const t of K.TYPES) assert.strictEqual(K.SAMPLES.filter(s => K.TYPE[s] === t).length, 3);
  for (const s of ['starch', 'eggWhite']) assert.ok(K.see(s, 'look').includes('clear'), s);   // a thin colloid can look clear
});

test('one method for each mixture, and each method is needed', () => {
  for (const m of K.MIXTURES) assert.strictEqual(K.METHODS.filter(x => K.split({ mixture: m, method: x })[0] !== 'part.still').length, 1, m);
  assert.deepStrictEqual([...new Set(K.MIXTURES.map(m => K.BEST[m][0]))].sort(), [...K.METHODS].sort());
});

test('paper: a spot never passes the solvent, and the two spots of a mixture can be told apart', () => {
  for (const kind in K.PAPER) for (const [a, b] of K.pairs(kind)) for (let front = 80; front <= 94; front += 0.5) {
    const at = read => K.travel({ kind, X: [a, b], front, spray: 'bare', read }), low = at('low'), high = at('high'); assert.ok(low > 0 && high < front && high - low > 9, kind + a + b);
    assert.strictEqual(low, at(a)); assert.strictEqual(high, at(b)); assert.ok(Math.abs(high / front - K.PAPER[kind].rf[b]) < 0.002);
  }
  assert.ok(!K.seenOn({ kind: 'amino', spray: 'bare', read: 'low' })); assert.ok(K.seenOn({ kind: 'amino', spray: 'ninhydrin', read: 'low' })); assert.ok(K.seenOn({ kind: 'ions', spray: 'bare', read: 'front' }));
});

test('salt breaks a lyophobic sol only, and both sols need boiling water', () => {
  for (const sol of K.SOLS) assert.deepStrictEqual(K.sol({ what: 'ready', sol, look: 'drops' }), [K.PHOBIC[sol] ? 'flakes' : 'none'], sol);
  const at = (what, water, look) => K.sol({ what, water, look })[0]; assert.strictEqual(at('iron', 'boil', 'see'), 'red'); assert.strictEqual(at('iron', 'cold', 'see'), 'yellow'); assert.strictEqual(at('iron', 'cold', 'beam'), 'beam.none');
  assert.strictEqual(at('iron', 'boil', 'drops'), 'flakes'); assert.strictEqual(at('starch', 'boil', 'drops'), 'none'); assert.strictEqual(at('starch', 'cold', 'see'), 'sinks');
});

test('dialysis: clean exactly on time in fresh water, and never in the same water', () => {
  for (const need of K.NEEDS) for (const n of K.HALVES) {
    const c = water => K.dialysis({ need, n, water, test: 'silver' })[0]; assert.strictEqual(c('fresh') === 'none', n >= need, need + ' ' + n); assert.strictEqual(c('same'), 'solid.white');
    assert.ok(K.chloride({ need, n, water: 'fresh' }) >= 0);
  }
  // No chloride is made or lost: what has left the bag in all the troughs is never more than what was in it
  for (const need of K.NEEDS) assert.ok(K.HALVES.reduce((a, n) => a + K.chloride({ need, n, water: 'fresh' }) * 1000, 0) <= 0.034 * 100 + 1e-9);
});

test('emulsifiers hold oil and water together many times longer, and nothing else does', () => {
  for (const oil in K.OILS) for (const agent in K.AGENTS) for (const speed of [0.8, 1, 1.2]) { const f = K.apart({ agent, oil, speed }) / K.apart({ agent: 'nothing', oil, speed }); assert.ok(K.holds(agent) ? f > 10 : f > 0.8 && f < 1.25, agent + oil + f); }
  assert.deepStrictEqual(Object.keys(K.AGENTS).filter(K.holds), ['soap', 'detergent', 'eggYolk']);
});

test('alum: one best dose, and never cloudier than the mud itself', () => {
  for (const best of [20, 30, 40, 50]) {
    const c = K.DOSES.map(dose => K.cloud({ dose, best, step: 'stand' })), i = K.DOSES.indexOf(best); assert.strictEqual(Math.min(...c), c[i]); assert.ok(c[i - 1] - c[i] > 3 && c[i + 1] - c[i] > 3); assert.ok(c.every(x => x <= c[0]), String(c));
    c.forEach((x, k) => { if (k) assert.ok(k <= i ? x < c[k - 1] : x > c[k - 1]); });
  }
  const at = (step, t) => K.water({ step, test: t })[0]; assert.strictEqual(at('sand', 'smell'), 'smell.mud'); assert.strictEqual(at('carbon', 'smell'), 'smell.none'); assert.strictEqual(at('carbon', 'germs'), 'germs.few'); assert.strictEqual(at('chlorine', 'germs'), 'germs.none');
});
