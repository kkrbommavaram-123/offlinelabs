/* Meters and wires: what every meter shows on eleven benches. No page code and no text.
   Circuits are lists of resistors and cells, solved with Kirchhoff's laws. Sensors and parts follow the usual textbook laws.
   Volts, amperes, ohms, watts, centimetres and °C, unless a name says otherwise. */
(function (root) {
  const ZERO = 273.15;

  /* ---------- circuits ----------
     Every element joins node a to node b: { a, b, ohm, emf }. emf > 0 pushes current out of a. Node 0 is at 0 V.
     Returns the voltage of each node and the current through each element from a to b. */
  function solve(list) {
    const n = Math.max(...list.flatMap(e => [e.a, e.b])), A = Array.from({ length: n }, () => new Array(n + 1).fill(0));
    list.forEach(({ a, b, ohm, emf = 0 }) => {
      const g = 1 / ohm;
      [[a, b, 1], [b, a, -1]].forEach(([p, q, s]) => { if (!p) return; A[p - 1][p - 1] += g; if (q) A[p - 1][q - 1] -= g; A[p - 1][n] += s * emf * g; });
    });
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      [A[c], A[p]] = [A[p], A[c]];
      for (let r = 0; r < n; r++) if (r !== c && A[r][c]) { const f = A[r][c] / A[c][c]; for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k]; }
    }
    const v = [0, ...A.map((row, i) => row[n] / row[i])];
    return { v, i: list.map(e => (v[e.a] - v[e.b] - (e.emf || 0)) / e.ohm) };
  }

  /* ---------- meters ----------
     Moving-coil dials: the ends of the scale, one small division, the step from number to number, and the resistance. */
  const dial = (unit, max, div, num, ohm, min = 0) => ({ unit, max, min, div, num, ohm });
  const AMP = dial('A', 0.6, 0.01, 0.1, 0.1), AMP1 = dial('A', 1, 0.02, 0.2, 0.1), VOLT = dial('V', 3, 0.05, 0.5, 3000);
  const GALV = dial('G', 30, 1, 10, 60, -30), GALV0 = dial('G', 30, 1, 5, 60), PER = 20e-6;       // PER: amperes for one division of the bench galvanometer
  const standard = top => dial('V', top, top / 60, top / 6, 20000);

  /* ---------- a long wire with a sliding contact ----------
     length: the wire carries a steady current, and the voltmeter sits between its start and the contact at `at` cm */
  const WIRES = { thick: 2, medium: 4.5, thin: 8 };                                                // ohms of 100 cm
  const wireOhm = s => s.ohm || WIRES[s.wire];
  const DRIVER = { emf: 3, ohm: 0.4 };
  function wire(s) {
    const R = wireOhm(s), rest = s.amps ? DRIVER.emf / s.amps - R - DRIVER.ohm - AMP.ohm : s.rheo, x = Math.max(1e-4, s.at / 100);
    // 1 +, 2 after the rheostat and the ammeter, 3 the contact
    const c = solve([{ a: 1, b: 0, ...DRIVER }, { a: 1, b: 2, ohm: rest + AMP.ohm }, { a: 2, b: 3, ohm: R * x }, { a: 3, b: 0, ohm: R * Math.max(1e-4, 1 - x) }, { a: 2, b: 3, ohm: VOLT.ohm }]);
    return { amps: c.i[1], volts: c.v[2] - c.v[3] };
  }

  // ---------- a cell and its internal resistance ---------- load: ohms, 0 when nothing is connected
  const CELLS = { fresh: { emf: 1.55, r: 0.4 }, old: { emf: 1.45, r: 3 }, series: { emf: 3.1, r: 0.8 }, parallel: { emf: 1.55, r: 0.2 } };
  const cellOf = s => (s.emf ? { emf: s.emf, r: s.r } : CELLS[s.cell]);
  function cell(s) {
    const { emf, r } = cellOf(s), list = [{ a: 1, b: 0, ohm: r, emf }, { a: 1, b: 0, ohm: VOLT.ohm }];
    if (s.load) list.push({ a: 1, b: 0, ohm: s.load + AMP1.ohm });
    const c = solve(list); return { amps: s.load ? c.i[2] : 0, volts: c.v[1] };
  }

  /* ---------- the potentiometer ----------
     4 V drive a current through a wire of 100 cm and 8 ohms. The cell under test points against the drop along the wire.
     Where both are equal, the galvanometer shows zero and the cell gives no current at all. */
  const STANDARD = 1.08, POT = { emf: 4, ohm: 0.2, wire: 8 };
  const TESTED = { zinc: 1.08, dry: 1.5, nickel: 1.25 };                                            // Daniell, dry cell, rechargeable
  const testedEmf = s => (s.which === 'one' ? STANDARD : s.emf || TESTED[s.other]);
  function potent(s) {
    const x = Math.min(0.9999, Math.max(1e-4, s.at / 100));
    const c = solve([{ a: 1, b: 0, emf: POT.emf, ohm: POT.ohm }, { a: 1, b: 2, ohm: s.rheo }, { a: 2, b: 3, ohm: POT.wire * x }, { a: 3, b: 0, ohm: POT.wire * (1 - x) }, { a: 2, b: 3, emf: testedEmf(s), ohm: 1 + GALV.ohm }]);
    return c.i[4] / PER;
  }
  const wireVolts = s => POT.emf * POT.wire / (POT.wire + POT.ohm + s.rheo);
  const potentAt = s => 100 * testedEmf(s) / wireVolts(s);                                          // cm

  /* ---------- the metre bridge ----------
     The unknown X is in the left gap, the box in the right one. Balance: X / box = l / (100 - l) */
  const JOIN = ['one', 'two', 'series', 'parallel'];
  const joined = s => ({ one: s.R1, two: s.R2, series: s.R1 + s.R2, parallel: s.R1 * s.R2 / (s.R1 + s.R2) })[s.join];
  function bridge(s) {
    const x = Math.min(0.9999, Math.max(1e-4, s.at / 100));
    const c = solve([{ a: 1, b: 0, emf: 1.5, ohm: 0.5 }, { a: 1, b: 2, ohm: joined(s) }, { a: 2, b: 0, ohm: s.box }, { a: 1, b: 3, ohm: 4 * x }, { a: 3, b: 0, ohm: 4 * (1 - x) }, { a: 2, b: 3, ohm: GALV.ohm }]);
    return c.i[5] / PER;
  }
  const bridgeAt = s => 100 * joined(s) / (joined(s) + s.box);                                      // cm

  /* ---------- the galvanometer, half deflection ----------
     2 V, a high resistance (kilo-ohms) and the galvanometer in a row. The shunt lies side by side with the galvanometer.
     G: its resistance. k: microamperes for one division */
  const SUPPLY = 2;
  function galv(s) {
    const list = [{ a: 1, b: 0, emf: SUPPLY, ohm: 0.05 }, { a: 1, b: 2, ohm: s.high * 1000 }, { a: 2, b: 0, ohm: s.G }];
    if (s.shunt) list.push({ a: 2, b: 0, ohm: s.S });
    return solve(list).i[2] / (s.k * 1e-6);
  }
  const halfShunt = s => s.high * 1000 * s.G / (s.high * 1000 + s.G);                                // the shunt that halves the deflection

  /* ---------- the galvanometer as a voltmeter or an ammeter ----------
     G and k are what the label says; real = true ÷ label for k. push: the share of the wanted range that is applied */
  const full = s => 30 * s.k * 1e-6, seriesFor = s => s.top / full(s) - s.G, shuntFor = (s, amps) => full(s) * s.G / (amps - full(s));
  function convert(s) {
    if (s.way === 'amps') { const i = s.push * s.top / 1000, S = shuntFor(s, s.top / 1000); return { div: i * S / (S + s.G) / (s.k * (s.real || 1) * 1e-6), real: i }; }
    const u = s.push * s.top; return { div: u / (s.add + s.G) / (s.k * (s.real || 1) * 1e-6), real: u };
  }

  /* ---------- resistance and temperature ----------
     A metal wire grows by the same amount for each degree. A thermistor falls steeply: R = R25 exp(B (1/T - 1/T25)). */
  const COIL = { R0: 100, alpha: 0.00427 }, NTC = { R25: 10, B: 3950 };                             // copper; kilo-ohms and kelvin
  const coil = s => (s.R0 || COIL.R0) * (1 + (s.alpha || COIL.alpha) * s.bath);
  const thermistor = t => NTC.R25 * Math.exp(NTC.B * (1 / (t + ZERO) - 1 / (25 + ZERO)));            // kilo-ohms

  /* ---------- a light-dependent resistor ----------
     The light of a small lamp falls off with the square of the distance (cm). R = R10 (lux / 10)^-gamma, in kilo-ohms */
  const LAMPS = { dim: 1, medium: 4, bright: 16 };                                                   // candela
  const lux = s => LAMPS[s.lamp] * 1e4 / (s.d * s.d);
  const ldr = s => (s.R10 || 15) * Math.pow(lux(s) / 10, -(s.gamma || 0.7));

  /* ---------- the multimeter and a mixed box of parts ----------
     The meter sends a small steady current and shows the voltage it needs (test 'diode', 1 mA) or voltage ÷ current
     (test 'ohm', 0.1 mA). It never gives more than 2 V: then it shows OL, "over limit".
     dir: 1 when red is on the end where a diode lets current in, otherwise -1. time: seconds since the leads touched. */
  const VT = 0.02585, LIMIT = 2;
  const PARTS = { diode: { Is: 7e-9, n: 1.8, rs: 0.04 }, led: { Is: 1e-18, n: 2, rs: 3 }, capacitor: 220e-6 };
  function probe(s) {
    const i = s.test === 'diode' ? 1e-3 : 1e-4, p = PARTS[s.part];
    const v = s.touch ? i * s.lead : s.part === 'resistor' ? i * (s.value || 1000) : s.part === 'capacitor' ? i * s.time / p : s.dir > 0 ? p.n * VT * Math.log(1 + i / p.Is) + i * p.rs : LIMIT;
    return { ol: v >= LIMIT, volts: v, ohms: v / i, glow: s.part === 'led' && s.dir > 0 && !s.touch ? (s.test === 'diode' ? 1 : 0.25) : 0 };
  }

  /* ---------- lamps in a house ----------
     Three lamps of 60 W for 230 V, each with a switch, one fuse of 5 A, and a kettle of 2000 W on the same line.
     The lamps keep the resistance they have when they glow fully. */
  const MAINS = 230, LAMP_W = 60, KETTLE_W = 2000, FUSE = 5, ohms = w => MAINS * MAINS / w;
  function house(s) {
    const on = s.lamps.map(Boolean), series = s.wiring === 'series', all = on.every(Boolean);
    const lamp = on.map(x => (series ? (all ? MAINS / 3 : 0) : x ? MAINS : 0)), through = lamp.map(v => v / ohms(LAMP_W));
    const need = (series ? through[0] : through.reduce((a, b) => a + b, 0)) + (s.kettle ? MAINS / ohms(KETTLE_W) : 0), dead = s.blown;
    return { need, amps: dead ? 0 : need, lamp: lamp.map(v => (dead ? 0 : v)), watts: dead ? 0 : need * MAINS, glow: lamp.map(v => (dead ? 0 : (v / MAINS) ** 2)) };
  }
  const blows = s => house({ ...s, blown: false }).need > FUSE;

  /* ---------- a circuit with mistakes ----------
     3 V and a resistor of 10 ohms. Each meter is either in the row or side by side with the resistor; the cell may be turned round. */
  const X = 10;
  function fix(s) {
    const sign = s.turned ? -1 : 1, list = [{ a: 1, b: 0, emf: 3 * sign, ohm: 0.5 }];
    list.push({ a: 1, b: 2, ohm: s.volt === 'row' ? VOLT.ohm : 0.001 }, { a: 2, b: 3, ohm: s.amp === 'row' ? AMP.ohm : 0.001 }, { a: 3, b: 0, ohm: X });
    const v = s.volt === 'row' ? 1 : list.push({ a: 3, b: 0, ohm: VOLT.ohm }) - 1, a = s.amp === 'row' ? 2 : list.push({ a: 3, b: 0, ohm: AMP.ohm }) - 1;
    const c = solve(list); return { amps: c.i[a], volts: c.i[v] * VOLT.ohm };
  }
  const fixed = s => s.volt === 'side' && s.amp === 'row' && !s.turned;

  // What stands on the two places for meters: a dial with its value, or a multimeter with what it says
  const kilo = r => ({ text: Number(r.toPrecision(3)).toFixed(Math.max(0, 2 - Math.floor(Math.log10(r)))), unit: 'kΩ' });
  function meters(s) {
    switch (s.kind) {
      case 'length': { const c = wire(s); return [{ ...AMP, value: c.amps }, { ...VOLT, value: c.volts }]; }
      case 'cell': { const c = cell(s); return [{ ...AMP1, value: c.amps }, { ...VOLT, value: c.volts }]; }
      case 'potent': return [{ ...GALV, value: potent(s) }];
      case 'bridge': return [{ ...GALV, value: bridge(s) }];
      case 'galv': return [{ ...GALV0, value: galv(s) }];
      case 'convert': { const c = convert(s); return [{ ...GALV0, value: c.div }, s.way === 'amps' ? { ...standard(s.top), unit: 'mA', value: c.real * 1000 } : { ...standard(s.top), value: c.real }]; }
      case 'thermo': return s.touch ? [{ text: s.lead.toFixed(1), unit: 'Ω' }] : [{ text: (coil(s) + (s.lead || 0)).toFixed(1), unit: 'Ω' }, kilo(thermistor(s.bath))].slice(s.mask ? 1 : 0);
      case 'light': return [kilo(ldr(s))];
      case 'parts': { const p = probe(s), r = p.ohms; return [p.ol ? { text: 'OL', unit: '' } : s.test === 'diode' ? { text: p.volts.toFixed(2), unit: 'V' } : { text: r < 200 ? r.toFixed(1) : r < 1000 ? r.toFixed(0) : (r / 1000).toFixed(2), unit: r < 1000 ? 'Ω' : 'kΩ' }]; }
      case 'fix': { const c = fix(s); return [{ ...AMP, value: c.amps }, { ...VOLT, value: c.volts }]; }
    }
    return [];
  }

  // The straight line that is closest to the points, by least squares, free or through zero
  function fitLine(p) {
    const n = p.length, mx = p.reduce((a, q) => a + q.x, 0) / n, my = p.reduce((a, q) => a + q.y, 0) / n;
    const m = p.reduce((a, q) => a + (q.x - mx) * (q.y - my), 0) / p.reduce((a, q) => a + (q.x - mx) ** 2, 0);
    return { m, c: my - m * mx };
  }
  const fitZero = p => ({ m: p.reduce((a, q) => a + q.x * q.y, 0) / p.reduce((a, q) => a + q.x * q.x, 0), c: 0 });

  const api = { solve, WIRES, wireOhm, wire, CELLS, cellOf, cell, STANDARD, TESTED, testedEmf, potent, wireVolts, potentAt, JOIN, joined, bridge, bridgeAt, SUPPLY, galv, halfShunt, full, seriesFor, shuntFor, convert, coil, thermistor, NTC, LAMPS, lux, ldr, PARTS, probe, MAINS, FUSE, house, blows, fix, fixed, meters, fitLine, fitZero };
  root.MeterKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
