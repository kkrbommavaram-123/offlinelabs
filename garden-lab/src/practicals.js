/* The five activities: what can be changed, what stays the same, hidden values, readings, graphs and questions.
   No DOM and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.GardenKernel || require('./kernel.js');
  const F = root.OfflineFair || require('../../shared/fair.js');
  const between = (rnd, a, b, d = 0) => Number((a + rnd() * (b - a)).toFixed(d));

  /* A bench is plain data. Things a child can change have the same names as in `choices`.
     day: days since the bean was sown;  on: the waiting is over, or the water has been poured
     extra: these plants, this twig, this soil or this heap does a little more or less than usual */
  const LAST = 20;   // the calendar of the first activity ends here
  const BENCH = {
    sprout: () => ({ warm: 15, water: 'damp', light: 'window', day: 0 }),
    grow: h => ({ light: 'window', water: 'plenty', on: false, extra: h.extra || 1 }),
    drink: h => ({ leaves: 2, wind: 'still', place: 'sunny', on: false, extra: h.extra || 1 }),
    soil: h => ({ soil: 'sand', deep: 10, pour: 200, on: false, extra: h.extra || 1 }),
    rot: h => ({ stuff: 'peel', water: 'damp', air: 'warm', on: false, extra: h.extra || 1 })
  };
  const shows = b => b.day >= K.comesUp(b);   // the bean has come up
  const sixteen = o => o.value * 16 / o.leaves;   // what 16 leaves drink, from one line of the table

  /* choices: what the bench lets a child change;  things: the cards of the plan;  change: what the question asks about
     need: readings asked for;  top, tick, major: the axis of the graph
     read(b): what the instrument shows now;  slack: how far off a reading may be;  wait(b): key of what is still to be done */
  const ACTIVITIES = {
    sprout: {
      choices: { warm: [15, 20, 25, 30], water: ['damp', 'dry'], light: ['window', 'cupboard'] },
      things: ['warm', 'water', 'light'], change: 'warm', need: 4, right: 2, top: 20, tick: 1, major: 5, unit: '', slack: 0,
      make: () => ({}),
      read: b => b.day,
      wait: b => (b.water === 'dry' && b.day >= LAST ? 'waitDry' : !shows(b) ? 'waitDay' : b.day > K.comesUp(b) ? 'waitPast' : null),
      asks: rows => [
        { id: 'sooner', right: rows.find(o => o.warm === 15).value - rows.find(o => o.warm === 30).value, slack: 0, unit: '' },
        { id: 'light', of: ['yes', 'no'], text: 'opt', right: 'no' },
        { id: 'when', of: ['cold', 'warm'], text: 'sow', right: 'warm' }]
    },
    grow: {
      choices: { light: ['dark', 'shade', 'window', 'sun'], water: ['plenty', 'little'] },
      things: ['light', 'water'], change: 'light', need: 4, right: 1, top: 30, tick: 1, major: 5, unit: 'cm', slack: 0.8,
      make: rnd => ({ extra: between(rnd, 0.94, 1.06, 3) }),
      read: b => (b.on ? K.height(b, b.extra) : K.SMALL),
      wait: b => (b.on ? null : 'waitWeeks'),
      asks: rows => [
        { id: 'more', right: rows.find(o => o.light === 'dark').value - rows.find(o => o.light === 'sun').value, slack: 1, unit: 'cm' },
        { id: 'best', of: ['dark', 'sun'], text: 'plant', right: 'sun' },
        { id: 'why', of: ['light', 'water', 'happy'], text: 'stretch', right: 'light' }]
    },
    drink: {
      choices: { leaves: [2, 4, 6, 8], wind: ['still', 'windy'], place: ['sunny', 'shady'] },
      things: ['leaves', 'wind', 'place'], change: 'leaves', need: 4, right: 0, top: 20, tick: 1, major: 5, unit: 'mL', slack: 0.8,
      make: rnd => ({ extra: between(rnd, 0.92, 1.08, 3) }),
      read: b => (b.on ? K.drunk(b, b.extra) : 0),
      wait: b => (b.on ? null : 'waitNight'),
      asks: rows => [
        // Any line of the child's own table may be used, or several of them: the answers from single lines are the limits
        { id: 'sixteen', right: 16 * rows.reduce((a, o) => a + o.value, 0) / rows.reduce((a, o) => a + o.leaves, 0), low: Math.min(...rows.map(sixteen)), high: Math.max(...rows.map(sixteen)), slack: 1, unit: 'mL' },
        { id: 'where', of: ['air', 'stay', 'root'], text: 'goes', right: 'air' },
        { id: 'tree', of: ['cup', 'bottle', 'buckets'], text: 'tree', right: 'buckets' }]
    },
    soil: {
      choices: { soil: ['stones', 'sand', 'loam', 'clay'], deep: [10, 15], pour: [200, 300] },
      things: ['soil', 'deep', 'pour'], change: 'soil', need: 4, right: 1, top: 300, tick: 10, major: 50, unit: 'mL', slack: 6,
      make: rnd => ({ extra: between(rnd, 0.93, 1.07, 3) }),
      read: b => (b.on ? K.through(b, b.extra) : 0),
      wait: b => (b.on ? null : 'waitPour'),
      asks: rows => [
        { id: 'kept', right: rows[0].pour - rows.find(o => o.soil === 'clay').value, slack: 3, unit: 'mL' },
        { id: 'gaps', of: ['gaps', 'heavy', 'colour'], text: 'fast', right: 'gaps' },
        { id: 'dry', of: ['sand', 'loam'], text: 'soil', right: 'loam' }]
    },
    rot: {
      choices: { stuff: ['peel', 'leaf', 'paper', 'bag'], water: ['damp', 'dry'], air: ['warm', 'cold'] },
      things: ['stuff', 'water', 'air'], change: 'stuff', need: 4, right: 2, top: 100, tick: 2, major: 20, unit: 'g', slack: 1.1,
      make: rnd => ({ extra: between(rnd, 0.95, 1.05, 3) }),
      read: b => (b.on ? K.left(b, b.extra) : 100),
      wait: b => (b.on ? null : 'waitBury'),
      asks: rows => [
        { id: 'gone', right: 100 - rows.find(o => o.stuff === 'peel').value, slack: 1, unit: 'g' },
        { id: 'who', of: ['tiny', 'sun', 'stones'], text: 'eater', right: 'tiny' },
        { id: 'bag', of: ['again', 'bury', 'burn'], text: 'bag', right: 'again' }]
    }
  };
  const ORDER = Object.keys(ACTIVITIES);
  const keep = p => p.things.filter(v => v !== p.change);
  const check = (p, marks) => F.plan(p.things, p.change, marks);
  const plan = p => Object.fromEntries(p.things.map(v => [v, v === p.change ? 'change' : 'same']));

  // One line of the table, from the bench and what the child read
  function row(id, b, value) {
    const p = ACTIVITIES[id], o = { value };
    Object.keys(p.choices).forEach(v => { o[v] = b[v]; });
    return o;
  }
  const about = Object.fromEntries(ORDER.map(id => [id, ACTIVITIES[id].change]));   // what each line is about
  const misread = (id, b, value) => Math.abs(value - ACTIVITIES[id].read(b)) > ACTIVITIES[id].slack + 1e-9;
  // Things that changed although they should stay the same: the reading does not count. A test is compared with the first one.
  const unfair = (id, rows, o) => F.slips(keep(ACTIVITIES[id]), rows.find(r => !r.slips), o);
  const rounded = (id, x) => Number(x.toFixed(ACTIVITIES[id].digits || 0));
  const counted = rows => rows.filter(o => !o.slips);
  const missing = (id, rows) => (counted(rows).length < ACTIVITIES[id].need ? 'more' : null);
  // Lines stand in the order of the choices, so that the graph shows a pattern
  const sorted = (id, rows) => { const all = ACTIVITIES[id].choices[about[id]]; return rows.slice().sort((x, y) => all.indexOf(x[about[id]]) - all.indexOf(y[about[id]])); };

  // ---------- the graph: which bars are not right yet, as positions in `drawn` ----------
  const wrong = (id, rows, drawn) => counted(rows).map((o, i) => i).filter(i => !(Math.abs((drawn[i] || 0) - counted(rows)[i].value) <= ACTIVITIES[id].tick * 0.75 + 1e-9));
  const drawnRight = (id, rows) => counted(rows).map(o => Math.round(o.value / ACTIVITIES[id].tick) * ACTIVITIES[id].tick);
  const drawnStart = (id, rows) => counted(rows).map(() => 0);

  // ---------- the questions at the end ----------
  const asks = (id, rows, h) => ACTIVITIES[id].asks(counted(rows), h);
  // A number may lie between `low` and `high` when a question has more than one good way to its answer
  const ends = q => (q.high === undefined ? [q.right, q.right] : [q.low, q.high]);
  const right = (q, a) => (q.of ? a === q.right : a !== '' && a != null && Number(a) >= ends(q)[0] - q.slack - 1e-9 && Number(a) <= ends(q)[1] + q.slack + 1e-9);

  const api = { ACTIVITIES, ORDER, BENCH, LAST, shows, about, rounded, keep, check, plan, row, misread, unfair, counted, missing, sorted, wrong, drawnRight, drawnStart, asks, right };
  root.GardenPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
