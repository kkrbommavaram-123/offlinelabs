// The numbers and results on the reading pages about light, gravity, touch, small animals, air, soil and water: they follow from each other and agree with the labs.
const test = require('node:test');
const assert = require('node:assert');
const { said, text, column, near } = require('./said.js');
const lab = (name, file = 'kernel') => require(`../../${name}-lab/src/${file}.js`), G = lab('growth'), E = lab('environ');
const pages = require('../src/read/pages.json'), row = (id, i) => pages.find(p => p.id === id).table[i].map(c => (c[0] === '=' ? text(id, c.slice(1)) : c)), num = s => Number(s.match(/[\d.]+/)[0]);

test('seedlings bend as in the lab', () => {
  assert.strictEqual(said('lean', 'p1')[1], G.HOURS); assert.strictEqual(said('lean', 'p1')[0], 1880);
  assert.deepStrictEqual(['whole', 'cap', 'collar', 'cut'].map(seed => (G.angle({ kind: 'bend', n: 1, a: 40, light: 'side', seed }) ? 'Yes' : 'No')), [1, 2, 3, 4].map(i => row('lean', i)[1]));
  const word = { down: 'down', up: 'up', level: 'straight on' }, see = (type, part) => word[G.sight({ kind: 'dish', n: 1, type, part })];
  assert.deepStrictEqual(['still', 'turn', 'cut'].map(t => [see(t, 'root'), see(t, 'shoot')]), [1, 2, 3].map(i => row('updown', i).slice(1)));
});

test('the signal in a touch-me-not: distance ÷ speed', () => {
  const [v] = said('folding', 'p1'); assert.ok(v >= 20 && v <= 30, 'the speed is one that the lab can have');
  for (const i of [1, 2, 3]) { const [mm, s] = row('folding', i).map(num); near(G.time({ mm, v }), s, 1e-9); }
});

test('ten animals: 8 or more on one side by chance', () => {
  const ways = k => { let n = 1; for (let i = 0; i < k; i++) n = n * (10 - i) / (i + 1); return n; }, [eight, ten, least, runs, hundred] = said('choice', 'd2');
  assert.deepStrictEqual([eight, ten, least, hundred], [8, 10, 8, 100]); assert.strictEqual(runs, Math.round(100 * (ways(8) + ways(9) + ways(10)) / 2 ** 10));
  assert.strictEqual(G.ANIMALS, 10); assert.match(text('choice', 'h2'), /ten animals/); assert.deepStrictEqual([said('choice', 'k3t')[0], said('choice', 'fact')[0]], [14, 14]);
});

test('the humidity comes from the lab, and the water vapour from its formula', () => {
  const [full, t] = said('humidity', 'p1'); assert.strictEqual(full, 100);
  for (const i of [1, 2, 3, 4, 5]) { const [d, h] = row('humidity', i).map(num); near(E.humidity(t, t - d), h, 0.5); }
  const n = said('humidity', 'd1'), grams = c => 216.7 * E.es(c) / (273.15 + c); [[n[1], n[0]], [n[2], n[3]], [n[4], n[5]]].forEach(([c, g]) => near(grams(c), g, 0.5));   // "9 g at 10 °C. At 20 °C it is 17 g, and at 30 °C it is 30 g"
});

test('soils: what runs through and what stays make 50 mL, and the lab can show it', () => {
  const range = { sand: [39, 42], loam: [29, 33], clay: [21, 23] };
  ['sand', 'loam', 'clay'].forEach((soil, i) => { const [, out, kept] = row('soils', i + 1).map((c, k) => (k ? num(c) : c)); assert.strictEqual(out + kept, E.POUR); assert.ok(out >= range[soil][0] && out <= range[soil][1], soil); });
  assert.deepStrictEqual(said('soils', 'p1'), [E.POUR, E.POUR]); assert.match(text('soils', 'k3t'), /More than half/); assert.ok(num(row('soils', 3)[2]) > E.POUR / 2);
  const [side, area, small, all] = said('soils', 'd2'); assert.deepStrictEqual([side, area], [1, 6]); near((10 / small) ** 3 * 6 * (small / 10) ** 2, all, 1e-9);
});

test('wind: names, m/s and km/h, and the push', () => {
  const [ms, kmh] = said('windname', 'd2'); near(ms * 3.6, kmh, 1e-9); assert.match(text('windname', 'd2'), /twice as fast, it pushes four times/);
});

test('light under water: 2.7 times as deep as the disc', () => {
  const [times] = said('clearwater', 'p1');
  ['lake', 'pond', 'river'].forEach((w, i) => { const [, disc, light] = row('clearwater', i + 1).map((c, k) => (k ? num(c) : c)); near(disc, E.SEE[w] / 100, 1e-9); near(light, disc * times, light > 5 ? 0.5 : 0.05); });
  assert.deepStrictEqual(said('clearwater', 'a2'), [5.4, 2, times, 5.4]); near(said('clearwater', 'q2')[0] * times, 5.4, 1e-9);
  const [river, lake] = said('clearwater', 'short'); assert.ok(num(row('clearwater', 3)[2]) < river && num(row('clearwater', 1)[2]) > lake);
});
