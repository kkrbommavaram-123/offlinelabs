/* Optics kernel: exact ray tracing with Snell's law. No page code in it.
   Lenses and mirrors: surfaces are parts of spheres, lengths in cm. In the local frame light travels
   towards +x and the middle of the lens (or the pole of the mirror) is at x = 0.
   Slab and prism: any convex polygon, with Fresnel reflection losses. */
(function (root) {
  const RAD = Math.PI / 180;

  // ---------- glass ----------
  // n at the yellow d line and the Abbe number V. Between them the two-term Cauchy formula n = A + B / λ² is used.
  const GLASS = { crown: { nd: 1.517, V: 64.2 }, flint: { nd: 1.620, V: 36.4 }, acrylic: { nd: 1.491, V: 57.4 } };
  const D_LINE = 587.6, F_LINE = 486.1, C_LINE = 656.3, SODIUM = 589.3;
  function index(g, nm) {
    const B = (g.nd - 1) / g.V / (1 / (F_LINE * F_LINE) - 1 / (C_LINE * C_LINE));
    return g.nd + B * (1 / (nm * nm) - 1 / (D_LINE * D_LINE));
  }

  // ---------- one surface ----------
  // Unit direction d, unit normal N on the side the light comes from, ratio q = n1 / n2. Null means total internal reflection.
  function refract(d, N, q) {
    const c = -(d.x * N.x + d.y * N.y), k = 1 - q * q * (1 - c * c);
    if (k < 0) return null;
    const s = q * c - Math.sqrt(k);
    return { x: q * d.x + s * N.x, y: q * d.y + s * N.y };
  }
  function reflect(d, N) { const c = d.x * N.x + d.y * N.y; return { x: d.x - 2 * c * N.x, y: d.y - 2 * c * N.y }; }
  // Share of unpolarised light reflected at a surface (Fresnel)
  function reflectance(n1, n2, cos1) {
    const s = n1 / n2 * Math.sqrt(Math.max(0, 1 - cos1 * cos1));
    if (s >= 1) return 1;
    const cos2 = Math.sqrt(1 - s * s);
    const a = (n1 * cos1 - n2 * cos2) / (n1 * cos1 + n2 * cos2), b = (n1 * cos2 - n2 * cos1) / (n1 * cos2 + n2 * cos1);
    return (a * a + b * b) / 2;
  }
  const unit = (x, y) => { const l = Math.hypot(x, y); return { x: x / l, y: y / l }; };

  // ---------- lenses and mirrors ----------
  const HALF = 2.6;   // half the height of every lens and mirror, cm
  const sag = R => R - Math.sqrt(R * R - HALF * HALF);
  const shapes = {
    lensAt(R, n, sign) {   // equal curves on both sides; sign +1 for convex, -1 for concave
      const half = sign > 0 ? sag(R) + 0.05 : 0.15;
      return [{ x: -half, R: sign * R, into: n }, { x: half, R: -sign * R, into: 1 }];
    }
  };
  // `shape` is convexLens, concaveLens, concaveMirror or convexMirror. f is a positive length in cm.
  // The curve is chosen so that rays close to the axis in yellow light have exactly this focal length.
  function element(shape, f, glass) {
    if (/Mirror$/.test(shape)) return { mirror: true, f, sign: shape === 'concaveMirror' ? 1 : -1, surfaces: () => [{ x: 0, R: shape === 'concaveMirror' ? -2 * f : 2 * f, mirror: true }] };
    const sign = shape === 'convexLens' ? 1 : -1, g = glass || GLASS.crown, n = index(g, D_LINE);
    let lo = HALF * 1.02, hi = 40 * f;
    for (let k = 0; k < 60; k++) { const R = (lo + hi) / 2; Math.abs(power(shapes.lensAt(R, n, sign), n)) > 1 / f ? lo = R : hi = R; }
    const R = (lo + hi) / 2;
    return { mirror: false, f, sign, R, glass: g, surfaces: nm => shapes.lensAt(R, index(g, nm), sign) };
  }
  // Power of two surfaces, for rays close to the axis
  function power(s, n) { const p1 = (n - 1) / s[0].R, p2 = (1 - n) / s[1].R; return p1 + p2 - p1 * p2 * (s[1].x - s[0].x) / n; }

  // Follows one ray. Returns the points where it bends and the ray that leaves, or null if it misses the glass.
  function follow(surfaces, p, d) {
    const path = [p];
    let n = 1;
    for (const s of surfaces) {
      const cx = s.x + s.R, ox = p.x - cx, b = ox * d.x + p.y * d.y, disc = b * b - (ox * ox + p.y * p.y - s.R * s.R);
      if (disc < 0) return null;
      const q = Math.sqrt(disc), at = t => ({ x: p.x + d.x * t, y: p.y + d.y * t }), one = at(-b - q), two = at(-b + q);
      p = Math.abs(one.x - s.x) < Math.abs(two.x - s.x) ? one : two;   // the crossing next to the pole of the surface
      if (Math.abs(p.y) > HALF + 0.2) return null;
      let N = { x: (p.x - cx) / s.R, y: p.y / s.R };
      if (N.x * d.x + N.y * d.y > 0) N = { x: -N.x, y: -N.y };
      d = s.mirror ? reflect(d, N) : refract(d, N, n / s.into);
      if (!d) return null;
      if (!s.mirror) n = s.into;
      path.push(p);
    }
    return { path, p, d };
  }
  // A ray from a point u cm in front and y cm above the axis, aimed at height h in the plane of the lens.
  // For a far object u is Infinity and y is how high it stands, as a slope: light from its top comes down at that slope.
  function ray(el, nm, u, y, h) {
    const far = u === Infinity, start = far ? { x: -HALF, y: h + y * HALF } : { x: -u, y };
    return follow(el.surfaces(nm), start, far ? unit(1, -y) : unit(u, h - y));
  }
  // Height of a leaving ray at distance v from the lens (behind it) or from the mirror (in front of it)
  const heightAt = (el, r, v) => r.p.y + r.d.y / r.d.x * ((el.mirror ? -v : v) - r.p.x);

  // Equal areas of an opening D cm wide, as ray heights
  const zones = (D, count) => Array.from({ length: count }, (_, j) => D / 2 * Math.sqrt((j + 0.5) / count));
  // Where light from one point on the axis lands on a screen at v: its distance from the axis for each zone.
  function spread(el, nm, u, v, D, count = 40) {
    return zones(D, count).map(h => ray(el, nm, u, 0, h)).filter(Boolean).map(r => heightAt(el, r, v));
  }
  // The screen distance with the smallest blur. Negative means the image is virtual; no screen can catch it.
  function sharpest(el, nm, u, D, count = 40) {
    let ab = 0, bb = 0;
    zones(D, count).forEach(h => { const r = ray(el, nm, u, 0, h); if (!r) return; const a = heightAt(el, r, 0), b = heightAt(el, r, 1) - a; ab += a * b; bb += b * b; });
    return -ab / bb;
  }
  const paraxial = (el, nm, u) => sharpest(el, nm, u, 1e-3, 3);
  // Where light through the very edge of the opening crosses the axis
  function edge(el, nm, u, D) { const r = ray(el, nm, u, 0, D / 2), a = heightAt(el, r, 0); return -a / (heightAt(el, r, 1) - a); }
  // Size of the picture on a screen at v, per cm of object (or per unit slope of a far object). Negative is upside down.
  function scale(el, nm, u, v) { const y = u === Infinity ? 0.02 : 0.1, r = ray(el, nm, u, y, 0); return heightAt(el, r, v) / y; }

  // ---------- slab and prism ----------
  // Corner points in order. Follows the ray until it leaves the glass; `share` is the part of the light still in it.
  function through(poly, n, p, d) {
    const out = { path: [p], share: 1, first: null, exit: null, inner: null, turns: 0 };
    let inside = false, last = -1;
    for (let k = 0; k < 6; k++) {
      let best = null;
      for (let e = 0; e < poly.length; e++) {
        if (e === last) continue;
        const a = poly[e], b = poly[(e + 1) % poly.length], ex = b.x - a.x, ey = b.y - a.y, det = d.x * ey - d.y * ex;
        if (Math.abs(det) < 1e-12) continue;
        const t = ((a.x - p.x) * ey - (a.y - p.y) * ex) / det, s = ((a.x - p.x) * d.y - (a.y - p.y) * d.x) / det;
        if (t > 1e-9 && s >= 0 && s <= 1 && (!best || t < best.t)) best = { t, e, N: unit(ey, -ex) };
      }
      if (!best) return out;
      p = { x: p.x + d.x * best.t, y: p.y + d.y * best.t }; last = best.e;
      let N = best.N;
      if (N.x * d.x + N.y * d.y > 0) N = { x: -N.x, y: -N.y };
      const cos = -(N.x * d.x + N.y * d.y), from = inside ? n : 1, to = inside ? 1 : n, R = reflectance(from, to, cos);
      out.path.push(p);
      if (!inside) out.first = { p, d: reflect(d, N), share: R };
      const next = refract(d, N, from / to);
      if (!next) { d = reflect(d, N); out.turns++; continue; }
      d = next; out.share *= 1 - R;
      if (inside) { out.exit = { p, d, angle: Math.acos(Math.min(1, -(d.x * N.x + d.y * N.y))) / RAD, face: best.e }; return out; }
      inside = true; out.inner = d;
    }
    return out;
  }
  const bend = (i, n) => Math.asin(Math.sin(i * RAD) / n) / RAD;   // angle in glass, degrees
  // Deviation by a prism of angle A; null when the light cannot leave by the second face
  function deviation(A, n, i) {
    const s = n * Math.sin((A - bend(i, n)) * RAD);
    return Math.abs(s) > 1 ? null : i + Math.asin(s) / RAD - A;
  }
  const leastDeviation = (A, n) => 2 * Math.asin(n * Math.sin(A / 2 * RAD)) / RAD - A;
  const indexFrom = (A, D) => Math.sin((A + D) / 2 * RAD) / Math.sin(A / 2 * RAD);

  // Least squares line y = m x + c
  function fit(p) {
    const N = p.length, X = p.reduce((s, q) => s + q.x, 0) / N, Y = p.reduce((s, q) => s + q.y, 0) / N;
    const sxx = p.reduce((s, q) => s + (q.x - X) ** 2, 0);
    if (N < 2 || sxx < 1e-12) return null;
    const m = p.reduce((s, q) => s + (q.x - X) * (q.y - Y), 0) / sxx;
    return { m, c: Y - m * X };
  }
  const fitZero = p => ({ m: p.reduce((s, q) => s + q.x * q.y, 0) / p.reduce((s, q) => s + q.x * q.x, 0), c: 0 });   // the same for y = m x

  const api = { RAD, GLASS, SODIUM, D_LINE, HALF, index, refract, reflect, reflectance, element, ray, heightAt, spread, sharpest, paraxial, edge, scale, through, bend, deviation, leastDeviation, indexFrom, fit, fitZero };
  root.OpticsKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
