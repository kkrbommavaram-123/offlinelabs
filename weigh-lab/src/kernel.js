/* Weigh and heat: what a balance, a thermometer or a measuring cylinder shows on seven benches.
   No page code and no text. A bench is plain data: { kind, n, ... }. n counts what was done to it: 0 before the start, then one more for each step.
   flask: two things that react in a plastic bottle on a balance;  jar: iron wool in a cylinder of air over water;  crystal, ribbon: a crucible that is heated and weighed;
   cup: a metal powder in copper(II) sulfate solution;  burner: a fuel that heats water;  drop: two tests for water */
(function (root) {
  const M = { H2O: 18.0, Mg: 24.3, O: 16.0, CO2: 44.0, Na2CO3: 106.0 }, C = 4.18;   // g/mol; J/(g °C), for water and for thin solutions
  const LAST = { flask: 1, jar: 7, crystal: 6, ribbon: 6, cup: 1, burner: 1, drop: 1 };

  // ---------- flask ----------
  const GAS = M.CO2 / M.Na2CO3;   // g of carbon dioxide from 1 g of sodium carbonate
  const flask = b => b.total - (b.n && b.mix === 'soda' && b.neck === 'open' ? b.salt * GAS : 0);

  // ---------- jar: the volume of the gas. Damp iron takes all the oxygen in four days. ----------
  // Every day before that takes more than one mark of the scale, so two equal readings really mean the end
  const OXYGEN = 0.209, TAKEN = [0, 0.42, 0.7, 0.89, 1, 1, 1, 1];
  const jar = b => b.air * (1 - (b.wool === 'damp' ? OXYGEN * TAKEN[b.n] : 0));

  // ---------- crucible with crystals ----------
  // x: molecules of water for each unit of salt;  dry: molar mass without water
  const SALTS = { vitriol: { x: 5, dry: 159.6, formula: 'CuSO₄' }, epsom: { x: 7, dry: 120.4, formula: 'MgSO₄' }, barium: { x: 2, dry: 208.2, formula: 'BaCl₂' } };
  const part = salt => { const { x, dry } = SALTS[salt], w = x * M.H2O; return w / (w + dry); };   // the part of the mass that is water
  const DRIED = [0, 0, 0.62, 0.91, 1, 1, 1], HOT = [0, 0, 1, 1, 1, 1, 1], BURNT = [0, 0, 0.06, 0.13, 0.2, 0.26, 0.31];   // by n. A strong flame breaks copper(II) sulfate up: it turns black and choking gases leave
  const crystal = b => (b.n === 0 ? b.pot : b.pot + b.mass * (1 - part(b.salt) * (b.flame === 'strong' ? HOT : DRIED)[b.n] - (b.flame === 'strong' && b.salt === 'vitriol' ? BURNT[b.n] : 0)));

  // ---------- crucible with magnesium ----------
  const RATIO = M.O / M.Mg, BURNS = { lift: [0, 0, 0.66, 0.93, 1, 1, 1], shut: [0, 0, 0.1, 0.17, 0.22, 0.26, 0.3], off: [0, 0, 0.8, 1, 1, 1, 1] };   // the part of the magnesium that has burnt
  const SMOKE = 0.14;             // the part of the oxide that flies away as white smoke when the lid is off
  const oxidised = b => BURNS[b.lid][b.n];
  const ribbon = b => { if (b.n === 0) return b.pot; const f = oxidised(b); return b.pot + b.mass * (1 - f) + b.mass * f * (1 + RATIO) * (b.lid === 'off' ? 1 - SMOKE : 1); };

  // ---------- cup ----------
  // Heat given out by 1 mol of the metal, kJ, from standard enthalpies of formation of the ions: Cu²⁺ +64.8, Zn²⁺ −153.9, Fe²⁺ −89.1, Mg²⁺ −466.9
  const SWAP = { Zn: 218.7, Fe: 153.9, Mg: 531.7 }, KEPT = 0.94;   // KEPT: what a foam cup with a lid keeps until the highest temperature
  const peak = b => b.room + KEPT * SWAP[b.metal] * b.c / C;   // kJ/mol times mol/L is J in each cm³, and 1 cm³ weighs 1 g
  // The temperature while the bench runs, q from 0 to 1: up in the first third, then slowly down, by 2.5 °C at most, so that the mark at the top stays in the lens
  const warm = (b, q) => { const top = peak(b) - b.room; return b.room + (q < 0.36 ? top * Math.sin(Math.PI / 2 * q / 0.36) : top - Math.min(2.5, 0.1 * top) * (q - 0.36) / 0.64); };

  // ---------- burner ----------
  // burns: heat of combustion, kJ/mol (data books)
  const FUELS = { methanol: { m: 32.0, burns: 726, eq: '2CH₃OH + 3O₂ → 2CO₂ + 4H₂O', formula: 'CH₃OH' }, ethanol: { m: 46.1, burns: 1367, eq: 'C₂H₅OH + 3O₂ → 2CO₂ + 3H₂O', formula: 'C₂H₅OH' }, propanol: { m: 60.1, burns: 2021, eq: '2C₃H₇OH + 9O₂ → 6CO₂ + 8H₂O', formula: 'C₃H₇OH' }, butanol: { m: 74.1, burns: 2676, eq: 'C₄H₉OH + 6O₂ → 4CO₂ + 5H₂O', formula: 'C₄H₉OH' } };
  const CAUGHT = { yes: 0.58, no: 0.38 };   // the part of the heat that reaches the water, with and without a draught shield
  const rise = b => CAUGHT[b.shield] * b.burnt * FUELS[b.fuel].burns / FUELS[b.fuel].m * 1000 / (C * b.water);

  // ---------- drop: tests for water ----------
  const TESTS = { sulfate: ['white', 'blue'], cobalt: ['blue', 'pink'] }, WET = { water: true, lemon: true, oil: false };

  /* What the instruments show, q of the way to the next step. mass in g, temp in °C, vol in cm³ */
  function shown(b, q = 0) {
    const next = Object.assign({}, b, { n: Math.min(LAST[b.kind], b.n + 1) }), go = (f, g = q) => f(b) + (f(next) - f(b)) * g;
    if (b.kind === 'flask') return { mass: go(flask) }; if (b.kind === 'jar') return { vol: go(jar) }; if (b.kind === 'crystal') return { mass: go(crystal, q < 1 ? 0 : 1) }; if (b.kind === 'ribbon') return { mass: go(ribbon, q < 1 ? 0 : 1) };
    if (b.kind === 'cup') return { temp: b.n ? warm(b, 1) : warm(b, q), top: b.n ? peak(b) : Math.max(b.room, warm(b, Math.min(q, 0.36))) };
    if (b.kind === 'burner') { const k = b.n ? 1 : q; return { mass: b.lamp - b.burnt * k, temp: b.room + rise(b) * k }; }
    return {};
  }
  // The reading that belongs in the notes. After the reaction in the cup, that is the highest temperature.
  function reading(b, inst) { const r = shown(b), v = inst === 'temp' && b.kind === 'cup' && b.n ? r.top : r[inst]; return inst === 'mass' ? Math.round(v * 100) / 100 : v; }
  const INST = { flask: ['mass'], jar: ['vol'], crystal: ['mass'], ribbon: ['mass'], cup: ['temp'], burner: ['mass', 'temp'], drop: [] };
  const NEAR = { mass: 0.005, temp: 0.6, vol: 0.6 };   // how far a reading may be off
  const near = (inst, read, truth) => Math.abs(read - truth) <= NEAR[inst] + 1e-9;

  function equation(b) {
    if (b.kind === 'flask') return b.mix === 'soda' ? 'Na₂CO₃ + 2HCl → 2NaCl + H₂O + CO₂' : 'Na₂SO₄ + BaCl₂ → BaSO₄ + 2NaCl';
    if (b.kind === 'jar') return b.wool === 'damp' ? '4Fe + 3O₂ + 2xH₂O → 2Fe₂O₃·xH₂O' : null;
    if (b.kind === 'crystal') { const s = SALTS[b.salt]; if (b.flame === 'strong' && b.salt === 'vitriol') return 'CuSO₄·5H₂O → CuO + SO₃ + 5H₂O'; return `${s.formula}·${s.x}H₂O → ${s.formula} + ${s.x}H₂O`; }
    if (b.kind === 'ribbon') return '2Mg + O₂ → 2MgO'; if (b.kind === 'cup') return `${b.metal} + CuSO₄ → ${b.metal}SO₄ + Cu`; if (b.kind === 'burner') return FUELS[b.fuel].eq;
    return WET[b.liquid] ? (b.test === 'sulfate' ? 'CuSO₄ + 5H₂O → CuSO₄·5H₂O' : 'CoCl₂ + 6H₂O → CoCl₂·6H₂O') : null;
  }

  const api = { M, C, LAST, GAS, OXYGEN, SALTS, part, oxidised, SWAP, KEPT, peak, warm, FUELS, CAUGHT, rise, TESTS, WET, shown, reading, INST, NEAR, near, equation };
  root.WeighKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
