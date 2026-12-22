/* Microscope physics and cell physiology. No page code and no text.
   Lengths are micrometres (µm) unless a name says otherwise. */
(function (root) {
  const LAMBDA = 0.55;             // green light, µm
  const EYEPIECE = 10, FIELD_NUMBER = 18000;   // 10x eyepiece with an 18 mm opening
  /* Objectives. na: numerical aperture. wd: free distance to the cover slip.
     par: how far the sharp place shifts when this objective swings in (a real nosepiece is never perfect). */
  const OBJECTIVES = [
    { m: 4, na: 0.10, wd: 17000, par: 0 },
    { m: 10, na: 0.25, wd: 7000, par: 14 },
    { m: 40, na: 0.65, wd: 600, par: -9 }
  ];
  const field = o => FIELD_NUMBER / o.m;                         // diameter of what is seen
  const fieldArea = o => Math.PI * Math.pow(field(o) / 2000, 2); // mm²
  const power = o => o.m * EYEPIECE;
  // `iris` is the condenser opening as a share of the objective's aperture, 0.15 to 1.
  const aperture = (o, iris) => o.na * (1 + Math.min(1, iris)) / 2;
  const resolution = (o, iris) => 0.61 * LAMBDA / aperture(o, iris);   // Rayleigh, partly coherent light
  // Berek's formula for the eye: a wave-optics part and a part from the sharpness of the eye.
  const depth = (o, iris) => { const na = aperture(o, iris); return LAMBDA / (2 * na * na) + 340 / (power(o) * na); };
  // Radius of the disc of light that one point spreads into when it is dz out of focus.
  const spread = (o, iris, dz) => Math.abs(dz) * Math.tan(Math.asin(aperture(o, iris)));
  // Standard deviation of the whole blur: diffraction and defocus add as squares.
  const blur = (o, iris, dz) => Math.hypot(0.35 * resolution(o, iris), spread(o, iris, dz) / 2);
  // Light reaching the eye goes as (cone / magnification)²; the eye answers roughly as its cube root.
  const REF = 1.9e-4;
  const brightness = (o, iris, lamp) => Math.pow(lamp * Math.pow(iris * o.na / o.m, 2) / REF, 0.32);
  // A wide cone fills shadows with light, so clear parts are harder to see.
  const contrast = iris => 1.08 - 0.42 * Math.pow(iris, 1.6);
  const perDivision = (o, cal) => 100 * (cal || 1) / o.m;        // eyepiece scale: 100 divisions of 0.1 mm
  const sharpAt = (o, z0) => z0 + o.par;
  const touches = (o, z, z0) => z - sharpAt(o, z0) > o.wd;

  // ---------- cells ----------
  /* Water leaves a cell when the sugar outside is stronger than its sap (Boyle-van 't Hoff).
     The share of the protoplast's volume that is left; 1 means it still fills the wall. */
  const protoplast = (sap, outside) => (outside <= sap ? 1 : sap / outside);
  const waterPotential = molar => -0.0083145 * 300 * molar;      // MPa, van 't Hoff at 27 °C
  const tube = (grain, t) => (grain.grows ? Math.max(0, grain.rate * (t - grain.lag)) : 0);

  // ---------- numbers ----------
  function fit(p) {   // least squares line
    const n = p.length, mx = p.reduce((a, q) => a + q.x, 0) / n, my = p.reduce((a, q) => a + q.y, 0) / n;
    const m = p.reduce((a, q) => a + (q.x - mx) * (q.y - my), 0) / p.reduce((a, q) => a + (q.x - mx) ** 2, 0);
    return { m, c: my - m * mx };
  }
  // Where a set of points first climbs through `level`, by straight lines between neighbours.
  function crossing(p, level) {
    const s = p.slice().sort((a, b) => a.x - b.x);
    for (let i = 1; i < s.length; i++) if (s[i - 1].y < level && s[i].y >= level) return s[i - 1].x + (level - s[i - 1].y) / (s[i].y - s[i - 1].y) * (s[i].x - s[i - 1].x);
    return null;
  }
  const api = { LAMBDA, EYEPIECE, OBJECTIVES, field, fieldArea, power, aperture, resolution, depth, spread, blur, brightness, contrast, perDivision, sharpAt, touches, protoplast, waterPotential, tube, fit, crossing };
  root.ScopeKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
