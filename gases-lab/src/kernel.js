/* Making gases: what the balance, the syringe, the test papers, the jars and the measuring cylinder show on three benches.
   No page code and no text. A bench is plain data: { kind, check, n, ... }. check: what the student looks at. n is 0 before the run and 1 after it.
   jar: a gas is weighed, shaken with water, tested with litmus and caught in a jar in three ways;
   dry: a mixture gives a gas, which passes through a drying agent;  oxygen: hydrogen peroxide with manganese(IV) oxide, and the gas over water. */
(function (root) {
  const MOLE = 24000, SYRINGE = 100, WATER = 20, AIR = 28.96;   // mL for one mole of gas at room temperature; mL of gas; mL of water that is shaken with it; g/mol

  /* ---------- the gases ----------
     m: g/mol.  sol: mL of gas that 1 mL of water takes up at 20 °C under 1 atm of the gas.
     litmus: what a damp red and a damp blue paper do together.  test: what shows that the gas is there */
  const GASES = {
    hydrogen: { m: 2.02, sol: 0.019, litmus: 'same', test: 'flame' }, oxygen: { m: 32, sol: 0.032, litmus: 'same', test: 'splint' }, carbonDioxide: { m: 44.01, sol: 0.92, litmus: 'red', test: 'litmus' },
    ammonia: { m: 17.03, sol: 747, litmus: 'blue', test: 'litmus' }, chlorine: { m: 70.9, sol: 2.47, litmus: 'white', test: 'litmus' }, hydrogenChloride: { m: 36.46, sol: 473, litmus: 'red', test: 'litmus' }, sulfurDioxide: { m: 64.06, sol: 42, litmus: 'red', test: 'litmus' }
  };
  const SHELF = Object.keys(GASES), WAYS = ['over', 'up', 'down'], JAR = ['mass', 'shake', 'litmus', ...WAYS];
  const mass = m => m * SYRINGE / MOLE;   // g of 100 mL
  const kept = g => Math.max(0, SYRINGE - GASES[g].sol * WATER);   // mL of 100 mL that is left after the shaking
  /* Where in the jar the test for the gas works. The flask gives just enough gas for one jar.
     over: the jar is full of water at first.  up: the jar stands on its base and the tube reaches its bottom.  down: its mouth looks down and the tube reaches its top. */
  function filled(g, way) {
    const { m } = GASES[g], left = kept(g) / SYRINGE;
    if (way === 'over') return left > 0.75 ? 'all' : left > 0.05 ? 'some' : 'none';
    const pull = (way === 'up' ? 1 : -1) * (m / AIR - 1);   // above 0: the gas stays in the jar
    return pull > 0.2 ? 'all' : pull > 0 ? 'some' : 'none';   // a gas that is only a little heavier than air mixes with it
  }
  const jar = b => ({ mass: () => mass(GASES[b.gas].m), shake: () => kept(b.gas), litmus: () => GASES[b.gas].litmus }[b.check] || (() => filled(b.gas, b.check)))();

  /* ---------- drying ----------
     Every mixture gives a damp gas. An acid holds back ammonia, quicklime holds back every acidic gas, and calcium chloride binds ammonia. Glass beads do nothing. */
  const MIXES = { ammonium: 'ammonia', marble: 'carbonDioxide', manganese: 'chlorine', zinc: 'hydrogen', sulfite: 'sulfurDioxide' };
  const SHELVES = Object.keys(MIXES), DRYERS = ['none', 'acid', 'lime', 'chloride', 'beads'], DRY = ['litmus', 'ice'], ACIDIC = ['carbonDioxide', 'chlorine', 'sulfurDioxide', 'hydrogenChloride'];
  const passes = (g, dryer) => !(g === 'ammonia' && (dryer === 'acid' || dryer === 'chloride')) && !(dryer === 'lime' && ACIDIC.includes(g));
  const damp = dryer => dryer === 'none' || dryer === 'beads';
  function dry(b) {
    const g = MIXES[b.mix], out = passes(g, b.dryer); if (b.check === 'ice') return out && damp(b.dryer) ? 'dew' : 'clear';
    return out ? GASES[g].litmus : 'same';
  }

  /* ---------- oxygen ----------
     2 mol of hydrogen peroxide give 1 mol of oxygen. The black powder is a catalyst: it is still there at the end and does not change the amount of gas.
     The first bubbles are mostly air from the flask. */
  const ML = [5, 10, 15, 20], POWDER = [0.5, 1], STRENGTH = [0.25, 0.5, 1], OXYGEN = ['volume', 'left', 'early', 'late'], TUBE = 250;   // mL; g; mol/L; mL of the measuring cylinder
  const each = c => c * MOLE / 1000 / 2, volume = b => b.ml * each(b.c);   // mL of oxygen from 1 mL of solution, and from all of it
  const oxygen = b => ({ volume: volume(b), left: b.powder, early: 'glows', late: 'relights' })[b.check];

  // ---------- instruments ----------
  const INST = { mass: 'mass', shake: 'syringe', litmus: 'litmus', over: 'jar', up: 'jar', down: 'jar', ice: 'ice', volume: 'cylinder', left: 'powder', early: 'splint', late: 'splint' };
  const LOOKS = { litmus: ['same', 'blue', 'red', 'white'], jar: ['all', 'some', 'none'], ice: ['dew', 'clear'], splint: ['relights', 'glows'] };
  const NEAR = { mass: 0.0011, syringe: 1.5, cylinder: 3, powder: 0.006 };   // how far a reading may be off
  const inst = b => INST[b.check], reading = b => ({ jar, dry, oxygen })[b.kind](b);
  const near = (i, read, truth) => (LOOKS[i] ? read === truth : Math.abs(read - truth) <= NEAR[i] + 1e-9);
  const alike = (i, a, b) => (LOOKS[i] ? a === b : Math.abs(a - b) <= 2 * NEAR[i] + 1e-9);   // too close: one written number can be right for both

  const api = { MOLE, SYRINGE, WATER, AIR, GASES, SHELF, WAYS, JAR, MIXES, SHELVES, DRYERS, DRY, ML, POWDER, STRENGTH, OXYGEN, TUBE, INST, LOOKS, NEAR, mass, kept, filled, passes, damp, each, volume, inst, reading, near, alike };
  root.GasesKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
