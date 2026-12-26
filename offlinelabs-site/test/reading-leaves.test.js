// The numbers and statements on the reading pages about leaves of dry and wet places agree with the leaves lab
const test = require('node:test'), assert = require('node:assert'), { lab, en, nums, cells, near } = require('./pages.js');
const K = lab('leaves'), P = require('../../leaves-lab/src/practicals.js').PRACTICALS, plain = s => s.replace(/\u00a0/g, ' ');
const whole = (id, key) => nums(plain(en(id, key)).replace(/(\d) (?=\d{3}\b)/g, '$1')), has = (id, key, list) => list.forEach(v => assert.ok(whole(id, key).includes(v), `${id} ${key} ${v}`));
const rows = id => cells(id).map(r => r.map(c => plain(c[0] === '=' ? en(id, c.slice(1)) : c)));
// What Explore Mode of the lab hides, as in leaves-lab/src/app.js
const SIZE = { up: 15, low: 14, pit: 7, v1: 60, v2: 48, v3: 5, v4: 11, s1: 95, s2: 360, s3: 260, r1: 2.9, r2: 1.25, r3: 0.16 }, WHO = { 'water lily': 'lily', bean: 'bean', maize: 'maize', Hydrilla: 'hydrilla', 'water hyacinth': 'hyacinth', 'prickly pear': 'cactus', oleander: 'oleander' };
const at = (kind, of, look) => Object.assign({ kind, of: WHO[of], look, n: 1 }, SIZE);

test('the numbers of the lab are still the same', () => {
  const app = require('fs').readFileSync(require('path').join(__dirname, '../../leaves-lab/src/app.js'), 'utf8');
  assert.ok(app.includes('const SIZE = { ' + Object.entries(SIZE).map(([k, v]) => `${k}: ${v}`).join(', ') + ' }'));
});

test('plants of dry and wet places', () => {
  const T = K.TAB.place;   // spines and a thick green stem; spongy stalks; thin leaves on a soft stem; salt; roots in the air
  [['spines', /Spines/, 'cactus', /dry/], ['sponge', /spongy/, 'hyacinth', /water/], ['rings', /Thin leaves/, 'hydrilla', /under water/], ['salt', /salt/, 'mangrove', /sea/], ['strap', /roots in the air/, 'orchid', /branch/]].forEach(([leaf, see, of, where], i) => {
    assert.strictEqual(T[of].leaf, leaf); assert.match(rows('wheregrow')[i][0], see); assert.match(rows('wheregrow')[i][1], where);
  });
  assert.strictEqual(T.orchid.root, 'hang'); assert.strictEqual(T.mangrove.root, 'up'); assert.strictEqual(T.cactus.root, 'wide');
  const skin = 4 * Math.PI * 10 ** 2, room = 4 / 3 * Math.PI * 10 ** 3; near(skin, 1257, 0.5); near(room, 4189, 0.5); near(skin / room, 0.3, 0.001); near(2 / 0.02, 100, 1e-9); has('wheregrow', 'd2', [10, 1257, 4189, 0.3, 0.2, 100]);
});

test('leaves that save water', () => {
  const T = K.TAB.cut; assert.deepStrictEqual([T.marram.where, T.marram.inside, T.oleander.where, T.aloe.inside], ['roll', 'hinge', 'pits', 'store']);
  // water vapour in air that is full of it, at 25 °C (Magnus formula)
  const full = 216.7 * 6.112 * Math.exp(17.62 * 25 / (243.12 + 25)) / (273.15 + 25); near(full, 23, 0.1); has('savewater', 'd1', [25, 23, 7, 18, 16, 5]); assert.deepStrictEqual([23 - 7, 23 - 18], [16, 5]);
});

test('pores of floating leaves', () => {
  rows('floatleaf').forEach(([of, above, below]) => { assert.strictEqual(Number(above), Math.round(K.number(at('pores', of, 'top')) / K.FIELD), of); assert.strictEqual(Number(below), Math.round(K.number(at('pores', of, 'under')) / K.FIELD), of); });
  has('floatleaf', 'p1', [K.FIELD, SIZE.up, 300]); assert.strictEqual(K.TAB.cut.hydrilla.inside, 'two');
  const area = Math.round(Math.PI * 10 ** 2); assert.strictEqual(area, 314); has('floatleaf', 'd1', [10, area, area * 100, 300, area * 100 * 300]);
});

test('air in stalks', () => {
  rows('stalkair').forEach(([of, mass, share]) => { assert.strictEqual(mass, K.number(at('air', of, 'm0')) + ' g', of); assert.strictEqual(share, K.share(at('air', of, 'm0')) + '%', of); });
  const [m0, m1] = ['m0', 'm1'].map(look => K.number(at('air', 'water hyacinth', look))); near(m1 - m0, 12, 1e-9); has('stalkair', 'd1', [m0, m1, 12, K.PIECE, 0.6, 60, 0.41]); near(m0 / K.PIECE, 0.41, 1e-9);
  for (const of of ['water hyacinth', 'water lily', 'prickly pear', 'bean']) assert.ok(K.number(at('air', of, 'm1')) > K.PIECE);   // without air every piece sinks
});

test('water lost by picked leaves', () => {
  rows('leafloss').forEach(([of, loss], i) => assert.strictEqual(loss, SIZE['r' + (i + 1)].toFixed(2) + ' mg', of)); assert.deepStrictEqual(rows('leafloss').map(r => K.NAME.loss[WHO[r[0]]]), ['pond', 'garden', 'dryplace']);
  const b = Object.assign(at('loss', 'bean', 'end'), { s2: 370 }), [m0, m1] = [K.start(b), K.end(b)]; assert.deepStrictEqual([m0, m1], [7.4, 5.09]); has('leafloss', 'd1', [370, K.HOURS, m0, m1, 2310, 1.25]); near(1000 * (m0 - m1), 2310, 1e-6); near(K.rateOf(370, m0, m1), 1.25, 0.005);
  assert.ok(SIZE.r3 * 24 / K.THICK.oleander < 0.08);   // "only a little water in a day": 7 % of the mass
  assert.ok(SIZE.r2 * K.HOURS / K.THICK.bean > 0.3);   // "goes limp in a few hours": a third of the mass
  for (const id of ['place', 'cut', 'pores', 'air', 'loss']) assert.strictEqual(P[id].letters.length, { place: 5, cut: 5, pores: 4, air: 4, loss: 3 }[id]);   // "five plants", "five leaves", "four leaves", "four pieces", "three bunches"
});
