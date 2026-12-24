/* Comparing electrodes: what the lamp, the thermometer, the eye, the test papers and the balance show on three benches.
   No page code and no text. A bench is plain data: { kind, check, n, ... }. check: what the student looks at. n is 0 before the run and 1 after it.
   melt: a dry solid in a crucible with two carbon rods, cold and molten;  gases: solutions with two platinum electrodes;
   copper: copper sulfate solution with carbon electrodes, copper electrodes, or an impure copper electrode. */
(function (root) {
  const F = 96485, COPPER = 63.55;   // C for one mole of electrons; g for one mole of copper

  /* ---------- solids that are heated ----------
     A salt conducts only when its ions can move, so only when it is molten. A metal always conducts, wax never does.
     melts: °C.  plus: what comes off at the positive electrode of the molten salt */
  const SOLIDS = {
    leadBromide: { type: 'salt', melts: 371, plus: 'brown' }, zincChloride: { type: 'salt', melts: 290, plus: 'green' }, leadIodide: { type: 'salt', melts: 402, plus: 'violet' },
    tin: { type: 'metal', melts: 232 }, wax: { type: 'wax', melts: 58 }
  };
  const SHELF = Object.keys(SOLIDS), MELT = ['cold', 'hot', 'plus', 'minus', 'point'];
  function melt(b) {
    const s = SOLIDS[b.stuff], salt = s.type === 'salt';
    return { cold: () => (s.type === 'metal' ? 'bright' : 'dark'), hot: () => (s.type === 'wax' ? 'dark' : 'bright'), plus: () => (salt ? s.plus : 'nothing'), minus: () => (salt ? 'metal' : 'nothing'), point: () => s.melts }[b.check]();
  }

  /* ---------- solutions with platinum electrodes ----------
     minus: a metal that is less reactive than hydrogen settles, otherwise hydrogen comes off and leaves hydroxide ions.
     plus: chlorine when there are many chloride ions, otherwise oxygen.  ph: colour of indicator paper in the liquid beside the negative electrode */
  const LIQUIDS = {
    acid: { plus: 'oxygen', minus: 'hydrogen', ph: 'red' }, brine: { plus: 'chlorine', minus: 'hydrogen', ph: 'purple' }, weak: { plus: 'oxygen', minus: 'hydrogen', ph: 'purple' },
    copperSulfate: { plus: 'oxygen', minus: 'copper', ph: 'orange' }, copperChloride: { plus: 'chlorine', minus: 'copper', ph: 'orange' }
  };
  const RACK = Object.keys(LIQUIDS), GASES = ['seeP', 'splint', 'litmus', 'seeM', 'flame', 'paper'], AT_PLUS = GASES.slice(0, 3);
  function gases(b) {
    const s = LIQUIDS[b.liquid], cl = s.plus === 'chlorine', cu = s.minus === 'copper';
    return { seeP: cl ? 'pale' : 'clear', splint: cl ? 'out' : 'relights', litmus: cl ? 'white' : 'blue', seeM: cu ? 'copper' : 'clear', flame: cu ? 'nogas' : 'pop', paper: s.ph }[b.check];
  }

  /* ---------- copper sulfate and two kinds of electrode ----------
     Every electrode weighs START at first. The current flows for one hour. Two electrons bring down one copper ion.
     A copper electrode at the positive side gives its own copper to the solution. What is not copper in the impure one falls down as mud: pure is the share of copper.
     Carbon loses a few crumbs, because the oxygen slowly eats it. */
  const PAIRS = ['carbon', 'copper', 'raw'], COPPERS = ['seen', 'blue', 'lost', 'gain'], AMPS = [1, 1.5, 2], START = 10, HOUR = 3600, CRUMBS = 0.02, RAW = 0.85;
  const FLASK = 0.05;   // mol of copper ions at first: 100 mL with 0.5 mol/L
  const settled = b => b.amps * HOUR * COPPER / (2 * F), lost = b => ({ carbon: CRUMBS, copper: settled(b), raw: settled(b) / b.pure })[b.pair];   // g
  const left = b => (b.pair === 'carbon' ? Math.max(0, 1 - settled(b) / COPPER / FLASK) : 1);   // share of the copper ions that is still dissolved
  const copper = b => ({ seen: { carbon: 'gas', copper: 'thin', raw: 'mud' }[b.pair], blue: b.pair === 'carbon' ? 'paler' : 'same', lost: START - lost(b), gain: START + settled(b) })[b.check];

  // ---------- instruments ----------
  const INST = { cold: 'lamp', hot: 'lamp', plus: 'vapour', minus: 'drop', point: 'temp', seeP: 'gasP', splint: 'splint', litmus: 'litmus', seeM: 'gasM', flame: 'flame', paper: 'paper', seen: 'plate', blue: 'blue', lost: 'mass', gain: 'mass' };
  const LOOKS = {
    lamp: ['bright', 'dark'], vapour: ['brown', 'green', 'violet', 'nothing'], drop: ['metal', 'nothing'], gasP: ['clear', 'pale'], splint: ['relights', 'out'], litmus: ['blue', 'white'],
    gasM: ['clear', 'copper'], flame: ['pop', 'nogas'], paper: ['red', 'orange', 'purple'], plate: ['gas', 'thin', 'mud'], blue: ['same', 'paler']
  };
  const NEAR = { temp: 3, mass: 0.006 };   // how far a reading may be off
  const inst = b => INST[b.check], reading = b => ({ melt, gases, copper })[b.kind](b);
  const near = (i, read, truth) => (LOOKS[i] ? read === truth : Math.abs(read - truth) <= NEAR[i] + 1e-9);

  const api = { F, COPPER, SOLIDS, SHELF, MELT, LIQUIDS, RACK, GASES, AT_PLUS, PAIRS, COPPERS, AMPS, START, RAW, INST, LOOKS, NEAR, settled, lost, left, inst, reading, near };
  root.ElectrodesKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
