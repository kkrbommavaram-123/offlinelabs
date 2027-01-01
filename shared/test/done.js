// Finished practicals for the browser tests of the printed sheet and of test mode. Each one is written into the exam that the
// lab itself began. e is that exam. last: the number of its last step, if that is not 4.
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
  problems: () => {
    const { PRACTICALS: P } = use('problems-lab/src/practicals.js'), K = use('problems-lab/src/kernel.js'), { flaskOf } = use('problems-lab/src/practicals.js');
    return { list: Object.keys(P), fill: e => {
      const p = P[e.id]; e.mass = p.weigh || 0; p.choose.forEach(c => { e.choice[c.id] = c.ok[0]; });
      const exact = K.exact(flaskOf(e.id, e.h, e.mass, e.choice)), at = start => [start, ...exact.map(x => start + Math.round(x * 20) / 20 + 0.05)].map(x => Number(x.toFixed(2)));
      e.rows = [0.5, 0.4, 0.6].map((start, i) => { const r = at(start); if (!i) r[r.length - 1] += 0.5; return { r, truth: r, exact, early: false, bare: false }; });
      e.lines = exact.map(x => Number(x.toFixed(2))); e.result = answers(p.answers(e.h, e.mass)); e.passed = e.finished = true;
    } };
  },
  salt: () => {
    const K = use('salt-lab/src/kernel.js'), { PRACTICALS: P } = use('salt-lab/src/practicals.js');
    return { list: Object.keys(P), fill: e => {
      const s = K.SALTS[e.set.salt], tests = ['look', 'heat', 'dilute', 'conc', 'silver', 'barium', 'layer', 'ring', 'warmNaOH', 'g1', 'g2', 'g3'];
      e.rows = tests.map(test => ({ test, tester: '', obs: K.run(e.set.salt, test, '').obs, inf: 'no' }));
      e.answer = { anion: s.anion, cation: s.cation, formula: K.formula(s.cation, s.anion) }; e.solvent = 'water'; e.result = true; e.passed = true;
    } };
  },
  testtube: () => {
    const E = use('testtube-lab/src/practicals.js'), K = use('testtube-lab/src/kernel.js'), { PRACTICALS: P } = E;
    const FOOD = { starch: [['iodine', 3]], sugar: [['benedict', 5], ['warm']], protein: [['biuret', 5]], fat: [['ethanol', 10], ['shake'], ['water', 10]], vitaminC: [['dcpip', 3]] };
    return { list: Object.keys(P), last: 3, fill: e => {   // this bench has four steps
      const p = P[e.id], food = p.kind === 'food';
      e.rows = Object.keys(e.h).flatMap(u => (food ? Object.values(FOOD) : p.ask.flatMap(a => p.tests[a].slice(0, 6).map(x => E.HELP[x].map(q => (q[0] === 'start' ? ['start', K.MAKERS[e.h[u].salt.split('-')[1]]] : q))))).map(acts => {
        const set = E.truths(e.h[u].salt, acts, 0.5), say = E.best(set, acts); return { u, acts, say, ok: true, truth: say, faded: false };
      }));
      e.passed = true; e.result = {};
      for (const u in e.h) p.ask.forEach((a, i) => { if (!food) e.result[u + a] = E.half[a](e.h[u].salt); else if (K.FOODS[e.h[u].salt.split('-')[1]][i]) e.result[u + a] = true; });
    } };
  },
  callipers: () => {   // every reading of a careful student
    const E = use('callipers-lab/src/practicals.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), real: true, last: 3, fill: e => {
      const p = P[e.id]; e.rows = p.groups.flatMap((G, g) => table(G.n, i => { const at = { g, i, tool: G.tool || null }, s = E.scene(e.id, e.h, at); if (E.TOP[s.kind]) s.open = s.size; return E.row(e.id, at, s); }));
      e.result = Object.fromEntries(p.answers(e.h).map(a => [a.id, Number(a.from(E.means(e.id, e.h, e.rows)).toFixed(a.digits))])); e.passed = e.finished = true;
    } };
  },
  metals: () => {   // the notes that prove everything, in the order in which a careful student writes them
    const E = use('metals-lab/src/practicals.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), last: 3, fill: e => {
      const p = P[e.id], u = E.letters(e.h), line = e.id === 'order' && E.ranking(e.h);
      const tests = { heating: () => u.flatMap(stuff => ['hot', 'cold', 'scale'].map(check => ({ stuff, check }))), bases: () => u.flatMap(bottle => [['litmusRed', 'none'], ['litmusBlue', 'none'], ['zinc', 'litSplint'], ['carbonate', 'limewater']].map(([test, tool]) => ({ bottle, test, tool }))), order: () => line.slice(1).map((b, i) => ({ metal: line[i], salt: b })).concat(u.map(a => ({ metal: a, salt: 'H' }))), acid: () => u.flatMap(solid => ['litSplint', 'limewater'].map(tool => ({ solid, tool }))), ph: () => u.map(sample => ({ sample })),
        rust: () => p.fields(e.h)[0][1].map(nail => ({ nail })), types: () => u.map(r => ({ r })), halogen: () => u.flatMap(salt => [{ salt, water: 'Cl', hexane: 'no' }, { salt, water: 'Cl', hexane: 'yes' }]) }[e.id]();
      e.rows = tests.map(w => E.row(e.id, e.h, w, E.truthOf(p.bench(e.h, w)))); e.passed = true; e.result = Object.fromEntries(p.ask(e.h).map(([q, , truth]) => [q, truth]));
    } };
  },
  weigh: () => {   // every reading of a careful student
    const E = use('weigh-lab/src/practicals.js'), K = use('weigh-lab/src/kernel.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), last: 3, fill: e => {
      const p = P[e.id], setups = e.id === 'mass' ? [{ mix: 'soda', neck: 'open' }, { mix: 'soda', neck: 'closed' }, { mix: 'barium', neck: 'closed' }] : [{}], read = (i, v) => (i === 'mass' ? Number(v.toFixed(2)) : Math.round(v * 2) / 2);
      e.rows = setups.flatMap(w => table(K.LAST[p.kind] + 1, n => n).flatMap(n => K.INST[p.kind].map(i => E.row(e.id, e.h, w, n, i, read(i, K.reading(p.bench(e.h, w, n), i))))));
      const best = E.solution(e.id, e.h, true); e.passed = true; e.result = Object.fromEntries(p.ask.map(([q, a, d]) => [q, typeof a === 'string' ? best[q].toFixed(d) : d]));
    } };
  },
  osmosis: () => {   // every reading of a careful student
    const E = use('osmosis-lab/src/practicals.js'), K = use('osmosis-lab/src/kernel.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), last: 3, fill: e => {
      const p = P[e.id], early = p.kind === 'bag' || p.kind === 'cup', half = p.kind === 'cube' || p.kind === 'cup';
      const setups = p.fields.reduce((all, [f, list]) => all.flatMap(w => list.map(v => Object.assign({}, w, { [f]: v }))), [{}]);
      e.rows = setups.flatMap(w => (early ? [0, 1] : [1]).map(n => { const v = K.reading(p.bench(e.h, w, n)); return E.row(e.id, e.h, w, n, half ? Math.round(v * 2) / 2 : v); }));
      const own = p.own(e.h, e.rows); e.n = 1; e.passed = true; e.result = Object.fromEntries(p.ask(e.h).map(([q, a, truth, d]) => [q, typeof a === 'string' ? own[q].toFixed(d) : truth]));
    } };
  },
  respire: () => {   // every reading of a careful student
    const E = use('respire-lab/src/practicals.js'), K = use('respire-lab/src/kernel.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), last: 3, fill: e => {
      const p = P[e.id], setups = p.fields.reduce((all, [f, list]) => all.flatMap(w => list.map(v => Object.assign({}, w, { [f]: v }))), [{}]);
      e.rows = setups.map(w => { const v = K.reading(p.bench(e.h, w, 1)); return E.row(e.id, e.h, w, 1, typeof v === 'number' ? Math.round(v * 2) / 2 : v); });
      const own = p.own(e.h, e.rows); e.n = 1; e.passed = true; e.result = Object.fromEntries(p.ask(e.h).map(([q, a, truth, d]) => [q, typeof a === 'string' ? own[q].toFixed(d) : truth]));
    } };
  },
  traits: () => {   // everything that a careful student counts, reads and sees
    const E = use('traits-lab/src/practicals.js'), K = use('traits-lab/src/kernel.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), last: 3, fill: e => {
      const p = P[e.id], [f, list] = p.fields[0]; e.rows = list.map(v => ({ [f]: v })).map(w => { const v = K.reading(p.bench(e.h, w, 1)); return E.row(e.id, e.h, w, 1, typeof v === 'number' ? Number(v.toFixed(1)) : v); });
      const own = p.own(e.h, e.rows); e.passed = true; e.result = Object.fromEntries(p.ask(e.h).map(([q, a, truth, d]) => [q, typeof a === 'string' ? (own[q] == null ? truth : own[q]).toFixed(d) : truth]));
    } };
  },
  slides: () => {   // everything that a careful student can see
    const E = use('slides-lab/src/practicals.js'), K = use('slides-lab/src/kernel.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), last: 3, fill: e => {
      const p = P[e.id], setups = p.fields.reduce((all, [f, list]) => all.flatMap(w => list.map(v => Object.assign({}, w, { [f]: v }))), [{}]);
      e.rows = setups.map(w => E.row(e.id, e.h, w, K.reading(p.bench(e.h, w)))); e.passed = true; e.result = Object.fromEntries(p.ask(e.h).map(([q, a, truth]) => [q, typeof a === 'string' ? String(truth) : truth]));
    } };
  },
  body: () => {   // every reading of a careful student
    const E = use('body-lab/src/practicals.js'), K = use('body-lab/src/kernel.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), last: 3, fill: e => {
      const p = P[e.id], setups = p.fields.reduce((all, [f, list]) => all.flatMap(w => list.map(v => Object.assign({}, w, { [f]: v }))), [{}]);
      e.rows = setups.map(w => { const b = p.bench(e.h, w, 1), v = K.reading(b), step = K.STEP[K.inst(b)]; return E.row(e.id, e.h, w, 1, typeof v === 'number' ? Number((Math.round(v / step) * step).toFixed(2)) : v); });
      const own = p.own(e.h, e.rows); e.n = 1; e.passed = true; e.result = Object.fromEntries(p.ask(e.h).map(([q, a, truth, d]) => [q, typeof a === 'string' ? own[q].toFixed(d) : truth]));
    } };
  },
  animals: () => {   // every look and every reading of a careful student
    const E = use('animals-lab/src/practicals.js'), K = use('animals-lab/src/kernel.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), last: 3, fill: e => {
      const p = P[e.id], setups = p.fields.reduce((all, [f, list]) => all.flatMap(w => list.map(v => Object.assign({}, w, { [f]: v }))), [{}]);
      e.rows = setups.map(w => E.row(e.id, e.h, w, 1, K.reading(p.bench(e.h, w, 1))));
      const own = p.own(e.h, e.rows); e.n = 1; e.passed = true; e.result = Object.fromEntries(p.ask(e.h).map(([q, a, truth, d]) => [q, typeof a === 'string' ? own[q].toFixed(d) : truth]));
    } };
  },
  flowers: () => {   // every look and every reading of a careful student
    const E = use('flowers-lab/src/practicals.js'), K = use('flowers-lab/src/kernel.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), last: 3, fill: e => {
      const p = P[e.id], setups = p.fields.reduce((all, [f, list]) => all.flatMap(w => list.map(v => Object.assign({}, w, { [f]: v }))), [{}]);
      e.rows = setups.map(w => E.row(e.id, e.h, w, 1, K.reading(p.bench(e.h, w, 1))));
      const own = p.own(e.h, e.rows); e.n = 1; e.passed = true; e.result = Object.fromEntries(p.ask(e.h).map(([q, a, truth, d]) => [q, typeof a === 'string' ? own[q].toFixed(d) : truth]));
    } };
  },
  dna: () => {   // every look and every reading of a careful student
    const E = use('dna-lab/src/practicals.js'), K = use('dna-lab/src/kernel.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), last: 3, fill: e => {
      const p = P[e.id], setups = p.fields.reduce((all, [f, list]) => all.flatMap(w => list.map(v => Object.assign({}, w, { [f]: v }))), [{}]);
      e.rows = setups.map(w => E.row(e.id, e.h, w, 1, K.reading(p.bench(e.h, w, 1))));
      const own = p.own(e.h, e.rows); e.n = 1; e.passed = true; e.result = Object.fromEntries(p.ask(e.h).map(([q, a, truth, d]) => [q, typeof a === 'string' ? own[q].toFixed(d) : truth]));
    } };
  },
  leaves: () => {   // every look and every reading of a careful student
    const E = use('leaves-lab/src/practicals.js'), K = use('leaves-lab/src/kernel.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), last: 3, fill: e => {
      const p = P[e.id], setups = p.fields.reduce((all, [f, list]) => all.flatMap(w => list.map(v => Object.assign({}, w, { [f]: v }))), [{}]);
      e.rows = setups.map(w => E.row(e.id, e.h, w, 1, K.reading(p.bench(e.h, w, 1))));
      const own = p.own(e.h, e.rows); e.n = 1; e.passed = true; e.result = Object.fromEntries(p.ask(e.h).map(([q, a, truth, d]) => [q, typeof a === 'string' ? own[q].toFixed(d) : truth]));
    } };
  },
  growth: () => {   // every reading of a careful student
    const E = use('growth-lab/src/practicals.js'), K = use('growth-lab/src/kernel.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), last: 3, fill: e => {
      const p = P[e.id], setups = p.fields.reduce((all, [f, list]) => all.flatMap(w => list.map(v => Object.assign({}, w, { [f]: v }))), [{}]);
      e.rows = setups.map(w => { const v = K.reading(p.bench(e.h, w, 1)); return E.row(e.id, e.h, w, 1, typeof v === 'number' ? Number((Math.round(v / K.STEP[K.INST[p.kind]]) * K.STEP[K.INST[p.kind]]).toFixed(2)) : v); });
      const own = p.own(e.h, e.rows); e.n = 1; e.passed = true; e.result = Object.fromEntries(p.ask(e.h).map(([q, a, truth, d]) => [q, typeof a === 'string' ? own[q].toFixed(d) : truth]));
    } };
  },
  equilibrium: () => {   // every reading of a careful student
    const E = use('equilibrium-lab/src/practicals.js'), K = use('equilibrium-lab/src/kernel.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), last: 3, fill: e => {
      const p = P[e.id], setups = p.fields.reduce((all, [f, list]) => all.flatMap(w => list.map(v => Object.assign({}, w, { [f]: v }))), [{}]);
      e.rows = setups.map(w => { const v = K.reading(E.run(e.id, e.h, w)); return E.row(e.id, e.h, w, typeof v === 'number' ? Number(v.toFixed(2)) : v); });
      const own = p.own(e.h, e.rows); e.passed = true; e.result = Object.fromEntries(p.ask(e.h).map(([q, a, truth, d]) => [q, typeof a === 'string' ? own[q].toFixed(d) : truth]));
    } };
  },
  environ: () => {   // everything that a careful student reads at both places, or with all three soils
    const E = use('environ-lab/src/practicals.js'), K = use('environ-lab/src/kernel.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), last: 3, fill: e => {
      const p = P[e.id]; e.rows = E.setups(e.id).map(w => E.row(e.id, e.h, w, 1, K.reading(p.bench(e.h, w)))); e.passed = true; e.result = Object.fromEntries(p.ask(e.h).map(([q, a, truth, d]) => [q, typeof a === 'string' ? truth.toFixed(d) : truth]));
    } };
  },
  hardwater: () => {   // every reading of a careful student
    const E = use('hardwater-lab/src/practicals.js'), K = use('hardwater-lab/src/kernel.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), last: 3, fill: e => {
      const p = P[e.id], setups = p.fields.reduce((all, [f, list]) => all.flatMap(w => list.map(v => Object.assign({}, w, { [f]: v }))), [{}]);
      e.rows = setups.map(w => { const v = K.reading(E.run(e.id, e.h, w)); return E.row(e.id, e.h, w, typeof v === 'number' ? Number(v.toFixed(2)) : v); });
      const own = p.own(e.h, e.rows); e.passed = true; e.result = Object.fromEntries(p.ask(e.h).map(([q, a, truth, d]) => [q, typeof a === 'string' ? own[q].toFixed(d) : truth]));
    } };
  },
  electrodes: () => {   // every reading of a careful student
    const E = use('electrodes-lab/src/practicals.js'), K = use('electrodes-lab/src/kernel.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), last: 3, fill: e => {
      const p = P[e.id], setups = p.fields.reduce((all, [f, list]) => all.flatMap(w => list.map(v => Object.assign({}, w, { [f]: v }))), [{}]);
      e.rows = setups.map(w => { const v = K.reading(E.run(e.id, e.h, w)); return E.row(e.id, e.h, w, typeof v === 'number' ? Number(v.toFixed(2)) : v); });
      const own = p.own(e.h, e.rows); e.passed = true; e.result = Object.fromEntries(p.ask(e.h).map(([q, a, truth, d]) => [q, typeof a === 'string' ? own[q].toFixed(d) : truth]));
    } };
  },
  gases: () => {   // every reading of a careful student
    const E = use('gases-lab/src/practicals.js'), K = use('gases-lab/src/kernel.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), last: 3, fill: e => {
      const p = P[e.id], setups = p.fields.reduce((all, [f, list]) => all.flatMap(w => list.map(v => Object.assign({}, w, { [f]: v }))), [{}]);
      e.rows = setups.map(w => { const v = K.reading(E.run(e.id, e.h, w)); return E.row(e.id, e.h, w, typeof v === 'number' ? Number(v.toFixed(w.check === 'mass' ? 3 : 1)) : v); });
      const own = p.own(e.h, e.rows); e.passed = true; e.result = Object.fromEntries(p.ask(e.h).map(([q, a, truth, d]) => [q, typeof a === 'string' ? [].concat(own[q])[0].toFixed(d) : truth]));
    } };
  },
  plan: () => {   // a sound plan, and every reading of a careful student
    const E = use('plan-lab/src/practicals.js'), K = use('plan-lab/src/kernel.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), last: 3, fill: e => {
      const plan = K.sound(e.id), c = K.carry(e.id, e.h, plan); Object.assign(e, { plan, first: plan, n: 1, sel: c.runs[0].key, passed: true, rows: c.runs.map(r => E.row(e.id, e.h, plan, r.key, r.read.map(v => (typeof v === 'number' && !Number.isInteger(v) ? Number(v.toFixed(r.inst[0] === 'bubble' || r.inst[0] === 'dough' ? 0 : 3)) : v)))) });
      e.result = Object.fromEntries(P[e.id].ask.map(([q, a, d]) => [q, typeof a === 'string' ? E.number(e.id, e.h, plan, e.rows).toFixed(d) : a[0]]));
    } };
  },
  catalyst: () => {   // every reading of a careful student, who stops each clock in time
    const E = use('catalyst-lab/src/practicals.js'), K = use('catalyst-lab/src/kernel.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), last: 3, fill: e => {
      const p = P[e.id], setups = p.fields.reduce((all, [f, list]) => all.flatMap(w => list.map(v => Object.assign({}, w, { [f]: v }))), [{}]);
      e.rows = setups.map(w => { const time = E.TIMED[p.kind] ? K.due(p.bench(e.h, w)) + 0.3 : null, v = K.reading(E.run(e.id, e.h, w, time)); return E.row(e.id, e.h, w, typeof v === 'number' ? Number(v.toFixed(2)) : v, time); });
      const own = p.own(e.h, e.rows); e.passed = true; e.result = Object.fromEntries(p.ask(e.h).map(([q, a, truth, d]) => [q, typeof a === 'string' ? own[q].toFixed(d) : truth]));
    } };
  },
  crystals: () => {   // the tests that settle every question
    const E = use('crystals-lab/src/practicals.js'), K = use('crystals-lab/src/kernel.js'), { PRACTICALS: P } = E;
    const near = (list, v) => [list[list.indexOf(v) - 1], v], vary = (key, list, more) => list.map(v => Object.assign({ [key]: v }, more));
    const TESTS = {
      way: () => K.TARGETS.map(target => ({ target, method: K.best(target) })), excess: h => vary('powder', near(K.POWDERS, K.least(h.c)), { step: 'stir' }).concat(vary('how', ['cool', 'dry'], { step: 'heat' }), { step: 'weigh', powder: K.least(h.c) }),
      neutral: () => vary('see', ['before', 'after', 'salt'], { run: 'indicator' }).concat({ run: 'plain' }), precip: h => vary('with', K.WITHS, { do: 'mix' }).concat(vary('with', ['sulfate', 'carbonate'], { do: 'acid' }), vary('n', [h.need - 1, h.need], { do: 'wash' })),
      clean: h => { const x = E.what(h), v = K.volumeFor(x.sample, x.pure); return vary('volume', near(K.IMPURE[x.sample].volumes, v), { step: 'hot' }).concat({ step: 'paper', volume: v }, vary('cool', ['ice', 'room'], { step: 'crystals', volume: v }), { step: 'weigh', volume: v, cool: 'ice' }); },
      melt: h => E.tubes.flatMap(tube => vary('read', ['start', 'end'], { tube, rate: 'slow' })).concat(vary('tube', K.SUBSTANCES, { rate: 'slow', read: 'end' })),
      double: h => vary('acid', ['with', 'without'], { step: 'colour' }).concat(vary('speed', ['slow', 'fast'], { step: 'size' }), vary('second', near(K.DOUBLE[h.salt].seconds, K.fits(h)), { step: 'weigh' })),
      oxalate: () => [{ step: 'mix' }, ...vary('liquid', ['water', 'oxalate'], { step: 'dissolve' }), ...vary('place', ['dark', 'light'], { step: 'grow' }), { step: 'weigh' }]
    };
    return { list: Object.keys(P), last: 3, fill: e => {
      e.rows = TESTS[e.id](e.h).map(w => E.row(e.id, e.h, w, E.truthOf(P[e.id].bench(e.h, w)))); e.passed = true;
      e.result = Object.fromEntries(P[e.id].ask(e.h).map(([q, list, truth]) => [q, list ? truth : truth.toFixed(q === 'mass' ? 2 : 1)]));
    } };
  },
  synthesis: () => {   // the tests that settle every question
    const E = use('synthesis-lab/src/practicals.js'), K = use('synthesis-lab/src/kernel.js'), { PRACTICALS: P } = E, vary = (key, list, more) => list.map(v => Object.assign({}, more, { [key]: v }));
    const TESTS = {
      dba: () => [...vary('ratio', K.RATIOS, { step: 'mix' }), ...vary('sample', ['crude', 'pure'], { step: 'melt' }), { step: 'weigh' }],
      pair: () => [...vary('sub', K.TESTS, { step: 'test' }), ...vary('made', E.MADE, { step: 'melt' })],
      amide: h => [...vary('agent', ['anhydride', 'acid'], { step: 'pour' }), ...vary('zinc', ['with', 'without'], { step: 'colour' }), ...vary('second', [K.fits(h) - 1, K.fits(h)], { step: 'weigh' })],
      iodoform: () => [...vary('liquid', E.LIQUIDS, { step: 'test' }), ...vary('amount', ['few', 'enough'], { step: 'alkali' }), { step: 'weigh' }],
      nitro: () => [...vary('start', K.STARTS, { step: 'nitrate' }), ...vary('powder', E.POWDERS, { step: 'melt' }), { step: 'weigh' }],
      yellow: () => [...vary('medium', K.MEDIA, { step: 'couple' }), ...vary('stage', Object.keys(K.STAGES), { step: 'melt' }), { step: 'weigh' }]
    };
    return { list: Object.keys(P), last: 3, fill: e => {
      e.rows = TESTS[e.id](e.h).map(w => E.row(e.id, e.h, w, E.truthOf(P[e.id].bench(e.h, w)))); e.passed = true;
      e.result = Object.fromEntries(P[e.id].ask(e.h).map(([q, list, truth]) => [q, list ? truth : truth.toFixed(q === 'need' ? 2 : 0)]));
    } };
  },
  mixtures: () => {   // the tests that settle every question
    const E = use('mixtures-lab/src/practicals.js'), K = use('mixtures-lab/src/kernel.js'), { PRACTICALS: P } = E;
    const paper = (h, spray) => ['front', 'low', 'high', ...h.mix.split('+')].map(read => Object.assign({}, spray, { read }));
    const TESTS = {
      tell: h => E.letters(h).flatMap(sample => K.TESTS.map(test => ({ sample, test }))), split: () => K.MIXTURES.map(mixture => ({ mixture, method: K.BEST[mixture][0] })), dyes: h => paper(h), ions: h => paper(h, { spray: 'ammonia' }),
      sol: () => ['iron', 'starch'].flatMap(what => ['boil', 'cold'].map(water => ({ what, water, look: what === 'iron' ? 'beam' : 'see' }))).concat(['P', 'Q'].map(what => ({ what, look: 'drops' }))),
      dialysis: h => [h.need - 1, h.need].map(n => ({ trough: 'fresh', n, test: 'silver' })).concat({ trough: 'same', n: h.need, test: 'silver' }, { trough: 'fresh', n: h.need, test: 'colour' }),
      emulsion: h => ['nothing', ...E.letters(h)].map(agent => ({ agent, oil: 'mustard' })),
      water: h => [-10, 0, 10].map(d => ({ dose: h.best + d, step: 'stand', test: 'ntu' })).concat(['sand', 'carbon'].map(step => ({ dose: h.best, step, test: 'smell' })), ['carbon', 'chlorine'].map(step => ({ dose: h.best, step, test: 'germs' })))
    };
    return { list: Object.keys(P), last: 3, fill: e => {
      const p = P[e.id], round = b => (K.unit(b) === 'mm' ? Math.round(K.value(b)) : E.truthOf(b));
      e.rows = TESTS[e.id](e.h).map(w => E.row(e.id, e.h, w, round(p.bench(e.h, w)))); e.passed = true;
      e.result = Object.fromEntries(p.ask(e.h).map(([q, list, truth]) => [q, list ? truth : truth.toFixed(q === 'rf' ? 2 : 1)]));
    } };
  },
  columns: () => {   // the tests that settle every question
    const E = use('columns-lab/src/practicals.js'), K = use('columns-lab/src/kernel.js'), { PRACTICALS: P } = E;
    const TESTS = {
      tablet: h => ['front', 'low', 'high', ...h.mix.split('+')].map(read => ({ lamp: 'uv', read })), order: h => [1, 2, 3].map(peak => ({ run: 'X', peak })).concat(['blank', ...h.mix.split('+')].map(run => ({ run }))),
      solvent: h => [-1, 0, 1].flatMap(d => ['front', 'low'].map(read => ({ share: K.SHARES[K.SHARES.indexOf(h.best) + d], read }))).concat({ share: h.best, read: 'high' }),
      tubes: h => K.TUBES.map(tube => ({ tube, look: 'spot' })).concat(K.pure(h, 1).map(tube => ({ tube, look: 'weigh' }))),
      watch: h => K.TIMES.filter(time => time <= h.done).map(time => ({ time, read: 'lane' })).concat(['front', 'low'].map(read => ({ time: h.done, read })))
    };
    return { list: Object.keys(P), last: 3, fill: e => {
      const p = P[e.id], round = b => (/^m[mL]$/.test(K.unit(b)) ? Math.round(K.value(b)) : E.truthOf(b));
      e.rows = TESTS[e.id](e.h).map(w => E.row(e.id, e.h, w, round(p.bench(e.h, w)))); e.passed = true;
      e.result = Object.fromEntries(p.ask(e.h).map(([q, list, truth]) => [q, list ? truth : truth.toFixed(q === 'share' ? 1 : 2)]));
    } };
  },
  organic: () => {   // the tests that settle every question: for the bottles all of them, for soap and dye the ones a careful student needs
    const E = use('organic-lab/src/practicals.js'), K = use('organic-lab/src/kernel.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), last: 3, fill: e => {
      const p = P[e.id], tests = p.tube ? E.letters(e.h).flatMap(sample => K.KINDS[p.kind].tests.map(test => ({ sample, test })))
        : e.id === 'soap' ? K.TIMES.map(min => ({ with: 'naoh', min, look: 'drop' })).concat({ with: 'water', min: e.h.need, look: 'drop' }, { with: 'naoh', min: 30, look: 'salt' }, { with: 'naoh', min: 30, look: 'shake' })
        : K.TEMPS.map(temp => ({ temp, naph: 'naoh', look: 'see' })).concat({ temp: 3, naph: 'water', look: 'see' }, { temp: 3, naph: 'naoh', look: 'dry' });
      e.rows = tests.map(w => E.row(e.id, e.h, w, E.truthOf(p.bench(e.h, w)))); e.passed = true;
      e.result = Object.fromEntries(p.ask(e.h).map(([q, list, truth]) => [q, list ? truth : Math.round(truth)]));
    } };
  },
  // The labs with a graph: readings that lie on the line of the hidden values, and the line that fits them best
  rates: () => graphLab('rates', (e, P, E, K) => {
    const s = P[e.id].setup(e.h), row = o => Object.assign({ v: s.v, t: s.t, due: o.r[o.r.length - 1], clock: 0 }, o, { truth: o.r });
    if (e.id === 'conc') return [10, 20, 30, 40, 50].map(v => row({ v, r: [Math.round(K.crossTime({ v, t: e.h.t, stock: 0.2 }))] }));
    if (e.id === 'temp') return e.h.baths.map(t => row({ t, r: [t, Math.round(K.crossTime({ v: s.v, t, stock: e.h.stock }))] }));
    if (e.id === 'gas') return [10, 20, 30, 45, 60, 90, 120, 180, 240].map(t => row({ r: [t, Math.round(K.gas(s, t))] }));
    return [10, 20, 30, 40, 50, 60, 70].map((t, i) => row({ t, r: [[380, 240, 160, 120, 150, 420, 0][i]] }));
  }),
  heat: () => graphLab('heat', (e, P, E, K) => {
    const { room, hot } = e.h, one = m => ({ m, best: null });
    if (e.id === 'cool') return table(8, i => ({ r: [5 * i, Number((room + 60 * Math.exp(-0.03 * 5 * i)).toFixed(1))] }));
    if (e.id === 'melt') { const at = K.SAMPLES[e.h.sample].melt; return table(12, i => ({ r: [2 * i, i < 3 ? at + 12 - 4 * i : i < 9 ? at : at - 4 * (i - 8)] })); }
    if (e.id === 'mix') return [50, 100, 150, 200, 250].slice(0, P[e.id].need).map(m => Object.assign(one(m), { r: [Number((room + (hot - room) * m * K.METALS[e.h.metal] / (m * K.METALS[e.h.metal] + e.h.water * 4.18 + 38)).toFixed(1))] }));
    if (e.id === 'dissolve') { const at = (salt, m) => Object.assign(one(m), { salt, r: [Number(K.extreme(E.pour(P.dissolve.setup(e.h), salt, m)).toFixed(2))] }); return E.GRAMS.blue.map(m => at('blue', m)).concat(at('white', 12)); }
    return [0.4, 0.8, 1.2, 1.6, 2].map(m => Object.assign(one(m), { r: [Number((room + m * 0.025 * 57000 / 209).toFixed(1))] }));
  }),
  density: () => {
    const E = use('density-lab/src/practicals.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), real: true, fill: e => {   // every value of the list, read as a student reads it: volumes to 0.5 cm³, all else to one digit after the point
      const p = P[e.id], h = e.h; if (e.id === 'bars') e.by = 10;
      e.rows = p.list.map(x => { const s = p.setup(h); E.choose(e.id, s, x, h); E.finish(s); const o = E.row(e.id, s, x); o.r = o.truth.map((v, i) => Number(v.toFixed(p.digits[i]))); return o; });
      if (e.id === 'bars') while (E.paper(e.rows, e.by)) e.by *= 2;
      const b = E.best(e.id, e.rows), a = E.axes(e.id, e.rows, e.by), on = (m, c, q) => ({ x: a.x * q, y: c + m * a.x * q });
      e.line = e.id === 'bars' ? [on(b.steep, 0, 0.5), on(b.flat, 0, 0.92)] : p.rings === 1 ? [on(b.m, 0, 0.7)] : [on(b.m, b.c, 0.1), on(b.m, b.c, 0.8)];
      e.result = answers(p.answers(h, e.rows)); e.passed = e.finished = true;
      if (e.id === 'bars') e.result.k = Number(((b.steep + b.flat) / 2).toFixed(2));   // worked out from the student's own lines, which the scatter may move away from the hidden value
    } };
  },
  pressure: () => {
    const E = use('pressure-lab/src/practicals.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), real: true, fill: e => {   // every value of the list, read as a student reads it: levels to 0.1 cm, the cylinder to half a line
      const p = P[e.id], h = e.h;
      e.rows = p.list.map(x => { const s = p.setup(h); E.choose(e.id, s, x, h); E.finish(s); const o = E.row(e.id, s, x); o.r = o.truth.map((v, i) => (p.unit[i] === 'mL' ? Math.round(v / 5) * 5 : Number(v.toFixed(1)))); return o; });
      const b = E.best(e.id, e.rows, h), a = E.axes(e.id, e.rows, h), x = Math.min(a.x, a.y / b.m) * 0.8;
      e.line = [{ x, y: b.m * x }]; e.result = answers(p.answers(h)); e.passed = e.finished = true;
    } };
  },
  fluids: () => graphLab('fluids', (e, P, E, K) => P[e.id].list.map(x => {
    if (e.id === 'density') return { x, r: E.reading({ ...P.density.setup(e.h), piece: x }).map(v => Number(v.toFixed(1))), due: null };
    const { k, zero, rho, weight, volume, eta, T, fill, air } = e.h;
    const r = { spring: () => zero + x * 0.98 / k, float: () => weight - Math.min(1, x) * volume * rho * 0.0098, ball: () => 20 * eta / (K.stokes({ ball: 'steel', thick: 'glycerine' }) * x * x), tube: () => T / 49 / x, gas: () => fill / x, warm: () => air * (273 + x) / 293 }[e.id]();
    return { x, r: [Number(r.toFixed(e.id === 'gas' ? 0 : ['float', 'spring', 'warm'].includes(e.id) ? 2 : 1))], due: null };
  })),
  waves: () => {
    const E = use('waves-lab/src/practicals.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), real: true, fill: e => {   // the watch is stopped at the right moment, the wire swings most, and the readings are rounded as a student reads them
      const p = P[e.id], h = e.h;
      e.rows = p.list.map(x => { const s = p.setup(h); E.choose(e.id, s, x); s.phase = 'done'; if (E.timed(s.kind)) s.watch.sum = Number(E.due(s).toFixed(2)); else if (E.tuned(s.kind)) s[s.kind === 'loops' ? 'f' : 'P'] = Number(E.due(s).toFixed(1)); const o = E.row(e.id, s, x); o.r = o.truth.map(v => Number(v.toFixed(p.digits))); return o; });
      const b = E.best(e.id, e.rows, h), a = E.axes(e.id, e.rows, h), x = Math.min(a.x, a.y / b.m) * 0.8;
      e.line = [{ x, y: b.m * x }]; e.result = answers(p.answers(h)); e.passed = e.finished = true;
    } };
  },
  stretch: () => {
    const E = use('stretch-lab/src/practicals.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), real: true, fill: e => {   // every value of the list, read as a student reads it: the screw to 0.01 mm, the pointer to 0.1 cm
      const p = P[e.id], h = e.h;
      e.rows = p.list.map(x => { const s = p.setup(h); E.choose(e.id, s, x); E.finish(s); if (s.kind === 'wire') E.settle(s); const o = E.row(e.id, s, x); o.r = o.truth.map((v, i) => Number(v.toFixed(p.digits[i]))); return o; });
      const b = E.best(e.id, e.rows, h), a = E.axes(e.id, e.rows, h), on = q => ({ x: a.x * q, y: b.c + b.m * a.x * q });
      e.line = p.rings === 1 ? [on(0.7)] : [on(0.1), on(0.8)]; e.result = answers(p.answers(h)); e.passed = e.finished = true;
    } };
  },
  forces: () => {
    const E = use('forces-lab/src/practicals.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), real: true, fill: e => {   // the readings are the true ones, rounded as a student reads them
      const p = P[e.id], digits = { knot: 0, block: 2, slope: 2 }[e.id] ?? 1;
      e.rows = p.list.map(x => { const v = Number(E.reading(Object.assign(p.setup(e.h), { [p.field]: x })).toFixed(digits)); return { x, r: [v], truth: v }; });
      const b = E.best(e.id, e.rows, e.h), a = p.range(e.rows, e.h);
      e.line = p.graph === 'card' ? [b] : p.graph === 'arms' ? e.rows.map(o => E.arms(o).far) : [0, 0.7].map(q => ({ x: a.x * q, y: b.c + b.m * a.x * q }));
      e.result = answers(p.answers(e.h)); e.passed = e.finished = true;
    } };
  },
  photo: () => {
    const E = use('photo-lab/src/practicals.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), real: true, fill: e => {   // every value of the list, read as a student reads it from the meters
      const p = P[e.id], h = e.h;
      e.rows = p.list.map(x => { const s = p.setup(h); E.choose(e.id, s, x, h); E.finish(s); if (e.id === 'stop') s.V = E.reads(s)[0]; return E.row(e.id, s, x); });
      const b = E.best(e.id, e.rows, h), a = E.axes(e.id, e.rows, h), on = q => { const x = a.x0 + (a.x - a.x0) * q; return { x, y: b.c + b.m * x }; };
      e.line = p.rings ? (p.rings === 1 ? [on(0.7)] : [on(0.35), on(0.8)]) : null; e.result = answers(p.answers(h)); e.passed = e.finished = true;
    } };
  },
  electronics: () => {
    const E = use('electronics-lab/src/practicals.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), real: true, fill: e => {   // every value of the list, read as a student reads it from the meters and from the squares of the screen
      const p = P[e.id], h = e.h, s = p.setup(h);
      e.rows = p.list.map(x => { E.choose(e.id, s, x, h); E.finish(s); if (e.id === 'rect') { s.vdiv = [1, 2, 5].find(v => E.shows(s)[0] <= 4 * v); s.tdiv = 2; } const o = E.row(e.id, s, x); o.r = o.truth.map((v, i) => Number(v.toFixed(p.digits[i]))); return o; });
      const b = E.best(e.id, e.rows, h), a = E.axes(e.id, e.rows, h), end = b && Math.min(a.x, (a.y - b.c) / b.m);   // x stands on the upright scale where the line is steep
      e.line = !b ? null : E.steep(e.id) ? [0.1, 0.9].map(q => { const y = a.y0 + (a.y - a.y0) * q; return { x: b.c + b.m * y, y }; }) : (p.line === 'zero' ? [0.8] : [0.1, 0.8]).map(q => ({ x: end * q, y: b.c + b.m * end * q }));
      e.result = answers(E.answers(e.id, h)); e.passed = e.finished = true;
    } };
  },
  motion: () => {
    const E = use('motion-lab/src/practicals.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), real: true, fill: e => {   // the watch is stopped at the right moment, and the readings are rounded as a student reads them
      const p = P[e.id], h = e.h;
      e.rows = p.list.map(x => { const s = p.setup(h); s[p.field] = x; s.phase = 'done'; if (E.timed(e.id)) s.watch.sum = Number(E.due(s).toFixed(2)); const o = E.row(e.id, s); o.r = o.truth.map(v => Number(v.toFixed(p.digits))); return o; });
      const b = E.best(e.id, e.rows, h), a = E.axes(e.id, e.rows, h), on = q => { const x = Math.min(a.x, (a.y - b.c) / b.m) * q; return { x, y: b.c + b.m * x }; };
      e.line = p.graph === 'zero' ? [on(0.8)] : [on(0.1), on(0.8)]; e.result = answers(p.answers(h)); e.passed = e.finished = true;
    } };
  },
  mirrors: () => {
    const E = use('mirrors-lab/src/practicals.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), real: true, fill: e => {   // every image is sharp, and the readings are rounded as a student reads them
      const p = P[e.id], h = e.h;
      e.rows = p.list.map(x => { const s = p.setup(h); s[p.field] = x; if (p.put) p.put(s, x, h); return s; }).filter(s => E.unready(s) !== 'toastTrapped').map(s => { const o = E.row(e.id, E.settle(s)); o.r = o.truth.map(v => Number(v.toFixed({ angle: 0, tape: 0, fine: 2 }[p.cfg] ?? 1))); return o; });
      const b = E.best(e.id, e.rows, h), a = E.axes(e.id, e.rows, h), x = p.graph === 'level' ? a.x / 2 : Math.min(a.x * 0.8, a.y * 0.8 / b.m);
      e.line = { x, y: p.graph === 'level' ? b.y : b.m * x };
      // The answers follow from the line, as a student works them out. They must be good for the value that the teacher chose.
      e.result = Object.fromEntries(p.answers(h).map(q => [q.id, q.list ? q.value : Number(q.from(b, h).toFixed(q.digits))])); e.passed = e.finished = true;
      const level = E.mark(e.id, h, e.rows, e.line, e.result).level; if (level !== 'good') throw new Error(`mirrors ${e.id}: the readings give a ${level} result for ${JSON.stringify(h)}`);
    } };
  },
  magnets: () => {
    const E = use('magnets-lab/src/practicals.js'), K = use('magnets-lab/src/kernel.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), real: true, fill: e => {   // the readings are the true ones, rounded as a student reads them
      const p = P[e.id], h = e.h, s = p.setup(h);
      if (e.id === 'map') { e.rows = []; while (!K.home(s)) { s.turn = K.settle(s); const d = K.next(s); s.dots.push(d); e.rows.push({ x: e.rows.length + 2, r: [0], truth: [0], p: d }); } e.set = s; }
      else if (e.id === 'charge') e.rows = E.BALLS.flatMap(b => E.KNOWN.map(known => { const truth = E.truth(e.id, { ...s, ball: h[b], Q: K.SIGN[known] * h.leaf / K.OPEN }); return { x: b, known, r: truth, truth }; }));
      else e.rows = p.list.map(x => { const q = Object.assign(p.setup(h), { [p.field]: x }); q.time = K.limit(q) || 0; const r = E.truth(e.id, q).map(v => Number(v.toFixed({ wire: 0, pull: 1 }[e.id] ?? 2))); return { x, r, truth: r }; });
      if (e.id !== 'charge') { const b = E.best(e.id, e.rows, h), a = p.range(e.rows, h); e.line = p.graph === 'map' ? [{ x: 0, y: b.y }] : [b.m, b.m2].slice(0, p.lines || 1).map(m => { const x = Math.min(a.x * 0.8, a.y * 0.8 / m); return { x, y: m * x }; }); }
      e.result = answers(p.answers(h)); e.passed = e.finished = true;
    } };
  },
  transfer: () => {
    const E = use('transfer-lab/src/practicals.js'), K = use('transfer-lab/src/kernel.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), real: true, fill: e => {   // the readings are the true ones, rounded as a student reads them
      const p = P[e.id], h = e.h;
      e.rows = p.list.map(x => {
        const s = Object.assign(p.setup(h), { [p.field]: x }); if (e.id === 'dew') s.T = h.dew + (x === 'came' ? -K.EDGE : K.EDGE); else s.time = K.limit(s);
        const r = E.truth(e.id, s).map(v => Number(v.toFixed(e.id === 'face' ? 2 : 1))); return { x, r, truth: r };
      });
      const b = E.best(e.id, e.rows, h), a = p.range(e.rows, h); e.line = p.graph === 'curve' ? [b] : [{ x: 0, y: 0 }, { x: a.x * 0.7, y: b.m * a.x * 0.7 }];
      e.result = answers(p.answers(h)); e.passed = e.finished = true;
    } };
  },
  plants: () => graphLab('plants', (e, P, E, K) => {
    const h = e.h, p = P[e.id];
    if (e.id === 'light') return p.list.map(m => ({ m, r: [Math.round(5 * Math.min(h.cap, h.k * 1000 / m / m))] }));
    if (e.id === 'shoot') return [2, 4, 6, 8, 10, 12].map(t => ({ r: [t, Math.round(h.loss * h.one * 8 / 60 / K.HOLDS * t)] }));
    if (e.id === 'seed') return p.list.map(m => ({ m, r: [Math.round(h.use * m / 6 / K.holds(h.r))] }));
    if (e.id === 'sprout') return p.list.map(m => ({ m, r: [Math.round(h.sum / (m - h.base))] }));
    return [30, 50, 70, 90, 110].map(f => ({ r: [f, Math.round(f * h.rf)] }));
  }),
  quadrat: () => {   // squares that are really in the field, drawn by lot
    const E = use('quadrat-lab/src/practicals.js'), K = use('quadrat-lab/src/kernel.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), real: true, fill: e => {
      const p = P[e.id], s = p.setup(e.h), rnd = K.dice(8);
      const row = i => { if (s.kind === 'line') return { m: K.STATIONS[i], at: [K.STATIONS[i]], r: [Math.round(K.light(K.STATIONS[i])), K.covered(s, K.STATIONS[i])] }; const at = E.lot(s, rnd); s.places.push(at); return { m: null, at, r: e.id === 'density' ? [K.count(s, e.h.who, ...at)] : K.WHO.map(w => (K.count(s, w, ...at) ? 1 : 0)) }; };
      e.rows = table(10, row).map(o => Object.assign({ truth: o.r }, o)); if (s.kind === 'line') s.x = 18; e.set = s;
      const pts = E.points(e.id, e.rows, e.h), b = E.bestLine(e.id, pts);
      e.line = { level: () => [{ x: 6, y: b.c }], bars: () => pts.map(q => ({ x: q.x, y: Math.round(q.y) })), free: () => [20, 70].map(x => ({ x, y: b.c + b.m * x })) }[p.line]();
      e.result = Object.fromEntries(p.answers(e.h).map(a => [a.id, Number(a.from(b, e.h, e.rows).toFixed(a.digits))])); e.passed = e.finished = true;
    } };
  },
  meters: () => {
    const E = use('meters-lab/src/practicals.js'), K = use('meters-lab/src/kernel.js'), { PRACTICALS: P } = E;
    return { list: Object.keys(P), real: true, fill: e => {
      const p = P[e.id], h = e.h; if (e.id === 'convert') h.add = K.seriesFor(h);
      const round = { length: [2], cell: [3, 2], potent: [1, 1], bridge: [1], galv: [1, 0], convert: [1, 2], thermo: [1, 3], light: [2] }[e.id];
      e.rows = p.list.map((x, i) => {
        const s = Object.assign(p.setup(h), { [p.field]: x }); if (e.id === 'parts') return { x, box: 5, r: [E.SIGN[h.order[i]]], truth: [h.order[i]] };
        if (e.id === 'bridge') s.box = [5, 7, 10, 2][i]; const truth = p.truth(s); return { x, box: s.box, r: truth.map((v, n) => Number(v.toFixed(round[n]))), truth };
      });
      const b = p.point && E.bestLine(e.id, E.points(e.id, e.rows, h)), a = p.range && p.range(e.rows, h), on = q => { const x = a.x0 + (a.x - a.x0) * q; return { x, y: b.c + b.m * x }; };
      e.line = b ? [on(p.line === 'free' ? 0.2 : 0), on(0.7)] : null;
      e.result = Object.fromEntries(p.answers(h).map(q => [q.id, Number((q.from(b, h, e.rows) || q.value).toPrecision(4))])); if (e.id === 'parts') E.TUBES.forEach((t, i) => { e.result[t] = h.order[i]; });
      e.passed = e.finished = true;
    } };
  },
  electro: () => graphLab('electro', (e, P, E, K) => {
    const h = e.h, p = P[e.id];
    if (e.id === 'cell') return p.list.map(m => ({ m, r: [Number((K.E0.copper - K.E0[h.left] - 0.0296 * Math.log10(m / h.cr)).toFixed(3))] }));
    if (e.id === 'plate') return p.list.map(m => ({ m, r: [Number((h.start + h.amps * m * 60 / 96485 * K.eq(h.metal)).toFixed(3))] }));
    if (e.id === 'water') return p.list.map(m => { const v = h.amps * m * 60 / 96485 / 2 * K.molar(h.t); return { m, r: [Number(v.toFixed(1)), Number((v / 2).toFixed(1))] }; });
    if (e.id === 'distil') return table(12, i => ({ r: [3 * i + 2, 3 * i + 2 < h.part ? K.BOIL[h.first] : 99] }));
    return p.list.map(m => ({ m, r: [Number(K.begins('nitrate', m * 10).toFixed(1))] }));
  })
};
// Where the rings of the best line through the rows of e lie: one ring for a level, a top, a corner or a jump, and two for a line or a curve.
// All of them lie inside the graph, however steep the line is.
function rings(E, e) {
  const p = E.PRACTICALS[e.id], b = E.bestLine(e.id, E.points ? E.points(e.id, e.rows, e.h) : e.rows.map(o => p.point(o, e.h)), e.h), a = p.range(e.rows, e.h), on = x => ({ x, y: b.c + b.m * x });
  const shape = { flat: () => [{ x: a.x / 3, y: b.c }], top: () => [{ x: b.x, y: a.y * 0.8 }], corner: () => [{ x: b.x, y: b.y }], step: () => [{ x: b.x, y: b.y }], curve: () => [{ x: b.x1, y: b.y1 }, { x: b.x2, y: b.y2 }], start: () => [{ x: 0, y: 0 }, on(Math.min(a.x * 0.6, a.y * 0.8 / b.m))], axis: () => [{ x: b.x, y: 0 }, on(a.x * 0.6)] }[p.line || 'start'];
  if (shape) return shape();
  const edge = [a.y0, a.y].map(y => (y - b.c) / b.m).sort((p, q) => p - q), from = Math.max(a.x0, edge[0]), to = Math.min(a.x, edge[1]);   // where the line comes into the graph and leaves it
  return [on(from + (to - from) * 0.2), on(from + (to - from) * 0.8)];
}
// Here the readings do not give the hidden value closely: whole hours move the place where the line meets the axis, the jump lies anywhere between two readings,
// and the gas is still coming slowly at the last reading. So the answer is worked out from the best line, as a student does it.
const BY_LINE = ['plants sprout', 'electro distil', 'rates gas'];
function graphLab(id, rowsOf) {
  const E = use(id + '-lab/src/practicals.js'), K = use(id + '-lab/src/kernel.js'), { PRACTICALS: P } = E;
  return { list: Object.keys(P), real: true, fill: e => {   // real: the readings are the true ones, so the line has to give the answer
    e.rows = rowsOf(e, P, E, K).map(o => Object.assign({ truth: id === 'fluids' && o.r.length < 2 ? o.r[0] : o.r }, o));
    e.line = rings(E, e);
    e.result = answers(P[e.id].answers(e.h)); e.passed = e.finished = true;
    if (BY_LINE.includes(id + ' ' + e.id)) { const best = E.bestLine(e.id, e.rows.map(o => P[e.id].point(o, e.h)), e.h); P[e.id].answers(e.h).forEach(a => { e.result[a.id] = Number(a.from(best, id === 'rates' ? e : e.h).toFixed(a.digits)); }); }
  } };
}
module.exports = DONE;
module.exports.rings = rings;
