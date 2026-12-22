// Finished practicals for the browser tests of the printed sheet and of test mode. Each one is written into the exam that the
// lab itself began. e is that exam.
const path = require('path');
const root = path.join(__dirname, '../..');
const use = f => require(path.join(root, f));
const answers = (list, rows) => Object.fromEntries(list.map(a => [a.id, a.value]));
const table = (n, f) => Array.from({ length: n }, (_, i) => f(i));

const DONE = {
  titration: () => ({
    list: ['oxalic', 'carbonate'],
    fill: e => Object.assign(e, {
      trials: [[0.55, 20.9], [0.3, 20.4], [0.4, 20.45], [0.2, 20.3]].map(([a, b]) => ({ init: a, fin: b, trueInit: a, trueFin: b, ind: e.indicatorId })),
      points: [table(12, i => ({ v: i * 2, ph: i < 10 ? 2 + i * 0.3 : 11 }))], logged: true, result: { M: 0.0995, Vm: 20.1, n1: 2, n2: 1 }, form: { inEndV: '20.10', inMeanV: '20.10', inpCalcMolarity: '0.0995', selN1: '2', selN2: '1' }
    })
  }),
  circuits: () => {
    const { PRACTICALS: P } = use('circuit-lab/src/practicals.js');
    return { list: Object.keys(P), fill: e => {
      const row = (id, s, i) => (id === 'bridge' ? [2 + i, 30 + 5 * i] : id === 'diode' ? (s ? [4 * i + 4, 2 + i / 2] : [0.5 + i * 0.05, 1 + i * i]) : [0.4 + 0.3 * i, 0.08 + 0.06 * i]);
      e.rows = P[e.id].stages.map((_, s) => table(P[e.id].need + 1, i => { const r = row(e.id, s, i); return { r, truth: r }; }));
      e.dia = P[e.id].stages.map(() => 0.51); e.result = answers(P[e.id].answers(e.h)); e.passed = e.rows.map(() => true); e.finished = true;
      e.answers.mat = e.result.mat = 'si'; e.lines = P[e.id].stages.map((_, s) => (P[e.id].ruled && s >= P[e.id].ruled ? null : [{ x: 0.1, y: 0.5 }, { x: 0.4, y: 2 }]));
    } };
  },
  optics: () => {
    const { PRACTICALS: P } = use('optics-lab/src/practicals.js');
    return { list: Object.keys(P), fill: e => {
      const row = { focal: i => [40 + i, 55.2 + i], lens: i => [20 + 4 * i, 55 + 3 * i], mirror: i => [22 + 4 * i, 40 - 3 * i], slab: i => [20 + 7 * i, 13 + 4.2 * i, 20 + 7 * i], prism: i => [35 + 5 * i, 40 + (i - 3) ** 2 / 2] }[e.id];
      e.rows = P[e.id].stages.map(() => table(P[e.id].need + 1, i => { const r = row(i); return { r, truth: r, off: 0, stop: 2 }; }));
      e.result = answers(P[e.id].answers(e.h)); e.passed = e.rows.map(() => true); e.finished = true;
      e.lines = e.rows.map(rows => { const a = P[e.id].range(rows.map((o, n) => P[e.id].point(o.r, 0, n))), at = (x, y) => ({ x: a.x0 + (a.x - a.x0) * x, y: a.y0 + (a.y - a.y0) * y }); return P[e.id].line === 'level' ? [at(0.5, 0.5)] : e.id === 'slab' ? [at(0.1, 0.1), at(0.8, 0.8)] : [at(0.1, 0.5), at(0.6, 0.2)]; });
    } };
  },
  microscope: () => {
    const { PRACTICALS: P } = use('microscope-lab/src/practicals.js');
    return { list: Object.keys(P), fill: e => {
      const row = { size: (i, s) => (s ? [24 + i] : [20 * i + 20, 21 * i + 20]), stomata: i => [12 + i], plasmolysis: i => [0.1 * i + 0.1, 2 * i, 12 - 2 * i], mitosis: i => [30, 3 + i, 1, 1, 1], pollen: i => [20 + 15 * i, 8 + 7 * i] }[e.id];
      e.rows = P[e.id].stages.map((_, s) => table(P[e.id].need[s] + 1, i => { const r = row(i, s); return { r, truth: r, states: e.id === 'mitosis' ? [0, 0, 0, 1, 2, 3, 4] : [0], missed: 0, extra: 0, wrong: 0, id: 1 }; }));
      e.result = answers(P[e.id].answers(e.h, e.rows)); e.pred = 0; e.stage = e.rows.length - 1; e.prep = e.bench.prep || e.prep;
      e.lines = P[e.id].stages.map((_, s) => ({ slope: [{ x: 10, y: 100 }, { x: 80, y: 800 }], level: [{ x: 3, y: 20 }], cross: [{ x: 0.35, y: 50 }], bars: [85, 8, 3, 2, 2].map((y, i) => ({ x: i + 1, y })) }[P[e.id].line(s)]));
    } };
  },
  pendulum: () => {
    const { PRACTICALS: P } = use('pendulum-lab/src/practicals.js');
    return { list: Object.keys(P), fill: e => {
      const row = { mass: i => [[20, 60, 180, 200, 270][i % 5] + i, 35.2 + i / 50], damping: i => [15 * i + 2, 8 * Math.exp(-i / 8)] }[e.id] || (i => [25 + 15 * i, P[e.id].swings * 2.006 * Math.sqrt((26 + 15 * i) / 100)]);
      e.rows = table(P[e.id].need, i => { const r = row(i).map(x => Number(x.toFixed(2))); return { r, truth: r, n: P[e.id].swings, T: r[1] / (P[e.id].swings || 1), amp: 8, speed: 1 }; });
      e.d = P[e.id].cfg === 'vernier' ? e.h.d : null; e.result = answers(P[e.id].answers(e.h, e.rows)); e.passed = e.finished = true;
      e.line = P[e.id].line === 'level' ? [{ x: 30, y: e.id === 'mass' ? 1.77 : 32 }] : [{ x: 20, y: 0.8 }, { x: 110, y: 4.4 }];
    } };
  },
  sound: () => {
    const { PRACTICALS: P, FORKS = [256, 288, 320, 384, 480, 512] } = use('sound-lab/src/practicals.js');
    return { list: Object.keys(P), fill: e => {
      e.read = e.id === 'speed' ? e.h.t : e.id === 'modes' ? e.h.level : null;
      e.rows = table(P[e.id].need + 1, i => {
        if (e.id === 'modes') { const r = [2 * i + 1, 135 * (2 * i + 1)]; return { r, truth: r, best: r }; }
        const f = e.id === 'end' ? 480 : FORKS[i], r = [34600 / f / 4 - 0.9, 3 * 34600 / f / 4 - 0.9].map(x => Number(x.toFixed(1)));
        return { r, truth: r, best: r, f, d: e.id === 'end' ? 2 + i % 5 : 3, unknown: e.id === 'fork' && i === 2 };
      });
      e.result = answers(P[e.id].answers(e.h)); e.passed = e.finished = true;
      e.line = e.id === 'end' ? [{ x: 1, y: 0.3 }, { x: 6, y: 1.8 }] : e.id === 'modes' ? [{ x: 1, y: 135 }, { x: 7, y: 945 }] : [{ x: 1, y: 34.6 }, { x: 4, y: 138 }];
    } };
  },
  redox: () => {
    const { PRACTICALS: P } = use('redox-lab/src/practicals.js');
    return { list: Object.keys(P), fill: e => {
      e.mass = { oxalic: 3.152, mohr: 9.804 }[e.id] || 0; e.acid = 'sulphuric';
      e.rows = [[0.5, 21.2], [0.4, 20.5], [0.6, 20.65]].map(r => ({ r, truth: r, exact: 20.05, low: 60, lost: 0 }));
      e.line = 20.08; e.result = answers(P[e.id].answers(e.h, e.mass)); e.passed = e.finished = true;
    } };
  },
  salt: () => {
    const K = use('salt-lab/src/kernel.js'), { PRACTICALS: P } = use('salt-lab/src/practicals.js');
    return { list: Object.keys(P), fill: e => {
      const s = K.SALTS[e.set.salt], tests = ['look', 'heat', 'dilute', 'conc', 'silver', 'barium', 'layer', 'ring', 'warmNaOH', 'g1', 'g2', 'g3'];
      e.rows = tests.map(test => ({ test, tester: '', obs: K.run(e.set.salt, test, '').obs, inf: 'no' }));
      e.answer = { anion: s.anion, cation: s.cation, formula: K.formula(s.cation, s.anion) }; e.solvent = 'water'; e.result = true; e.passed = true;
    } };
  }
};
module.exports = DONE;
