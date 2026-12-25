/* The five activities: what can be changed, what stays the same, hidden values, readings, graphs and questions.
   No DOM and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.PushKernel || require('./kernel.js');
  const F = root.OfflineFair || require('../../shared/fair.js');
  const between = (rnd, a, b, d = 0) => Number((a + rnd() * (b - a)).toFixed(d));
  const most = (list, f) => list.reduce((a, b) => (f(b) > f(a) ? b : a));

  /* A bench is plain data. Things a child can change have the same names as in `choices`.
     on: the test has been done, and the instrument shows its result
     extra: this magnet is a little stronger or weaker than usual, or this band pushes a little more or less */
  const BENCH = {
    stick: h => ({ thing: 'nail', magnet: 'strong', sheet: 'bare', on: false, extra: h.extra || 1 }),
    cards: h => ({ cards: 0, magnet: 'strong', clip: 'small', on: false, extra: h.extra || 1 }),
    boat: () => ({ base: 8, side: 2, water: 'fresh', on: false }),
    chute: () => ({ size: 20, toy: 'light', high: 3, on: false }),
    band: h => ({ back: 4, floor: 'smooth', car: 'empty', on: false, extra: h.extra || 1 })
  };

  /* choices: what the bench lets a child change;  things: the cards of the plan;  change: what the question asks about
     need: readings asked for;  top, tick, major: the axis of the graph;  digits: decimals of a reading
     read(b): what the instrument shows now;  slack: how far off a reading may be;  wait: key of what is still to be done */
  const ACTIVITIES = {
    stick: {
      choices: { thing: ['nail', 'tin', 'foil', 'wire', 'wood', 'plastic'], magnet: ['strong', 'weak'], sheet: ['bare', 'paper'] },
      things: ['thing', 'magnet', 'sheet'], change: 'thing', need: 6, right: 2, top: 5, tick: 0.1, major: 1, unit: 'N', slack: 0.15, digits: 1,
      make: rnd => ({ extra: between(rnd, 0.93, 1.07, 3) }),
      read: b => (b.on ? K.force(b, b.extra) : 0), wait: 'waitPull',
      asks: rows => [
        { id: 'many', right: rows.filter(o => o.value > 0.3).length,   // the weakest real pull is 0.8 N, and a child may read nothing as 0.1
          slack: 0, unit: '' },
        { id: 'metal', of: ['all', 'some', 'none'], text: 'metal', right: 'some' },
        { id: 'pins', of: ['magnet', 'fingers', 'water'], text: 'pins', right: 'magnet' }]
    },
    cards: {
      choices: { cards: [0, 1, 2, 3, 4], magnet: ['strong', 'weak'], clip: ['small', 'big'] },
      things: ['cards', 'magnet', 'clip'], change: 'cards', need: 4, right: 1, top: 20, tick: 1, major: 5, unit: '', slack: 0,
      make: rnd => ({ extra: between(rnd, 0.93, 1.07, 3) }),
      read: b => (b.on ? K.clips(b, b.extra) : 0), wait: 'waitDip',
      asks: rows => [
        { id: 'less', right: most(rows, o => -o.cards).value - most(rows, o => o.cards).value, slack: 0, unit: '' },
        { id: 'book', of: ['none', 'same', 'more'], text: 'hang', right: 'none' },
        { id: 'fridge', of: ['strong', 'weak', 'cold'], text: 'fridge', right: 'strong' }]
    },
    boat: {
      choices: { base: [6, 8, 10, 12], side: [2, 3], water: ['fresh', 'salty'] },
      things: ['base', 'side', 'water'], change: 'base', need: 4, right: 1, top: 60, tick: 1, major: 10, unit: '', slack: 0,
      make: () => ({}),
      read: b => (b.on ? K.carries(b) : 0), wait: 'waitLoad',
      asks: rows => [
        { id: 'more', right: most(rows, o => o.base).value - most(rows, o => -o.base).value, slack: 0, unit: '' },
        { id: 'why', of: ['water', 'light', 'air'], text: 'floats', right: 'water' },
        { id: 'clay', of: ['bowl', 'ball', 'cut'], text: 'clay', right: 'bowl' }]
    },
    chute: {
      choices: { size: [10, 20, 30, 40], toy: ['light', 'heavy'], high: [2, 3] },
      things: ['size', 'toy', 'high'], change: 'size', need: 4, right: 0, top: 4, tick: 0.1, major: 1, unit: 's', slack: 0.15, digits: 1,
      make: () => ({}),
      read: b => (b.on ? K.fall(b) : 0), wait: 'waitDrop',
      asks: rows => [
        { id: 'longer', right: most(rows, o => o.size).value - most(rows, o => -o.size).value, slack: 0.05, unit: 's' },
        { id: 'why', of: ['air', 'weight', 'string'], text: 'slow', right: 'air' },
        { id: 'moon', of: ['slow', 'fast', 'up'], text: 'moon', right: 'fast' }]
    },
    band: {
      choices: { back: [2, 4, 6, 8], floor: ['smooth', 'carpet'], car: ['empty', 'full'] },
      things: ['back', 'floor', 'car'], change: 'back', need: 4, right: 2, top: 300, tick: 10, major: 50, unit: 'cm', slack: 2,
      make: rnd => ({ extra: between(rnd, 0.93, 1.07, 3) }),
      read: b => (b.on ? K.roll(b, b.extra) : 0), wait: 'waitGo',
      asks: rows => [
        { id: 'times', of: ['same', 'twice', 'four'], text: 'way', right: 'four' },
        { id: 'further', right: most(rows, o => o.back).value - most(rows, o => -o.back).value, slack: 2, unit: 'cm' },
        { id: 'stop', of: ['rub', 'self', 'back'], text: 'stop', right: 'rub' }]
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
  const right = (q, a) => (q.of ? a === q.right : a !== '' && a != null && Math.abs(Number(a) - q.right) <= q.slack + 1e-9);

  const api = { ACTIVITIES, ORDER, BENCH, about, rounded, keep, check, plan, row, misread, unfair, counted, missing, sorted, wrong, drawnRight, drawnStart, asks, right };
  root.PushPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
