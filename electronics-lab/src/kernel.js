/* Electronics: a Zener diode, an npn transistor, two rectifiers, logic gates, and a capacitor with a direct and with an alternating voltage.
   No page code and no text. Voltages in V, currents in mA (of a base: µA), resistances in Ω (of the capacitor circuit: kΩ), capacitances in µF, times in s or ms, frequencies in Hz. */
(function (root) {
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const VT = 0.0257, DROP = 0.7;                                 // kT ÷ e at 25 °C;  the voltage that a silicon diode keeps when it conducts

  // ---------- Zener diode with a resistor R in front of it ----------
  // Backwards the current begins at vz and then rises along a steep line, r ohms steep. KNEE makes the corner a little round.
  const KNEE = 0.015;
  const backwards = (s, V) => 1000 * KNEE / s.r * Math.log(1 + Math.exp((V - s.vz) / KNEE));
  const forwards = V => 1.2e-7 * (Math.exp(V / (1.6 * VT)) - 1);
  // The supply gives E. The rest of it stands across the resistor: E = V + I R. Halving finds V.
  function zener(s) {
    const I = V => (s.way === 'forward' ? forwards(V) : backwards(s, V)); let lo = 0, hi = s.E;
    for (let n = 0; n < 60; n++) { const V = (lo + hi) / 2; if (V + I(V) * s.R / 1000 > s.E) hi = V; else lo = V; }
    return { V: lo, I: (s.E - lo) / s.R * 1000 };
  }

  // ---------- npn transistor, emitter in common ----------
  // Base: a diode with the resistance rb (kΩ) of the thin base in front of it. v50: its voltage at 50 µA
  const base = s => (s.ib > 0 ? s.v50 + VT * Math.log(s.ib / 50) + s.rb * (s.ib - 50) / 1000 : 0);
  // Collector: beta times the base current. It rises a little with the voltage (va is the Early voltage) and falls to zero below about 0.2 V
  const collector = s => s.beta * s.ib / 1000 * (1 + s.vce / s.va) * (1 - Math.exp(-((s.vce / 0.09) ** 1.5)));

  // ---------- rectifiers ----------
  // The voltage of the supply and behind the diodes, t in ms. top: the highest voltage of the supply
  const supply = (s, t) => s.top * Math.sin(2 * Math.PI * s.f * t / 1000);
  const bare = (s, t) => { const v = supply(s, t); return s.way === 'in' ? v : s.way === 'half' ? Math.max(0, v - DROP) : Math.max(0, Math.abs(v) - 2 * DROP); };
  // With a capacitor of cap µF beside the load of LOAD kΩ, the voltage sinks slowly between two peaks
  const LOAD = 1, period = s => 1000 / s.f / (s.way === 'full' ? 2 : 1), peak = s => s.top - ({ in: 0, half: 1, full: 2 })[s.way] * DROP;
  // One period in steps, so that the picture is cheap to draw. The second round begins with the voltage that the first one left
  function wave(s, steps = 200) {
    const T = period(s), out = []; let v = 0; if (s.way === 'in' || !s.cap) { for (let i = 0; i < steps; i++) out.push(bare(s, i * T / steps)); return out; }
    const fall = Math.exp(-T / steps / (LOAD * s.cap)); for (let i = 0; i < 2 * steps; i++) { v = Math.max(bare(s, i * T / steps), v * fall); if (i >= steps) out.push(v); }
    return out;
  }
  const ripple = s => { const w = wave(s); return Math.max(...w) - Math.min(...w); };

  // ---------- logic ----------
  const GATE = { and: (a, b) => a & b, or: (a, b) => a | b, nand: (a, b) => 1 - (a & b), nor: (a, b) => 1 - (a | b), xor: (a, b) => a ^ b, not: a => 1 - a };
  // Two NOT gates, and then one more gate. After De Morgan each of these does the work of one single gate (same)
  const NET = { nn: { last: 'and', same: 'nor' }, no: { last: 'or', same: 'nand' }, na: { last: 'nand', same: 'or' }, nr: { last: 'nor', same: 'and' } };
  const logic = s => (NET[s.gate] ? GATE[NET[s.gate].last](1 - s.A, 1 - s.B) : GATE[s.gate](s.A, s.B));

  // ---------- capacitor ----------
  const tau = s => s.R * s.C / 1000;                             // in s, from kΩ and µF
  const volts = (s, t) => (s.way === 'charge' ? s.V0 * (1 - Math.exp(-t / tau(s))) : s.V0 * Math.exp(-t / tau(s)));
  const react = s => 1e6 / (2 * Math.PI * s.f * s.C);            // Ω
  const flow = s => 1000 * s.V / react(s);                       // mA

  // The line through zero closest to the points, and the line with any start
  const fitZero = p => ({ m: p.reduce((a, q) => a + q.x * q.y, 0) / p.reduce((a, q) => a + q.x * q.x, 0), c: 0 });
  function fit(p) { const n = p.length, X = p.reduce((a, q) => a + q.x, 0) / n, Y = p.reduce((a, q) => a + q.y, 0) / n, m = p.reduce((a, q) => a + (q.x - X) * (q.y - Y), 0) / p.reduce((a, q) => a + (q.x - X) ** 2, 0); return { m, c: Y - m * X }; }

  const api = { VT, DROP, LOAD, GATE, NET, clamp, zener, base, collector, supply, bare, period, peak, wave, ripple, logic, tau, volts, react, flow, fitZero, fit };
  root.ElectronicsKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
