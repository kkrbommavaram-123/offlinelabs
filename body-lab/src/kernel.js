/* The human body: what a counter, a ruler, a trace on paper or the eye shows on nine benches.
   No page code and no text. A bench is plain data: { kind, n, ... }. n is 0 before the waiting and 1 after it.
   pulse: heartbeats counted for 15 s;  air: breathing through two flasks of limewater;  breath: a trace of the air that a person moves;
   jar: a model of the chest;  urine: four tests on model urine;  ruler: a falling ruler;  eye: a card with a cross and a dot;
   skin: two blunt points on the skin;  knee: a tap on the leg */
(function (root) {
  const SECONDS = 15, TRACE = 30;                                      // how long the pulse is counted, and how long the trace runs
  const JARS = ['tight', 'hole', 'blocked'];                           // airtight;  a hole in the wall;  the glass tube is blocked
  const KINDS = ['water', 'healthy', 'sugar', 'protein', 'bile'];      // what can be in a sample
  const TESTS = ['sugar', 'protein', 'bile', 'urea'], SHADES = ['green', 'orange', 'brick'];
  const PLACES = ['finger', 'palm', 'arm'], SPOTS = ['thigh', 'cap', 'below', 'shin'];

  /* Beats in 15 s. when: 'rest', or how many minutes ago the running ended.
     The pulse falls fast at first and then more slowly. After h.back minutes it is where it was before. */
  function beats(b) {
    if (b.when === 'rest' || b.when >= b.back) return b.rest;
    return Math.max(b.rest + 1, Math.round(b.rest + (b.top - b.rest) * Math.pow(1 - b.when / b.back, 1.4)));
  }

  // The limewater. Only one flask gets the air that is breathed out. Fresh air holds too little carbon dioxide to show in a few breaths.
  const milk = b => (b.flask !== b.out || b.breaths * 2 < b.m ? 'clear' : b.breaths < b.m ? 'cloudy' : 'milky');

  // The trace: breaths in 30 s, or the depth of one breath in litres
  const trace = b => (b.what === 'count' ? b.c : b.d)[b.when];

  /* The model of the chest, after the rubber sheet was pulled down or pushed up.
     balloons: they follow the sheet only when the jar is airtight and the tube is open.
     tube: a bent tube with water shows how far the pressure in the jar differs from the pressure outside. */
  const chest = b => (b.part === 'tube' ? { tight: 'little', hole: 'level', blocked: 'far' }[b.type] : b.type === 'tight' ? (b.push === 'up' ? 'smaller' : 'bigger') : 'same');

  /* Tests on model urine. what: what is in the sample;  salts: phosphates that make it cloudy when it is heated;  shade: how much sugar.
     Water holds no urea, so its indicator stays yellow. */
  function urine(b) {
    if (b.test === 'sugar') return b.what === 'sugar' ? b.shade : 'blue';
    if (b.test === 'protein') return b.what === 'protein' ? 'cloud' : b.salts ? 'clears' : 'clear';
    if (b.test === 'bile') return b.what === 'bile' ? 'sinks' : 'floats';
    return b.what === 'water' ? 'yellow' : 'pink';
  }

  const drop = b => b.list[b.how][b.try - 1];                          // cm that the ruler falls before it is caught
  const time = cm => Math.sqrt(cm / 490);                              // seconds of free fall: s = 490 t², in cm
  const away = b => b.gap * b.f;                                       // cm from the eye at which the dot vanishes
  const feel = b => (b.gap >= b.edge[b.place] ? 'two' : 'one');        // two points, or only one
  const kick = b => (b.spot === 'below' && b.leg === 'loose' ? 'kicks' : 'still');

  // ---------- instruments ----------
  const inst = b => (b.kind === 'breath' ? (b.what === 'count' ? 'count' : 'depth') : { pulse: 'beats', air: 'look', jar: 'look', urine: 'look', ruler: 'drop', eye: 'away', skin: 'look', knee: 'look' }[b.kind]);
  const NEAR = { beats: 0, count: 0, depth: 0.05, drop: 0.3, away: 1 };            // how far a reading may be off
  const STEP = { beats: 1, count: 1, depth: 0.1, drop: 0.5, away: 0.5 };           // how finely it can be read
  const WORDS = { sugar: ['blue', ...SHADES], protein: ['clear', 'clears', 'cloud'], bile: ['floats', 'sinks'], urea: ['yellow', 'pink'] };
  const says = b => ({ air: ['clear', 'cloudy', 'milky'], jar: b.part === 'tube' ? ['level', 'little', 'far'] : ['bigger', 'same', 'smaller'], urine: WORDS[b.test], skin: ['one', 'two'], knee: ['kicks', 'still'] }[b.kind]);
  const sight = b => (b.n ? { air: milk, jar: chest, urine, skin: feel, knee: kick }[b.kind](b) : null);
  const ease = q => q * q * (3 - 2 * q);
  const truth = b => ({ pulse: beats, breath: trace, ruler: drop, eye: away }[b.kind](b));
  function shown(b, q = 0) {   // what the instrument shows, q of the way through the waiting
    const k = b.n ? 1 : q; if (inst(b) === 'look') return sight(b);
    if (b.kind === 'pulse') return Math.floor(beats(b) * k + 1e-9); if (b.kind === 'eye') return 60 - (60 - away(b)) * k; return b.kind === 'ruler' ? drop(b) * k * k : trace(b);
  }
  const reading = b => (inst(b) === 'look' ? sight(b) : Number(truth(b).toFixed(2)));
  const near = (i, read, right) => (i === 'look' ? read === right : Math.abs(read - right) <= NEAR[i] + 1e-9);

  const api = { SECONDS, TRACE, JARS, KINDS, TESTS, SHADES, PLACES, SPOTS, NEAR, STEP, inst, beats, milk, trace, chest, urine, drop, time, away, feel, kick, ease, sight, says, shown, reading, near };
  root.BodyKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
