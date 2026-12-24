/* Hard water and soap: what a ruler, the eye and a burette show on four benches.
   No page code and no text. A bench is plain data: { kind, n, ... }. n is 0 before the run and 1 after it.
   foam: soap or detergent shaken with water;  salts: soap or washing soda in salt solutions;
   soap: soap solution from a burette until the lather lasts;  treat: the same after the water was treated.
   Hardness is in mg/L "as calcium carbonate": 100 mg/L is 1 mmol/L of calcium and magnesium ions together. */
(function (root) {
  const MOLAR = 100;   // mg of calcium carbonate for each mmol (100.1)

  /* ---------- soap or detergent in a test tube ----------
     Calcium and magnesium ions take soap out as scum, two soap ions for each. Only the soap that is left makes foam.
     The soap in the tube is enough for a hardness of `dose`. A detergent forms no scum and loses little foam. */
  const FOAM = { dose: 400, tall: 5.2, bend: 1.3, detergent: 5.4, loss: 0.9 }, WASH = ['soap', 'detergent'], NATURE = { rain: 5, tap: 100, well: 280, sea: 6300 };
  const free = hard => Math.max(0, 1 - hard / FOAM.dose), foam = b => (b.wash === 'soap' ? FOAM.tall * Math.pow(free(b.hard), FOAM.bend) : FOAM.detergent - FOAM.loss * b.hard / (b.hard + FOAM.dose));   // cm
  const scum = b => (b.wash === 'soap' ? Math.min(b.hard, FOAM.dose) / FOAM.dose : 0);   // 0 to 1

  /* ---------- salt solutions ----------
     All have the same strength, 0.02 mol/L. A salt is hard when it brings calcium or magnesium ions. */
  const SALTS = { sodiumChloride: 0, potassiumNitrate: 0, sodiumSulfate: 0, calciumChloride: 1, calciumNitrate: 1, magnesiumSulfate: 1, hard: 1, soft: 0 }, SHELF = Object.keys(SALTS).slice(0, 6), TESTS = ['soap', 'soda'], SEEN = ['foam', 'scum', 'cloud', 'clear'];
  const look = b => (b.test === 'soap' ? (SALTS[b.salt] ? 'scum' : 'foam') : SALTS[b.salt] ? 'cloud' : 'clear');

  /* ---------- soap solution from a burette ----------
     50 mL of water. blank: mL that even distilled water needs;  k: mL for each mg/L */
  const titre = (hard, blank, k) => blank + k * hard;

  /* ---------- treatments ----------
     temp: hardness that belongs to hydrogencarbonate, perm: the rest. Some calcium carbonate always stays dissolved. */
  const TREAT = ['none', 'filter', 'boil', 'soda', 'resin', 'distil'], STAYS = 20, WATERS = { temp: { temp: 240, perm: 0 }, perm: { temp: 0, perm: 240 }, both: { temp: 160, perm: 140 } };
  function after(how, { temp, perm }) {
    if (how === 'boil') return Math.min(temp, STAYS) + perm; if (how === 'soda') return Math.min(temp + perm, STAYS); if (how === 'resin') return Math.min(temp + perm, 3); return how === 'distil' ? 0 : temp + perm;
  }
  const solid = b => (b.how === 'boil' ? b.temp - Math.min(b.temp, STAYS) : b.how === 'soda' ? b.temp + b.perm - after('soda', b) : 0);   // mg/L that falls out as a white solid

  // Names for a hardness, as the U.S. Geological Survey gives them
  const LEVELS = ['low', 'middle', 'high', 'top'], level = hard => LEVELS[hard <= 60 ? 0 : hard <= 120 ? 1 : hard <= 180 ? 2 : 3];

  // ---------- instruments ----------
  const INST = { foam: 'foam', salts: 'see', soap: 'titre', treat: 'titre' }, inst = b => INST[b.kind], LOOKS = { see: SEEN }, NEAR = { foam: 0.16, titre: 0.11 };   // how far a reading may be off
  const reading = b => ({ foam, salts: look, soap: b => titre(b.hard, b.blank, b.k), treat: b => titre(after(b.how, b), b.blank, b.k) })[b.kind](b);
  const near = (i, read, truth) => (LOOKS[i] ? read === truth : Math.abs(read - truth) <= NEAR[i] + 1e-9);

  const api = { MOLAR, FOAM, WASH, NATURE, SALTS, SHELF, TESTS, TREAT, STAYS, WATERS, LEVELS, LOOKS, NEAR, free, foam, scum, look, titre, after, solid, level, inst, reading, near };
  root.HardwaterKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
