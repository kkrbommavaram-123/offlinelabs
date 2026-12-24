/* Callipers and screw gauge: what each scale shows, how a curved glass lifts a screw, how a drop of oil spreads and how squares are counted.
   No page code and no text. Vernier callipers work in cm, the screw gauge and the spherometer in mm. A curved glass has its radius and the side
   between two legs in cm. A drop is measured in mm, its film in nm and the patch on the water in cm. */
(function (root) {
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), tidy = (x, d = 2) => Number(x.toFixed(d)) + 0;
  const LC = 0.01;   // one line of the vernier (cm), of the thimble or of the disc (mm)

  // ---------- two scales ----------
  // The value v on a scale with lines `step` apart: the last line that is passed, and the number of the fine line that meets.
  function parts(v, step) { const q = Math.round(v / LC), s = Math.round(step / LC), n = Math.floor(q / s); return { main: tidy(n * step, 1), line: q - n * s }; }
  const joined = (main, line) => tidy(main + line * LC);

  // ---------- a spherometer on a curved glass ----------
  // The three legs stand on a circle of the radius side ÷ √3. rise: how far the middle lies above the legs, in mm
  const rise = (R, side) => 10 * (R - Math.sqrt(R * R - side * side / 3));
  const radius = (h, side) => side * side / (6 * h / 10) + h / 20;   // in cm, from h in mm

  // ---------- a drop of oil on water ----------
  const drop = d => Math.PI * d ** 3 / 6;                             // volume in mm³
  const patch = D => Math.PI * (D * 10) ** 2 / 4;                     // area in mm², from the diameter in cm
  const film = (d, D) => drop(d) / patch(D) * 1e6;                    // thickness in nm
  const spread = (d, t) => Math.sqrt(4 * drop(d) / (t / 1e6) / Math.PI) / 10;   // diameter of the patch in cm

  const tube = (D, h) => Math.PI * D * D / 4 * h;                     // volume of a cylinder

  // ---------- a flat shape on squares ----------
  /* shape: { r, a: [three numbers], p: [three angles], x, y }: the outline has the radius r (1 + Σ a cos(kθ + p)), k = 2, 3, 4, round the point x, y.
     Lengths in cm. The paper is W by H cm. */
  const W = 9, H = 7;
  const edge = (s, q) => s.r * (1 + s.a[0] * Math.cos(2 * q + s.p[0]) + s.a[1] * Math.cos(3 * q + s.p[1]) + s.a[2] * Math.cos(4 * q + s.p[2]));
  function inside(s, x, y) {
    const dx = x - s.x, dy = y - s.y, d = Math.sqrt(dx * dx + dy * dy), most = s.a[0] + s.a[1] + s.a[2];
    return d < s.r * (1 - most) || (d < s.r * (1 + most) && d < edge(s, Math.atan2(dy, dx)));   // only near the edge is the angle needed
  }
  const area = s => Math.PI * s.r ** 2 * (1 + s.a.reduce((sum, a) => sum + a * a / 2, 0));   // exact: ∫ r² dθ ÷ 2
  // How much of the squares is covered, 0 to 1. size: the side of a square; fine: points on each side of it
  function part(s, i, j, size, fine) { let n = 0; for (let b = 0; b < fine; b++) for (let a = 0; a < fine; a++) if (inside(s, (i + (a + 0.5) / fine) * size, (j + (b + 0.5) / fine) * size)) n++; return n / fine / fine; }
  // One number for each square. Stops at the first square that is not ok, and gives null
  function cover(s, size = 1, fine = 24, ok = () => true) {
    const nx = Math.round(W / size), ny = Math.round(H / size), out = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const v = part(s, i, j, size, fine); if (!ok(v)) return null; out.push(v); }
    return out;
  }
  const count = list => ({ whole: list.filter(v => v > 0.995).length, half: list.filter(v => v > 0.5 && v <= 0.995).length });

  const api = { LC, W, H, clamp, tidy, parts, joined, rise, radius, drop, patch, film, spread, tube, edge, inside, area, cover, count };
  root.CallipersKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
