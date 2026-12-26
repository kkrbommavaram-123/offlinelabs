// The numbers on the reading pages about heat agree with the lab
const test = require('node:test'), assert = require('node:assert'), { lab, en, nums, said, table, near, cells } = require('./pages.js');
const K = lab('transfer'), root = Math.sqrt;
// Density of water in g/mL, t in °C (the formula in the lab's kernel, which it keeps to itself)
const dense = t => 1 - (t + 288.9414) / (508929.2 * (t + 68.12963)) * (t - 3.9863) ** 2;

test('heat along a rod', () => {
  const rods = ['copper', 'aluminium', 'brass', 'iron', 'glass']; assert.deepStrictEqual(cells('conduction').map(r => en('conduction', r[0].slice(1))), rods);
  const rows = cells('conduction').map(r => [Number(r[1]), nums(r[2])[0]]); rows.forEach(([k, cm], i) => { assert.strictEqual(k, K.RODS[rods[i]]); near(20 * root(k / K.RODS.copper), cm, 0.05); });
  const at = rod => K.wax({ far: 1, time: 1200, rod }, rod); near(at('copper') / at('iron'), said('conduction', 'd2')[4], 0.005);
  const [A, d, dT, k1, A1, dT1, d1, copper, k2, A2, dT2, d2, glass] = said('conduction', 'd1'); assert.deepStrictEqual([k1, A1, dT1, d1, k2, A2, dT2, d2], [K.RODS.copper, A, dT, d, K.RODS.glass, A, dT, d]); near(k1 * A * dT / d, copper, 1e-6); near(k2 * A * dT / d, glass, 1e-9);
  const [kc, ki, five, five2, r] = said('conduction', 'd2').slice(-5); assert.deepStrictEqual([kc, ki], [K.RODS.copper, K.RODS.iron]); assert.strictEqual(kc / ki, five); assert.strictEqual(five2, five); near(root(five), r, 0.005);
  const [a, b] = said('conduction', 'q3'); assert.strictEqual(said('conduction', 'a3')[0], (b / a) ** 2);
});

test('water that goes round', () => {
  for (const [t, g] of table('convection')) near(1000 * dense(t), g, 0.5);
  const [t1, , m1, t2, m2, less, l2, grav, N] = said('convection', 'd1'); near(1000 * dense(t1), m1, 0.05); near(1000 * dense(t2), m2, 0.05); near(m1 - m2, less, 1e-9); assert.strictEqual(less, l2); assert.strictEqual(grav, 9.8); near(less * grav, N, 1e-9);
  assert.strictEqual(K.way({ at: 'left' }), 1); assert.strictEqual(K.way({ at: 'top' }), 0);          // heated on the left it goes round clockwise, heated at the top not at all
  const [four] = said('convection', 'd2'); for (const t of [0, 1, 2, 3, 5, 6, 8]) assert.ok(dense(t) < dense(four) + 1e-9);
});

test('heat rays', () => {
  const faces = ['black', 'white', 'dull', 'shiny'], s = { zero: 0, hot: said('radiation', 'h1')[0], room: 22 }; cells('radiation').forEach((r, i) => near(K.signal(s, faces[i]), nums(r[1])[0], 0.05));
  const at = (hot, room) => K.signal({ zero: 0, hot, room }, 'black'), [room, hot, more, warm, far, close, two] = said('radiation', 'd2'); near(at(hot, room) / at(warm, room), more, 0.05); assert.deepStrictEqual([far, close, two], [hot - room, warm - room, (hot - room) / (warm - room)]);
  const plate = en('radiation', 'd1').split('sends out ')[2]; near(K.FACES.black * 5.67e-8 * 300 ** 4, nums(plate).slice(-1)[0], 0.5); assert.strictEqual(nums(plate)[0], K.FACES.black);
});

test('hidden heat', () => {
  const [ice, warm, steam] = cells('meltboil').map(r => nums(r[1])[0]); assert.deepStrictEqual([ice, warm, steam], [K.ICE, K.WATER * 100, K.STEAM]); near(steam / ice, 7, 0.3); near(ice / K.WATER, said('meltboil', 'p1').slice(-1)[0], 0.5);
  const x = said('meltboil', 'd1'), [g, , water, t] = x; near(g * K.ICE, x[6], 1e-9); near(K.iced({ water, warm: t, add: g, time: 1e4 }), 29.1, 0.05); assert.ok(x.includes(29.1)); near(water * t / (water + g), x.slice(-1)[0], 0.05);
  assert.strictEqual(said('meltboil', 'a1')[0], said('meltboil', 'q1')[0] * K.ICE);
});

test('mist and damp air', () => {
  const grams = t => K.svp(t) * 1000 * 18.015 / 8.314 / (t + 273.15); for (const [t, g] of table('dewpoint')) near(grams(t), g, 0.05);
  const [room, dew, p1, , p2, , a, b, rh] = said('dewpoint', 'd1'); near(K.svp(dew), p1, 0.005); near(K.svp(room), p2, 0.005); near(100 * a / b, rh, 0.5); near(K.humidity(dew, room), rh, 0.5);
  const [t, g] = [20, said('dewpoint', 'q1').slice(-1)[0]]; near(100 * g / table('dewpoint').find(r => r[0] === t)[1], said('dewpoint', 'a1')[0], 1e-9);
});

test('a strip that bends', () => {
  const metals = ['aluminium', 'brass', 'iron', 'invar']; cells('bimetal').forEach((r, i) => near(K.GROWS[metals[i]] * 1e-6 * 100 * 1000, nums(r[1])[0], 1e-9));
  const end = pair => K.bend({ pair, temp: 120, time: 4 }); assert.ok(end('brassInvar') > end('brassIron') && end('brassIron') > 0); assert.strictEqual(end('brassBrass'), 0);
  const [m, cm, dT] = said('bimetal', 'p2'); near(K.GROWS.iron * 1e-6 * m * 100 * dT, cm, 0.3);
  const [alpha, L, T, a2, L2, T2, grow, mm] = said('bimetal', 'd1'); near(alpha, K.GROWS.brass * 1e-6, 1e-12); assert.deepStrictEqual([a2, L2, T2], [alpha, L, T]); near(alpha * L * T, grow, 1e-9); near(grow * 1000, mm, 1e-9);
  const f = { liquid: 'water' }, start = K.level({ ...f, time: 0 }); assert.ok(Math.min(...[1, 2, 3, 4, 5].map(time => K.level({ ...f, time }))) < start && K.level({ ...f, time: 300 }) > start);      // the level falls first
});

test('heat from a current', () => {
  const [R] = said('currentheat', 'h1'); for (const [I, J] of table('currentheat')) assert.strictEqual(K.power({ I, R }), J);
  const x = said('currentheat', 'd1'), [I, r, I2, r2, W, s, W2, s2, J] = x; assert.deepStrictEqual([I, r, I2, r2, W2, s2], [2, R, 2, R, W, s]); assert.strictEqual(K.power({ I, R: r }), W); assert.strictEqual(W * s, J); near(J / (100 * K.WATER), x.slice(-1)[0], 0.05);
  const [J1, , A] = said('currentheat', 'q1'); assert.strictEqual(said('currentheat', 'a1')[0], J1 * A * A);
});
