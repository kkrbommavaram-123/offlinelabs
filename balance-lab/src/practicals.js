/* The five activities: what can be changed, what stays the same, hidden values, readings, graphs and questions.
   No DOM and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.BalanceKernel || require('./kernel.js');
  const F = root.OfflineFair || require('../../shared/fair.js');
  const between = (rnd, a, b, d = 0) => Number((a + rnd() * (b - a)).toFixed(d));
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
  const most = (list, f) => list.reduce((a, b) => (f(b) > f(a) ? b : a));

  /* A bench is plain data. Things a child can change have the same names as in `choices`.
     seesaw: blocks: how many hang on the child's side; gift: what the present weighs, in blocks
     pulley: rope: cm pulled so far          slope: way: cm the cart has gone up the ramp
     tilt:   angle: of the board, in degrees; extra: this set of surfaces grips a little more or less than usual
     slide:  gone: the block was let go      extra: the same for the floors */
  const LIFT = 20;   // cm: the height of the shelf that the box is lifted to
  const BENCH = {
    seesaw: h => ({ place: 1, loadAt: h.loadAt || 3, parcel: 'gift', gift: h.gift || 4, blocks: 0 }),
    pulley: () => ({ ropes: 1, load: 12, wheels: 'oiled', rope: 0 }),
    slope: () => ({ length: 40, height: 30, load: 12, way: 0 }),
    tilt: h => ({ surface: 'wood', weight: 1, base: 'wood', angle: 0, extra: h.extra || 1 }),
    slide: h => ({ height: 10, floor: 'tiles', weight: 1, gone: false, extra: h.extra || 1 })
  };
  const weighs = b => (b.parcel === 'gift' ? b.gift : { melon: 8, bag: 5 }[b.parcel]);
  const beam = b => ({ blocks: b.blocks, place: b.place, weight: weighs(b), loadAt: b.loadAt });
  const slips = b => K.slipsAt(b, b.extra);
  const slides = b => b.angle >= slips(b);

  /* choices: what the bench lets a child change;  things: the cards of the plan;  change: what the question asks about
     need: readings asked for;  top, tick, major: the axis of the graph
     read(b): what the instrument shows now;  slack: how far off a reading may be;  wait(b): key of what is still to be done */
  const ACTIVITIES = {
    seesaw: {
      choices: { place: [1, 2, 3, 4, 5, 6], loadAt: [2, 3, 4, 6], parcel: ['gift', 'melon', 'bag'] },
      things: ['place', 'loadAt', 'parcel'], change: 'place', need: 4, right: 2, top: 12, tick: 1, major: 2, unit: '', slack: 0,
      make: rnd => { const loadAt = pick(rnd, [2, 3, 4]); return { loadAt, gift: 12 / loadAt }; },
      read: b => b.blocks,
      wait(b) {
        const s = beam(b), n = K.net(s);
        if (!n) return null;
        if (K.blocksFor(b.place, s.weight, b.loadAt) == null) return 'waitNever';
        return n > 0 ? 'waitHeavy' : 'waitLight';
      },
      asks: (rows, h) => [
        { id: 'times', right: rows[0].value * rows[0].place, slack: 0, unit: '' },
        { id: 'parcel', right: rows[0].value * rows[0].place / rows[0].loadAt, slack: 0, unit: '' },
        { id: 'friend', of: ['near', 'far', 'any'], text: 'sit', right: 'near' }]
    },
    pulley: {
      choices: { ropes: [1, 2, 3, 4], load: [6, 12, 18], wheels: ['oiled', 'dry'] },
      things: ['ropes', 'load', 'wheels'], change: 'ropes', need: 4, right: 0, top: 25, tick: 1, major: 5, unit: 'N', slack: 0.65,
      make: () => ({}),
      read: b => K.pulley(b).pull,
      wait: b => (b.rope < LIFT * b.ropes ? 'waitLift' : null),
      asks: rows => [
        { id: 'share', of: ['half', 'quarter', 'same'], text: 'share', right: 'quarter' },
        { id: 'rope', right: LIFT * 4, slack: 1, unit: 'cm' },
        { id: 'free', of: ['yes', 'no'], text: 'opt', right: 'no' }]
    },
    slope: {
      choices: { length: [40, 60, 80, 120], height: [20, 30], load: [6, 12, 18] },
      things: ['length', 'height', 'load'], change: 'length', need: 4, right: 1, top: 20, tick: 1, major: 5, unit: 'N', slack: 0.65,
      make: () => ({}),
      read: b => K.slope(b).pull,
      wait: b => (b.way < b.length ? 'waitTop' : null),
      asks: rows => [
        { id: 'double', of: ['half', 'same', 'twice'], text: 'share', right: 'half' },
        { id: 'straight', right: rows[0].load, slack: 1, unit: 'N' },
        { id: 'road', of: ['easier', 'shorter'], text: 'road', right: 'easier' }]
    },
    tilt: {
      choices: { surface: ['ice', 'tray', 'wood', 'cloth', 'sand'], weight: [1, 2, 3], base: ['wood', 'rubber'] },
      things: ['surface', 'weight', 'base'], change: 'surface', need: 5, right: 2, top: 50, tick: 1, major: 10, unit: '°', slack: 1.1,
      make: rnd => ({ extra: between(rnd, 0.93, 1.07, 3) }),
      read: b => b.angle,
      wait: b => (!slides(b) ? 'waitStill' : b.angle > slips(b) + 2 ? 'waitPast' : null),
      asks: rows => [
        { id: 'grips', of: rows.map(o => o.surface), text: 'surface', right: most(rows, o => o.value).surface },
        { id: 'more', right: most(rows, o => o.value).value - most(rows, o => -o.value).value, slack: 1, unit: '°' },
        { id: 'shoes', of: ['rubber', 'smooth', 'socks'], text: 'shoes', right: 'rubber' }]
    },
    slide: {
      choices: { height: [10, 20, 30, 40], floor: ['tiles', 'mat', 'grass'], weight: [1, 2, 3] },
      things: ['height', 'floor', 'weight'], change: 'height', need: 4, right: 1, top: 160, tick: 5, major: 20, unit: 'cm', slack: 2.1,
      make: rnd => ({ extra: between(rnd, 0.95, 1.08, 3) }),
      read: b => (b.gone ? K.onFloor(b, b.extra) : 0),
      wait: b => (b.gone ? null : 'waitGo'),
      asks: rows => {
        const each = rows.reduce((a, o) => a + o.value, 0) / rows.reduce((a, o) => a + o.height, 0);
        return [
          { id: 'fifty', right: each * 50, slack: Math.max(5, each * 4), unit: 'cm' },
          { id: 'stop', of: ['rub', 'tired', 'heavy'], text: 'stop', right: 'rub' },
          { id: 'never', of: ['ever', 'soon'], text: 'never', right: 'ever' }];
      }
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
    if (id === 'pulley') o.rope = b.rope;
    return o;
  }
  const about = Object.fromEntries(ORDER.map(id => [id, ACTIVITIES[id].change]));   // what each line is about
  const misread = (id, b, value) => Math.abs(value - ACTIVITIES[id].read(b)) > ACTIVITIES[id].slack + 1e-9;
  /* Things that changed although they should stay the same: the reading does not count. A test is compared with the first one.
     On the seesaw it is compared with the bench as it was given, because some other set-ups balance at too few marks. */
  const unfair = (id, rows, o, h) => F.slips(keep(ACTIVITIES[id]), id === 'seesaw' ? BENCH.seesaw(h) : rows.find(r => !r.slips), o);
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

  const api = { ACTIVITIES, ORDER, BENCH, LIFT, weighs, beam, slips, slides, about, keep, check, plan, row, misread, unfair, counted, missing, sorted, wrong, drawnRight, drawnStart, asks, right };
  root.BalancePracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
