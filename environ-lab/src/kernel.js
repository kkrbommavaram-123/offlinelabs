/* Measuring the environment: air, wind, light, soil and water. No page code and no text.
   b: what stands on the bench, with b.kind: air, wind, soil or water. */
(function (root) {
  // ---------- humidity ----------
  /* The wet bulb is colder, because water evaporates from it. es: pressure of water vapour in full air, in hPa (Magnus formula);
     A: for a hygrometer with moving air at 1013 hPa. This gives the numbers of the usual school tables. */
  const A = 0.000662 * 1013, es = t => 6.112 * Math.exp(17.62 * t / (243.12 + t));
  const humidity = (dry, wet) => Math.max(0, Math.min(100, 100 * (es(wet) - A * (dry - wet)) / es(dry)));   // %
  function wetBulb(dry, rh) { let a = dry - 40, b = dry; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (100 * (es(m) - A * (dry - m)) / es(dry) < rh) a = m; else b = m; } return (a + b) / 2; }
  const DRY = [22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34], DIFF = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];   // the table that the student reads
  const table = (dry, diff) => Math.round(humidity(dry, dry - diff));

  // ---------- wind and light ----------
  const TURN = 2, TIME = 30;                                          // metres of wind for each turn of the cups, and seconds of counting
  const speed = turns => turns * TURN / TIME;                         // m/s
  const FROM = ['north', 'east', 'south', 'west'];
  const range = lux => (lux >= 10000 ? 1000 : 100);                   // what one step on the scale of the light meter stands for

  // ---------- soil ----------
  const SOILS = ['sand', 'loam', 'clay'], POUR = 50, FRESH = 20;      // mL of water poured on 50 mL of dry soil; g of fresh soil
  const ROLL = { sand: 'crumbles', loam: 'cracks', clay: 'ring' };    // a wet roll of soil, bent into a ring

  // ---------- water ----------
  const WATERS = ['lake', 'pond', 'river'], SEE = { lake: 420, pond: 90, river: 25 };   // cm at which the white and black disc vanishes, in Explore Mode

  // ---------- readings ----------
  const inst = b => ({ air: { dry: 'temp', wet: 'temp', wind: 'turns', light: 'light' }[b.what], soil: { water: 'drain', roll: 'roll', oven: 'mass', ph: 'ph' }[b.what] }[b.kind]);
  const NEAR = { temp: 0.2, turns: 0, light: 1, drain: 0.5, mass: 0.05, ph: 0 }, STEP = { temp: 1, turns: 1, light: 1, drain: 1, mass: 0.1, ph: 1 };   // how far a reading may be off, and how finely it can be read
  const says = () => ['crumbles', 'cracks', 'ring'];
  const reading = b => (b.kind === 'air' ? { dry: b.dry, wet: b.wet, wind: b.turns, light: b.light / range(b.light) }[b.what] : b.kind === 'soil' ? { water: b.drain, roll: ROLL[b.type], oven: b.mass, ph: b.ph }[b.what] : null);
  const near = (i, read, right) => (i === 'roll' ? read === right : Math.abs(read - right) <= NEAR[i] + 1e-9);

  const api = { es, humidity, wetBulb, DRY, DIFF, table, TURN, TIME, speed, FROM, range, SOILS, POUR, FRESH, ROLL, WATERS, SEE, NEAR, STEP, inst, says, reading, near };
  root.EnvironKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
