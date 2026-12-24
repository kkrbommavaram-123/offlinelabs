/* Variation and inheritance: genes that are handed on, families and a class of pupils. No page code and no text.
   A pair of genes is written as two letters. Y is dominant over y, and R over r. Neither R nor W of the snapdragon hides the other.
   In a family, A or a stands on a chromosome that everyone has two of. For the X chromosome a man has one letter and a Y, as in "aY".
   b: what lies on the bench, with b.kind: cross, dish, family or class. */
(function (root) {
  const PAIRS = { colour: ['YY', 'Yy', 'yy'], shape: ['RR', 'Rr', 'rr'], flower: ['RR', 'RW', 'WW'] };
  const LOOKS = { colour: ['yellow', 'yellow', 'green'], shape: ['round', 'round', 'wrinkled'], flower: ['red', 'pink', 'white'] };
  const TRAY = 40, SEEDS = 160, CLASS = 25, DISHES = ['RY', 'Ry', 'rY', 'ry'];   // round yellow, round green, wrinkled yellow, wrinkled green

  // The same numbers for the same seed, on every phone (mulberry32)
  function random(seed) { return () => { let x = seed = seed + 0x6D2B79F5 | 0; x = Math.imul(x ^ x >>> 15, x | 1); x ^= x + Math.imul(x ^ x >>> 7, x | 61); return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }
  function mixed(list, rnd) { const l = list.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
  const times = (n, f) => Array.from({ length: n }, (_, i) => f(i)), sum = l => l.reduce((a, b) => a + b, 0);

  // ---------- plants ----------
  const looks = (trait, pair) => LOOKS[trait][PAIRS[trait].indexOf(pair)];
  // The four squares of a Punnett square, row by row: a gives one letter to a row, b one letter to a column
  const square = (trait, a, b) => [...a].flatMap(x => [...b].map(y => PAIRS[trait].find(p => p === x + y || p === y + x)));
  /* The 40 children on a tray, as pairs of genes. In Practical Mode b.green says how many show the hidden form. In Explore Mode chance decides (b.seed). */
  function tray(b) {
    const four = square(b.trait, b.a, b.b), rnd = random(b.seed); if (b.green == null) return times(TRAY, () => four[Math.floor(rnd() * 4)]);
    const low = PAIRS[b.trait][2], rest = four.filter(p => p !== low); return mixed(times(TRAY, i => (i < b.green ? low : rest[i % rest.length])), rnd);
  }
  function counts(b) { const l = tray(b).map(p => looks(b.trait, p)); return [...new Set(LOOKS[b.trait])].map(k => [k, l.filter(x => x === k).length]); }
  // Two features at once. from: f1, both parents YyRr;  back: YyRr and a wrinkled green plant;  pure: the first cross
  function dishes(b) {
    if (b.count) return b.count; const rnd = random(b.seed), out = { RY: 0, Ry: 0, rY: 0, ry: 0 }, one = () => (rnd() < 0.5 ? 1 : 0);
    times(SEEDS, () => { const has = b.from === 'pure' ? [1, 1] : b.from === 'back' ? [one(), one()] : [one() || one(), one() || one()]; out[(has[0] ? 'R' : 'r') + (has[1] ? 'Y' : 'y')]++; }); return out;
  }

  // ---------- a family of 11 people ----------
  const PEOPLE = ['I1', 'I2', 'II1', 'II2', 'II3', 'II4', 'II5', 'III1', 'III2', 'III3', 'III4'], MARRIED = ['II1', 'II5'];   // they come from families without the feature
  const PARENTS = { II2: ['I1', 'I2'], II3: ['I1', 'I2'], II4: ['I1', 'I2'], III1: ['II1', 'II2'], III2: ['II1', 'II2'], III3: ['II4', 'II5'], III4: ['II4', 'II5'] };
  const WAYS = ['dominant', 'recessive', 'xlinked'], SIGNS = ['square', 'squareF', 'circle', 'circleF'];   // F: filled, the person has the feature
  const START = { dominant: { I1: 'Aa', I2: 'Aa', II1: 'aa', II5: 'aa' }, recessive: { I1: 'Aa', I2: 'Aa', II1: 'AA', II5: 'AA' }, xlinked: { I1: 'AY', I2: 'Aa', II1: 'AY', II5: 'AA' } };
  const has = (way, g) => (way === 'dominant' ? g.includes('A') : !g.includes('A'));
  // What must be seen in the family, so that only one way fits
  const TELLS = {
    dominant: (f, l) => ['II2', 'II3', 'II4'].some(p => !f[p]) && (!f.II2 || f.III1 !== f.III2) && l.filter(p => f[p]).length >= 4,      // two parents with it have a child without it
    recessive: (f, l) => f.II2 && !(f.II3 && f.II4),                                                                                     // two parents without it have a daughter with it
    xlinked: (f, l) => (f.III1 || f.III2) && (f.II3 || f.II4)                                                                            // a son gets it, and his father carries no copy
  };
  function family(way, seed) {
    const rnd = random(seed), pick = s => s[Math.floor(rnd() * s.length)];
    for (;;) {
      const out = {};
      for (const p of PEOPLE) {
        const from = PARENTS[p], man = p === 'I1' || p === 'II1' || p === 'II4' || (p === 'I2' || p === 'II2' || p === 'II5' ? false : rnd() < 0.5); let g = START[way][p];
        if (from) { const f = out[from[0]].g, m = pick(out[from[1]].g); g = way === 'xlinked' ? (man ? m + 'Y' : [m, f[0]].sort().join('')) : [pick(f), m].sort().join(''); }
        out[p] = { man, g, has: has(way, g) };
      }
      const f = Object.fromEntries(PEOPLE.map(p => [p, out[p].has])); if (TELLS[way](f, PEOPLE)) return out;
    }
  }
  const sign = p => (p.man ? 'square' : 'circle') + (p.has ? 'F' : '');
  // How likely it is that the next child of a couple has the feature, in %
  function chance(way, f, father, mother) {
    const kids = [...f[father].g].flatMap(x => [...f[mother].g].map(y => (x === 'Y' ? y + 'Y' : [x, y].sort().join('')))); return 100 * kids.filter(g => has(way, g)).length / kids.length;
  }

  // ---------- a class ----------
  const HUMPS = [[1, 3, 6, 8, 4, 2, 1], [1, 2, 5, 8, 6, 2, 1], [1, 3, 5, 9, 4, 2, 1], [2, 3, 6, 8, 3, 2, 1], [1, 2, 4, 8, 6, 3, 1]], WIDE = 5;   // pupils in each group of 5 cm
  const heights = (base, hump, seed) => { const rnd = random(seed); return mixed(HUMPS[hump].flatMap((n, i) => times(n, () => base + WIDE * i + 1 + Math.floor(rnd() * 3))), rnd); };
  const spans = seed => { const rnd = random(seed), low = 14 + Math.floor(rnd() * 13) / 10, high = 19.6 + Math.floor(rnd() * 13) / 10; return mixed([low, high, ...times(CLASS - 2, i => Number((low + 0.4 + (high - low - 0.8) * (0.5 + 0.5 * ((i + rnd()) / 23 * 2 - 1) * (0.55 + 0.45 * Math.abs((i + 0.5) / 23 * 2 - 1)))).toFixed(1)))], rnd); };
  // Explore Mode: a sample of n pupils, sorted into bars
  const BLOOD = { O: 0.4, A: 0.28, B: 0.24, AB: 0.08 }, ROLL = 0.7;   // rough shares. They differ from country to country
  function sample(feature, n, seed) {
    const rnd = random(seed), bell = () => sum(times(12, rnd)) - 6, bars = feature === 'blood' ? { O: 0, A: 0, B: 0, AB: 0 } : feature === 'tongue' ? { can: 0, not: 0 } : Object.fromEntries(times(9, i => [i, 0]));
    times(n, () => {
      if (feature === 'tongue') bars[rnd() < ROLL ? 'can' : 'not']++;
      else if (feature === 'blood') { let u = rnd(), k = 'AB'; for (const x in BLOOD) { if (u < BLOOD[x]) { k = x; break; } u -= BLOOD[x]; } bars[k]++; }
      else bars[Math.max(0, Math.min(8, Math.round(4 + bell() * 1.35)))]++;
    }); return bars;
  }
  const BAND = { height: [125, 5], hand: [13.5, 1] };   // where the first bar starts, and how wide a bar is, in cm

  const name = p => p.replace(/(\d)/, '-$1'), band = (base, i) => base + WIDE * i + '–' + (base + WIDE * i + WIDE - 1) + '\u00a0cm';   // II-3, 145–149 cm: the same in every language

  // ---------- readings ----------
  const inst = b => (b.kind === 'family' ? 'look' : b.kind === 'class' && (b.see === 'short' || b.see === 'tall') ? 'height' : b.kind === 'class' && (b.see === 'small' || b.see === 'large') ? 'span' : 'count');
  const NEAR = { count: 0, height: 0.5, span: 0.1 }, STEP = { count: 1, height: 1, span: 0.1 };   // how far a reading may be off, and how finely it can be read
  const says = () => SIGNS;
  function reading(b) {
    if (b.kind === 'family') return sign(b.people[b.who]); if (b.kind === 'dish') return dishes(b)[b.dish]; if (b.kind === 'cross') return tray(b).filter(p => p === PAIRS[b.trait][2]).length;
    const l = b.list; if (b.see === 'short' || b.see === 'small') return Math.min(...l); if (b.see === 'tall' || b.see === 'large') return Math.max(...l);
    return b.feature === 'height' ? l.filter(v => v >= b.base + WIDE * b.see && v < b.base + WIDE * (b.see + 1)).length : b.cards.filter(k => k === b.see).length;
  }
  const near = (i, read, right) => (i === 'look' ? read === right : Math.abs(read - right) <= NEAR[i] + 1e-9);

  const api = { PAIRS, LOOKS, TRAY, SEEDS, CLASS, DISHES, PEOPLE, PARENTS, MARRIED, WAYS, SIGNS, HUMPS, WIDE, BAND, BLOOD, NEAR, STEP, random, mixed, looks, square, tray, counts, dishes, family, sign, chance, heights, spans, sample, inst, says, reading, near, name, band };
  root.TraitsKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
