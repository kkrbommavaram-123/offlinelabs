/* DNA and microbes: what can be seen or measured on eleven benches.
   No page code and no text. A bench is plain data: { kind, of, look, n, ... }. of: the specimen; look: the part or the test; n is 0 before the closer look and 1 after it.
   thread: DNA out of plant cells;  bases: the four bases of a sample;  gene: a changed gene;  match: DNA bands of a child and four men;  link: two genes on one chromosome;  finger: fingerprints;
   who: groups of microbes;  gram: the Gram stain;  plate: colonies from air, water and hands;  disc: antibiotics on a plate;  keep: keeping food */
(function (root) {
  const table = (looks, rows) => Object.fromEntries(Object.entries(rows).map(([of, line]) => [of, Object.fromEntries(line.split(' ').map((v, i) => [looks[i], v]))]));
  const LOOKS = {
    thread: ['cells', 'alcohol', 'biuret', 'dpa'], bases: ['tu', 'at', 'gc', 'a'], gene: ['letters', 'chain'], match: ['one', 'two', 'three'], link: ['like', 'new'], finger: ['deltas', 'core', 'ridges'],
    who: ['seen', 'nucleus', 'life', 'image'], gram: ['colour', 'shape', 'group', 'wall'], plate: ['where', 'colony', 'quarter'], disc: ['across', 'inside', 'again'], keep: ['day3', 'ph', 'water', 'warm', 'n0', 'n2']
  };
  // What a careful student sees. One line for each specimen, in the order of LOOKS. '#' is a number, which number() works out.
  const TAB = {
    thread: table(LOOKS.thread, { clean: 'burst threads nopro bluedna', nogrind: 'whole nothing empty pale', nosoap: 'nuclei nothing empty pale', noprotease: 'burst threads violet bluedna', noalcohol: 'burst mixed empty bluedna' }),
    bases: table(LOOKS.bases, { dsdna: 'hast same same #', ssdna: 'hast apart apart #', dsrna: 'hasu same same #', ssrna: 'hasu apart apart #' }),
    gene: table(LOOKS.gene, { copy: 'none same', silent: 'one same', missense: 'one oneaa', nonsense: 'one stops', plus: 'more shifted', minus: 'less shifted' }),
    match: table(LOOKS.match, { man1: 'yes yes yes', man2: 'yes yes no', man3: 'yes no yes', man4: 'no yes yes', man5: 'no no yes' }),
    link: table(LOOKS.link, { near: '# #', middle: '# #', far: '# #', free: '# #' }),
    finger: table(LOOKS.finger, { arch: 'd0 hill #', loop: 'd1 back #', whorl: 'd2 rings #', double: 'd2 twist #' }),
    who: table(LOOKS.who, { rods: 'tiny loose splits #', osci: 'green loose light #', yeast: 'buds core sugar #', mould: 'hairy core spores #', slipper: 'swims core eats #', virus: 'spikes nocell needs #' }),
    gram: table(LOOKS.gram, { staph: 'purple round clusters thick', strep: 'purple round chains thick', bacil: 'purple rod chains thick', coli: 'pink rod single thin', neiss: 'pink round pairs thin', vibrio: 'pink comma single thin', spir: 'pink spiral single thin' }),
    plate: table(LOOKS.plate, { air: 'here furry #', finger: 'print smooth #', hair: 'line smooth #', pond: 'all smooth #', sealed: 'nowhere nocol #', boiled: 'nowhere nocol #' }),
    disc: table(LOOKS.disc, { killer: '# clear dead', stopper: '# clear grows', weak: '# clear grows', mixed: '# spots grows', useless: '# lawn grows' }),
    keep: table(LOOKS.keep, { canned: 'fresh mild much stays # #', fridge: 'fresh mild much spoils # #', brine: 'fresh mild little stays # #', dried: 'fresh mild little stays # #', pickle: 'fresh sour much stays # #', open: 'bad mild much spoils # #' })
  };
  // The name that a specimen stands for, where the two differ
  const NAME = {
    gene: { copy: 'nochange', plus: 'frame', minus: 'frame' }, match: { man1: 'could', man2: 'cannot', man3: 'cannot', man4: 'cannot', man5: 'cannot' }, link: { near: 'linked', middle: 'linked', far: 'linked' },
    who: { rods: 'bacterium', osci: 'cyano', yeast: 'fungus', mould: 'fungus', slipper: 'protozoan' }, plate: { sealed: 'nobody', boiled: 'nobody' },
    keep: { canned: 'heat', fridge: 'cold', brine: 'nowater', dried: 'nowater', pickle: 'acid', open: 'unkept' }
  };
  const name = (kind, of) => (NAME[kind] && NAME[kind][of]) || of;

  // ---------- numbers ----------
  // bases: percent of A, T or U, G, C. b.a: percent of A in the double DNA, where A pairs with T and G with C
  const bases = b => ({ dsdna: [b.a, b.a, 50 - b.a, 50 - b.a], ssdna: [24, 33, 26, 17], dsrna: [28, 28, 22, 22], ssrna: [31, 22, 20, 27] }[b.of]);
  /* link: b.t offspring of a test cross. b.r1, b.r2: percent of new mixtures for the two pairs of neighbours. For the outer pair it is a little less than
     their sum, because two crossovers between the genes undo each other. b.r3: genes on different chromosomes. */
  const share = b => ({ near: b.r1, middle: b.r2, far: b.r1 + b.r2 - 2, free: b.r3 }[b.of]), mixed = b => Math.round(b.t * share(b) / 100);
  // The genes on their chromosome: the outer two are ORDER[k][0] and [2], the middle one is [1]. The fourth lies on another chromosome.
  const ORDER = ['ABCD', 'ACBD', 'BACD', 'DABC', 'ADBC', 'BDCA', 'CADB', 'DCAB', 'BCDA', 'CBAD', 'ABDC', 'DBAC'], PAIR = { near: [0, 1], middle: [1, 2], far: [0, 2], free: [0, 3] };
  const genes = b => PAIR[b.of].map(i => ORDER[b.k][i]).sort().join('');
  // who: how large the picture is. TIMES: magnification; b.len: mm in the picture of the bacterium
  const TIMES = { rods: 10000, osci: 1000, yeast: 5000, mould: 100, slipper: 100, virus: 200000 }, IMAGE = { osci: 8, yeast: 25, mould: 15, slipper: 22, virus: 20 };
  // plate: colonies as [x, y, furry] on a plate of radius 46 round 0, 0. The quarter with x > 0 and y < 0 is counted. b.m: colonies of the pond in each quarter
  const spin = (list, f) => list.map(([x, y, h]) => { const [a, b] = f(x, y); return [a, b, h]; });
  function colonies(b) {
    if (b.of === 'pond') {   // spread evenly: the same number in each quarter, never two that touch
      const spots = []; for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const x = 5.5 + i * 7.8 + (j % 2) * 2.4, y = -5.5 - j * 7.8 - (i * 7 % 3) * 0.9; if (Math.hypot(x, y) < 42) spots.push([x, y, 0]); }
      const one = spots.map((s, i) => [s, i * 11 % spots.length]).sort((a, c) => a[1] - c[1]).slice(0, b.m).map(([s]) => s);
      return [...one, ...spin(one, (x, y) => [y, -x]), ...spin(one, (x, y) => [-x, -y]), ...spin(one, (x, y) => [-y, x])];
    }
    return { air: [[14, -22, 1], [30, -10, 0], [-24, -18, 0], [-12, 24, 1], [22, 26, 0]],
      finger: [-24, 0, 24].flatMap(x => [[-4, -14], [4, -12], [-6, -5], [1, -4], [6, -2], [-4, 5], [4, 7], [0, 14]].map(([a, c]) => [x + a + 0.5, c + Math.abs(x) / 6 - 5, 0])),
      hair: Array.from({ length: 11 }, (_, i) => [-34 + i * 6.8, 24 - i * 5 + 7 * Math.sin(i * 0.9), 0]), sealed: [], boiled: [] }[b.of];
  }
  const quarter = b => colonies(b).filter(([x, y]) => x > 0 && y < 0).length;
  // disc: mm across the clear circle, with the disc of 6 mm in it
  const DISC = 6, wide = b => ({ killer: b.d1, stopper: b.d2, weak: b.d3, mixed: b.d4, useless: DISC }[b.of]);
  // keep: living bacteria in one drop at the start and after 2 hours in a warm room. b.times: how often they doubled in the open jar
  const START = 100, living = b => (b.of === 'canned' ? 0 : b.look === 'n0' ? START : { open: START * Math.pow(2, b.times), pickle: 60, brine: 90, dried: 80, fridge: START }[b.of]);
  // finger: b.count, the ridges between the delta and the core
  const number = b => ({
    bases: () => bases(b)[0], link: () => (b.look === 'new' ? mixed(b) : b.t - mixed(b)), finger: () => (b.of === 'arch' ? 0 : b.count), who: () => (b.of === 'rods' ? b.len : IMAGE[b.of]), plate: () => quarter(b), disc: () => wide(b), keep: () => living(b)
  }[b.kind]());

  const INST = { a: 'percent', like: 'tally', new: 'tally', ridges: 'count', image: 'ruler', quarter: 'count', across: 'ruler', n0: 'tally', n2: 'tally' }, inst = b => INST[b.look] || 'see';
  const UNIT = { percent: '%', tally: '', count: '', ruler: 'mm' };
  const says = b => [...new Set(Object.values(TAB[b.kind]).map(r => r[b.look]))];
  const reading = b => (inst(b) === 'see' ? TAB[b.kind][b.of][b.look] : number(b));
  // How far a reading may be off: a counter shows its number, so it must be right. When there are many things to count, one more or less is fine.
  const off = (i, right) => (i === 'tally' || (i === 'count' && right < 8) ? 0 : 1), near = (i, read, right) => (i === 'see' ? read === right : Math.abs(read - right) <= off(i, right) + 1e-9);
  const zone = mm => (mm < 8 ? 0 : mm < 16 ? 1 : 2);   // no clear ring, a narrow one, a wide one
  /* Could this specimen give this reading? This is how the notes prove an answer: every other specimen is ruled out. */
  function fits(kind, of, look, read) {
    switch (look) {
      case 'a': case 'image': return true;                                        // this number tells no name
      case 'new': return (read > 160) === (of === 'free');                        // of about 400
      case 'like': return (read < 240) === (of === 'free');
      case 'ridges': return (read === 0) === (of === 'arch');
      case 'quarter': return (read === 0) === (name(kind, of) === 'nobody');
      case 'across': return zone(read) === { useless: 0, weak: 1 }[of] || (zone(read) === 2 && !['useless', 'weak'].includes(of));
      case 'n0': return (read === 0) === (of === 'canned');
      case 'n2': return (of === 'canned' ? read === 0 : of === 'open' ? read > START : read > 0 && read <= START);
      default: return TAB[kind][of][look] === read;
    }
  }

  // ---------- the gene: a piece of the human gene for beta-globin. GAG, its third triplet, is the one that changes to GTG in sickle cell disease ----------
  const GENE = 'ACTCCTGAGGAGAAGTCTGCCGTTACT', SHOWN = 24;   // 8 triplets are shown, the rest fills up a shifted frame
  const CODE = (() => { const o = 'TCAG', aa = 'Phe Phe Leu Leu Ser Ser Ser Ser Tyr Tyr stop stop Cys Cys stop Trp Leu Leu Leu Leu Pro Pro Pro Pro His His Gln Gln Arg Arg Arg Arg Ile Ile Ile Met Thr Thr Thr Thr Asn Asn Lys Lys Ser Ser Arg Arg Val Val Val Val Ala Ala Ala Ala Asp Asp Glu Glu Gly Gly Gly Gly'.split(' '), c = {}; [...o].forEach((x, i) => [...o].forEach((y, j) => [...o].forEach((z, k) => { c[x + y + z] = aa[i * 16 + j * 4 + k]; }))); return c; })();
  // b.site 0 to 2: which triplet changes, GAG, GAG or AAG. [place of the letter in the triplet, new letter] of each change; plus puts a letter in before that place, minus takes one out
  const EDIT = { silent: [2, 'A', 'A', 'A'], missense: [1, 'T', 'T', 'C'], nonsense: [0, 'T', 'T', 'T'], plus: [1, 'C', 'C', 'C'], minus: [1] };
  function letters(b) {   // the letters of the changed gene, as many as belong to the 8 triplets, and what follows them
    const at = 6 + 3 * b.site, s = GENE; if (b.of === 'copy') return { shown: s.slice(0, SHOWN), all: s };
    const e = EDIT[b.of], i = at + e[0], put = e[1 + b.site];
    if (b.of === 'plus') return { shown: s.slice(0, i) + put + s.slice(i, SHOWN), all: s.slice(0, i) + put + s.slice(i) };
    if (b.of === 'minus') return { shown: s.slice(0, i) + s.slice(i + 1, SHOWN), all: s.slice(0, i) + s.slice(i + 1) };
    return { shown: s.slice(0, i) + put + s.slice(i + 1, SHOWN), all: s.slice(0, i) + put + s.slice(i + 1) };
  }
  function chain(all) { const out = []; for (let i = 0; i < 8; i++) { const a = CODE[all.slice(3 * i, 3 * i + 3)]; out.push(a); if (a === 'stop') break; } return out; }

  // ---------- the bands: for each probe the place of the bands of the ladder (pieces of 10 to 1 kb; short pieces run faster), mother, child and man, in 100 parts from the top ----------
  const KB = [10, 6, 4, 3, 2, 1], LADDER = KB.map(k => Math.round(8 + 72 * (1 - Math.log10(k)))), SPOTS = [[[22, 64], 40, 80], [[34, 74], 54, 14], [[16, 50], 70, 32], [[28, 84], 56, 14], [[42, 70], 24, 86], [[20, 58], 76, 38]];
  function bands(b) {   // b.k 0 to 5: which family. The child has one band of its mother and one of its father.
    const j = LOOKS.match.indexOf(b.look), [mum, dad, other] = SPOTS[(b.k + 2 * j) % 6], has = TAB.match[b.of][b.look] === 'yes', n = Number(b.of.slice(3));
    return { ladder: LADDER, kb: KB, mother: mum, child: [mum[(b.k + j) % 2], dad], man: has ? [dad, other] : [other, dad + (n % 2 ? 10 : -10)] };
  }

  const api = { LOOKS, TAB, NAME, name, bases, share, mixed, ORDER, genes, TIMES, IMAGE, colonies, quarter, DISC, wide, START, living, number, inst, UNIT, says, reading, off, near, zone, fits, GENE, SHOWN, CODE, letters, chain, bands };
  root.DnaKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
