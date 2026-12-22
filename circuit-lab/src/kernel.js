/* Circuit kernel: nodal analysis for any wiring of cells, resistors, meters, diodes and lamps. No DOM.
   Every part becomes one or more two-ended elements with a current i(v) that never falls as v rises.
   Kirchhoff's current law at each node is solved by Newton's method with a line search. */
(function (root) {
  const VT = 0.025852;          // thermal voltage kT/q at 300 K
  const LEAD_OHM = 0.001;       // one connecting lead
  const KEY_OHM = 0.005;        // plug key, closed
  const ROOM_K = 300;

  // Diode models: I = Is (exp(Vj / n VT) - 1) + Vj / leak, with a series resistance rs.
  // `burn` is the current in amperes that destroys the part: two to three times its rating (a guess).
  const DIODES = {
    si: { Is: 7.03e-9, n: 1.808, rs: 0.034, leak: 5e7, burn: 2 },   // rectifier such as 1N4007
    ge: { Is: 3e-6, n: 1.4, rs: 6, leak: 2e6, burn: 0.1 },            // point-contact type, larger leakage
    led: { Is: 1e-18, n: 2, rs: 3, leak: 1e9, burn: 0.06 }             // red LED
  };

  // Moving-coil meters: full scale, one small division, a number every `label` divisions, coil resistance.
  // `unit` is what the dial shows and `per` is amperes or volts in one dial unit.
  const METERS = {
    A06: { kind: 'I', unit: 'A', per: 1, max: 0.6, div: 0.01, label: 10, ohm: 0.125 },
    A3: { kind: 'I', unit: 'A', per: 1, max: 3, div: 0.1, label: 5, ohm: 0.025 },
    mA30: { kind: 'I', unit: 'mA', per: 1e-3, max: 30, div: 1, label: 5, ohm: 2.5 },
    uA50: { kind: 'I', unit: 'µA', per: 1e-6, max: 50, div: 1, label: 10, ohm: 1000 },
    V1: { kind: 'V', unit: 'V', per: 1, max: 1, div: 0.02, label: 10, ohm: 10000 },
    V3: { kind: 'V', unit: 'V', per: 1, max: 3, div: 0.05, label: 10, ohm: 3000 },
    V10: { kind: 'V', unit: 'V', per: 1, max: 10, div: 0.2, label: 10, ohm: 10000 },
    V30: { kind: 'V', unit: 'V', per: 1, max: 30, div: 1, label: 5, ohm: 30000 },
    G: { kind: 'G', unit: 'G', per: 20e-6, max: 30, min: -30, div: 1, label: 10, ohm: 100 }
  };

  // ---------- element laws: each returns [current from a to b, conductance di/dv] ----------
  function diodeLaw(d, v) {
    const nvt = d.n * VT;
    const at = vj => { const e = d.Is * Math.exp(Math.min(vj / nvt, 200)); return [e - d.Is + vj / d.leak, e / nvt + 1 / d.leak]; };
    // Junction voltage vj from vj + rs i(vj) = v. The left side is convex and rising, so Newton from the right is safe.
    let vj = v > 0 ? Math.min(v, nvt * Math.log(1 + v / (d.rs * d.Is))) : v;
    for (let k = 0; k < 60; k++) {
      const [i, g] = at(vj), step = (vj + d.rs * i - v) / (1 + d.rs * g);
      vj -= step;
      if (Math.abs(step) < 1e-14) break;
    }
    const [i, g] = at(vj);
    return [i, g / (1 + d.rs * g)];
  }

  // Tungsten filament: electrical power equals radiated power, and resistance rises as T^1.2.
  // Fixed by the rating (volts, amps) at 2700 K.
  const HOT_K = 2700;
  function filament(rated) {
    const hot = rated.volts / rated.amps;
    return { cold: hot * Math.pow(ROOM_K / HOT_K, 1.2), k: rated.volts * rated.amps / (Math.pow(HOT_K, 4) - Math.pow(ROOM_K, 4)) };
  }
  function lampTemperature(f, v) {
    let lo = ROOM_K, hi = 2e4;
    for (let n = 0; n < 60; n++) {
      const T = (lo + hi) / 2;
      if (v * v / (f.cold * Math.pow(T / ROOM_K, 1.2)) > f.k * (Math.pow(T, 4) - Math.pow(ROOM_K, 4))) lo = T; else hi = T;
    }
    return (lo + hi) / 2;
  }
  function lampLaw(f, v) {
    const T = lampTemperature(f, v), R = f.cold * Math.pow(T / ROOM_K, 1.2);
    // From differentiating the power balance: d(ln T)/d(ln v) = 2 / (1.2 + 4 T^4 / (T^4 - T0^4))
    const x = Math.pow(ROOM_K / T, 4), s = x > 1 - 1e-9 ? 0 : 2 / (1.2 + 4 / (1 - x));
    return [v / R, (1 - 1.2 * s) / R];
  }

  function law(e, v) {
    switch (e.type) {
      case 'R': return [v / e.ohm, 1 / e.ohm];
      case 'V': return [(v - e.emf) / e.ohm, 1 / e.ohm];   // a is the positive end
      case 'D': return diodeLaw(e.model, v);
      case 'L': return lampLaw(e.model, v);
    }
    throw new Error('unknown element ' + e.type);
  }

  // Dense Gaussian elimination with partial pivoting; A and b are overwritten.
  function linear(A, b) {
    const n = b.length;
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
      for (let r = c + 1; r < n; r++) {
        const f = A[r][c] / A[c][c];
        if (!f) continue;
        for (let k = c; k < n; k++) A[r][k] -= f * A[c][k];
        b[r] -= f * b[c];
      }
    }
    for (let r = n - 1; r >= 0; r--) {
      for (let k = r + 1; k < n; k++) b[r] -= A[r][k] * b[k];
      b[r] /= A[r][r];
    }
    return b;
  }

  // Solves a list of elements {type, a, b, ...}. Returns node voltages and the current a -> b in each element.
  // Separate islands of wiring are allowed: each gets its own 0 V node.
  function solve(elements) {
    const group = {};
    const find = n => { while (group[n] !== n) n = group[n]; return n; };
    elements.forEach(e => { [e.a, e.b].forEach(n => { if (!(n in group)) group[n] = n; }); });
    elements.forEach(e => { group[find(e.a)] = find(e.b); });
    const index = {}, names = [];
    for (const n in group) if (find(n) !== n) { index[n] = names.length; names.push(n); }
    const N = names.length;
    let x = new Array(N).fill(0);
    const at = (y, n) => (n in index ? y[index[n]] : 0);
    const flows = y => elements.map(e => law(e, at(y, e.a) - at(y, e.b)));
    const net = fl => {
      const F = new Array(N).fill(0);
      elements.forEach((e, k) => { if (e.a in index) F[index[e.a]] += fl[k][0]; if (e.b in index) F[index[e.b]] -= fl[k][0]; });
      return F;
    };
    const size = F => F.reduce((s, f) => s + f * f, 0);

    let fl = flows(x), F = net(fl), converged = N === 0;
    for (let it = 0; it < 200 && !converged; it++) {
      const J = F.map(() => new Array(N).fill(0));
      elements.forEach((e, k) => {
        const g = fl[k][1], i = index[e.a], j = index[e.b];
        if (i !== undefined) J[i][i] += g;
        if (j !== undefined) J[j][j] += g;
        if (i !== undefined && j !== undefined) { J[i][j] -= g; J[j][i] -= g; }
      });
      const dx = linear(J, F.map(f => -f));
      let step = 1, y, fy, Fy;
      const before = size(F);
      for (let k = 0; k < 40; k++, step /= 2) {
        y = x.map((v, n) => v + step * dx[n]); fy = flows(y); Fy = net(fy);
        if (size(Fy) <= before * (1 - 1e-4 * step) || before < 1e-24) break;
      }
      const moved = Math.max(...dx.map(Math.abs)) * step, largest = Math.max(...fy.map(f => Math.abs(f[0])));
      const stuck = size(Fy) >= before;   // rounding error is all that is left
      if (!stuck) { x = y; fl = fy; F = Fy; }
      converged = (moved < 1e-11 || stuck) && Math.sqrt(size(F)) <= 1e-9 * largest + 1e-12;
      if (stuck) break;
    }
    const v = {};
    for (const n in group) v[n] = at(x, n);
    return { v, i: fl.map(f => f[0]), converged };
  }

  // ---------- from the bench to elements ----------
  // bench = { parts: { id: {type, ...} }, meters: [key or null, key or null], wires: [[post, post], ...] }
  // A post is written "part.post", for example "cell.+" or "m0.-".
  const POSTS = {
    cell: ['+', '-'], key: ['a', 'b'], resistor: ['a', 'b'], wire: ['a', 'b'], box: ['a', 'b'], lamp: ['a', 'b'],
    fuse: ['a', 'b'], diode: ['a', 'k'], led: ['a', 'k'], rheostat: ['a', 'b', 'c'],
    bridge: ['A', 'A1', 'B1', 'B', 'B2', 'C1', 'C', 'J']
  };
  const wireOhm = p => p.rho * p.length / (Math.PI * p.diameter * p.diameter / 4);   // SI units

  function elementsOf(bench) {
    const out = [];
    const add = (part, type, a, b, extra) => out.push(Object.assign({ part, type, a, b }, extra));
    for (const id in bench.parts) {
      const p = bench.parts[id], n = q => id + '.' + q;
      const R = (a, b, ohm) => add(id, 'R', n(a), n(b), { ohm: Math.max(LEAD_OHM, ohm) });
      switch (p.type) {
        case 'cell': add(id, 'V', n('+'), n('-'), { emf: p.emf, ohm: p.ohm }); break;
        case 'key': if (p.on) R('a', 'b', KEY_OHM); break;
        case 'resistor': case 'box': R('a', 'b', p.ohm); break;
        case 'wire': R('a', 'b', wireOhm(p)); break;
        case 'fuse': if (!p.blown) R('a', 'b', 0.05); break;
        case 'lamp': if (!p.blown) add(id, 'L', n('a'), n('b'), { model: filament(p) }); break;
        case 'diode': case 'led': if (!p.blown) add(id, 'D', n('a'), n('k'), { model: DIODES[p.model || 'led'] }); break;
        case 'rheostat': R('a', 'c', p.ohm * p.x); R('c', 'b', p.ohm * (1 - p.x)); break;
        case 'bridge':
          // Copper strips, then the wire on each side of the jockey. e0 and e1 are the end errors in cm.
          [['A', 'A1'], ['B1', 'B'], ['B', 'B2'], ['C1', 'C']].forEach(s => R(s[0], s[1], 0));
          R('A', 'J', p.ohmPerCm * (p.at + p.e0)); R('J', 'C', p.ohmPerCm * (100 - p.at + p.e1));
          break;
      }
    }
    bench.meters.forEach((m, k) => { if (m && METERS[m]) add('m' + k, 'R', 'm' + k + '.+', 'm' + k + '.-', { ohm: METERS[m].ohm }); });
    bench.wires.forEach((w, k) => add('w' + k, 'R', w[0], w[1], { ohm: LEAD_OHM }));
    return out;
  }

  // Everything the bench needs to show: meter values in dial units, currents and voltages of each part.
  function run(bench) {
    const elements = elementsOf(bench), s = solve(elements);
    const amps = {}, volts = {};
    elements.forEach((e, k) => { if (!(e.part in amps)) { amps[e.part] = s.i[k]; volts[e.part] = s.v[e.a] - s.v[e.b]; } });
    for (const id in bench.parts) if (bench.parts[id].type === 'cell') amps[id] = -amps[id];   // current out of the + end
    const dial = bench.meters.map((m, k) => {
      const x = METERS[m];
      return x ? (x.kind === 'V' ? volts['m' + k] : amps['m' + k]) / x.per : null;
    });
    return { amps, volts, v: s.v, dial, converged: s.converged };
  }

  // What burns out at these currents: the ids to mark as blown.
  function overloaded(bench, r) {
    return Object.keys(bench.parts).filter(id => {
      const p = bench.parts[id], i = Math.abs(r.amps[id] || 0);
      if (p.blown) return false;
      return (p.type === 'fuse' && i > p.amps) || ((p.type === 'led' || p.type === 'diode') && i > DIODES[p.model || 'led'].burn) || (p.type === 'lamp' && Math.abs(r.volts[id]) > 1.7 * p.volts);
    });
  }
  const lampGlow = (p, v) => Math.max(0, Math.min(1.4, (lampTemperature(filament(p), v) - 900) / (HOT_K - 900)));

  // Least-squares line y = m x + c.
  function fit(pts) {
    const n = pts.length;
    if (n < 2) return null;
    const mx = pts.reduce((s, p) => s + p.x, 0) / n, my = pts.reduce((s, p) => s + p.y, 0) / n;
    const sxx = pts.reduce((s, p) => s + (p.x - mx) * (p.x - mx), 0);
    if (sxx < 1e-15) return null;
    const m = pts.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0) / sxx;
    return { m, c: my - m * mx };
  }

  const api = { DIODES, METERS, POSTS, VT, solve, elementsOf, run, overloaded, wireOhm, lampGlow, diodeLaw, filament, lampLaw, fit };
  root.CircuitKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
