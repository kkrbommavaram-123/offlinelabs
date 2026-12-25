// What the pictures show, without a browser. Run: node --test plan-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const D = require('../src/draw.js');
const { PRACTICALS: P } = require('../src/practicals.js');

function pen() {   // a canvas that only writes down what is asked of it
  const log = [], grad = { addColorStop: (...a) => log.push(['stop', ...a]) }, own = { measureText: s => ({ width: String(s).length * 8 }) };
  return { log, c: new Proxy(own, { get: (o, k) => (k in o ? o[k] : (...a) => { log.push([k, ...a]); return /Gradient/.test(k) ? grad : undefined; }), set: (o, k, v) => { log.push([k, v === grad ? 'gradient' : v]); return true; } }) };
}
const picture = (id, h, plan, more, g) => { const { c, log } = pen(), x = K.carry(id, h, plan); D.bench(c, g || D.TALL, Object.assign({ id, h, plan, x, sel: null, n: 0, q: 0, busy: false }, more), 1); return JSON.stringify(log); };
const words = s => JSON.parse(s).filter(x => x[0] === 'fillText').map(x => x[1]);
// Many plans of every kind, good and bad
const plans = id => {
  if (!K.isFair(id)) { const deck = K.DECK[id], some = []; let a = 5; const rnd = () => (a = (a * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 60; i++) some.push({ steps: deck.slice().sort(() => rnd() - 0.5).slice(0, 1 + Math.floor(rnd() * 8)) }); return [K.sound(id), K.empty(id), ...some]; }
  const { fields, keep } = K.FAIR[id], full = K.sound(id); return [full, K.empty(id), ...Object.keys(fields).map(f => ({ ...full, [f]: null })), ...Object.entries(fields).flatMap(([f, [list]]) => list.map(v => ({ ...full, [f]: v }))), ...(keep ? [[], ...keep[0].map(k => keep[0].filter(x => x !== k))].map(k => ({ ...full, keep: k })) : [])];
};

test('before the start the picture tells nothing: it is the same for every plan and every hidden value', () => {
  for (const id in P) { const seen = new Set(plans(id).flatMap(plan => Array.from({ length: 4 }, () => picture(id, P[id].make(Math.random), plan)))); assert.strictEqual(seen.size, 1, id); }
});
test('every bench can be drawn at any moment, on a phone and on a wide screen', () => {
  for (const id in P) for (const plan of plans(id).filter(p => K.ready(id, p))) { const h = P[id].make(Math.random), runs = K.carry(id, h, plan).runs; for (const g of [D.TALL, D.WIDE]) for (const at of [{}, { q: 0.02, busy: true }, { q: 0.5, busy: true }, { q: 0.99, busy: true }, ...(runs.length ? runs : [{ key: null }]).map(r => ({ n: 1, sel: r.key }))]) assert.ok(!/null|undefined|NaN/.test(picture(id, h, plan, at, g)), id + JSON.stringify([plan, at])); }
});
test('while the helper is at work, no reading can be seen', () => {
  for (const id in P) { const h = P[id].make(Math.random), plan = K.sound(id); for (const r of K.carry(id, h, plan).runs) if (!r.look) for (const v of r.read) if (!['wind', 'dough'].includes(id)) assert.ok(!words(picture(id, h, plan, { q: 0.9, busy: true, sel: r.key })).some(w => w.startsWith(String(v))), id + v); }
});
test('a display shows the reading, and a scale has it at the mark', () => {
  for (const id in P) for (const plan of plans(id).filter(p => K.ready(id, p)).slice(0, 20)) { const h = P[id].make(Math.random), c = K.carry(id, h, plan); if (c.stuck) continue;
    for (const r of c.runs) { const w = words(picture(id, h, plan, { n: 1, sel: r.key })); if (!r.look) r.inst.forEach((i, j) => { if (K.INST[i].step) assert.ok(w.some(x => x.startsWith(r.read[j].toFixed({ watch: 0, volt: 2, amp: 3, balance: 1 }[i]) + ' ')), id + r.read[j] + w); else assert.ok(w.some(x => /^\d+$/.test(x) && Math.abs(Number(x) - r.read[j]) <= 6), `${id} no number near ${r.read[j]}: ${w}`); }); } }
});
test('things that can be told apart look different', () => {
  const h = { y: 70, s: 0.3 }, look = (key, ...steps) => picture('make', h, { steps }, { n: 1, sel: key }), base = ['acid', 'warm', 'lots'];
  assert.strictEqual(new Set([look('crystals', ...base, 'filter', 'edge'), look('crystals', ...base, 'edge'), look('crystals', ...base, 'filter', 'dry')]).size, 3); assert.notStrictEqual(look('beaker', ...base, 'filter', 'edge'), look('beaker', 'acid', 'warm', 'pinch', 'filter', 'edge'));
});
test('a puzzle hides how much salt is in the dough', () => { const h = { rise: 110, secret: 9, s: 0.2 }; const w = words(picture('dough', h, K.sound('dough'), { n: 1, sel: '0', tag: 'B' })); assert.ok(w.includes('B') && !w.some(x => /g$/.test(x)), w); });
test('the balance never shows 0.0 g while the crystals lie on it', () => {
  const at = key => words(picture('make', { y: 70, s: 0.3 }, K.sound('make'), { n: 1, sel: key })); assert.ok(!at('beaker').includes('0.0 g') && !at('crystals').includes('0.0 g') && at('mass').some(x => /^\d+\.\d g$/.test(x)));
});
test('the bubble moves towards the shoot, because the shoot takes up the water', () => {
  // The bubble is the only rounded white box of 8 by 8. The shoot is the only drawing that is turned about its foot
  for (const g of [D.TALL, D.WIDE]) {
    const { c, log } = pen(), x = K.carry('wind', { base: 50, s: 0.3 }, K.sound('wind')), at = q => { log.length = 0; D.bench(c, g, { id: 'wind', h: { base: 50, s: 0.3 }, plan: K.sound('wind'), x, sel: '3', n: 0, q, busy: true }, 1); const flip = log.some(l => l[0] === 'scale' && l[1] === -1), X = v => (flip ? g.w - v : v); return { bubble: X(log.filter(l => l[0] === 'roundRect' && l[3] === 8 && l[4] === 8).map(l => l[1] + 4)[0]), shoot: X(log.filter(l => l[0] === 'translate').map(l => l[1]).filter(v => v !== g.w)[0]) }; };
    const a = at(0.01), b = at(0.9); assert.ok(Number.isFinite(a.bubble) && Math.abs(b.shoot - b.bubble) < Math.abs(a.shoot - a.bubble) - 20 && Math.sign(b.shoot - b.bubble) === Math.sign(a.shoot - a.bubble), JSON.stringify([a, b])); assert.ok(b.bubble > a.bubble);
  }
});
