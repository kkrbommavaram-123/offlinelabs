/* The five CBSE practicals: hidden values, parts, a correct wiring, the wiring check and the marking.
   No DOM and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.CircuitKernel || require('./kernel.js');

  const LOOP = [['cell.+', 'key.a'], ['key.b', 'rheo.a'], ['rheo.c', 'm0.+']];   // the part shared by the V-I circuits
  const across = id => LOOP.concat([['m0.-', id + '.a'], [id + '.b', 'cell.-'], ['m1.+', id + '.a'], ['m1.-', id + '.b']]);
  const supply = (emf, slot) => ({ type: 'cell', emf, ohm: 0.4, slot });
  const viParts = (emf, ohm) => ({ cell: supply(emf, 0), key: { type: 'key', on: false, slot: 1 }, rheo: { type: 'rheostat', ohm, x: 0.75, slot: 2 } });
  const round = (x, d) => Number(x.toFixed(d));
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
  const mean = list => list.reduce((a, b) => a + b, 0) / list.length;
  const between = (rnd, a, b, d) => round(a + rnd() * (b - a), d);

  const TOL = [5, 10];   // percent errors for "good" and "fair"
  const PRACTICALS = {
    ohm: {
      stages: ['one'], need: 5, cols: ['V', 'I'],
      make: rnd => { const X = between(rnd, 4, 8, 2); return { X, label: Math.round(X) }; },
      parts: h => Object.assign(viParts(3, 20), { X: { type: 'resistor', ohm: h.X, name: 'X', slot: 4 } }),
      meters: () => ['A06', 'V3'],
      wires: () => across('X'),
      point: r => ({ x: r[1], y: r[0] }),
      answers: h => [{ id: 'X', value: h.X, unit: 'Ω', digits: 2, from: L => L[0] && L[0].m }],
      guess: h => 0.3 * h.label, guessUnit: 'V', right: 0
    },
    series: {
      stages: ['series', 'parallel'], need: 3, cols: ['V', 'I'],
      make: rnd => ({ R1: pick(rnd, [3, 4, 5]), R2: pick(rnd, [6, 7, 8]) }),
      parts: h => Object.assign(viParts(3, 20), { R1: { type: 'resistor', ohm: h.R1, name: 'R₁', slot: 3, shown: true }, R2: { type: 'resistor', ohm: h.R2, name: 'R₂', slot: 5, wide: 4, shown: true } }),
      meters: () => ['A06', 'V3'],
      wires: s => LOOP.concat(s === 0
        ? [['m0.-', 'R1.a'], ['R1.b', 'R2.a'], ['R2.b', 'cell.-'], ['m1.+', 'R1.a'], ['m1.-', 'R2.b']]
        : [['m0.-', 'R1.a'], ['R1.a', 'R2.a'], ['R1.b', 'R2.b'], ['R2.b', 'cell.-'], ['m1.+', 'R1.a'], ['m1.-', 'R2.b']]),
      point: r => ({ x: r[1], y: r[0] }),
      answers: h => [
        { id: 'Rs', value: h.R1 + h.R2, unit: 'Ω', digits: 2, from: L => L[0] && L[0].m },
        { id: 'Rp', value: h.R1 * h.R2 / (h.R1 + h.R2), unit: 'Ω', digits: 2, from: L => L[1] && L[1].m }],
      guess: h => h.R1 + h.R2, guessUnit: 'Ω', right: 0
    },
    resistivity: {
      stages: ['wire1', 'wire2'], need: 4, cols: ['V', 'I'], gauge: true,
      make: rnd => ({   // nichrome, then constantan; both 1.00 m long
        rho: [1.10e-6, 4.9e-7], length: 1,
        diameter: [between(rnd, 0.46, 0.56, 2) * 1e-3, between(rnd, 0.32, 0.40, 2) * 1e-3]
      }),
      parts: (h, s) => Object.assign(viParts(3, 20), { X: { type: 'wire', rho: h.rho[s], length: h.length, diameter: h.diameter[s], name: String(s + 1), slot: 4 } }),
      meters: () => ['A06', 'V3'],
      wires: () => across('X'),
      point: r => ({ x: r[1], y: r[0] }),
      // d is the diameter the student read from the screw gauge, in mm
      answers: h => [0, 1].map(s => ({ id: 'rho' + (s + 1), value: h.rho[s] * 1e8, unit: '×10⁻⁸ Ω m', digits: 1,
        from: (L, d) => L[s] && d[s] > 0 && L[s].m * Math.PI * Math.pow(d[s] * 1e-3, 2) / 4 / h.length * 1e8 })),
      right: 0
    },
    bridge: {
      stages: ['left', 'right'], need: 3, cols: ['R', 'l'],
      make: rnd => { const X = between(rnd, 3, 8, 2); return { X, label: Math.round(X), e0: between(rnd, 0.2, 0.7, 2), e1: between(rnd, 0.2, 0.7, 2) }; },
      parts: h => ({
        cell: supply(1.5, 0), key: { type: 'key', on: false, slot: 1, wide: 5 },
        X: { type: 'resistor', ohm: h.X, name: 'X', slot: 3, wide: 1 }, box: { type: 'box', ohm: 2, name: 'R', slot: 5, wide: 3 },
        wire: { type: 'bridge', at: 20, ohmPerCm: 0.04, e0: h.e0, e1: h.e1, slot: 6 }
      }),
      meters: () => ['G', 'lens'],
      wires: s => {
        const [L, R] = s === 0 ? ['X', 'box'] : ['box', 'X'];
        return [['cell.+', 'key.a'], ['key.b', 'wire.A'], ['cell.-', 'wire.C'], [L + '.a', 'wire.A1'], [L + '.b', 'wire.B1'],
          [R + '.a', 'wire.B2'], [R + '.b', 'wire.C1'], ['m0.+', 'wire.B'], ['m0.-', 'wire.J']];
      },
      // ratio of the two lengths = X / R, so the graph against 1/R has slope X
      point: (r, s) => ({ x: 1 / r[0], y: s === 0 ? r[1] / (100 - r[1]) : (100 - r[1]) / r[1] }),
      // The student is told to take the mean of X from the table, first with X on the left and then on the right.
      answers: h => [{ id: 'X', value: h.X, unit: 'Ω', digits: 2, table: true, from: (L, d, rows) => mean(rows.map((list, s) => mean(list.map(r => r[0] * PRACTICALS.bridge.point(r, s).y)))) }],
      guess: h => 100 * h.label / (h.label + 5), guessUnit: 'cm', right: 1
    },
    diode: {
      stages: ['forward', 'reverse'], need: 5, cols: ['V', 'I'], ruled: 1, tol: [10, 20],   // half a division is 4% of a germanium knee voltage
      make: rnd => ({ model: rnd() < 0.5 ? 'si' : 'ge' }),
      parts: (h, s) => Object.assign(viParts(s === 0 ? 3 : 24, 200), {
        P: { type: 'resistor', ohm: 100, name: '', slot: 3, shown: true }, D: { type: 'diode', model: h.model, slot: 5, wide: 4 }
      }),
      meters: s => (s === 0 ? ['mA30', 'V1'] : ['uA50', 'V30']),
      wires: s => [['cell.+', 'key.a'], ['key.b', 'rheo.a'], ['rheo.b', 'cell.-'], ['rheo.c', 'P.a'], ['P.b', 'm0.+']].concat(s === 0
        ? [['m0.-', 'D.a'], ['D.k', 'cell.-'], ['m1.+', 'D.a'], ['m1.-', 'D.k']]
        : [['m0.-', 'D.k'], ['D.a', 'cell.-'], ['m1.+', 'm0.+'], ['m1.-', 'D.a']]),
      point: r => ({ x: r[0], y: r[1] }),
      answers: h => [{ id: 'Vk', value: kneeVoltage(h.model), unit: 'V', digits: 2, from: L => L[0] && L[0].m && -L[0].c / L[0].m }],
      guess: h => kneeVoltage(h.model), guessUnit: 'V', right: 0
    }
  };

  // The box above the feedback: pass, warn or fail. `worst` is the largest error in percent. A diode named wrongly is not good work, and neither is a
  // line that lies away from the readings (`off`).
  function verdict(id, h, worst, mat, off) {
    const [good, fair] = PRACTICALS[id].tol || TOL;
    return worst > fair ? 'fail' : worst > good || off || (id === 'diode' && mat !== h.model) ? 'warn' : 'pass';
  }

  // Knee voltage as read from a graph: extend the steep part (10 to 20 mA here) back to zero current.
  function kneeVoltage(model) {
    const V = i => { let lo = 0, hi = 2; for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; K.diodeLaw(K.DIODES[model], m)[0] < i ? lo = m : hi = m; } return lo; };
    const a = V(0.01), b = V(0.02);
    return a - (b - a);
  }

  // ---------- the student's own line ----------
  // The range of the graph, in graph units. readings: the values in the table, for each stage.
  function axes(id, readings) {
    const all = readings.flatMap((list, s) => (id === 'diode' && s ? [] : list.map(r => PRACTICALS[id].point(r, s))));
    if (id === 'bridge') return { x: nice(Math.max(0.2, ...all.map(q => q.x))), y: nice(Math.max(1, ...all.map(q => q.y))), xl: '1 / R (1/Ω)', yl: 'l₁ / l₂' };
    return id === 'diode' ? { x: 1, y: 30, xl: 'V (V)', yl: 'I (mA)' } : { x: 0.6, y: 3, xl: 'I (A)', yl: 'V (V)' };
  }
  const nice = x => { const p = Math.pow(10, Math.floor(Math.log10(x))); return [1, 2, 3, 5, 6, 10].map(m => m * p).find(v => v >= x * 0.999); };
  // What the student's rings say, in the form that from() takes
  function drawn(L) { if (!L) return null; const m = (L[1].y - L[0].y) / (L[1].x - L[0].x); return { m, c: L[0].y - m * L[0].x }; }
  // The best line through the readings of one stage. The knee voltage needs only the steep part.
  function bestLine(id, list, s) {
    let pts = list.map(r => PRACTICALS[id].point(r, s));
    if (id === 'diode') { const steep = pts.filter(q => q.y >= 8); pts = steep.length > 1 ? steep : pts.sort((u, v) => u.y - v.y).slice(-2); }
    return Object.assign({ pts }, K.fit(pts) || { m: 0, c: mean(pts.map(q => q.y)) });
  }
  /* Where the rings start: so far from every possible answer that a line nobody has moved is never taken for one that was laid. */
  function start(id, readings, h, s) {
    const a = axes(id, readings), at = (x, y) => ({ x: a.x * x, y: a.y * y });
    return PRACTICALS[id].ruled <= s ? null : id === 'diode' ? [at(0.2, 0.3), at(0.8, 0.55)] : [at(0.2, 0.9), at(0.8, 0.1)];
  }
  /* Does the student's line for one stage lie away from the readings? It may be at most 8% of the height of the graph from the best one, at the first
     and the last point. The steep line of the diode is compared sideways, at most 8% of the width.
     The answer that the line gives must also be at least "fair", beside the best line's answer or the true one.
     A line within 2% of that height is always close enough (FINE): a finger on a small phone hardly lays it better.
     One reading may be a slip that the student rightly passed by, so a line close to the best one through the others is close enough. Its answer still counts beside the true one
     or the one through all the readings: no point is left out to make a wrong line right. */
  const FINE = 0.02, CLOSE = 0.08;
  function away(id, readings, h, rings, s) {
    if (!rings) return false;
    const p = PRACTICALS[id], L = drawn(rings), a = axes(id, readings), rows = readings[s], q = p.answers(h)[s] || p.answers(h)[0], fair = (p.tol || TOL)[1] / 100, whole = bestLine(id, rows, s);
    const says = l => (q.table ? l.m : q.from(Array(s).concat(l), (h.diameter || []).map(d => d * 1000)));   // the bridge: both slopes are X
    const off = list => {
      const b = bestLine(id, list, s), side = id === 'diode', at = (l, v) => (side ? (v - l.c) / l.m : l.c + l.m * v), ends = b.pts.map(q => (side ? q.y : q.x));
      const far = [q.value, says(whole)].every(v => !(Math.abs(says(L) / v - 1) <= fair));
      const gaps = [Math.min(...ends), Math.max(...ends)].map(v => Math.abs(at(L, v) - at(b, v)));
      return !(Math.max(...gaps) <= (far ? FINE : CLOSE) * (side ? a.x : a.y));
    };
    return off(rows) && !(rows.length > 3 && rows.some(o => !off(rows.filter(q => q !== o))));
  }

  // ---------- wiring check ----------
  // The circuit is tested by what it does (close the key, move the rheostat), so any correct wiring passes.
  // Returns null when it is right, otherwise the key of the first thing to fix.
  function check(id, stage, bench) {
    const test = (over, meters) => {
      const parts = {};
      for (const p in bench.parts) parts[p] = Object.assign({}, bench.parts[p], over[p]);
      return K.run({ parts, meters: meters || bench.meters, wires: bench.wires });
    };
    const on = { key: { on: true } };
    const near = (a, b, tol) => Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b));
    if (id === 'bridge') return checkBridge(stage, bench, test, on);

    const s = test(Object.assign({ rheo: { x: 0.5 } }, on));
    const low = test(Object.assign({ rheo: { x: 0.95 } }, on)), high = test(Object.assign({ rheo: { x: 0.05 } }, on));
    const A = 'm0', V = 'm1';
    const worst = Math.max(...[s, low, high].map(r => Math.abs(r.amps.cell)));
    if (worst > 1.5) return 'chkShort';
    if (worst < 1e-5) return 'chkOpen';
    const I = r => r.amps[A];

    if (id === 'diode') {
      if (Math.abs(s.volts.D) < 1e-3) return 'chkOpen';
      if (stage === 0 && s.volts.D < 0) return 'chkForward';
      if (stage === 1 && s.volts.D > 0) return 'chkReverse';
      if (Math.abs(I(s)) < 1e-9) return 'chkAmmeter';
      if (stage === 0) {
        if (!near(Math.abs(I(s)), Math.abs(s.amps.D), 0.1)) return 'chkAmmeter';
        if (!near(Math.abs(s.volts[V]), Math.abs(s.volts.D), 0.003)) return 'chkVolt';
      } else {
        // The voltmeter takes about 1 mA, so its current must not pass through the microammeter.
        if (!near(Math.abs(I(s)), Math.abs(s.amps.D), 0.05)) return 'chkRevVolt';
        if (!near(Math.abs(s.volts[V]), Math.abs(s.volts.D), 0.02)) return 'chkVolt';
      }
      if (I(s) < 0) return 'chkAmmeterRev';
      if (Math.abs(high.amps.P) < 0.5 * Math.abs(high.amps.D)) return 'chkProtect';
      if (Math.abs(test(Object.assign({ rheo: { x: 1 } }, on)).volts.D) > 0.05 && Math.abs(test(Object.assign({ rheo: { x: 0 } }, on)).volts.D) > 0.05) return 'chkDivider';
    } else {
      const ids = id === 'series' ? ['R1', 'R2'] : ['X'];
      const cur = ids.map(p => Math.abs(s.amps[p])), vol = ids.map(p => Math.abs(s.volts[p]));
      if (cur.some(i => i < 1e-6)) return 'chkOpen';
      let total = cur[0], volts = vol[0];
      if (id === 'series') {
        if (stage === 0) { if (!near(cur[0], cur[1], 0.01)) return 'chkSeries'; volts = vol[0] + vol[1]; }
        else { if (!near(vol[0], vol[1], 0.005)) return 'chkParallel'; total = cur[0] + cur[1]; }
      }
      if (!near(Math.abs(I(s)), total, 0.02)) return 'chkAmmeter';
      if (!near(Math.abs(s.volts[V]), volts, 0.005)) return 'chkVolt';
      if (I(s) < 0) return 'chkAmmeterRev';
    }
    if (s.volts[V] < 0) return 'chkVoltRev';
    if (Math.abs(test({ rheo: { x: 0.5 }, key: { on: false } }).amps.cell) > 1e-6) return 'chkKey';
    const a = Math.abs(low.volts[V]), b = Math.abs(high.volts[V]);
    if (Math.max(a, b) < 1.5 * Math.min(a, b)) {
      // A diode's voltage hardly changes, so look at its current instead.
      const c = Math.abs(I(low)), d = Math.abs(I(high));
      if (id !== 'diode' || Math.max(c, d) < 1.5 * Math.min(c, d)) return 'chkRheo';
    }
    return null;
  }

  function checkBridge(stage, bench, test, on) {
    const net = {};
    const find = n => { while (net[n] && net[n] !== n) n = net[n]; return n; };
    const join = (a, b) => { net[find(a)] = find(b); };
    [['wire.A', 'wire.A1'], ['wire.B1', 'wire.B'], ['wire.B', 'wire.B2'], ['wire.C1', 'wire.C']].concat(bench.wires).forEach(w => join(w[0], w[1]));
    const is = (a, b) => find(a) === find(b);
    const spans = (p, a, b) => (is(p + '.a', a) && is(p + '.b', b)) || (is(p + '.b', a) && is(p + '.a', b));
    const [L, R] = stage === 0 ? ['X', 'box'] : ['box', 'X'];
    const left = test(Object.assign({ wire: { at: 3 } }, on)), right = test(Object.assign({ wire: { at: 97 } }, on));
    if (Math.max(Math.abs(left.amps.cell), Math.abs(right.amps.cell)) > 1.2) return 'chkShort';
    if (Math.abs(left.amps.cell) < 1e-5) return 'chkOpen';
    if (is('wire.A', 'wire.B') || is('wire.B', 'wire.C')) return 'chkGap';
    if (spans(L, 'wire.B', 'wire.C') && spans(R, 'wire.A', 'wire.B')) return 'chkSwap';
    if (!spans(L, 'wire.A', 'wire.B') || !spans(R, 'wire.B', 'wire.C')) return 'chkGap';
    if (!(left.dial[0] * right.dial[0] < 0)) return 'chkGalv';
    if (Math.abs(test({ key: { on: false } }).amps.cell) > 1e-6) return 'chkKey';
    return null;
  }

  const api = { PRACTICALS, TOL, verdict, check, kneeVoltage, nice, axes, drawn, bestLine, start, away };
  root.CircuitPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
