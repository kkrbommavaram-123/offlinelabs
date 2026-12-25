/* The five activities: what can be changed, what stays the same, hidden values, readings, graphs and questions.
   No DOM and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.GlowKernel || require('./kernel.js');
  const F = root.OfflineFair || require('../../shared/fair.js');
  const between = (rnd, a, b, d = 0) => Number((a + rnd() * (b - a)).toFixed(d));
  const most = (list, f) => list.reduce((a, b) => (f(b) > f(a) ? b : a));

  /* A bench is plain data. Things a child can change have the same names as in `choices`.
     on: the lamp is on, the string has been plucked, or the thunder has been heard
     extra: these sheets let a little more or less light through than usual, or this string shakes a little faster or slower */
  const BENCH = {
    cast: () => ({ gap: 30, wall: 60, toy: 'bird', on: false }),
    sheet: h => ({ sheet: 'plastic', layers: 1, lamp: 20, on: false, extra: h.extra || 1 }),
    mirrors: () => ({ angle: 90, toy: 'bird', place: 'far' }),
    string: h => ({ long: 60, pull: 'tight', thick: 'thin', on: false, extra: h.extra || 1 }),
    thunder: () => ({ far: 1, flash: 'big', air: 'warm', on: false })
  };

  /* choices: what the bench lets a child change;  things: the cards of the plan;  change: what the question asks about
     need: readings asked for;  top, tick, major: the axis of the graph;  digits: decimals of a reading
     read(b): what the instrument shows now;  slack: how far off a reading may be;  wait(b): key of what is still to be done */
  const ACTIVITIES = {
    cast: {
      choices: { gap: [10, 15, 20, 30], toy: ['bird', 'cat'], wall: [60, 75] },
      things: ['gap', 'toy', 'wall'], change: 'gap', need: 4, right: 0, top: 50, tick: 1, major: 10, unit: 'cm', slack: 0.8,
      make: () => ({}),
      read: b => (b.on ? K.shadow(b) : 0),
      wait: b => (b.on ? null : 'waitTorch'),
      asks: rows => [
        { id: 'half', of: ['half', 'same', 'twice'], text: 'share', right: 'twice' },
        { id: 'touch', right: K.TOY[rows[0].toy], slack: 0.8, unit: 'cm' },
        { id: 'giant', of: ['lamp', 'wall'], text: 'giant', right: 'lamp' }]
    },
    sheet: {
      choices: { sheet: ['plastic', 'tracing', 'cloth', 'paper', 'card'], layers: [1, 2], lamp: [20, 30] },
      things: ['sheet', 'layers', 'lamp'], change: 'sheet', need: 5, right: 0, top: 100, tick: 2, major: 20, unit: '', slack: 1.6,
      make: rnd => ({ extra: between(rnd, 0.93, 1.07, 3) }),
      read: b => (b.on ? K.meter(b, b.extra) : 0),
      wait: b => (b.on ? null : 'waitTorch'),
      asks: rows => [
        { id: 'less', right: most(rows, o => o.value).value - rows.find(o => o.sheet === 'paper').value, slack: 1, unit: '' },
        { id: 'dark', of: rows.map(o => o.sheet), text: 'sheet', right: 'card' },
        { id: 'window', of: ['clear', 'frost', 'board'], text: 'window', right: 'frost' }]
    },
    mirrors: {
      choices: { angle: [180, 90, 60, 45, 30], toy: ['bird', 'cat'], place: ['near', 'far'] },
      things: ['angle', 'toy', 'place'], change: 'angle', need: 4, right: 0, top: 12, tick: 1, major: 2, unit: '', slack: 0,
      make: () => ({}),
      read: b => K.seen(b.angle),
      wait: () => null,
      asks: rows => [
        { id: 'times', right: rows[0].value * rows[0].angle, slack: 0, unit: '' },
        { id: 'next', right: K.seen(36), slack: 0, unit: '' },
        { id: 'why', of: ['bounce', 'grow', 'glass'], text: 'many', right: 'bounce' }]
    },
    string: {
      choices: { long: [20, 30, 40, 60], pull: ['tight', 'loose'], thick: ['thin', 'thick'] },
      things: ['long', 'pull', 'thick'], change: 'long', need: 4, right: 2, top: 700, tick: 20, major: 100, unit: '', slack: 6,
      make: rnd => ({ extra: between(rnd, 0.95, 1.05, 3) }),
      read: b => (b.on ? K.shakes(b, b.extra) : 0),
      wait: b => (b.on ? null : 'waitPluck'),
      asks: rows => [
        { id: 'half', of: ['half', 'same', 'twice'], text: 'count', right: 'twice' },
        { id: 'high', of: ['higher', 'lower', 'louder'], text: 'note', right: 'higher' },
        { id: 'short', right: 2 * rows.find(o => o.long === 20).value, slack: 60, unit: '' }]
    },
    thunder: {
      choices: { far: [1, 2, 3, 4], air: ['warm', 'cold'], flash: ['big', 'small'] },
      things: ['far', 'air', 'flash'], change: 'far', need: 4, right: 1, top: 14, tick: 0.5, major: 2, unit: 's', slack: 0.55, digits: 1,
      make: () => ({}),
      read: b => (b.on ? K.delay(b) : 0),
      wait: b => (b.on ? null : 'waitStorm'),
      asks: rows => [
        { id: 'each', right: rows.reduce((a, o) => a + o.value, 0) / rows.reduce((a, o) => a + o.far, 0), slack: 0.5, unit: 's' },
        { id: 'first', of: ['light', 'later', 'eyes'], text: 'first', right: 'light' },
        { id: 'safe', of: ['inside', 'tree', 'field'], text: 'safe', right: 'inside' }]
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
  root.GlowPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
