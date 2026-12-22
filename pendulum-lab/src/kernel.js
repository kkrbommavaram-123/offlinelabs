/* Pendulum mechanics. SI units, angles in radians. No DOM, no text.
   A round bob on a light thread: weight, buoyancy, air drag on a sphere and a loss at the support, stepped with RK4.
   No small-angle shortcut is used anywhere, so a wide swing really takes longer. */
(function (root) {
  const RAD = Math.PI / 180, STEP = 1 / 240;
  const AIR = { rho: 1.2, eta: 1.81e-5 };   // density and viscosity of air at room temperature
  const WORLDS = { earth: 9.81, moon: 1.62, mars: 3.71, venus: 8.87, jupiter: 24.79, titan: 1.35 };
  const BOBS = { wood: 700, aluminium: 2700, steel: 7850, brass: 8500, lead: 11340 };   // densities, kg/m³
  const volume = d => Math.PI * d ** 3 / 6;

  /* What the motion depends on. L: support to the centre of the bob, d: diameter of the bob,
     loss: share of the energy lost each second at the support (small for a good clamp). */
  function system({ g, L, d, rho, air = true, loss = 0 }) {
    const m = rho * volume(d), pushed = air ? AIR.rho * volume(d) : 0;
    return {
      g, L, d, m, air, loss,
      I: (m + pushed / 2) * L * L + 0.1 * m * d * d,   // the bob, the air it carries along, and its own turning
      pull: (m - pushed) * g * L                        // weight less buoyancy, times the arm
    };
  }
  // Schiller and Naumann's fit for a sphere, good up to a Reynolds number of about 1000. Faster bobs have a steady drag coefficient of 0.44.
  function drag(S, v) {
    if (!S.air) return 0;
    const u = Math.abs(v), Re = AIR.rho * u * S.d / AIR.eta;
    return 3 * Math.PI * AIR.eta * S.d * v * Math.max(1 + 0.15 * Math.pow(Re, 0.687), 0.44 * Re / 24);
  }
  const turning = (S, th, om) => (-S.pull * Math.sin(th) - drag(S, om * S.L) * S.L) / S.I - S.loss * om;
  function step(S, q, h = STEP) {   // one RK4 step; q = { th, om }
    const a1 = turning(S, q.th, q.om), v2 = q.om + a1 * h / 2;
    const a2 = turning(S, q.th + q.om * h / 2, v2), v3 = q.om + a2 * h / 2;
    const a3 = turning(S, q.th + v2 * h / 2, v3), v4 = q.om + a3 * h;
    const a4 = turning(S, q.th + v3 * h, v4);
    return { th: q.th + h / 6 * (q.om + 2 * v2 + 2 * v3 + v4), om: q.om + h / 6 * (a1 + 2 * a2 + 2 * a3 + a4) };
  }
  // Energies in joules, measured from the lowest point
  const energy = (S, q) => ({ kinetic: S.I * q.om * q.om / 2, height: S.pull * (1 - Math.cos(q.th)) });
  // How far the bob would swing out from here if nothing were lost
  function amplitude(S, q) {
    const e = energy(S, q), c = 1 - (e.kinetic + e.height) / S.pull;
    return c <= -1 ? Math.PI : Math.acos(c);
  }
  // Time of the first whole swing after letting go at angle `amp`
  function period(S, amp) {
    let q = { th: amp, om: 0 }, t = 0, first = null;
    for (;;) {
      const n = step(S, q);
      if (q.th < 0 !== n.th < 0) {   // through the middle: whole swing = twice the time between two passes
        const at = t + STEP * q.th / (q.th - n.th);
        if (first != null) return 2 * (at - first);
        first = at;
      }
      q = n; t += STEP;
      if (t > 60) return NaN;
    }
  }
  const small = (g, L) => 2 * Math.PI * Math.sqrt(L / g);   // the textbook formula, for comparison only

  // Time for A² (A measured sideways) to fall to half, for a swing that starts at angle `amp`
  function halfTime(S, amp) {
    const goal = Math.sin(amp) ** 2 / 2;
    let q = { th: amp, om: 0 }, t = 0, was = [0, Math.sin(amp) ** 2];
    while (t < 3600) {
      const n = step(S, q); t += STEP;
      if (q.om > 0 && n.om <= 0) {   // farthest point on the starting side
        const now = [t, Math.sin(n.th) ** 2];
        if (now[1] <= goal) return was[0] + (now[0] - was[0]) * (was[1] - goal) / (was[1] - now[1]);
        was = now;
      }
      q = n;
    }
    return NaN;
  }
  // Best straight line y = m x + c
  function fit(pts) {
    const n = pts.length, X = pts.reduce((s, p) => s + p.x, 0) / n, Y = pts.reduce((s, p) => s + p.y, 0) / n;
    const m = pts.reduce((s, p) => s + (p.x - X) * (p.y - Y), 0) / pts.reduce((s, p) => s + (p.x - X) ** 2, 0);
    return { m, c: Y - m * X };
  }
  const fitZero = pts => ({ m: pts.reduce((s, p) => s + p.x * p.y, 0) / pts.reduce((s, p) => s + p.x * p.x, 0), c: 0 });   // the same for y = m x

  const api = { RAD, STEP, WORLDS, BOBS, volume, system, step, energy, amplitude, period, small, halfTime, fit, fitZero };
  root.PendulumKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
