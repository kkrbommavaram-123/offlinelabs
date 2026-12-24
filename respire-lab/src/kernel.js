/* Photosynthesis and respiration: what a scale, a syringe, a thermometer or the eye shows on six benches.
   No page code and no text. A bench is plain data: { kind, n, ... }. n is 0 before the waiting and 1 after it.
   leaf: a leaf tested for starch;  warm: gas from a water plant in a water bath;  tube: hydrogencarbonate indicator near a lamp;
   flask: sprouting seeds, potash and a bent tube of water;  thermos: seeds in a vacuum flask;  yeast: gas from yeast in a syringe */
(function (root) {
  const LAST = { leaf: 1, warm: 1, tube: 1, flask: 1, thermos: 1, yeast: 1 };

  /* Life and warmth: it gets twice as fast with every 10 °C, until the enzymes lose their shape. 1 at the best temperature. */
  const K10 = Math.LN2 / 10, FAIL = 0.35, R = K10 / (FAIL - K10);
  const bell = (t, best) => Math.exp(K10 * (t - best)) * (1 + R) / (1 + R * Math.exp(FAIL * (t - best)));

  // ---------- gas ----------
  const gas = b => (b.n ? b.top * bell(b.t, b.best) : 0);                                   // warm: mm of gas in the narrow tube after 5 minutes of bright light
  const HUNGRY = 0.05, foam = b => (b.n ? b.top * bell(b.t, b.best) * (b.food === 'none' ? HUNGRY : 1) : 0);   // yeast: cm³ in the syringe after 10 minutes

  // ---------- the indicator ----------
  /* same: at this distance from the lamp, in cm, the plant takes in as much carbon dioxide as it gives off. Light gets weaker with the square of the distance.
     d: 0 stands for a tube wrapped in foil */
  const CARD = ['yellow', 'orange', 'red', 'magenta', 'purple'];
  function colour(b) {
    if (!b.n || b.what === 'none') return 'red'; if (b.what === 'snail' || !b.d) return 'yellow';
    const x = Math.pow(b.same / b.d, 2); return x >= 3.9 ? 'purple' : x > 1.05 ? 'magenta' : x > 0.95 ? 'red' : x > 0.3 ? 'orange' : 'yellow';
  }

  // ---------- seeds ----------
  const SEEDS = ['live', 'bare', 'dead'];        // sprouting seeds with potash;  sprouting seeds without it;  boiled seeds with potash
  const FLASKS = ['alive', 'boiled', 'mould'];   // sprouting;  boiled and rinsed with disinfectant;  boiled, but not rinsed
  const GROWS = { alive: [0, 0.64, 0.87, 1], boiled: [0, 0, 0, 0], mould: [0, 0, 0.35, 0.8] };   // how far the flask has warmed up on each day
  const heat = (b, day = b.day) => b.room + b.rise * GROWS[b.type][day] * (b.n ? 1 : 0);

  // ---------- what can be seen ----------
  function sight(b) {
    if (b.kind === 'leaf') return b.light === 'on' && b.air === 'air' && b.part === 'green' ? 'black' : 'pale'; if (b.kind === 'tube') return colour(b);
    return b.test === 'level' ? (b.type === 'live' ? 'rise' : 'stay') : b.type === 'bare' ? 'milky' : 'clear';
  }
  const SAYS = { leaf: ['black', 'pale'], level: ['rise', 'stay'], lime: ['milky', 'clear'], tube: CARD }, says = b => SAYS[b.test || b.kind];

  // ---------- instruments ----------
  const INST = { leaf: 'look', warm: 'gas', tube: 'look', flask: 'look', thermos: 'temp', yeast: 'foam' };
  const NEAR = { gas: 0.6, temp: 0.6, foam: 0.6 };   // how far a reading may be off
  function shown(b, q = 0) {   // what the instrument shows, q of the way through the waiting
    const k = b.n ? 1 : q, end = { ...b, n: 1 };
    if (b.kind === 'warm') return gas(end) * k; if (b.kind === 'yeast') return foam(end) * k; if (b.kind === 'thermos') { const x = GROWS[b.type], at = b.day * k, i = Math.min(2, Math.floor(at)); return b.room + b.rise * (x[i] + (x[i + 1] - x[i]) * (at - i)); }
    return b.n ? sight(b) : null;
  }
  const reading = b => shown(b), near = (inst, read, truth) => (inst === 'look' ? read === truth : Math.abs(read - truth) <= NEAR[inst] + 1e-9);

  const api = { LAST, CARD, SAYS, SEEDS, FLASKS, GROWS, INST, NEAR, bell, gas, foam, colour, heat, sight, says, shown, reading, near };
  root.RespireKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
