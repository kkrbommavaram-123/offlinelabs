/* Heat transfer and latent heat: a heating coil in a liquid or a block, ice and steam in water, a can that mists over, rods with wax,
   a cube of hot water with four faces, cans under a lamp, water that goes round in a tube, a strip of two metals and a flask in a hot bath.
   Everything follows from the masses, the heat and the time. No page code and no text.
   Masses in g, heat in J, temperatures in °C, times in seconds, lengths as named. */
(function (root) {
  const WATER = 4.18, ICE = 334, STEAM = 2257;   // J to warm 1 g of water by 1 °C; J to melt 1 g of ice; J to boil away 1 g of water
  const share = (t, tau) => 1 - Math.exp(-t / tau), clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  /* ---------- a coil that heats ----------
     The current I in A flows through R ohms, so the coil gives out I²R watts. A little heat leaks through the foam: LOSS watts for each °C. */
  const SAMPLES = { water: 4.18, glycerol: 2.43, oil: 1.97, aluminium: 0.90, iron: 0.45, copper: 0.385 }, SOLID = ['aluminium', 'iron', 'copper'], LOSS = 0.03;
  const heatC = m => m.c || SAMPLES[m.sample], power = m => m.I * m.I * m.R, volts = m => m.I * m.R;
  const heated = (m, s = m.time) => m.room + power(m) / LOSS * share(s, m.mass * heatC(m) / LOSS);

  /* ---------- ice in warm water, steam in cold water ----------
     What the ice takes in, or the steam gives out, comes from the water in the cup. add: g of ice or steam. warm: the water at the start */
  const MELT = 1.5, FLOW = 10;   // seconds for each gram that melts, and that flows in
  const melted = m => Math.min(m.add, m.time / MELT), blown = m => Math.min(m.add, m.time / FLOW);
  const iced = (m, g = melted(m)) => (m.water * WATER * m.warm - g * ICE) / ((m.water + g) * WATER);
  const steamed = (m, g = blown(m)) => (m.water * WATER * m.warm + g * (STEAM + 100 * WATER)) / ((m.water + g) * WATER);
  // J that the water gave to melt the ice alone, and that the steam gave out just by turning into water
  const forIce = (m, t) => m.water * WATER * (m.warm - t) - m.add * WATER * t;
  const fromSteam = (m, t) => m.water * WATER * (t - m.warm) - m.add * WATER * (100 - t);

  /* ---------- a can that mists over ----------
     Air can hold only so much water vapour. svp: its pressure in kPa when the air is full (Tetens). The colder the air, the less it holds.
     The mist is seen a little below the dew point when the can cools, and is gone a little above it when it warms up. */
  const svp = t => 0.61078 * Math.exp(17.27 * t / (t + 237.3)), EDGE = 0.3, PACE = [0.8, 0.4], COLDEST = 3;   // PACE: °C in a second, until the first mist and after it
  const humidity = (dew, room) => 100 * svp(dew) / svp(room);
  const dewAt = (rh, room) => { const q = Math.log(rh / 100 * svp(room) / 0.61078); return 237.3 * q / (17.27 - q); };
  const dewOf = m => (m.dew == null ? dewAt(m.rh, m.room) : m.dew);
  // The can after dt seconds more. way: cool or warm. turn: what the mist did last, came or went. seen: there has been mist
  function cool(m, dt) {
    m.T = clamp(m.T + (m.way === 'cool' ? -1 : 1) * PACE[m.seen ? 1 : 0] * dt, COLDEST, m.room);
    if (!m.mist && m.T <= dewOf(m) - EDGE) { m.mist = m.seen = true; m.turn = 'came'; } else if (m.mist && m.T >= dewOf(m) + EDGE) { m.mist = false; m.turn = 'went'; }
  }

  /* ---------- rods with wax ----------
     Heat runs along a rod and leaves through its side. In the end the wax has melted so far that l² is in step with k, the conductivity
     in W/(m °C), if all rods are equally thick and have the same surface (Ingenhousz). far: cm for k = 1 */
  const RODS = { copper: 390, aluminium: 230, brass: 110, iron: 78, glass: 0.9 }, WAIT = 1200, SPREAD = 240;   // s until nothing changes; pace
  const conducts = (m, rod = m.rod) => (rod === 'X' ? m.kX : RODS[rod]);
  const wax = (m, rod) => m.far * Math.sqrt(conducts(m, rod)) * Math.min(1, share(m.time, SPREAD) / share(WAIT, SPREAD));

  /* ---------- a cube of hot water with four faces ----------
     A face radiates in step with e × (T⁴ − T₀⁴), T in kelvin. White paint is almost black for this invisible radiation. The meter shows mV. */
  const FACES = { black: 0.96, white: 0.92, dull: 0.25, shiny: 0.05 }, four = t => (t + 273.15) ** 4, GAIN = 8 / (0.96 * (four(90) - four(22)));
  const emits = (m, face = m.face) => (face === 'X' ? m.part * FACES.black : FACES[face]);
  const signal = (m, face) => m.zero + GAIN * emits(m, face) * (four(m.hot) - four(m.room));

  // ---------- two cans of water under a lamp: how much of its light each surface takes in ----------
  const TAKES = { black: 0.95, white: 0.25, shiny: 0.12 }, LAMP = 8, CAN = { heat: 50 * WATER, loss: 0.12 };   // W on each can; J and W for each °C
  const sunned = (m, can = m.can) => m.room + TAKES[can] * LAMP / CAN.loss * share(m.time, CAN.heat / CAN.loss);

  /* ---------- water in a ring of glass tube ----------
     Warm water is lighter and rises on the side that is heated. Heated at the top, it is already where it wants to be, and nothing flows.
     way: 1 clockwise, −1 the other way. turns: how often the dye has gone round, below 0 the other way */
  const RING = { slow: 8, once: 60, at: 10 };   // s until it runs evenly; s for one turn with 10 W
  const way = m => ({ left: 1, right: -1, top: 0 })[m.at], once = m => RING.once * Math.sqrt(RING.at / m.watts);
  const turns = m => way(m) * (m.time - RING.slow * share(m.time, RING.slow)) / once(m);

  /* ---------- a strip of two metals ----------
     Two layers of 0.5 mm, 150 mm long. The upper metal grows more, so the strip bends down when it is heated. bend: mm at its end */
  const GROWS = { aluminium: 24, brass: 19, iron: 12, invar: 1.2 }, PAIRS = { brassIron: ['brass', 'iron'], alIron: ['aluminium', 'iron'], brassInvar: ['brass', 'invar'], brassBrass: ['brass', 'brass'] };
  const LONG = 150, stripTemp = m => 20 + (m.temp - 20) * Math.min(1, share(m.time, 1) / share(4, 1));
  const curve = m => { const [a, b] = PAIRS[m.pair]; return 1.5 * (GROWS[a] - GROWS[b]) * 1e-6 * (stripTemp(m) - 20); };   // 1/mm, for a strip 1 mm thick
  const bend = m => { const q = curve(m); return Math.abs(q) < 1e-9 ? 0 : (1 - Math.cos(q * LONG)) / q; };

  /* ---------- a flask in a hot bath ----------
     The glass warms up and grows first, so the level falls. Then the liquid warms up and grows much more. level: mm on the scale of the tube */
  const FLASK = { holds: 100, bore: 0.2, bath: 60, start: 30, glass: 2.7e-5 };   // mL; cm²; °C; mm; share for each °C
  const dense = t => 1 - (t + 288.9414) / (508929.2 * (t + 68.12963)) * (t - 3.9863) ** 2;   // of water, g/mL
  const swells = { water: t => dense(20) / dense(t) - 1, glycerol: t => 5e-4 * (t - 20) };
  const inside = m => { const q = m.time / 40; return 20 + (FLASK.bath - 20) * (1 - (1 + q) * Math.exp(-q)); };
  const wall = m => inside(m) + (FLASK.bath - inside(m)) / 2 * share(m.time, 1.5);
  const level = m => FLASK.start + FLASK.holds * (swells[m.liquid](inside(m)) - FLASK.glass * (wall(m) - 20)) / FLASK.bore * 10;

  // How long a run lasts, in seconds of the bench, and how many of them pass in one second of the student
  const limit = m => ({ heater: 60 * m.min, ice: MELT * m.add + 5, steam: FLOW * m.add, rods: WAIT, cans: 600, loop: 180, strip: 4, level: 300 })[m.kind];
  const pace = m => ({ heater: 150, ice: 15, steam: 25, rods: 300, cans: 100, loop: 6, strip: 2, level: 2 + m.time / 6 })[m.kind];

  const fitZero = p => ({ m: p.reduce((a, q) => a + q.x * q.y, 0) / p.reduce((a, q) => a + q.x * q.x, 0), c: 0 });   // the line through zero closest to the points

  const api = { WATER, ICE, STEAM, SAMPLES, SOLID, heatC, power, volts, heated, melted, blown, iced, steamed, forIce, fromSteam, svp, EDGE, COLDEST, humidity, dewAt, dewOf, cool, RODS, conducts, wax, FACES, emits, signal, TAKES, sunned, way, once, turns, GROWS, PAIRS, LONG, stripTemp, curve, bend, FLASK, inside, wall, level, limit, pace, fitZero };
  root.TransferKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
