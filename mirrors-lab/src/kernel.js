/* Mirrors, blocks and lenses: a plane mirror, a half-round block, real and apparent depth, a convex mirror, a concave lens,
   a liquid under a lens, a liquid in a mirror, two lenses together and light through a slit.
   No page code and no text. Lengths in cm, the slit in mm, light in nm, the distance of the screen in m. Angles in degrees.
   Lenses and mirrors follow the laws for rays close to the axis. Focal lengths and radii are positive unless a line says otherwise. */
(function (root) {
  const RAD = Math.PI / 180, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const bend = (a, n) => { const s = n * Math.sin(a * RAD); return s > 1 ? null : Math.asin(s) / RAD; };   // the angle after a surface; null: all light is reflected
  const image = (f, u) => 1 / (1 / f - 1 / u);   // where a lens makes the image of something u in front of it. Below 0: on the same side as the object
  const join = (a, b) => 1 / (1 / a + 1 / b);    // two thin lenses that touch

  // ---------- a pin d in front of a plane mirror: its ray meets the mirror x beside the foot ----------
  const meets = s => Math.atan2(s.x, s.d) / RAD;   // the angle of incidence, and by the law of reflection the angle of reflection too

  /* ---------- a half-round block ----------
     The ray goes in through the round side along a radius, so it bends only at the flat side, in the middle. zero: what the protractor shows for a ray that goes straight on */
  const leaves = s => bend(s.i, s.n), critical = n => Math.asin(1 / n) / RAD;
  // The share of the light that is reflected at the flat side (Fresnel, light without polarisation)
  function mirrored(i, n) { const r = bend(i, n); if (r == null) return 1; const a = Math.cos(i * RAD), b = Math.cos(r * RAD), p = (n * a - b) / (n * a + b), q = (n * b - a) / (n * b + a); return (p * p + q * q) / 2; }

  /* ---------- a microscope above a block ----------
     k plates, each t thick, lie on a cross. The microscope stands at `base` when it sees the cross without glass. */
  const deep = s => s.k * s.t, raised = s => deep(s) * (1 - 1 / s.n);   // real depth, and how far the cross seems to rise

  /* ---------- on the bench ----------
     convex: the pin stands u in front of a lens at LENS, whose focal length is HELP. Without the mirror the image is v behind the lens.
     With the convex mirror the light goes back the same way when it meets the mirror at right angles: then the image is at its centre of curvature.
     gap: how much more than the true distance the pointers of the mirror and of the pin show */
  const LENS = 40, HELP = 18, behind = s => image(HELP, s.u);
  // concave: a convex lens makes an image at `spot`. The concave lens stands u in front of this place and moves the image away to v
  const pushed = s => image(-s.f, -s.u);

  // ---------- a pin above a lens on a plane mirror. half: how high the middle of the lens lies above the mirror. n: the liquid under it ----------
  const GLASS = 1.52, alone = R => R / (2 * (GLASS - 1)), wetted = (R, n) => 1 / (1 / alone(R) - (n - 1) / R);   // a lens with two equal curves; the liquid is a lens with one of them
  // ---------- a pin above a concave mirror with a liquid in it, d deep in the middle. Heights are above the deepest point of the mirror ----------
  const dipped = s => s.d + (s.R - s.d) / s.n;
  // ---------- light of a laser through a slit a mm wide on a screen D m away: half the width of the bright middle, in mm ----------
  const spreads = s => s.nm * 1e-3 * s.D / s.a;
  const bright = (a, nm, D, y) => { const q = Math.PI * a * y / (nm * 1e-3 * D); return Math.abs(q) < 1e-6 ? 1 : (Math.sin(q) / q) ** 2; };   // y mm from the middle

  /* What the scale shows when everything is right. The eye decides which of two things is measured.
     The benches of FOCUS have something to move until the image is sharp; `at` then says where it stands. The others only have an angle or a place to read. */
  const EYES = { plane: ['in', 'out'], depth: ['cross', 'dust'], convex: ['mirror', 'pin'], liquid: ['dry', 'wet'], pool: ['dry', 'wet'], slit: ['left', 'right'] };
  const TARGET = {
    plane: s => meets(s), half: s => { const r = leaves(s); return r == null ? null : r + s.zero; },
    depth: s => s.base + (s.eye === 'dust' ? deep(s) : raised(s)),
    convex: s => LENS + behind(s) + (s.eye === 'pin' ? s.gap : -s.R),
    concave: s => (s.alone ? s.spot : s.spot - s.u + pushed(s)),
    liquid: s => s.half + (s.eye === 'wet' ? wetted(s.R, s.n) : alone(s.R)), pool: s => (s.eye === 'wet' ? dipped(s) : s.R),
    pair: s => s.zero + join(s.f, s.g), slit: s => s.mid + (s.eye === 'left' ? -1 : 1) * spreads(s)
  };
  const target = (s, eye) => TARGET[s.kind](eye ? { ...s, eye } : s);
  // Where the part can go, the smallest step, and how far from the right place the image still looks sharp
  const FOCUS = { depth: [0, 12, 0.01, 0.015], convex: [42, 120, 0.1, 0.15], concave: [62, 120, 0.1, 0.15], liquid: [2, 48, 0.1, 0.15], pool: [2, 48, 0.1, 0.15], pair: [2, 60, 0.1, 0.15] };
  const off = (s, eye) => (FOCUS[s.kind] ? s.at[eye || s.eye || 'one'] - target(s, eye) : 0), sharp = (s, eye) => !FOCUS[s.kind] || Math.abs(off(s, eye)) <= FOCUS[s.kind][3] + 1e-9;
  const reads = (s, eye) => (FOCUS[s.kind] ? s.at[eye || s.eye || 'one'] : target(s, eye));   // what the scale shows now
  const reachable = (s, eye) => { const f = FOCUS[s.kind], v = target(s, eye); return f ? v >= f[0] && v <= f[1] : v != null; };

  // Refractive indices for yellow light
  const MATERIAL = { ice: 1.31, water: 1.33, acrylic: 1.49, glass: 1.52, flint: 1.62, diamond: 2.42 }, LIQUIDS = { water: 1.33, alcohol: 1.36, glycerol: 1.47 };

  const fitZero = p => p.reduce((a, q) => a + q.x * q.y, 0) / p.reduce((a, q) => a + q.x * q.x, 0);   // the slope of the line through zero closest to the points
  const mean = p => p.reduce((a, q) => a + q.y, 0) / p.length;

  const api = { RAD, clamp, bend, image, join, meets, leaves, critical, mirrored, deep, raised, LENS, HELP, behind, pushed, GLASS, alone, wetted, dipped, spreads, bright, EYES, FOCUS, MATERIAL, LIQUIDS, target, off, sharp, reads, reachable, fitZero, mean };
  root.MirrorKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
