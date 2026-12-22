/* The five kitchen activities: what can be changed, what stays the same, hidden values, readings, graphs and questions.
   No DOM and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.KitchenKernel || require('./kernel.js');
  const F = root.OfflineFair || require('../../shared/fair.js');
  const between = (rnd, a, b, d = 0) => Number((a + rnd() * (b - a)).toFixed(d));
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
  const most = (list, f) => list.reduce((a, b) => (f(b) > f(a) ? b : a));
  const PARTS = ['iron', 'sand', 'salt'], PAPERS = ['red', 'blue', 'turmeric'], KINDS = ['acid', 'neither', 'base'];

  /* A bench is plain data. Things a child can change have the same names as in `choices`.
     filter: ran: the water has gone through; level: cm of water in the tube
     sort:   s: what is where (kernel); pan: the part on the scale
     wire:   thing: null leaves the gap open
     colour: used: how changed the papers were before this liquid, or null for new strips; dipped: the liquid is on them
     heat:   pot: ice, water and steam (kernel); goal: minutes at which the flame waits, or null; place: metres above the sea */
  const BENCH = {
    filter: h => ({ filter: 'none', mud: 2, cups: 1, soil: h.soil || 1, ran: false, level: 0 }),
    sort: h => ({ s: K.mixture(h.mix || { iron: 8, sand: 15, salt: 10 }), pan: null }),
    wire: () => ({ thing: null, cells: 2, lamps: 1 }),
    colour: h => ({ liquid: 'lemon', drops: 2, strips: 'new', used: null, dipped: false, mystery: h.mystery || null }),
    heat: h => ({ flame: 'medium', ice: 200, place: h.place || 0, pot: K.pot(200), goal: null })
  };
  const boils = b => K.boilsAt(b.place), minutes = b => Math.round(b.pot.t / 6) / 10;
  const ntu = b => K.cloudiness(b, b.soil), real = b => (b.liquid === 'mystery' ? b.mystery : b.liquid);
  const papers = b => PAPERS.map((q, i) => (b.dipped ? K.paperNow(q, K.pH(real(b)), b.drops, b.used ? b.used[i] : null) : b.used ? b.used[i] : 0));
  // What the needle tells. Water does carry electricity, so a needle that seems still must not make it an insulator.
  const passes = b => { const I = K.circuit(b).mA; return I > 20 ? 'wire.yes' : I >= 5 ? 'wire.little' : K.THINGS[b.thing].need ? 'wire.wet' : 'wire.no'; };
  const turned = b => papers(b).map(f => (f > 0.45 ? 1 : 0));   // 1: the paper shows its other colour

  /* choices: what the bench lets a child change;  things: the cards of the plan;  change: what the question asks about
     need: readings asked for;  graph: bars, flat (two level lines) or shelf (three groups);  top, tick: the axis of the bars
     read(b): what the instrument shows now;  slack: how far off a reading may be;  wait(b): key of what is still to be done */
  const ACTIVITIES = {
    filter: {
      choices: { filter: ['none', 'cloth', 'cotton', 'sand', 'paper'], mud: [1, 2, 3], cups: [1, 2] },
      things: ['filter', 'mud', 'cups'], change: 'filter', need: 4, right: 2, graph: 'bars', top: 60, tick: 2, major: 10, unit: 'cm', slack: 0.6,
      make: rnd => ({ soil: between(rnd, 0.85, 1.15, 2) }),
      read: b => b.level,
      wait(b) {
        if (!b.ran) return 'waitFilter';
        const d = K.seeDepth(ntu(b));
        if (b.level < Math.min(K.TUBE, Math.min(d * 0.75, d - 1))) return 'waitSee';
        return b.level > Math.max(d * 1.25, d + 1) ? 'waitGone' : null;
      },
      // Two very clear waters can both fill the tube. The clearer one counts, and the other is not offered as an answer.
      asks: rows => { const top = most(rows, o => -K.cloudiness(o)); return [
        { id: 'clear', of: rows.filter(o => o === top || o.value < top.value).map(o => o.filter), text: 'filter', right: top.filter },
        { id: 'deeper', right: most(rows, o => o.value).value - most(rows, o => -o.value).value, slack: 1 },
        { id: 'drink', of: ['yes', 'no'], text: 'drink', right: 'no' }]; }
    },
    sort: {
      choices: {}, things: PARTS, tools: { iron: 'magnet', sand: 'filter', salt: 'heat' }, need: 3, right: 1, graph: 'bars', top: 30, tick: 1, major: 5, unit: 'g', slack: 1,
      make: rnd => ({ mix: { iron: between(rnd, 5, 10), sand: between(rnd, 12, 20), salt: between(rnd, 6, 12) } }),
      read: b => Math.min(32, K.weigh(b.s, b.pan).mass),
      wait(b) {
        if (!b.pan) return 'waitPan';
        const w = K.weigh(b.s, b.pan);
        return w.mass < 0.3 ? 'waitEmpty.' + b.pan : w.water > 0.5 ? 'waitWet' : null;
      },
      asks: rows => [
        { id: 'total', right: rows.reduce((a, o) => a + o.value, 0), slack: 1 },
        { id: 'most', of: PARTS, text: 'part', right: most(rows, o => o.value).part }]
    },
    wire: {
      choices: { thing: ['nail', 'spoon', 'coin', 'foil', 'pencil', 'ruler', 'stick', 'rubber', 'glass', 'paper'], cells: [1, 2, 3], lamps: [1, 2] },
      extra: ['saltwater', 'water'],   // Explore only: a little current goes through, too little for the lamp
      things: ['thing', 'cells', 'lamps'], change: 'thing', need: 6, right: 0, graph: 'bars', top: 400, tick: 10, major: 100, unit: 'mA', slack: 11,
      make: () => ({}),
      read: b => K.circuit(b).mA,
      wait: b => (b.thing ? null : 'waitThing'),
      asks: rows => [
        { id: 'through', right: rows.filter(o => o.value > 20).length, slack: 0 },
        { id: 'made', of: ['metal', 'wood', 'plastic'], text: 'made', right: 'metal' },
        { id: 'socket', of: ['yes', 'no'], text: 'socket', right: 'no' }]
    },
    colour: {
      choices: { liquid: ['lemon', 'vinegar', 'curd', 'water', 'sugar', 'salt', 'soda', 'soap'], drops: [1, 2, 3], strips: ['new', 'used'] },
      extra: ['tamarind', 'lime'],
      things: ['liquid', 'drops', 'strips'], change: 'liquid', need: 6, right: 2, graph: 'shelf',
      make: rnd => ({ mystery: pick(rnd, ['tamarind', 'lime', 'sugar', 'vinegar', 'soap']) }),
      read: turned,
      wait: b => (b.dipped ? null : 'waitDip'),
      asks: (rows, h) => [
        { id: 'mystery', of: KINDS, text: 'kind', right: K.kind(h.mystery) },
        { id: 'brown', of: KINDS, text: 'kind', right: 'base' },
        { id: 'taste', of: ['yes', 'no'], text: 'taste', right: 'no' }]
    },
    heat: {
      choices: { flame: ['low', 'medium', 'high'], ice: [100, 200, 300] },
      places: [0, 1500, 4000],
      things: ['time', 'flame', 'ice'], change: 'time', need: 8, right: 1, graph: 'flat', top: 110, tick: 5, unit: '°C', slack: 1.1, step: 2,
      make: rnd => ({ place: between(rnd, 0, 20) * 100 }),
      read: b => b.pot.T,
      wait: b => (b.goal != null && b.pot.t < b.goal * 60 - 0.01 ? 'waitFlame' : null),
      asks: (rows, h) => [
        { id: 'melt', right: 0, slack: 2 }, { id: 'boil', right: K.boilsAt(h.place), slack: 2 },
        { id: 'where', of: ['melts', 'lost', 'hotter'], text: 'where', right: 'melts' }]
    }
  };
  const ORDER = Object.keys(ACTIVITIES);
  const keep = p => (p.change ? p.things.filter(v => v !== p.change) : []);

  // The plan. For the mixture it is a tool for each part, for the others it is the fair test.
  function check(p, marks) {
    if (p.change) return F.plan(p.things, p.change, marks);
    if (p.things.some(v => !marks[v])) return 'toolEmpty';
    const wrong = p.things.find(v => marks[v] !== p.tools[v]);
    return wrong ? 'tool.' + wrong : null;
  }
  const plan = p => Object.fromEntries(p.things.map(v => [v, p.change ? (v === p.change ? 'change' : 'same') : p.tools[v]]));

  // One line of the table, from the bench and what the child read
  function row(id, b, value) {
    const p = ACTIVITIES[id], o = { value, truth: p.read(b) };
    Object.keys(p.choices).forEach(v => { o[v] = b[v]; });
    if (id === 'sort') o.part = b.pan;
    if (id === 'colour') o.real = real(b);
    if (id === 'heat') { o.time = minutes(b); o.stage = K.stage(b.pot, boils(b)); }
    return o;
  }
  const about = { filter: 'filter', sort: 'part', wire: 'thing', colour: 'liquid', heat: 'time' };   // what each line is about
  const misread = (id, b, value) => (id === 'colour' ? value.some((v, i) => v !== turned(b)[i]) : Math.abs(value - ACTIVITIES[id].read(b)) > ACTIVITIES[id].slack);
  // Things that changed although they should stay the same: the reading does not count
  const slips = (id, rows, o) => F.slips(keep(ACTIVITIES[id]), rows.find(r => !r.slips), o);
  const counted = rows => rows.filter(o => !o.slips);
  // What is still missing before the graph: null, 'more', or the key of what to look for
  function missing(id, rows) {
    const p = ACTIVITIES[id], good = counted(rows), n = s => good.filter(o => o.stage === s).length;
    if (id === 'colour' && good.length >= p.need && !good.some(o => o.liquid === 'mystery')) return 'needMystery';
    if (id === 'wire' && good.length >= p.need && new Set(good.map(o => o.value > 20)).size < 2) return 'needBoth';
    if (id === 'heat' && n('melting') < 2) return 'needMelting';
    if (id === 'heat' && n('boiling') < 2) return 'needBoiling';
    return good.length < p.need ? 'more' : null;
  }

  // ---------- the graph ----------
  const levels = rows => ['melting', 'boiling'].map(s => { const l = counted(rows).filter(o => o.stage === s).map(o => o.value); return l.reduce((a, b) => a + b, 0) / l.length; });
  // Which bars, lines or cards are not right yet, as positions in `drawn`
  function wrong(id, rows, drawn) {
    const p = ACTIVITIES[id], good = counted(rows);
    if (p.graph === 'bars') return good.map((o, i) => i).filter(i => !(Math.abs((drawn[i] || 0) - good[i].value) <= p.tick * 0.75 + 1e-9));
    if (p.graph === 'flat') return levels(rows).map((v, i) => i).filter(i => !(Math.abs(drawn[i] - levels(rows)[i]) <= 3));
    return good.map((o, i) => i).filter(i => drawn[i] !== K.kind(good[i].real));
  }
  const drawnRight = (id, rows) => { const p = ACTIVITIES[id]; return p.graph === 'flat' ? levels(rows).map(v => Math.round(v)) : counted(rows).map(o => (p.graph === 'bars' ? Math.round(o.value / p.tick) * p.tick : K.kind(o.real))); };
  const drawnStart = (id, rows) => (ACTIVITIES[id].graph === 'flat' ? [30, 60] : counted(rows).map(() => (ACTIVITIES[id].graph === 'bars' ? 0 : null)));

  // ---------- the questions at the end ----------
  const asks = (id, rows, h) => ACTIVITIES[id].asks(counted(rows), h);
  const right = (q, a) => (q.of ? a === q.right : a !== '' && a != null && Math.abs(Number(a) - q.right) <= q.slack + 1e-9);

  const api = { ACTIVITIES, ORDER, BENCH, PARTS, PAPERS, KINDS, about, boils, minutes, ntu, real, papers, passes, turned, keep, check, plan, row, misread, slips, counted, missing, levels, wrong, drawnRight, drawnStart, asks, right };
  root.KitchenPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
