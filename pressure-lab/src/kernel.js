/* Liquid pressure and flow: a funnel with a rubber skin on a U-tube, two liquids in a U-tube, Hare's apparatus, a can with holes, a pipe with a narrow part and two hanging balls.
   No page code and no text. Heights and lengths in cm, widths of the pipe in mm, volumes in mL, densities in kg/m³, pressures in Pa, speeds in m/s, flow in mL/s
   unless a line says otherwise. g = 9.8 N/kg, water is 1000 kg/m³. */
(function (root) {
  const G = 9.8, WATER = 1000, PA = WATER * G / 100, clamp = (x, a, b) => Math.max(a, Math.min(b, x));   // PA: the pressure of 1 cm of water
  const LIQUIDS = { water: 1000, salt: 1150, alcohol: 790, oil: 920, paraffin: 810, glycerine: 1260 };

  // ---------- pressure under a liquid ----------
  const push = (rho, h) => rho * G * h / 100;                                    // the pressure that h cm of liquid adds
  const under = s => Math.max(0, s.P - s.z);                                     // how deep the skin is. P: its place on the ruler; z: the place of the surface
  const arms = s => { const d = push(s.rho, under(s)) / PA; return { a: s.mid - d / 2, b: s.mid + d / 2 }; };   // the water in the U-tube: a on the side of the funnel, b on the open side

  // ---------- two liquids that do not mix, in a U-tube with two equal arms ----------
  /* V mL of the liquid stand on the water in the left arm. bore: the inside area of the tube in cm². z: the water before pouring.
     A: where the liquids meet, W: top of the water, L: top of the liquid */
  function columns(s) { const l = s.V / s.bore, x = l * s.rho / WATER / 2; return { A: s.z - x, W: s.z + x, L: s.z - x + l }; }

  // ---------- Hare's apparatus: two tubes joined at the top. A syringe thins the air above both liquids ----------
  const AIR = 101325 / PA, ROOM = 500, BORE = 0.3;                               // the pressure of the air in cm of water, the volume of the shut-in air in mL, the inside area of a tube in cm²
  // Boyle: the air grows by the pull of the syringe and shrinks by the liquid that has climbed in. x: the height of a column of water
  function climb(s) {
    const need = x => (AIR - x) * (ROOM + s.V - BORE * (x * WATER / s.one + x * WATER / s.rho)) - AIR * ROOM; let a = 0, b = AIR; for (let i = 0; i < 60; i++) { const x = (a + b) / 2; if (need(x) > 0) a = x; else b = x; }
    return { one: a * WATER / s.one, two: a * WATER / s.rho, thin: a * PA };     // thin: how much lower the pressure of the air is, in Pa
  }

  // ---------- jets from a can that is kept full ----------
  /* H: height of the water in the can, d: depth of the hole under the surface, up: height of the stand under the can */
  const jet = s => Math.sqrt(2 * G * s.d / 100), lands = s => 2 * Math.sqrt(s.d * (s.H - s.d + s.up));                                                           // the speed, and how far from the can it lands in cm
  const drop = (s, x) => x * x / (4 * s.d);                                      // how far the jet has fallen x cm from the can

  // ---------- a level pipe with a narrow part ----------
  /* Q: the flow in mL/s, wide and thin: the inside widths in mm, H0: the level in the tank that feeds the pipe.
     Bernoulli: the level over each part is lower than in the tank by v² ÷ 2g */
  const area = mm => Math.PI * mm * mm / 400, speed = (Q, mm) => Q / area(mm) / 100, low = v => v * v / 2 / G * 100;
  function levels(s) { const v1 = speed(s.Q, s.wide), v2 = speed(s.Q, s.thin); return { v1, v2, H1: s.H0 - low(v1), H2: s.H0 - low(v2) }; }
  const share = s => 1 - (s.thin / s.wide) ** 4, rate = s => 100 * share(s) / 2 / G;   // H1 − H2 = rate × v2²
  const thrown = s => Math.sqrt(s.u / rate(s));                                  // the speed in the narrow part when the levels differ by u

  // ---------- two balls on threads, with a stream of air between them ----------
  /* v: speed of the air, m: mass of a ball in g. Each ball is 4 cm wide and hangs 40 cm below its hook, with 6 cm between them in still air.
     GRIP: how much of ½ρv² pulls on the whole face of the ball. It is a guess. */
  const GAP = 6, THREAD = 40, GRIP = 0.3, DISC = Math.PI * 0.02 ** 2, blow = v => 0.6 * v * v;   // blow: ½ρv² with 1.2 kg/m³
  const swing = s => Math.min(GAP / 2, THREAD * GRIP * blow(s.v) * DISC / (s.m / 1000 * G)), gap = s => GAP - 2 * swing(s);

  const fitZero = p => ({ m: p.reduce((a, q) => a + q.x * q.y, 0) / p.reduce((a, q) => a + q.x * q.x, 0), c: 0 });   // the line through zero closest to the points

  const api = { G, WATER, PA, LIQUIDS, GAP, THREAD, clamp, push, under, arms, columns, climb, jet, lands, drop, area, speed, levels, rate, thrown, blow, swing, gap, fitZero };
  root.PressureKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
