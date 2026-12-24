/* Springs, liquids and gases: a loaded spring, a block lowered into a liquid, a ball that sinks slowly, a liquid that climbs a
   narrow tube, a gas that is pressed together, a gas that is heated, and a block that is weighed and put in water. Everything follows from textbook laws. No page code and no text.
   Masses in g, lengths in cm unless named otherwise, forces in N, pressures in kPa, temperatures in °C. */
(function (root) {
  const G = 9.8;   // N/kg

  /* ---------- the spring: Hooke's law ----------
     k: N/m of one spring. way: one, series (one below the other) or parallel (side by side, sharing the load) */
  const SPRINGS = { soft: 20, medium: 30, stiff: 60 };
  const springK = m => (m.k || SPRINGS[m.spring]) * { one: 1, series: 0.5, parallel: 2 }[m.way || 'one'];
  const load = m => m.mass / 1000 * G;                                  // N
  const stretch = m => 100 * load(m) / springK(m);                      // cm
  const pointer = m => m.zero + stretch(m);                             // where the pointer stands on the ruler, cm

  /* ---------- the block: Archimedes ----------
     The liquid pushes up with the weight of the liquid that is pushed aside. dip: the share of the block that is lowered under
     the surface; more than 1 means deeper still.
     A block that is lighter than the liquid floats, and the balance shows nothing. */
  const LIQUIDS = { water: 1, salt: 1.15, alcohol: 0.79, oil: 0.92, glycerine: 1.26 }, BLOCKS = { wood: 0.6, aluminium: 2.7, iron: 7.9 };   // g/cm³
  const rho = m => m.rho || LIQUIDS[m.liquid];
  const weight = m => (m.weight || BLOCKS[m.block] * m.volume / 1000 * G);          // N
  const under = m => Math.min(m.dip, 1, weight(m) / upthrustAt(m, m.volume));   // share that really goes under
  const upthrustAt = (m, v) => rho(m) * v / 1000 * G;                               // N for v cm³ under the surface
  const upthrust = m => upthrustAt(m, under(m) * m.volume), balance = m => Math.max(0, weight(m) - upthrust(m));

  /* ---------- the ball: Stokes ----------
     In a thick liquid a small ball soon falls at a steady speed: weight = upthrust + drag, and drag = 6 pi eta r v.
     r: mm. eta: Pa s. ball: g/cm³. The way it takes to get up to speed is less than a millimetre and is left out. */
  const THICK = { glycerine: { eta: 1.4, rho: 1.26 }, syrup: { eta: 3, rho: 1.36 }, castor: { eta: 0.99, rho: 0.96 } }, BALLS = { steel: 7.8, glass: 2.5 };
  const eta = m => m.eta || THICK[m.thick].eta, thickRho = m => THICK[m.thick].rho;
  const fall = m => 2 * G * (BALLS[m.ball] - thickRho(m)) * 1000 * (m.r / 1000) ** 2 / (9 * eta(m)) * 100;   // cm/s
  const MARKS = { top: 8, gap: 20, foot: 32 };                          // cm below the surface: upper mark, way between the marks, bottom of the jar
  const ballAt = (m, s) => Math.min(MARKS.foot, fall(m) * s);           // cm below the surface
  const passTop = m => MARKS.top / fall(m), between = m => MARKS.gap / fall(m);   // s
  const stokes = m => 2 * G * (BALLS[m.ball] - thickRho(m)) / 90;       // eta = this ÷ slope, when the slope is in (cm/s) per mm²
  const reynolds = m => 2 * thickRho(m) * 1000 * fall(m) / 100 * m.r / 1000 / eta(m);

  /* ---------- the narrow tube: surface tension ----------
     h = 2 T cos(angle) ÷ (rho g r). T: mN/m. bore: inside radius in mm. Mercury does not wet glass, so it goes down. */
  const WET = { water: { T: 72, rho: 1, angle: 0 }, soap: { T: 30, rho: 1, angle: 0 }, ethanol: { T: 22, rho: 0.79, angle: 0 }, mercury: { T: 486, rho: 13.55, angle: 140 } };
  const wet = m => WET[m.wet], tension = m => m.T || wet(m).T;
  const climb = m => 2 * tension(m) / 1000 * Math.cos(wet(m).angle * Math.PI / 180) / (wet(m).rho * 1000 * G * m.bore / 1000) * 100;   // cm
  const PULL = 1000 * G / 2 * 1e-5 * 1000;                              // T = this × slope for water, when the slope is in cm mm

  // ---------- the gas: Boyle, and the same gas warmer or colder ----------
  const pressure = m => (m.fill || 5000) / m.gasV * (273 + m.t) / 293;  // kPa. fill: kPa × mL at 20 °C

  /* ---------- the gas that is heated: Charles ----------
     Dry air is shut in a narrow tube by a drop of oil that can slide, so the pressure stays the same. The tube is equally wide
     everywhere, so the length of the air stands for its volume. air: length at 20 °C, cm. bath: temperature of the water, °C */
  const ZERO = -273;                                                    // °C, where the line reaches no volume at all
  const airLength = m => m.air * (m.bath - ZERO) / (20 - ZERO);         // cm

  /* ---------- the block on the balance and in the water: density = mass ÷ volume ----------
     size: volume of the block, cm³. A set of blocks has sizes, and piece says which one is used, from 1. start: water in the cylinder without a block, mL. A block that sinks pushes aside its own volume, and 1 mL is 1 cm³.
     where: pan (on the balance) or water (in the measuring cylinder) */
  const METALS = { gold: 19.3, lead: 11.3, copper: 8.96, brass: 8.5, iron: BLOCKS.iron, aluminium: BLOCKS.aluminium }, START = 50;   // g/cm³; mL of water in the cylinder
  const volume = m => (m.sizes ? m.sizes[m.piece - 1] : m.size);        // cm³
  const mass = m => METALS[m.metal] * volume(m);                           // g
  const shown = m => (m.where === 'pan' ? mass(m) : 0);                 // what the balance shows, g
  const level = m => (m.start || START) + (m.where === 'water' ? volume(m) : 0);        // where the water stands, mL

  // The straight line that is closest to the points, by least squares; x: where it crosses zero
  function fitLine(p) {
    const n = p.length, mx = p.reduce((a, q) => a + q.x, 0) / n, my = p.reduce((a, q) => a + q.y, 0) / n;
    const m = p.reduce((a, q) => a + (q.x - mx) * (q.y - my), 0) / p.reduce((a, q) => a + (q.x - mx) ** 2, 0), c = my - m * mx;
    return { m, c, x: -c / m };
  }
  // The straight line through zero that is closest to the points, by least squares
  const fitZero = p => ({ m: p.reduce((a, q) => a + q.x * q.y, 0) / p.reduce((a, q) => a + q.x * q.x, 0), c: 0, x: 0 });

  const api = { G, SPRINGS, LIQUIDS, BLOCKS, THICK, BALLS, WET, MARKS, PULL, springK, load, stretch, pointer, rho, weight, under, upthrustAt, upthrust, balance, eta, fall, ballAt, passTop, between, stokes, reynolds, tension, climb, pressure, ZERO, airLength, METALS, START, volume, mass, shown, level, fitLine, fitZero };
  root.FluidKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
