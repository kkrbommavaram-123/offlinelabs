/* Kitchen and water lab: the science of the five activities. No page code in it.
   Every picture and every instrument shows a value worked out here. */
(function (root) {
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  // ---------- 1. muddy water ----------
  /* Mud is grit, silt and clay. Each has a cloudiness (NTU) for one spoon in one cup, and each filter lets a share of it through.
     The cloudiness tube follows the usual fit for a turbidity tube: depth (cm) = 244.13 × NTU^-0.662. */
  const MUD = { grit: 10, silt: 90, clay: 100 };
  const FILTERS = { none: [1, 1, 1], cloth: [0.05, 0.3, 0.4], cotton: [0, 0.08, 0.2], sand: [0, 0.01, 0.1], paper: [0, 0, 0.07] };
  const TUBE = 60;        // cm, the longest reading
  const FAINT = 0.05;     // the cross is lost when this share of its contrast is left
  function cloudiness({ filter, mud, cups }, soil = 1) {
    const p = FILTERS[filter];
    return mud / cups * (MUD.grit * p[0] + MUD.silt * p[1] + MUD.clay * soil * p[2]);
  }
  const seeDepth = ntu => 244.13 * Math.pow(ntu, -0.662);
  const crossLeft = (ntu, level) => Math.pow(FAINT, level / seeDepth(ntu));   // 1: clear, FAINT: just lost

  // ---------- 2. iron, sand and salt ----------
  /* Masses in g, and water in g too. The pile holds what is not yet separated; after filtering, `cake` is what stays in the
     paper and `dish` is what ran through. Solids are only ever moved from one place to another. */
  const SOLUBLE = 0.36, HELD = 6;   // g of salt in 1 g of water; g of water that wet sand holds
  const mixture = ({ iron, sand, salt }) => ({ pile: { iron, sand, salt, water: 0, dissolved: 0 }, magnet: 0, cake: null, dish: null });
  const copy = s => JSON.parse(JSON.stringify(s));
  // Returns [new state, key of what happened]
  function act(state, what) {
    const s = copy(state), p = s.pile, wet = q => q.water > 0.05;
    if (what === 'magnet') {
      const from = p || s.cake, got = from.iron * (wet(from) ? 0.5 : 0.8);
      from.iron -= got; s.magnet += got;
      return [s, got > 0.2 ? 'did.magnet' : 'did.magnetNone'];
    }
    if (what === 'water') {
      if (p) { if (p.water >= 120) return [s, 'did.waterFull']; p.water += 60; return [s, 'did.water']; }
      // water poured on the paper washes salt through it
      const salt = s.cake.salt, moved = Math.min(salt, 20 * SOLUBLE) * 0.92;
      s.cake.salt -= moved; s.dish.salt += moved; s.dish.water += 20 - (HELD - Math.min(HELD, s.cake.water)); s.cake.water = HELD;
      return [s, 'did.rinse'];
    }
    if (what === 'stir') {
      if (!p) return [s, 'did.stirLate'];
      if (!wet(p)) return [s, 'did.stirDry'];
      p.dissolved += (Math.min(p.salt, p.water * SOLUBLE) - p.dissolved) * 0.75;
      return [s, p.salt - p.dissolved < 0.2 ? 'did.stirDone' : 'did.stir'];
    }
    if (what === 'filter') {
      if (!p) return [s, 'did.filterLate'];
      if (!wet(p)) return [s, 'did.filterDry'];
      const keep = Math.min(HELD, p.water), stays = p.dissolved * keep / p.water;
      s.cake = { iron: p.iron, sand: p.sand, salt: p.salt - p.dissolved + stays, water: keep };
      s.dish = { salt: p.dissolved - stays, water: p.water - keep };
      s.pile = null;
      return [s, 'did.filter'];
    }
    if (what === 'heat') {
      if (p) {
        if (!wet(p)) return [s, 'did.heatDry'];
        p.water = Math.max(0, p.water - 60); p.dissolved = Math.min(p.dissolved, p.water * SOLUBLE);
        return [s, wet(p) ? 'did.heat' : 'did.heatMix'];
      }
      if (!wet(s.dish) && !wet(s.cake)) return [s, 'did.heatDry'];
      s.dish.water = Math.max(0, s.dish.water - 40); s.cake.water = 0;
      return [s, wet(s.dish) ? 'did.heat' : 'did.heatDone'];
    }
    throw new Error('no such step: ' + what);
  }
  // What the scale shows for one part, and how much water is still in it
  function weigh(s, part) {
    if (part === 'iron') return { mass: s.magnet, water: 0 };
    const q = part === 'sand' ? s.cake : s.dish;
    if (!q) return { mass: 0, water: 0 };
    return { mass: (q.iron || 0) + (q.sand || 0) + q.salt + q.water, water: q.water };
  }

  // ---------- 3. does electricity go through? ----------
  /* Cells of 1.5 V in a row, lamps of 3.8 V and 0.3 A, and the thing between the clips. A lamp's filament heats up,
     so its current grows as V^0.55. `need` is the voltage lost at the metal in salt water before any current flows. */
  const THINGS = {
    nail: { ohm: 0.01 }, spoon: { ohm: 0.01 }, coin: { ohm: 0.01 }, foil: { ohm: 0.02 }, pencil: { ohm: 14 },
    ruler: { ohm: 1e13 }, stick: { ohm: 1e10 }, rubber: { ohm: 1e13 }, glass: { ohm: 1e13 }, paper: { ohm: 1e10 },
    saltwater: { ohm: 150, need: 1.6 }, water: { ohm: 20000, need: 1.6 }
  };
  const LAMP = { V: 3.8, I: 0.3 }, CELL = { V: 1.5, r: 0.3 }, CLIPS = 0.4;
  const lampVolts = I => LAMP.V * Math.pow(I / LAMP.I, 1 / 0.55);
  function circuit({ thing, cells, lamps }) {
    const T = THINGS[thing], E = cells * CELL.V - (T ? T.need || 0 : 0);
    if (!T || E <= 0) return { mA: 0, glow: 0 };
    const spent = I => I * (cells * CELL.r + CLIPS + T.ohm) + lamps * lampVolts(I);
    let a = 0, b = 1;
    for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (spent(m) < E) a = m; else b = m; }
    const W = a * lampVolts(a) / (LAMP.V * LAMP.I);
    return { mA: a * 1000, glow: W < 0.01 ? 0 : clamp(Math.pow(W, 0.6), 0, 1.1), volts: lampVolts(a) };   // below 1% of its power a lamp looks dark
  }

  // ---------- 4. acids and bases ----------
  /* What is in each liquid, in mol/L: metal ions, and weak acids with their pKa values. The pH comes from charge balance.
     Soap uses the high apparent pKa of a long-chain acid in water. */
  const CITRIC = [3.13, 4.76, 6.40], CARBONIC = [6.35, 10.33];
  const LIQUIDS = {
    lemon: { base: 0.02, acid: 0.25, pKa: CITRIC }, vinegar: { base: 0, acid: 0.83, pKa: [4.76] },
    curd: { base: 0.07, acid: 0.11, pKa: [3.86] }, tamarind: { base: 0.02, acid: 0.06, pKa: [2.98, 4.34] },
    water: { base: 0, acid: 0, pKa: [] }, sugar: { base: 0, acid: 0, pKa: [] }, salt: { base: 0, acid: 0, pKa: [] },
    soda: { base: 0.1, acid: 0.1, pKa: CARBONIC }, soap: { base: 0.02, acid: 0.02, pKa: [8.5] }, lime: { base: 0.04, acid: 0, pKa: [] }
  };
  function pH(name) {
    const { base, acid, pKa } = LIQUIDS[name];
    const extra = p => {   // positive charge left over at this pH
      const h = Math.pow(10, -p); let term = 1, sum = 1, charge = 0;
      pKa.forEach((k, i) => { term *= Math.pow(10, -k) / h; sum += term; charge += (i + 1) * term; });
      return base + h - 1e-14 / h - acid * charge / sum;
    };
    let a = 0, b = 14;
    for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (extra(m) > 0) a = m; else b = m; }
    return a;
  }
  /* How far each paper has changed, 0 to 1. Litmus on paper changes near 5.4 (blue to red) and 7.7 (red to blue);
     turmeric changes from yellow to red-brown near 8. */
  const PAPERS = {
    red: p => 1 / (1 + Math.pow(10, 2 * (7.7 - p))), blue: p => 1 / (1 + Math.pow(10, 2 * (p - 5.4))), turmeric: p => 1 / (1 + Math.pow(10, 8 - p))
  };
  const LOOK = { red: [[221, 92, 98], [70, 92, 178]], blue: [[70, 92, 178], [221, 92, 98]], turmeric: [[246, 196, 38], [158, 50, 26]] };
  // One drop wets only part of the paper, so its colour is weaker. An old strip keeps half of what it had.
  const paperNow = (paper, p, drops, before) => { const f = PAPERS[paper](p) * [0, 0.72, 0.9, 1][drops]; return before == null ? f : (f + before) / 2; };
  const paperRGB = (paper, f) => LOOK[paper][0].map((v, i) => Math.round(v + (LOOK[paper][1][i] - v) * f));
  const kind = name => { const p = pH(name); return p < 6 ? 'acid' : p > 8 ? 'base' : 'neither'; };

  // ---------- 5. ice, water, steam ----------
  // Energy in J, mass in g, time in s, temperature in °C. The pot is stirred, so it has one temperature.
  const ICE = 2.1, WATER = 4.18, MELT = 334, BOIL = 2257, LEAK = 0.35, ROOM = 25;   // J/g/K, J/g/K, J/g, J/g, W/K, °C
  const FLAMES = { low: 90, medium: 150, high: 240 };   // W that reach the pot
  function boilsAt(metres) {   // air pressure at that height, then the vapour pressure of water (Antoine)
    const mmHg = 760 * Math.pow(1 - 2.25577e-5 * metres, 5.25588);
    return 1730.63 / (8.07131 - Math.log10(mmHg)) - 233.426;
  }
  const pot = (ice, T = -10) => ({ ice, water: 0, steam: 0, T, t: 0, heat: 0 });
  function warm(state, watts, seconds, Tb) {
    const s = Object.assign({}, state);
    for (let left = seconds; left > 1e-9;) {
      const dt = Math.min(0.5, left); left -= dt;
      if (s.ice + s.water < 0.5) { s.t += dt; continue; }   // boiled dry: the flame is put out
      let q = (watts - LEAK * (s.T - ROOM)) * dt; s.heat += q; s.t += dt;
      while (q > 1e-12) {
        if (s.ice > 0 && s.T < 0) { const need = -s.T * s.ice * ICE, use = Math.min(q, need); s.T = use === need ? 0 : s.T + use / (s.ice * ICE); q -= use; }
        else if (s.ice > 0) { const m = Math.min(s.ice, q / MELT); s.ice = m === s.ice ? 0 : s.ice - m; s.water += m; q -= m * MELT; }
        else if (s.T < Tb) { const need = (Tb - s.T) * s.water * WATER, use = Math.min(q, need); s.T = use === need ? Tb : s.T + use / (s.water * WATER); q -= use; }
        else { const m = Math.min(s.water, q / BOIL); s.water -= m; s.steam += m; q = 0; }
      }
    }
    return s;
  }
  const stage = (s, Tb) => (s.ice > 0 ? (s.T < 0 ? 'ice' : 'melting') : s.T < Tb - 1e-9 ? 'water' : 'boiling');

  /* A jar that is tipped to the left, seen from the side: w wide and H deep inside, filled h deep when it stands.
     The water keeps its amount and its surface stays level. Points are from the middle of the bottom, with y down. */
  function spillAngle(h, w, H) {   // the angle at which the water just reaches the lip
    return h >= H / 2 ? Math.atan2(2 * (H - h), w) : Math.atan2(H * H, 2 * w * h);
  }
  const area = pts => Math.abs(pts.reduce((sum, [x, y], i) => { const [X, Y] = pts[(i + 1) % pts.length]; return sum + x * Y - X * y; }, 0)) / 2;
  function lying(h, w, H, angle) {   // the outline of the water
    const s = Math.sin(angle), c = Math.cos(angle), jar = [[-w / 2, 0], [w / 2, 0], [w / 2, -H], [-w / 2, -H]].map(([x, y]) => [x * c + y * s, y * c - x * s]);
    const below = top => jar.flatMap((a, i) => {
      const b = jar[(i + 1) % 4], out = a[1] >= top ? [a] : [];
      if ((a[1] >= top) !== (b[1] >= top)) { const f = (top - a[1]) / (b[1] - a[1]); out.push([a[0] + f * (b[0] - a[0]), top]); }
      return out;
    });
    let high = Math.min(...jar.map(q => q[1])), low = Math.max(...jar.map(q => q[1]));
    for (let i = 0; i < 40; i++) { const mid = (high + low) / 2; if (area(below(mid)) > w * h) high = mid; else low = mid; }
    return below(high);
  }

  const api = { spillAngle, lying, TUBE, FILTERS, cloudiness, seeDepth, crossLeft, mixture, act, weigh, SOLUBLE, THINGS, circuit, LIQUIDS, pH, kind, paperNow, paperRGB, FLAMES, boilsAt, pot, warm, stage, ICE, WATER, MELT, BOIL };
  root.KitchenKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
