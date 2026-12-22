// The sky is checked against an almanac program (PyEphem 4, 21st of the month in 2026, without the bending of light in the air) and against published eclipse sizes.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} is not ${b}`);
const dec = m => K.overhead(K.season(m));

test('the Sun stands over the right latitude in every month', () => {
  const real = [-19.84, -10.45, 0.35, 11.96, 20.25, 23.44, 20.41, 12.01, 0.58, -10.80, -19.97, -23.44];
  K.MONTHS.forEach((m, i) => near(dec(m), real[i], 0.02, m));
});
// place, month: height at noon, hours of daylight, height at 8 o'clock Sun time, direction at 8
const REAL = {
  tromso: { mar: [20.7, 12.12, 10.3, 118.3], jun: [43.8, 24], sep: [21.0, 12.21, 10.6, 118.2], dec: [-3.1, 0] },
  london: { mar: [38.8, 12.06, 18.4, 114.1], jun: [61.9, 16.41, 36.6, 98.0], sep: [39.1, 12.09, 18.7, 113.9], dec: [15.1, 7.60, -1.5, 127.4] },
  delhi: { mar: [61.7, 12.02, 26.1, 105.3], jun: [84.8, 13.83, 36.4, 80.7], sep: [62.1, 12.05, 26.4, 104.8], dec: [38.0, 10.18, 12.3, 125.6] },
  mexico: { mar: [71.0, 12.02, 28.3, 100.5], jun: [86.0, 13.17, 34.4, 74.4], sep: [71.0, 12.02, 28.3, 100.3], dec: [47.1, 10.83, 17.5, 123.6] },
  nairobi: { mar: [88.4, 12.0, 30.0, 89.0], jun: [65.3, 11.93, 26.7, 62.8], sep: [88.1, 11.99, 30.0, 88.5], dec: [67.9, 12.08, 27.9, 116.0] },
  sydney: { mar: [55.9, 11.98, 24.4, 72.1], jun: [32.7, 9.75, 9.2, 53.6], sep: [55.4, 11.93, 24.0, 71.5], dec: [79.6, 14.26, 37.1, 95.3] }
};
test('the Sun is as high, and up for as long, as the almanac says, north, south and in the tropics', () => {
  for (const p in REAL) for (const m in REAL[p]) {
    const [noon, day, h8, side] = REAL[p][m], lat = K.PLACES[p][0], d = dec(m), at = p + ' ' + m;
    near(K.sun(lat, d, 12).height, noon, 0.25, at + ' noon'); near(K.daylight(lat, d), day, 0.03, at + ' day');
    if (h8 != null) { near(K.sun(lat, d, 8).height, h8, 0.3, at + ' at 8'); near(K.sun(lat, d, 8).side, side, 0.6, at + ' side'); }
  }
});
test('the noon Sun is in the south, in the north or on either side, as it should be', () => {
  const side = (p, m) => (Math.cos(K.sun(K.PLACES[p][0], dec(m), 12).side * K.RAD) > 0 ? 'north' : 'south');
  ['mar', 'jun', 'sep', 'dec'].forEach(m => { assert.strictEqual(side('london', m), 'south'); assert.strictEqual(side('delhi', m), 'south'); assert.strictEqual(side('sydney', m), 'north'); });
  assert.deepStrictEqual([side('mexico', 'jun'), side('mexico', 'dec'), side('nairobi', 'jun'), side('nairobi', 'dec')], ['north', 'south', 'north', 'south']);
});
test('the Sun rises in the east, the morning mirrors the afternoon, and light adds up to the day', () => {
  for (const p in K.PLACES) for (const m of K.MONTHS) {
    const lat = K.PLACES[p][0], d = dec(m), all = K.daylight(lat, d);
    for (let h = 1; h < 12; h++) { const a = K.sun(lat, d, h), b = K.sun(lat, d, 24 - h); near(a.height, b.height, 1e-9, 'mirror'); near(a.east, -b.east, 1e-9, 'sides'); assert.ok(a.east > 0, 'morning in the east'); assert.ok(a.height < K.sun(lat, d, 12).height); }
    if (all > 0 && all < 24) near(K.sun(lat, d, 12 - all / 2).height, 0, 1e-6, 'sunrise');
    near(K.lightSince(lat, d, 24), all, 1e-9, 'whole day'); near(K.lightSince(lat, d, 12), all / 2, 1e-9, 'half');
    near(K.daylight(lat, 0), 12, 1e-9, 'no tilt'); near(K.daylight(lat, d) + K.daylight(-lat, d), 24, 1e-9, 'north and south share the light');
  }
  assert.strictEqual(K.overhead(90, 0), 0);
});
test('a shadow is as long as its stick when the Sun is at 45 degrees, and there is none at night', () => { near(K.shadow(100, 45), 100, 1e-9, '45'); assert.strictEqual(K.shadow(100, -1), null); assert.ok(K.shadow(100, 89.9) < 0.2); });
test('the Moon goes from new to full and back', () => {
  near(K.lit(0), 0, 1e-9, 'new'); near(K.lit(K.MONTH / 2), 1, 1e-9, 'full'); near(K.lit(K.MONTH / 4), 0.5, 1e-9, 'half');
  assert.deepStrictEqual([0, 4, 7, 11, 15, 19, 22, 26, 29].map(K.phase), ['new', 'crescent', 'half', 'gibbous', 'full', 'gibbous', 'half', 'crescent', 'new']);
  assert.ok(K.grows(10) && !K.grows(20));
  // growing Moon: lit on the right in the far north, on the left in the south, below in the tropics. Shrinking: the other way.
  assert.ok(K.litSide(60, 5)[0] > 0.8 && K.litSide(-60, 5)[0] < -0.8 && K.litSide(0, 5)[1] === -1 && K.litSide(60, 25)[0] < -0.8 && K.litSide(0, 25)[1] === -1);
});
test('eclipses have the right size', () => {
  const see = (moon, high, far = 'near') => K.eclipse({ moon, high, far }).hidden;
  ['near', 'far'].forEach(far => near(K.shade(far) / K.MOON, 2.65, 0.08, 'the shadow is about 2.6 Moons wide'));
  assert.strictEqual(see('full', 0), 1); assert.strictEqual(see('full', 30000), 0); assert.strictEqual(see('new', 0), 1, 'total when the Moon is near');
  near(see('new', 0, 'far'), 0.935, 0.01, 'a ring when it is far'); near(see('full', 4696), 0.5, 0.001, 'half way over the edge');
  assert.ok(K.touches({ high: 9000, far: 'near' }) && !K.touches({ high: 11000, far: 'near' }));
  let last = 2; for (let h = 0; h < 12000; h += 500) { const now = see('full', h); assert.ok(now <= last); last = now; }
});
