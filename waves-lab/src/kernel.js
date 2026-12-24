/* Strings and waves: a pulse on a long spring, a sonometer, a wire shaken by the mains, loops on a string, ripples in a shallow tank and the echo of a clap.
   No page code and no text. Lengths in cm, depths of water in mm, loads in kg, mass of a wire in g per metre, frequencies in Hz, times in s, angles in degrees
   and speeds in m/s unless a line says otherwise. g = 9.8 N/kg. */
(function (root) {
  const RAD = Math.PI / 180, G = 9.8, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sin = d => Math.sin(d * RAD), asin = v => Math.asin(v) / RAD;

  // ---------- a pulse on a long spring ----------
  /* One trip from end to end takes √(mass ÷ stiffness), however far the spring is stretched. trip: that time. */
  const pulse = s => s.L / 100 / s.trip;
  // Where the pulse is after t: at (0 to 1 from the hand), trips made, and side: 1 as it was sent, −1 upside down. A held end turns it over, a loose far end does not
  function place(s, t) { const u = t / s.trip, n = Math.floor(u), f = u - n; return { at: n % 2 ? 1 - f : f, trips: u, side: (s.end === 'loose' ? Math.floor(n / 2) : n) % 2 ? -1 : 1 }; }

  // ---------- waves on a tight wire or string ----------
  const pull = s => s.M * G, along = s => Math.sqrt(pull(s) / (s.mu / 1000));   // the pull in N and the speed of waves
  /* What shakes the wire. wire: a fork of f Hz on the box. mains: brass wire with the current of the mains between the poles of a magnet, pushed once up and once down in each
     cycle; or steel wire under an electromagnet, which pulls it twice in each cycle. loops: a vibrator at the end of the string. */
  const drive = s => (s.kind === 'mains' ? s.hz * (s.by === 'iron' ? 2 : 1) : s.f);
  const span = s => (s.kind === 'loops' ? s.L : s.P - (s.A || 0));              // the part that swings, in cm. A and P: the places of the two bridges
  const loops = s => 2 * drive(s) * span(s) / 100 / along(s);                    // how many half waves fit on it: a whole number at resonance
  const fits = (s, n) => n * along(s) / 2 / drive(s) * 100;                      // the length for n loops
  const note = (s, n) => n * along(s) / 2 / span(s) * 100;                       // the frequency for n loops
  // How strongly it swings, 0 to 1. A push in the middle cannot make an even number of loops.
  const SHARP = 0.008;
  function strength(s) {
    const x = loops(s), n = Math.max(1, Math.round(x)); if (s.kind === 'mains' && n % 2 === 0) return 0;
    const e = SHARP * (s.kind === 'loops' ? 2 : 1); return e / Math.hypot(x / n - 1, e);
  }

  // ---------- ripples ----------
  const TENSION = 72.8 / 0.998;   // surface tension ÷ density of water at 20 °C, in cm³/s²
  // The speed in cm/s on water h mm deep: (2πf)² = (gk + σk³ ÷ ρ) tanh(kh), solved for k by halving
  function ripple(h, f) { const w = 2 * Math.PI * f; let a = 1e-3, b = 200; for (let i = 0; i < 60; i++) { const k = (a + b) / 2; if ((980 * k + TENSION * k ** 3) * Math.tanh(k * h / 10) > w * w) b = k; else a = k; } return w / a; }
  const wave = (h, f) => ripple(h, f) / f;                                       // the wavelength in cm
  const bend = s => asin(wave(s.h2, s.f) / wave(s.h, s.f) * sin(s.i));           // the angle in the shallow part
  const quiet = s => { const v = wave(s.h, s.f) / s.a; return v < 1 ? asin(v) : null; };   // the first direction without waves behind a gap. null: waves go everywhere

  // ---------- sound ----------
  const sound = c => 331.3 * Math.sqrt(1 + c / 273.15);                          // in dry air of c °C
  const away = s => s.steps * s.ten / 1000;                                      // to the wall, in m. ten: the length of ten steps in cm
  const echo = s => 2 * away(s) / sound(s.c);                                    // from a clap to its echo

  // When the bench comes to rest by itself: ripples are filmed for a short time, and then the strobe holds them still
  const FILM = 2.4, TANK = ['ripple', 'bounce', 'shallow', 'gap'], end = s => (TANK.includes(s.kind) ? FILM : Infinity);

  const fitZero = p => ({ m: p.reduce((a, q) => a + q.x * q.y, 0) / p.reduce((a, q) => a + q.x * q.x, 0), c: 0 });   // the line through zero closest to the points

  const api = { RAD, G, FILM, TANK, clamp, sin, asin, pulse, place, pull, along, drive, span, loops, fits, note, strength, ripple, wave, bend, quiet, sound, away, echo, end, fitZero };
  root.WavesKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
