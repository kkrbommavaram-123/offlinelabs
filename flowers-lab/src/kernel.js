/* Flowers, fruits and seeds: what can be seen or measured on eleven benches.
   No page code and no text. A bench is plain data: { kind, of, look, n, ... }. of: the specimen; look: the part or the test; n is 0 before the closer look and 1 after it.
   parts: a flower cut in half;  family: flowers of five families;  inflo: flower clusters;  agent: who brings the pollen;  cross: flowers that were crossed by hand;  fruit: kinds of fruit;
   spread: how seeds travel;  seed: a bean and a maize grain, opened;  sprout: seedlings;  kinds: groups of plants;  partner: living things that live together */
(function (root) {
  const table = (looks, rows) => Object.fromEntries(Object.entries(rows).map(([of, line]) => [of, Object.fromEntries(line.split(' ').map((v, i) => [looks[i], v]))]));
  const LOOKS = {
    parts: ['place', 'form', 'has'], family: ['petals', 'stamens', 'ovary', 'veins'], inflo: ['tip', 'stalks', 'axis'], agent: ['petals', 'smell', 'sweet', 'dust', 'catch'], cross: ['anthers', 'bag', 'brush', 'pods'],
    fruit: ['wall', 'opens', 'inside'], spread: ['outside', 'drop', 'water', 'cloth'], seed: ['form', 'iodine', 'later'], sprout: ['leaves', 'number', 'grew', 'd6', 'd8'], kinds: ['body', 'veins', 'make'], partner: ['green', 'link', 'host']
  };
  // What a careful student sees. One line for each specimen, in the order of LOOKS. '#' is a number, which number() works out.
  const TAB = {
    parts: table(LOOKS.parts, { sepal: 'outer leaflet nothing', petal: 'second blade nothing', anther: 'third sacks dust', filament: 'third thread nothing', stigma: 'centre knob caught', style: 'centre thread nothing', ovary: 'centre swell eggs', ovule: 'centre egg cell' }),
    family: table(LOOKS.family, { solan: 'joined on5 thick net', faba: 'butterfly ten one net', lili: 'six six three parallel', brassi: 'cross fourtwo thin net', malva: 'five many five net' }),
    inflo: table(LOOKS.inflo, { raceme: 'young alike long', spike: 'young none long', corymb: 'young steps long', umbel: 'young alike point', head: 'young none disc', cyme2: 'old pair ends', cyme1: 'old single ends' }),
    agent: table(LOOKS.agent, { maize: 'nopetals nosmell dry clouds feather', sage: 'lip fresh some sticky small', coral: 'red nosmell much sticky small', baobab: 'bowl musty much sticky small', tobacco: 'narrow heavy much sticky small' }),
    cross: table(LOOKS.cross, { clean: 'shut whole chosen seeds', self: 'left whole chosen seeds', late: 'burst whole chosen seeds', unbagged: 'shut nobag chosen seeds', undusted: 'shut whole nobrush empty' }),
    fruit: table(LOOKS.fruit, { tomato: 'soft closed many', mango: 'soft closed stone', apple: 'soft closed core', bean: 'dry two row', okra: 'dry slits rooms', sunflower: 'dry closed loose', maize: 'dry closed grown', custard: 'soft closed small' }),
    spread: table(LOOKS.spread, { parachute: 'hairs # soon off', winged: 'wing # soon off', coconut: 'husk # weeks off', burr: 'hooks # soon sticks', guava: 'flesh # soon off', balsam: 'spring # soon off' }),
    seed: table(LOOKS.seed, {
      coat: 'skin yellow splits', hilum: 'scar yellow joined', micropyle: 'hole yellow drinks', cotyledon: 'half blue shrinks', plumule: 'leaves yellow up', radicle: 'peg yellow down',
      endosperm: 'floury blue shrinks', scutellum: 'shield yellow passes', mplumule: 'cap yellow up', mradicle: 'rootcap yellow down'
    }),
    sprout: table(LOOKS.sprout, { bean: 'above two under # #', castor: 'above two under # #', onion: 'above one leaf # #', pea: 'below two over # #', maize: 'below one sheath # #' }),
    kinds: table(LOOKS.kinds, { alga: 'threads noveins join', fungus: 'cap noveins gills', lichen: 'crust noveins bits', moss: 'tiny noveins case', fern: 'frond fork dots', conifer: 'tree needle cone', monocot: 'grassy parallel fruit', dicot: 'broad net fruit' }),
    partner: table(LOOKS.partner, { nodule: 'pink knots better', lichen: 'grey wraps better', cuscuta: 'nogreen bothtubes weaker', mistletoe: 'green watertubes weaker', orchid: 'green bark same' })
  };
  // The name that a specimen stands for, where the two differ
  const NAME = {
    agent: { maize: 'wind', sage: 'bees', coral: 'birds', baobab: 'bats', tobacco: 'moths' }, cross: { clean: 'purecross', self: 'ownpollen', late: 'ownpollen', unbagged: 'otherpollen', undusted: 'nopollen' },
    fruit: { tomato: 'berry', mango: 'drupe', apple: 'pome', bean: 'legume', okra: 'capsule', sunflower: 'achene', maize: 'grain', custard: 'aggregate' }, spread: { parachute: 'wind', winged: 'wind', coconut: 'water', burr: 'fur', guava: 'eaten', balsam: 'burst' },
    sprout: { bean: 'epi2', castor: 'epi2', onion: 'epi1', pea: 'hypo2', maize: 'hypo1' }, partner: { nodule: 'mutual', lichen: 'mutual', cuscuta: 'robber', mistletoe: 'half', orchid: 'lodger' }
  };
  const name = (kind, of) => (NAME[kind] ? NAME[kind][of] : of);
  const HOME = { bean: ['coat', 'hilum', 'micropyle', 'cotyledon', 'plumule', 'radicle'], maize: ['endosperm', 'scutellum', 'mplumule', 'mradicle'] };   // the seed in which a part lies
  const RACEMOSE = ['raceme', 'spike', 'corymb', 'umbel', 'head'];               // the others are cymose
  // K sepals, C petals, P both alike, A stamens, G carpels. Brackets: joined
  const FORMULA = { solan: 'K(5) C(5) A5 G(2)', faba: 'K(5) C1+2+(2) A(9)+1 G1', lili: 'P3+3 A3+3 G(3)', brassi: 'K2+2 C4 A2+4 G(2)', malva: 'K(5) C5 A(∞) G(5)' };

  // Falling 2 m in still air takes this many seconds. The first two change each time (b.fall, b.spin).
  const HEIGHT = 2, WIND = 3, FALL = { coconut: 0.6, burr: 0.8, guava: 0.6, balsam: 0.7 };
  // Height of the seedlings: b.start mm on day 6, then b.rate mm a day, for a bean. The others differ from it by [mm on day 6, mm a day].
  const OTHER = { bean: [0, 0], castor: [2, 1], onion: [-3, -3], pea: [3, -1], maize: [6, 3] };
  const grows = (b, of) => b.rate + OTHER[of][1], tall = (b, of, day) => b.start + OTHER[of][0] + (day - 6) * grows(b, of);

  /* The number that an instrument shows.  spread: seconds;  sprout: mm */
  const number = b => (b.kind === 'spread' ? { parachute: b.fall, winged: b.spin }[b.of] || FALL[b.of] : tall(b, b.of, b.look === 'd6' ? 6 : 8));
  const inst = b => (b.look === 'drop' ? 'clock' : b.look === 'd6' || b.look === 'd8' ? 'ruler' : 'see');
  const NEAR = { clock: 0.05, ruler: 1 };       // how far a reading may be off
  const STEP = { clock: 0.1, ruler: 1 };        // how finely it can be read
  const says = b => [...new Set(Object.values(TAB[b.kind]).map(r => r[b.look]))];
  const reading = b => (inst(b) === 'see' ? TAB[b.kind][b.of][b.look] : number(b));
  const near = (i, read, right) => (i === 'see' ? read === right : Math.abs(read - right) <= NEAR[i] + 1e-9);
  // How long a fall takes: as long as for any stone, longer, or much longer
  const slow = s => (s < 1.2 ? 0 : s < 3 ? 1 : 2);
  /* Could this specimen give this reading? This is how the notes prove an answer: every other specimen is ruled out. */
  function fits(kind, of, look, read) {
    if (look === 'drop') return slow(read) === { parachute: 2, winged: 1 }[of] || (slow(read) === 0 && of in FALL);
    if (look === 'd6' || look === 'd8') return true;                              // a height tells no kind
    return TAB[kind][of][look] === read;
  }

  const api = { LOOKS, TAB, NAME, name, HOME, RACEMOSE, FORMULA, HEIGHT, WIND, FALL, NEAR, STEP, grows, tall, number, inst, says, reading, near, slow, fits };
  root.FlowersKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
