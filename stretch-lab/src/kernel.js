/* Stretching and bending: a wire that carries a load, a rule that is clamped at one end, and a rule on two knife edges.
   No page code and no text. Loads of the wire in kg, of the rules in g. Wire: length in m, diameter and stretch in mm. Rule: length in cm, width and
   thickness in mm, sag in cm. Young's modulus in GPa, densities in kg/m³. g = 9.8 N/kg. */
(function (root) {
  const G = 9.8, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const METAL = { steel: 200, copper: 120, brass: 100, aluminium: 70 };                                    // wires: Young's modulus
  const RULE = { wood: { Y: 11, rho: 700 }, aluminium: { Y: 70, rho: 2700 }, steel: { Y: 200, rho: 7850 } };   // rules

  // ---------- a wire ----------
  // N × m ÷ (mm² × GPa) comes out in mm, so no powers of ten are needed
  const face = d => Math.PI * d * d / 4;                                       // the area of its cross-section in mm²
  const stretch = s => G * s.M * s.L / (face(s.d) * s.Y), stress = s => G * s.M / face(s.d), strain = s => stretch(s) / (s.L * 1000);   // mm, MPa, no unit
  const needs = s => s.x0 + stretch(s);                                        // where the micrometer screw must stand so that the spirit level lies level
  const LEVEL = 0.0101, off = s => s.m - needs(s), level = s => Math.abs(off(s)) <= LEVEL;

  // ---------- a rule ----------
  /* lie: flat, or on its edge: then width and thickness change places. stiff: Y × I in N m², with I = width × thickness³ ÷ 12
     tip: clamped at one end, L cm of it stand free, and the load hangs at the tip. mid: on two knife edges L cm apart, and the load hangs half-way. */
  const LONG = 100, sides = s => (s.lie === 'edge' ? [s.d, s.b] : [s.b, s.d]), stiff = s => { const [w, t] = sides(s); return s.Y * w * t ** 3 / 12 / 1000; };
  const sag = s => { const F = G * s.M / 1000, L = s.L / 100; return 100 * F * L ** 3 / ((s.kind === 'end' ? 3 : 48) * stiff(s)); };
  // How far the rule sinks under its own weight. a: the part that stands out behind each knife edge
  function own(s) { const w = s.rho * s.b * s.d * 1e-6 * G, L = s.L / 100, a = (LONG - s.L) / 200; return 100 * w * (s.kind === 'end' ? L ** 4 / 8 : 5 * L ** 4 / 384 - a * a * L * L / 16) / stiff(s); }
  const pointer = s => s.z + own(s) + sag(s);                                  // where it points on the upright ruler. z: its place with a rule that has no weight
  // The bent shape: 0 at the clamp or at the knife edges and 1 where the load hangs. x: cm from the clamp, or from the left knife edge
  function shape(s, x) { const L = s.L; if (s.kind === 'end') return x <= 0 ? 0 : x * x * (3 * L - x) / (2 * L ** 3); if (x > L / 2) x = L - x; return x < 0 ? 3 * x / L : x * (3 * L * L - 4 * x * x) / L ** 3; }

  const fitZero = p => ({ m: p.reduce((a, q) => a + q.x * q.y, 0) / p.reduce((a, q) => a + q.x * q.x, 0), c: 0 });   // the line through zero closest to the points
  function fit(p) { const n = p.length, X = p.reduce((a, q) => a + q.x, 0) / n, Y = p.reduce((a, q) => a + q.y, 0) / n, m = p.reduce((a, q) => a + (q.x - X) * (q.y - Y), 0) / p.reduce((a, q) => a + (q.x - X) ** 2, 0); return { m, c: Y - m * X }; }

  const api = { G, METAL, RULE, LONG, clamp, face, stretch, stress, strain, needs, off, level, sides, stiff, sag, own, pointer, shape, fitZero, fit };
  root.StretchKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
