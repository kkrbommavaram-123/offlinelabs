/* Plan an experiment: what happens when a helper does exactly what a plan says, and nothing more.
   Four plans are fair tests: a few choices, and a list of what stays the same. What the plan does not mention, the helper does in any way.
   Two plans are a list of steps, and the helper does them in the order in which they stand.
   stuck: the fault that leaves nothing to measure or to work out, or null.
   No page code, no text and no marks. Temperatures in °C, times in s, lengths in mm, masses in g. */
(function (root) {
  const swing = (h, i) => { const x = Math.sin((h.s * 997 + i * 12.9898) * 43.7585) * 43758.5453; return 2 * (x - Math.floor(x)) - 1; };   // the same scatter each time, from -1 to 1
  const round = (v, step) => Number((Math.round(v / step) * step).toFixed(4));
  // What an instrument shows: its smallest step on a display (0 for a scale that is read by eye), and how far a reading may be off
  const INST = { watch: { step: 1, near: 0.5 }, thermo: { step: 0, near: 0.7 }, volt: { step: 0.01, near: 0.005 }, amp: { step: 0.001, near: 0.0005 }, bubble: { step: 0, near: 1 }, dough: { step: 0, near: 1 }, balance: { step: 0.1, near: 0.05 } };
  const shows = (inst, v) => (INST[inst].step ? round(v, INST[inst].step) : v);

  /* ---------- the choices of a fair test ----------
     Each list starts with the choices that are sound.  good: how many of them.  keep: what can stay the same: [what matters, what cannot stay the same] */
  const FAIR = {
    cool: {
      fields: { levels: [['four', 'one', 'water'], 1], how: [['fall', 'five', 'touch', 'room'], 2], times: [['three', 'once', 'best'], 1], table: [['full', 'bare', 'part'], 1], end: [['graph', 'compare', 'mean'], 2] },
      keep: [['volume', 'beaker', 'air'], ['start', 'rate']]
    },
    lamp: {
      fields: { circuit: [['right', 'swap', 'row'], 1], vary: [['slider', 'cells', 'lamps', 'wait'], 2], levels: [['five', 'two', 'one'], 1], read: [['both', 'current', 'bright'], 1], work: [['over', 'times', 'under'], 1], table: [['full', 'bare', 'part'], 1], end: [['graph', 'compare', 'mean'], 2] }
    },
    wind: {
      fields: { levels: [['far', 'speed', 'one', 'days'], 2], how: [['both', 'last', 'leaves'], 1], wait: [['settle', 'hurry'], 1], times: [['three', 'once', 'best'], 1] },
      keep: [['light', 'warm', 'leaves'], ['wind', 'water']]
    },
    dough: {
      fields: { levels: [['four', 'three', 'pinch', 'one'], 2], mix: [['knead', 'top'], 1], how: [['rise', 'look'], 1], times: [['three', 'once', 'best'], 1] },
      keep: [['flour', 'warm', 'size'], ['salt', 'rise']]
    }
  };
  const kept = (plan, k) => (plan.keep || []).includes(k);

  /* ---------- hot water in a beaker ----------
     Newton's law of cooling, with one loss for the open beaker: W for each °C above the room.  A lid stops the evaporation, and moving air takes more heat away. */
  const LID = 1 / 1.7, WATER = 4.18;
  const cooling = r => r.loss * r.lid * r.breeze / (r.volume * WATER);   // share of the difference that is lost in a second
  const fallTime = (r, room) => Math.log((r.start - room) / (r.start - 10 - room)) / cooling(r);   // s for the first 10 °C
  const after = (r, room, s) => room + (r.start - room) * Math.exp(-cooling(r) * s);
  function cool(h, p) {
    const stuck = ['touch', 'room'].includes(p.how) ? 'how.' + p.how : null, water = p.levels === 'water';
    const runs = (p.levels === 'one' ? [80] : water ? [50, 100, 150, 200] : [80, 70, 60, 50]).map((x, i) => ({
      x, start: water ? 80 : x, loss: h.loss, volume: water ? x : kept(p, 'volume') ? 100 : [200, 140, 90, 60][i], lid: kept(p, 'beaker') || i % 2 ? 1 : LID, breeze: kept(p, 'air') ? 1 : [1, 1.2, 1.8, 2.4][i]
    }));
    return { stuck, runs: runs.map(r => Object.assign(r, { inst: [p.how === 'five' ? 'thermo' : 'watch'], pure: [p.how === 'five' ? after(r, h.room, 300) : fallTime(r, h.room)], start: r.start })) };
  }

  /* ---------- a filament lamp ----------
     The current grows as V^0.55, because the hot filament has more resistance. amps: the current at 6 V. */
  const POWER = 0.55, current = (amps, v) => amps * Math.pow(v / 6, POWER);
  function lamp(h, p) {
    const n = { one: 1, two: 2, five: 5 }[p.levels], runs = [];
    for (let i = 0; i < n; i++) {
      const last = n === 5 ? i : n === 2 ? [2, 4][i] : 4, v = p.vary === 'cells' ? 1.2 * (last + 1) : p.vary === 'slider' ? [1.52, 2.61, 3.74, 4.87, 5.96][last] : 5.96;
      const other = p.vary === 'lamps' ? [0.45, 1.5, 0.7, 1.25, 1][last] : 1;   // another lamp takes another current
      runs.push({ x: last + 1, inst: ['volt', 'amp'], pure: p.circuit === 'right' ? [v, current(h.amps * other, v)] : [p.vary === 'cells' ? v : 6, 0], other: p.vary === 'lamps' });
    }
    return { stuck: p.circuit !== 'right' ? 'circuit.' + p.circuit : p.read !== 'both' ? 'read.' + p.read : null, runs };
  }

  /* ---------- a leafy shoot in a potometer ----------
     Water vapour leaves through the stomata and then through still air around the leaf. Wind makes that layer of air thinner:
     its resistance falls with the square root of the wind speed, and the stomata keep theirs. So the first wind matters most. */
  const WINDS = [0, 0.5, 1, 2], draught = u => 0.4 / Math.sqrt(Math.max(u, 0.1)), WIND = u => (1 + draught(0)) / (1 + draught(u));
  function wind(h, p) {
    const days = p.levels === 'days', us = p.levels === 'one' ? [2] : days ? [0, 2] : WINDS;
    const factor = us.map((u, k) => {   // the light, the warmth and the leaves, when nobody keeps them the same
      const i = us.length > 1 ? k : 2;
      const f = days ? [1.7, 0.55][i] : (kept(p, 'light') ? 1 : [1.4, 1, 0.7, 0.5][i]) * (kept(p, 'warm') ? 1 : [1.25, 1.1, 0.95, 0.8][i]);
      return WIND(u) * f * (kept(p, 'leaves') ? 1 : [1.3, 0.8, 1.1, 0.7][i]);
    });
    const runs = us.map((u, i) => {
      const last = i ? factor[i - 1] : 1, now = p.wait === 'settle' ? factor[i] : (factor[i] + last * 2) / 3;   // without the wait the leaves still behave as before
      const from = 6 + 5 * i + Math.round(3 * swing(h, 40 + i)), n = us.length > 1 ? i : 2;
      return { x: u, inst: ['bubble', 'bubble'], from, pure: [from, from + h.base * now], light: days ? [1.3, 0.5][i] : kept(p, 'light') ? 1 : [1.4, 1, 0.7, 0.5][n], warm: days ? [1, 0][i] : kept(p, 'warm') ? 0 : [1, 0.6, 0, 0][n], leaves: kept(p, 'leaves') ? 5 : [6, 4, 5, 3][n] };
    });
    return { stuck: p.how === 'both' ? null : 'how.' + p.how, runs };
  }

  /* ---------- dough with salt ----------
     Salt draws water out of the yeast cells, so they make less gas. A little salt does hardly anything. x: g of salt for 100 g of flour */
  const SALTED = x => 1 / (1 + Math.pow(x / 5.5, 2.2));
  function dough(h, p) {
    const xs = h.secret != null ? [h.secret] : { four: [0, 2, 4, 6], three: [0, 3, 6], pinch: [0, 0.3, 7], one: [4] }[p.levels] || [];   // secret: a puzzle hides how much salt is in one dough
    const runs = xs.map((x, i) => {
      const f = (kept(p, 'flour') ? 1 : [0.55, 0.8, 1.3, 1.9][i]) * (kept(p, 'warm') ? 1 : [0.6, 0.9, 1.2, 1.5][i]), start = kept(p, 'size') ? 40 : [55, 40, 30, 24][i];
      return { x, inst: ['dough', 'dough'], start, pure: [start, start * (1 + Math.min(1.9, h.rise / 100 * f * (p.mix === 'top' ? 1 - (1 - SALTED(x)) * 0.12 : SALTED(x))))], yeast: kept(p, 'flour') ? 1 : [0.55, 0.8, 1.3, 1.9][i], warm: kept(p, 'warm') ? 0.5 : [0, 0.35, 0.7, 1][i] };
    });
    return { stuck: p.how === 'rise' ? null : 'how.' + p.how, runs, vague: p.levels === 'pinch' };
  }

  // Every run once by the student and, when the plan says so, twice more by the helper. The two readings of one run belong together: only the change scatters.
  const SCATTER = { cool: 0.02, lamp: 0, wind: 0.025, dough: 0.02 };
  function fair(id, h, p) {
    const out = { cool, lamp, wind, dough }[id](h, p), more = p.times && p.times !== 'once' ? 2 : 0;
    out.runs.forEach((r, i) => {
      const at = k => { const d = SCATTER[id] * swing(h, 7 * i + k), v = r.pure.slice(), n = v.length - 1; v[n] = id === 'cool' && r.inst[0] === 'thermo' ? r.start - (r.start - v[0]) * (1 + d) : n && id !== 'lamp' ? v[0] + (v[n] - v[0]) * (1 + d) : v[n] * (1 + d); return v.map((x, j) => shows(r.inst[j], x)); };
      r.key = String(i); r.read = at(0); r.others = Array.from({ length: more }, (_, k) => at(k + 1).map((x, j) => (INST[r.inst[j]].step ? x : round(x, r.inst[j] === 'thermo' ? 0.5 : 1))));
    });
    return out;
  }

  /* ---------- how much of a solid dissolves ----------
     g of the solid in 100 cm³ of water */
  const SOLUBLE = { chloride: { 20: 34.2, 40: 40.1, 50: 42.6, 60: 45.8, 100: 56.3 }, ammonium: { 20: 37.2, 40: 45.8, 50: 50.4, 60: 55.3, 100: 77.3 }, nitrate: { 20: 31.6, 40: 63.9, 50: 85.5, 60: 110, 100: 246 } };
  const LOT = 130, LITTLE = 5, SOME = 160;   // g and cm³
  const DECK = {
    solub: ['water', 'half', 'warm', 'boil', 'lot', 'few', 'little', 'filter', 'chill', 'left', 'dish'],
    make: ['acid', 'tube', 'warm', 'lots', 'pinch', 'filter', 'paper', 'edge', 'slow', 'dry', 'blot']
  };
  const SOUND = { solub: ['water', 'warm', 'lot', 'filter', 'left'], make: ['acid', 'warm', 'lots', 'filter', 'edge', 'blot'] };
  const clone = x => JSON.parse(JSON.stringify(x));

  /* Every step changes s, and a step that comes at the wrong place changes nothing. trail: how the bench looks after each step.
     faults: what is wrong with the plan, in the order in which it matters.  idle.x: step x does nothing at its place */
  const all = (...list) => [...new Set(list.filter(Boolean))], ADDS = { lot: LOT, little: LITTLE };
  function solub(h, steps) {
    const S = SOLUBLE[h.salt], s = { water: 0, known: true, t: 20, bath: false, added: 0, melted: 0, filtered: null, late: 0, weighed: {}, few: false }, trail = [], runs = [], at = {}, idle = [];
    let warmed = false;   // the mixture was once warmer than 20 °C
    const settle = () => { if (!s.filtered) s.melted = Math.min(s.added, S[s.t] * s.water / 100); }, weigh = (key, v) => { s.weighed[key] = v; };
    steps.forEach((k, n) => {
      const f = s.filtered, mix = s.water && s.added; let does = true;
      if (k === 'water') { if (f) does = false; else s.water += 100; }
      if (k === 'half') { if (f) does = false; else { s.water += SOME; s.known = false; } }
      if (k === 'warm') { s.t = h.t; s.bath = true; }
      if (k === 'boil') { s.t = 100; s.bath = false; }
      if (k === 'chill') { s.t = 20; s.bath = false; }
      if (!f && s.water && s.t > 20) warmed = true;
      settle();
      if (ADDS[k] || k === 'few') {
        if (f) s.late += ADDS[k] || 1; else if (k === 'few' && !s.water) does = false;
        else { s.added += ADDS[k] || Math.max(1, Math.floor(S[s.t] * s.water / 100 - s.added) + 1); s.few = k === 'few'; s.fewT = s.t; settle(); weigh('added', s.added); }   // portions of 1 g, until one does not dissolve completely
      }
      if (k === 'filter') { if (mix && !f) s.filtered = { t: s.t, left: s.added - s.melted }; else does = false; }
      if (k === 'left') { if (!f) does = false; else if (f.left > 0) weigh('left', f.left); }
      if (k === 'dish') { if (mix) { weigh('dish', f ? s.melted + s.late : s.added); if (!f) s.mixed = true; s.dried = true; } else does = false; }
      if (!does) idle.push(k); at[k] = n; trail.push(clone(Object.assign({ step: k }, s)));
    });
    // The result belongs to the temperature of the filtering. Without a filter it belongs to the moment when a portion of 1 g no longer dissolved
    const w = s.weighed, few = s.few && !s.filtered, last = s.filtered ? at.filter : few ? at.few : steps.length, end = s.filtered ? s.filtered.t : few ? s.fewT : s.t, over = few || (s.filtered ? s.filtered.left > 0 : s.added - s.melted > 0), mix = s.water && s.added;
    const heated = !!s.water && at.warm < last, boiled = at.boil < last && (end === 100 || at.boil > at.water || at.boil > at.half); if (at.warm > last) idle.push('warm');
    const enough = over && ((w.dish != null && s.filtered) || (w.left != null && w.added != null) || few), early = idle.includes('filter') && !s.filtered;
    const stuck = !s.water ? 'nowater' : !s.added ? 'nosolid' : !s.known ? 'half' : !over ? 'unsat' : !enough ? (early ? 'idle.filter' : s.mixed ? 'nofilter' : 'nomass') : null, bare = !mix;
    const faults = all(!s.water && 'nowater', s.water && !s.added && 'nosolid', s.water && !s.known && 'half', s.water && boiled && 'boil', mix && end !== h.t && (end === 100 ? 'boil' : idle.includes('warm') ? 'idle.warm' : warmed ? !boiled && 'chill' : 'nowarm'),
      mix && !over && 'unsat', s.late && 'late', early && 'idle.filter', s.mixed && !early && 'nofilter', mix && over && !enough && !s.mixed && !early && 'nomass',
      ...idle.filter(k => !bare && !(['left', 'dish'].includes(k) && !enough)).map(k => 'idle.' + k));
    ['added', 'left', 'dish'].forEach(key => { if (w[key] != null) runs.push({ key, inst: ['balance'], read: [shows('balance', w[key])] }); });
    return { stuck, runs, trail, faults, state: s, over, end, enough, heated };
  }

  /* ---------- blue crystals from a black powder ----------
     CuO + H₂SO₄ → CuSO₄ + H₂O. 50 cm³ of 1 mol/dm³ acid need 3.98 g of the oxide and can give 12.5 g of CuSO₄·5H₂O */
  const MOL = { oxide: 79.55, crystals: 249.69, white: 159.61 }, ACID = 0.05, MOST = Number((ACID * MOL.crystals).toFixed(1)), PLENTY = 5, PINCH = 1, WET = 1.25, COLD = 0.3;   // COLD: the share that reacts in cold acid while the helper stirs
  function make(h, steps) {
    const s = { acid: false, vessel: 'beaker', hot: false, powder: 0, blue: 0, rest: 0, left: 0, late: false, filtered: false, lost: false, dish: null, dried: false }, trail = [], idle = [];
    const react = () => { if (!s.acid || s.filtered || s.dish) return; const can = Math.min(s.powder / MOL.oxide, ACID); s.blue = Math.max(s.blue, can * (s.hot ? 1 : COLD)); s.rest = Math.max(0, s.powder / MOL.oxide - s.blue); };
    let seen = null, danger = false;
    for (const k of steps) {
      const open = !s.filtered && !s.dish; let does = true;
      if (danger) { trail.push(clone(Object.assign({ step: k }, s))); continue; }   // the helper has stopped
      if (k === 'acid' && !s.acid) s.acid = true;
      if (k === 'tube') { s.acid = true; s.vessel = 'tube'; }
      if (k === 'warm') { if (s.acid && open) s.hot = true; else does = false; }
      if (k === 'lots' || k === 'pinch') {
        const n = k === 'lots' ? PLENTY : PINCH; s.powder += n;
        if (!open && !s.lost) { const more = s.dish ? 0 : Math.min(n / MOL.oxide, ACID - s.blue) * (s.hot ? 1 : COLD); s.blue += more; s.rest += n / MOL.oxide - more; s.late = true; if (s.dish === 'blue') s.dish = 'specks'; }
      }
      react(); if (s.acid && s.powder && open) seen = s.rest > 1e-6 ? 'black' : 'clear';
      if (k === 'filter') { if (s.blue && open) { s.filtered = true; s.left = s.rest; s.rest = 0; } else if (!s.dish && !s.lost) does = false; }
      if (k === 'paper') { if (s.blue && open) { s.lost = true; s.filtered = true; s.left = s.rest; } else does = false; }
      if (['edge', 'slow', 'dry'].includes(k)) {
        if (s.blue) { if (!s.lost && s.dish !== 'white') s.dish = k === 'dry' ? 'white' : s.dish || (s.rest > 1e-6 ? 'specks' : 'blue'); }
        else if (s.acid && k !== 'slow') danger = true; else does = false;   // dilute acid that loses its water becomes concentrated
      }
      if (k === 'blot') { if (s.dish === 'blue' || s.dish === 'specks') s.dried = true; else if (!s.dish) does = false; }
      if (!does) idle.push(k); trail.push(clone(Object.assign({ step: k }, s)));
    }
    const share = s.blue / ACID, m = MOST * share * h.y / 100, extra = s.dish === 'specks' ? s.rest * MOL.oxide : 0;
    const mass = s.dish === 'white' ? m * MOL.white / MOL.crystals / (h.y / 100) + s.rest * MOL.oxide : (m + extra) * (s.dried ? 1 : WET);   // nothing stays in the liquid when all of it is boiled away
    const none = k => !idle.includes(k) && k, early = ['edge', 'slow', 'dry'].find(k => idle.includes(k)), bare = !s.acid || !s.powder;
    const nodish = s.blue && !s.lost && !s.dish && (early ? 'idle.' + early : 'nocrystals');
    const faults = danger ? all('danger', s.vessel === 'tube' && 'tube') : all(!s.acid && 'noacid', s.acid && !s.powder && 'nooxide', s.vessel === 'tube' && 'tube', s.powder > 0 && s.powder / MOL.oxide <= ACID && 'pinch', !bare && !s.hot && none('warm') && 'cold', s.lost && 'paper', s.blue && !s.filtered && none('filter') && 'nofilter', s.late && 'late', s.dish === 'white' && 'dry', nodish, s.dish && s.dish !== 'white' && !s.dried && none('blot') && 'wet',
      ...idle.filter(k => !bare && !(k === 'blot' && !s.dish)).map(k => 'idle.' + k));
    const stuck = danger ? 'danger' : !s.acid ? 'noacid' : !s.powder ? 'nooxide' : s.lost ? 'paper' : !s.dish ? nodish : null, runs = [];
    if (seen) runs.push({ key: 'beaker', look: ['black', 'clear'], read: [seen] }); if (s.dish) runs.push({ key: 'crystals', look: ['blue', 'specks', 'white'], read: [s.dish] }, { key: 'mass', inst: ['balance'], read: [shows('balance', mass)] });
    return { stuck, runs, trail, faults, state: s, seen };
  }

  const IDS = ['cool', 'lamp', 'solub', 'make', 'wind', 'dough'], isFair = id => !!FAIR[id];
  // What the helper does with a plan. plan: { field: choice, keep: [...] } or { steps: [...] }
  const carry = (id, h, plan) => (isFair(id) ? fair(id, h, plan) : { solub, make }[id](h, plan.steps));
  const empty = id => (isFair(id) ? Object.assign(Object.fromEntries(Object.keys(FAIR[id].fields).map(f => [f, null])), FAIR[id].keep ? { keep: [] } : {}) : { steps: [] });
  const sound = id => (isFair(id) ? Object.assign(Object.fromEntries(Object.entries(FAIR[id].fields).map(([f, [list]]) => [f, list[0]])), FAIR[id].keep ? { keep: FAIR[id].keep[0].slice() } : {}) : { steps: SOUND[id].slice() });
  const ready = (id, plan) => (isFair(id) ? Object.keys(FAIR[id].fields).every(f => plan[f]) : plan.steps.length > 0);
  const near = (inst, a, b) => Math.abs(a - b) <= INST[inst].near + 1e-9;

  const api = { IDS, FAIR, DECK, SOUND, SOLUBLE, INST, MOST, ACID, MOL, LOT, WIND, WINDS, SALTED, current, cooling, isFair, carry, empty, sound, ready, near, shows, swing };
  root.PlanKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
