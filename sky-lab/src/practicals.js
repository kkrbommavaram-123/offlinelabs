/* The five activities: what can be changed, what stays the same, readings, graphs and questions.
   No DOM and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.SkyKernel || require('./kernel.js');
  const F = root.OfflineFair || require('../../shared/fair.js');
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
  const most = (list, f) => list.reduce((a, b) => (f(b) > f(a) ? b : a));

  /* A bench is plain data. Things a child can change have the same names as in `choices`. `h` is what this investigation started with.
     season: aim: height of the pointer      tilt: spin: hours that the Earth has turned since midnight
     eclipse: pass: how far the Moon is along its path, 0 to 20; high: km above the line */
  const BENCH = {
    shadow: h => Object.assign({ hour: 8, stick: 100, place: 'delhi', month: 'mar' }, h),
    season: h => Object.assign({ month: 'feb', place: 'delhi', hour: 12, aim: 20 }, h),
    tilt: h => Object.assign({ lean: K.LEAN, place: 'london', month: 'jun', spin: 0 }, h),
    moon: h => Object.assign({ day: 0, place: 'delhi' }, h),
    eclipse: h => Object.assign({ high: 0, moon: 'full', far: 'near', pass: 0 }, h)
  };
  const lat = b => K.PLACES[b.place][0], dec = b => K.overhead(K.season(b.month), b.lean);
  const sun = b => K.sun(lat(b), dec(b), b.hour);
  const TAPE = 240, FULL = 24, MIDDLE = 10;   // the length of the tape in cm, one turn in hours, the middle of the Moon's path
  const PLACES = Object.keys(K.PLACES);
  // Set-ups in which the shadow is on the tape at every hour asked for
  const long = ['delhi', 'mexico', 'nairobi', 'sydney'].flatMap(place => ['mar', 'jun', 'sep', 'dec'].map(month => ({ place, month })))
    .filter(h => K.shadow(100, sun(Object.assign({ hour: 8 }, h)).height) <= TAPE && K.sun(lat(h), dec(h), 8).height > 0);

  /* choices: what the bench lets a child change;  things: the cards of the plan;  change: what the question asks about
     free: the same thing as a slider in Play [from, to, step]
     need: readings asked for;  top, tick, major: the axis of the graph
     read(b): what the instrument shows now;  slack: how far off a reading may be;  wait(b): key of what is still to be done */
  const ACTIVITIES = {
    shadow: {
      choices: { hour: [8, 10, 12, 14, 16], stick: [50, 100], place: PLACES, month: ['mar', 'jun', 'sep', 'dec'] }, free: [5, 19, 1],
      things: ['hour', 'stick', 'place', 'month'], change: 'hour', need: 5, right: 1, top: 240, tick: 5, major: 40, unit: 'cm', slack: 2.1,
      make: rnd => pick(rnd, long),
      read: b => K.shadow(b.stick, sun(b).height) || 0,
      wait: b => { const h = sun(b).height; return h <= 0 ? 'waitNight' : K.shadow(b.stick, h) > TAPE ? 'waitLong' : null; },
      asks: () => [
        { id: 'short', of: ['morning', 'noon', 'evening'], text: 'when', right: 'noon' },
        { id: 'side', of: ['east', 'west'], text: 'side', right: 'west' },
        { id: 'pair', right: 16, also: 4, slack: 0, unit: ':00' }]
    },
    season: {
      choices: { month: ['feb', 'apr', 'jun', 'aug', 'oct', 'dec'], place: PLACES, hour: [9, 12, 15] },
      things: ['month', 'place', 'hour'], change: 'month', need: 6, right: 1, top: 90, tick: 1, major: 10, unit: '°', slack: 1.1,
      make: rnd => ({ place: pick(rnd, ['london', 'delhi', 'sydney']) }),
      read: b => b.aim,
      wait: b => { const h = sun(b).height; return h <= 0 ? 'waitNight' : Math.abs(b.aim - h) > 1 ? 'waitAim' : null; },
      asks: rows => [
        { id: 'top', of: rows.map(o => o.month), text: 'month', right: most(rows, o => o.value).month },
        { id: 'south', of: ['summer', 'winter'], text: 'part', right: 'winter' },
        { id: 'why', of: ['near', 'lean', 'hot'], text: 'cause', right: 'lean' }]
    },
    tilt: {
      choices: { lean: [0, 10, K.LEAN, 35], place: PLACES, month: ['mar', 'jun', 'sep', 'dec'] },
      things: ['lean', 'place', 'month'], change: 'lean', need: 4, right: 0, top: 24, tick: 1, major: 4, unit: 'h', slack: 0.65,
      make: rnd => pick(rnd, [{ place: 'london', month: 'jun' }, { place: 'london', month: 'dec' }, { place: 'sydney', month: 'dec' }, { place: 'sydney', month: 'jun' }]),
      read: b => K.lightSince(lat(b), dec(b), b.spin),
      wait: b => (b.spin < FULL ? 'waitSpin' : null),
      asks: () => [
        { id: 'none', right: 12, slack: 0, unit: 'h' },
        { id: 'still', of: ['yes', 'no'], text: 'opt', right: 'no' },
        { id: 'more', of: ['more', 'same', 'less'], text: 'differ', right: 'more' }]
    },
    moon: {
      choices: { day: [0, 5, 10, 15, 20, 25], place: PLACES }, free: [0, 29, 1],
      things: ['day', 'place'], change: 'day', need: 6, right: 0, top: 10, tick: 1, major: 2, unit: '', slack: 0.6,
      make: rnd => ({ place: pick(rnd, ['london', 'delhi', 'nairobi', 'sydney']) }),
      read: b => 10 * K.lit(b.day), wait: () => null,
      asks: () => [
        { id: 'full', right: 15, slack: 0, unit: '' },
        { id: 'next', of: ['week', 'month', 'year'], text: 'long', right: 'month' },
        { id: 'dark', of: ['shadow', 'away', 'cloud'], text: 'dark', right: 'away' }]
    },
    eclipse: {
      choices: { high: [0, 2000, 4000, 5000, 6000, 30000], moon: ['full', 'new'], far: ['near', 'far'] }, free: [0, 34000, 1000],
      things: ['high', 'moon', 'far'], change: 'high', need: 6, right: 1, top: 10, tick: 1, major: 2, unit: '', slack: 0.6,
      make: () => ({}),
      read: b => 10 * K.eclipse(b).hidden,
      wait: b => (b.pass !== MIDDLE ? 'waitMiddle' : null),
      asks: () => [
        { id: 'middle', of: ['sun', 'earth', 'moon'], text: 'ball', right: 'earth' },
        { id: 'often', of: ['far', 'path', 'cloud'], text: 'often', right: 'path' },
        { id: 'safe', of: ['shades', 'quick', 'filter'], text: 'safe', right: 'filter' }]
    }
  };
  const ORDER = Object.keys(ACTIVITIES);
  const keep = p => p.things.filter(v => v !== p.change);
  const check = (p, marks) => F.plan(p.things, p.change, marks);
  const plan = p => Object.fromEntries(p.things.map(v => [v, v === p.change ? 'change' : 'same']));

  // One line of the table, from the bench and what the child read
  function row(id, b, value) {
    const o = { value };
    Object.keys(ACTIVITIES[id].choices).forEach(v => { o[v] = b[v]; });
    return o;
  }
  const about = Object.fromEntries(ORDER.map(id => [id, ACTIVITIES[id].change]));   // what each line is about
  const misread = (id, b, value) => Math.abs(value - ACTIVITIES[id].read(b)) > ACTIVITIES[id].slack + 1e-9;
  /* Things that changed although they should stay the same: the reading does not count. A test is compared with the bench as
     it was given, because at some other places the Sun does not rise at all in some months. */
  const unfair = (id, o, h) => F.slips(keep(ACTIVITIES[id]), BENCH[id](h), o);
  const counted = rows => rows.filter(o => !o.slips);
  const missing = (id, rows) => (counted(rows).length < ACTIVITIES[id].need ? 'more' : null);
  // Lines stand in the order of the choices, so that the graph shows a pattern
  const sorted = (id, rows) => { const all = ACTIVITIES[id].choices[about[id]]; return rows.slice().sort((x, y) => all.indexOf(x[about[id]]) - all.indexOf(y[about[id]])); };

  // ---------- the graph: which bars are not right yet, as positions in `drawn` ----------
  const wrong = (id, rows, drawn) => counted(rows).map((o, i) => i).filter(i => !(Math.abs((drawn[i] || 0) - counted(rows)[i].value) <= ACTIVITIES[id].tick * 0.75 + 1e-9));
  const drawnRight = (id, rows) => counted(rows).map(o => Math.round(o.value / ACTIVITIES[id].tick) * ACTIVITIES[id].tick);
  const drawnStart = (id, rows) => counted(rows).map(() => 0);

  // ---------- the questions at the end ----------
  const asks = (id, rows) => ACTIVITIES[id].asks(counted(rows));
  const right = (q, a) => (q.of ? a === q.right : a !== '' && a != null && [q.right, q.also].some(x => x != null && Math.abs(Number(a) - x) <= q.slack + 1e-9));

  const api = { ACTIVITIES, ORDER, BENCH, TAPE, FULL, MIDDLE, lat, dec, sun, about, keep, check, plan, row, misread, unfair, counted, missing, sorted, wrong, drawnRight, drawnStart, asks, right };
  root.SkyPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
