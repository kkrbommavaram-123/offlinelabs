// Readings of a careful student in the labs whose practicals can have several graphs, for the test of the graph lines (lines.test.js).
// readings[lab](id, h, slip) gives the rows of every stage. slip(d) is a small reading error, at most d either way.
const root = '../../', use = f => require(root + f), row = r => ({ r, truth: r });

module.exports = {
  circuit: (id, h, slip) => {
    const { PRACTICALS: P } = use('circuit-lab/src/practicals.js'), K = use('circuit-lab/src/kernel.js');
    const ohms = { ohm: [h.X], series: [h.R1 + h.R2, h.R1 * h.R2 / (h.R1 + h.R2)], resistivity: h.rho && h.rho.map((rho, s) => rho * h.length / (Math.PI * (h.diameter[s] / 2) ** 2)) }[id];
    if (ohms) return ohms.map(R => [0.25, 0.4, 0.55, 0.7, 0.85, 1].map(k => { const I = k * Math.min(0.55, 2.7 / R); return row([I * R + slip(0.02), I + slip(0.004)]); }));
    if (id === 'bridge') return [0, 1].map(s => [3, 4, 5, 6].map(R => row([R, 100 * (s ? R : h.X) / (h.X + R) + slip(0.15)])));
    const volts = i => { let a = 0, b = 2; for (let k = 0; k < 50; k++) { const m = (a + b) / 2; if (K.diodeLaw(K.DIODES[h.model], m)[0] < i) a = m; else b = m; } return a; };
    return [[0.5, 2, 5, 9, 14, 20, 26].map(mA => row([volts(mA / 1000) + slip(0.005), mA + slip(0.3)])), [4, 8, 12, 16, 20].map(V => row([V, 2]))].slice(0, P[id].stages.length);
  },
  optics: (id, h, slip) => {
    const K = use('optics-lab/src/kernel.js'), n = h.glass && K.index(h.glass, K.SODIUM), sharp = u => 1 / (1 / h.f - 1 / u);
    if (id === 'focal') return h.f.map(f => [40, 45, 50, 55].map(at => row([at, at + f + slip(0.2)])));
    if (id === 'slab') return [[20, 28, 36, 44, 52, 60].map(i => row([i, Math.asin(Math.sin(i * K.RAD) / n) / K.RAD + slip(0.5), i]))];
    if (id === 'prism') return [[35, 40, 45, 50, 55, 60].map(i => row([i, K.deviation(60, n, i) + slip(0.5)]))];
    return [[1.4, 1.6, 1.9, 2.3, 2.8, 3.4].map(k => { const u = k * h.f, v = sharp(u) + slip(0.15); return row(id === 'lens' ? [u, u + v] : [u, v]); })];
  },
  microscope: (id, h, slip) => {
    const { AREA } = use('microscope-lab/src/practicals.js'), whole = x => Math.max(0, Math.round(x));
    if (id === 'size') return [[20, 50, 80].map(N => row([N, N * h.cal + slip(0.5)])), [27, 31, 29, 34, 28].map(N => row([N + slip(0.5)]))];
    if (id === 'stomata') return h.density.map(d => [-2, 1, 0, 2, -1].map(k => row([whole(d * AREA + k)])));
    if (id === 'plasmolysis') return [[0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map(x => { const n = whole(14 / (1 + Math.exp((h.sap - x) / 0.04))); return row([x, n, 14 - n]); })];
    if (id === 'mitosis') return [[1, 2, 3].map(() => { const r = [40, 3, 1, 1, 1]; return Object.assign(row(r), { states: r.flatMap((n, i) => Array(n).fill(i)) }); })];
    return [[20, 40, 60, 80, 100].map(t => row([t, h.rate * (t - 8) / 10 + slip(0.5)]))];
  },
  pendulum: (id, h, slip) => {
    const E = use('pendulum-lab/src/practicals.js'), K = use('pendulum-lab/src/kernel.js'), p = E.PRACTICALS[id];
    const time = over => p.swings * K.period(E.systemOf(Object.assign(p.setup(h), over)), 8 * K.RAD) + slip(0.15);
    if (id === 'mass') return [Object.keys(K.BOBS).map(bob => row([E.massOf(bob, h.d), time({ bob })]))];
    if (id === 'damping') { const half = p.answers(h)[0].value; return [[0, 15, 30, 45, 60, 75, 90, 105].map(t => row([t + 2, 8 * 2 ** (-t / half / 2) + slip(0.05)]))]; }
    return [[25, 45, 65, 85, 105].map(top => row([top, time({ top })]))];
  },
  sound: (id, h, slip) => {
    const E = use('sound-lab/src/practicals.js'), K = use('sound-lab/src/kernel.js'), p = E.PRACTICALS[id], s = over => Object.assign(p.setup(h), { shift: 0 }, over);
    if (id === 'modes') return [[1, 2, 3, 4].map(n => row([2 * n - 1, K.note(E.systemOf(s()), h.level / 100, n) + slip(1)]))];
    const at = over => { const q = s(over); return Object.assign(row(E.loudPlaces(q).map(x => x + slip(0.1))), { f: q.f, d: q.d }); };
    if (id === 'end') return [E.TUBES.map(d => at({ d }))];
    return [(id === 'speed' ? E.FORKS.slice(0, 6) : p.known).map(f => at({ f })).concat(id === 'fork' ? Object.assign(at({ f: h.x }), { unknown: true }) : [])];
  },
  redox: (id, h, slip) => [[21.1, 20.3, 20.3].map(V => row([0.4, 0.4 + V + slip(0.04)]))]
};
