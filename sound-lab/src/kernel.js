/* Sound in a tube with water at the bottom. SI units, temperatures in °C. No DOM, no text.
   The air column is worked out as a sound line with losses: friction and heat at the wall (Kirchhoff), and an open end that
   lets some sound out and moves the wave a little beyond the mouth (Levine and Schwinger). A resonance is wherever the sound is
   loudest; it is never put there by a formula. */
(function (root) {
  const ZERO = 273.15, R = 8.314462, P = 101325;
  const dry = t => 331.3 * Math.sqrt(1 + t / ZERO);   // the textbook formula, for comparison only

  // Air above water is damp, and damp air carries sound slightly faster.
  function air(t) {
    const T = t + ZERO, steam = 611.21 * Math.exp((18.678 - t / 234.5) * t / (257.14 + t)) / P;   // share of water vapour (Buck)
    const M = 0.028965 * (1 - steam) + 0.018015 * steam;
    const cv = 2.5 * (1 - steam) + 3.04 * steam, gamma = 1 + 1 / cv;
    const c = dry(t) * Math.sqrt(gamma / 1.4 * 0.028965 / M);
    return { c, gamma, rho: P * M / (R * T), eta: 1.716e-5 * Math.pow(T / ZERO, 1.5) * (ZERO + 110.4) / (T + 110.4) };
  }

  // complex numbers as [re, im]
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const inv = a => { const q = a[0] ** 2 + a[1] ** 2; return [a[0] / q, -a[1] / q]; };
  const size = a => Math.hypot(a[0], a[1]);

  const tube = ({ d, t, loss = true }) => Object.assign({ d, r: d / 2, loss }, air(t));
  function wave(S, f) {   // the wave number in the tube: slightly larger than in the open, and fading
    const w = 2 * Math.PI * f, a = S.loss ? Math.sqrt(S.eta * w / (2 * S.rho)) / (S.r * S.c) * (1 + (S.gamma - 1) / Math.sqrt(0.71)) : 0;
    return [w / S.c + a, -a];
  }
  // What the open end does to a wave: how much comes back, and how far beyond the mouth it seems to turn
  function mouth(S, f) {
    const q = 2 * Math.PI * f / S.c * S.r;
    return { back: (1 + 0.2 * q - 0.084 * q * q) / (1 + 0.2 * q + 0.416 * q * q), extra: 0.6133 * S.r * (1 + 0.044 * q * q) / (1 + 0.19 * q * q) };
  }
  // Impedances in units of (density x speed of sound ÷ area)
  function column(S, f, L) {   // looking down the tube, closed by water at depth L: -i cot(kL)
    const [a, b] = mul(wave(S, f), [L, 0]), sin = [Math.sin(a) * Math.cosh(b), Math.cos(a) * Math.sinh(b)], cos = [Math.cos(a) * Math.cosh(b), -Math.sin(a) * Math.sinh(b)];
    return mul([0, -1], mul(cos, inv(sin)));
  }
  function opening(S, f) {
    const { back, extra } = mouth(S, f), x = -4 * Math.PI * f / S.c * extra, r = [-back * Math.cos(x), -back * Math.sin(x)];
    return mul(add([1, 0], r), inv([1 - r[0], -r[1]]));
  }
  const flow = (S, f, L) => inv(add(column(S, f, L), opening(S, f)));   // air moving at the mouth, for a source of strength 1

  // Loudness in dB at a meter 10 cm from the mouth. `ring` is how strongly the fork still sounds, 0 to 1.
  const ROOM = 32, NEAR = 0.1, DIRECT = 0.01;
  function strength(S, f, L) {
    const u = flow(S, f, L), g = 2 * Math.PI * f / S.c * S.r * S.r / (4 * NEAR);
    return size([DIRECT - g * u[1], g * u[0]]);
  }
  const level = (S, f, L, ring = 1) => 10 * Math.log10(10 ** (ROOM / 10) + (ring * strength(S, f, L)) ** 2 * 10 ** 8.4);

  function peak(g, a, b) {   // the highest point between a and b (golden section)
    const q = (Math.sqrt(5) - 1) / 2;
    for (let i = 0; i < 60; i++) { const x = b - q * (b - a), y = a + q * (b - a); if (g(x) > g(y)) b = y; else a = x; }
    return (a + b) / 2;
  }
  // Depth of the water at the n-th loud place (n = 1, 2 ...), in metres
  function place(S, f, n) {
    const quarter = S.c / f / 4, L = (2 * n - 1) * quarter - 0.6 * S.r;
    return peak(x => strength(S, f, x), Math.max(0.002, L - quarter / 3), L + quarter / 3);
  }
  // Frequency of the n-th loud note of a tube with the water at depth L, in hertz
  function note(S, L, n) {
    const base = S.c / 4 / (L + 0.6 * S.r);
    return peak(f => strength(S, f, L), (2 * n - 1.4) * base, (2 * n - 0.6) * base);
  }
  // Best straight line through zero, y = m x: every graph of this lab passes through zero
  const fit = pts => ({ m: pts.reduce((s, p) => s + p.x * p.y, 0) / pts.reduce((s, p) => s + p.x * p.x, 0), c: 0 });

  const api = { ROOM, dry, air, tube, wave, mouth, column, opening, flow, strength, level, place, note, fit };
  root.SoundKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
