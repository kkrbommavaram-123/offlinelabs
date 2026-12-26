/* Leaves of dry and wet places: what can be seen or measured on five benches.
   No page code and no text. A bench is plain data: { kind, of, look, n, ... }. of: the specimen; look: the part or the test; n is 0 before the closer look and 1 after it.
   place: whole plants of seven places;  cut: leaves cut across;  pores: the pores (stomata) on a small square of both sides;  air: the air inside stalks;  loss: water lost by picked leaves */
(function (root) {
  const table = (looks, rows) => Object.fromEntries(Object.entries(rows).map(([of, line]) => [of, Object.fromEntries(line.split(' ').map((v, i) => [looks[i], v]))]));
  const LOOKS = { place: ['leaf', 'stem', 'root'], cut: ['skin', 'where', 'inside'], pores: ['top', 'under', 'close'], air: ['swim', 'm0', 'm1'], loss: ['area', 'start', 'end'] };
  // What a careful student sees. One line for each specimen, in the order of LOOKS. '#' is a number, which number() works out.
  const TAB = {
    place: table(LOOKS.place, { hyacinth: 'sponge short tuft', lily: 'plate lying mud', hydrilla: 'rings soft mud', cactus: 'spines pads wide', mangrove: 'salt woody up', orchid: 'strap stands hang', bean: 'broad stands hairs' }),
    cut: table(LOOKS.cut, { oleander: 'thick pits packed', marram: 'thick roll hinge', aloe: 'thick both store', lily: 'thin above rooms', hydrilla: 'hardly none two', bean: 'thin below usual' }),
    pores: table(LOOKS.pores, { lily: '# # flat', bean: '# # flat', maize: '# # flat', oleander: '# # pit', hydrilla: '# # nopore' }),
    air: table(LOOKS.air, { hyacinth: 'high # #', lily: 'high # #', bean: 'low # #', cactus: 'low # #' }),
    loss: table(LOOKS.loss, { lily: '# # #', bean: '# # #', oleander: '# # #' })
  };
  // The name that a specimen stands for, where the two differ
  const NAME = {
    place: { hyacinth: 'floater', lily: 'rooted', hydrilla: 'sunk', cactus: 'dry', mangrove: 'salty', orchid: 'ontree', bean: 'field' },
    pores: { lily: 'floating', bean: 'broadleaf', maize: 'upright', oleander: 'dryleaf', hydrilla: 'sunkleaf' }, air: { hyacinth: 'waterplant', lily: 'waterplant', bean: 'landplant', cactus: 'landplant' }, loss: { lily: 'pond', bean: 'garden', oleander: 'dryplace' }
  };
  const name = (kind, of) => (NAME[kind] && NAME[kind][of]) || of;

  // ---------- numbers ----------
  const round = (v, d) => Number(v.toFixed(d));
  // pores: on a square of 0.05 mm². b.up: upper side of the floating leaf;  b.low: lower side of the broad leaf;  b.pit: in the pits of the dry leaf
  const FIELD = 0.05, pores = b => ({ lily: [b.up, 0], bean: [2, b.low], maize: [3, 3], oleander: [0, b.pit], hydrilla: [0, 0] }[b.of][b.look === 'top' ? 0 : 1]);
  // air: b.v1 to b.v4: percent of air in a piece of 20 cm³. Its tissue without the air weighs 1.02 g for each cm³. All of the air is replaced by water.
  const PIECE = 20, TISSUE = 1.02, share = b => ({ hyacinth: b.v1, lily: b.v2, bean: b.v3, cactus: b.v4 }[b.of]);
  const mass = b => { const gas = PIECE * share(b) / 100, m0 = round((PIECE - gas) * TISSUE, 1); return b.look === 'm0' ? m0 : round(m0 + gas, 1); };
  /* loss: picked leaves lie on a balance for 5 hours. b.s1 to b.s3: area in cm² (one side);  b.r1 to b.r3: mg of water lost from each cm² in an hour.
     THICK: how many mg one cm² of the fresh leaf weighs. The bunch of bean leaves is the largest and loses the most grams, but not the most from each cm². */
  const HOURS = 5, THICK = { lily: 30, bean: 20, oleander: 55 }, AT = { lily: 1, bean: 2, oleander: 3 }, area = b => b['s' + AT[b.of]];
  const start = b => round(area(b) * THICK[b.of] / 1000, 2), end = b => round(start(b) - area(b) * b['r' + AT[b.of]] * HOURS / 1000, 2);
  const rateOf = (s, m0, m1) => 1000 * (m0 - m1) / (s * HOURS), rate = b => rateOf(area(b), start(b), end(b));   // from the numbers that the instruments show

  const number = b => ({ top: pores, under: pores, m0: mass, m1: mass, area, start, end }[b.look](b));
  const INST = { top: 'count', under: 'count', m0: 'balance', m1: 'balance', start: 'balance', end: 'balance', area: 'grid' }, inst = b => INST[b.look] || 'see';
  const UNIT = { count: '', balance: 'g', grid: 'cm²' };
  const says = b => [...new Set(Object.values(TAB[b.kind]).map(r => r[b.look]))];
  const reading = b => (inst(b) === 'see' ? TAB[b.kind][b.of][b.look] : number(b));
  // How far a reading may be off: a balance and the counter of the squared paper show their number. When there are many pores to count, one more or less is fine.
  const off = (i, right) => (i === 'count' && right >= 6 ? 1 : 0), near = (i, read, right) => (i === 'see' ? read === right : Math.abs(read - right) <= off(i, right) + 1e-9);
  const zone = n => (n <= 0 ? 0 : n < 5 ? 1 : n < 11 ? 2 : 3);   // no pores, a few, some, many
  /* Could this specimen give this reading? This is how the notes prove an answer: every other specimen is ruled out. */
  function fits(kind, of, look, read) {
    switch (look) {
      case 'top': return zone(read) === { lily: 3, bean: 1, maize: 1, oleander: 0, hydrilla: 0 }[of];
      case 'under': return zone(read) === { lily: 0, bean: 3, maize: 1, oleander: 2, hydrilla: 0 }[of];
      case 'm0': return (read < 15) === (name(kind, of) === 'waterplant');
      case 'm1': return true;                                                     // with water in it, every piece weighs about the same
      case 'area': case 'start': case 'end': return true;                         // only all three together tell something: see needs in practicals.js
      default: return TAB[kind][of][look] === read;
    }
  }

  const api = { LOOKS, TAB, NAME, name, FIELD, PIECE, TISSUE, share, HOURS, THICK, area, start, end, rate, rateOf, number, inst, UNIT, says, reading, off, near, zone, fits };
  root.LeavesKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
