/* Test-tube chemistry. No page code and no text: colours, solids and gases are returned as keys.
   Amounts are millimoles (mmol) and volumes are cm³, so mol/dm³ is the same as mmol/cm³.
   A tube is plain data. What is dissolved and what is solid is worked out from what is in the tube,
   so the order of the drops only matters where it matters in a real tube: gas that has left, and heating. */
(function (root) {
  const DROP = 0.05, SAMPLE = 1, STRENGTH = 0.1;   // cm³, cm³, mol/dm³ of the salt

  /* Bottles, mol/dm³. The manganate(VII) is acidified with sulfuric acid, as in schools. */
  const BOTTLES = {
    naoh: { OH: 1, Na: 1 }, ammonia: { NH3: 2 }, hno3: { H: 1, NO3: 1 }, hcl: { H: 1, Cl: 1 }, h2so4: { H: 2, SO4: 1 },
    agno3: { Ag: 0.05, NO3: 0.05 }, bano3: { Ba: 0.1, NO3: 0.2 }, ki: { K: 0.1, I: 0.1 },
    kmno4: { MnO4: 0.02, K: 0.02, H: 1, SO4: 0.5 }, water: {}
  };

  /* Salts that exist and can be bought. The first part of the id is the positive ion. */
  const CHARGE = { NH4: 1, Al: 3, Ca: 2, Cr: 3, Cu: 2, Fe2: 2, Fe3: 3, Pb: 2, Zn: 2, Na: 1, K: 1, Li: 1, Ba: 2, Cl: 1, Br: 1, I: 1, NO3: 1, SO4: 2, CO3: 2, SO3: 2 };
  const SHELF = {
    NH4: ['Cl', 'Br', 'SO4', 'NO3', 'CO3'], Al: ['Cl', 'SO4', 'NO3'], Ca: ['Cl', 'Br', 'NO3', 'CO3'], Cr: ['Cl', 'SO4', 'NO3'],
    Cu: ['Cl', 'SO4', 'NO3', 'CO3'], Fe2: ['Cl', 'SO4'], Fe3: ['Cl', 'SO4', 'NO3'], Pb: ['NO3'], Zn: ['Cl', 'Br', 'SO4', 'NO3', 'CO3'],
    Na: ['CO3', 'SO3', 'Cl', 'Br', 'I', 'NO3', 'SO4'], K: ['CO3', 'SO3', 'Cl', 'Br', 'I', 'NO3', 'SO4'], Li: ['Cl'], Ba: ['Cl', 'NO3']
  };
  const SALTS = Object.keys(SHELF).flatMap(c => SHELF[c].map(a => c + '-' + a));
  const INSOLUBLE = ['Ca-CO3', 'Cu-CO3', 'Zn-CO3'];
  // Ammonium nitrate is left out: its nitrate can only be shown after all the ammonia has been boiled off.
  const UNKNOWNS = SALTS.filter(s => s !== 'NH4-NO3');
  const SOLID = { 'Cr-Cl': 'darkGreen', 'Cr-SO4': 'violet', 'Cr-NO3': 'violet', 'Cu-Cl': 'blueGreen', 'Cu-SO4': 'blue', 'Cu-NO3': 'blue', 'Cu-CO3': 'green',
    'Fe2-Cl': 'paleGreen', 'Fe2-SO4': 'paleGreen', 'Fe3-Cl': 'yellowBrown', 'Fe3-SO4': 'paleYellow', 'Fe3-NO3': 'paleViolet' };
  const solidColour = salt => SOLID[salt] || 'white';

  /* Hydroxides, the least soluble first. n: hydroxide ions per metal ion.
     clear: base per metal ion at which the solid is gone, as a range. Each tube gets its own place in the range (tube.j).
     The ranges are teaching settings: 0.1 mmol of aluminium clears at 10 to 12 drops of sodium hydroxide. */
  const HYDROXIDE = {
    Fe3: { n: 3, colour: 'redBrown', form: 'jelly' }, Al: { n: 3, colour: 'white', form: 'jelly', strong: [5, 6] },
    Cr: { n: 3, colour: 'greyGreen', form: 'jelly', strong: [7.5, 9] }, Cu: { n: 2, colour: 'lightBlue', form: 'jelly', ammonia: [12, 16] },
    Zn: { n: 2, colour: 'white', form: 'jelly', strong: [5, 6], ammonia: [12, 16] }, Pb: { n: 2, colour: 'white', form: 'powder', strong: [5, 6] },
    Fe2: { n: 2, colour: 'green', form: 'jelly' }
  };
  const KSP = { PbCl2: 1.7e-5, PbCl2hot: 4e-3, PbI2: 1e-8, CaSO4: 4.9e-5, Ag2SO4: 1.2e-5 }, KA_HSO4 = 0.012;
  const AGCL_CLEARS = 0.31;    // mol/dm³ of free ammonia that dissolves the silver chloride from a few drops
  const TINY = 1e-9, SEEN = 0.02; // below 2% of the sample a solid cannot be seen

  const at = (t, k) => t.n[k] || 0;
  const put = (t, k, x) => { t.n[k] = Math.max(0, at(t, k) + x); if (t.n[k] < TINY) delete t.n[k]; };
  const between = (r, j) => r[0] + (r[1] - r[0]) * j;

  /* base: strong base and ammonia added, less acid added. Below zero, the tube is acidic. */
  function tube(salt, j) {
    if (/^(gas|food)-/.test(salt)) return special(...salt.split('-'));
    const t = { v: SAMPLE, n: {}, base: 0, j: j == null ? 0.5 : j, hot: false, foil: false, stood: false, greened: false, coat: 0, crCl: false };
    if (salt) {
      const [c, a] = salt.split('-'), p = CHARGE[c], q = CHARGE[a], m = SAMPLE * STRENGTH;
      put(t, c === 'NH4' ? 'N' : c, p === 1 ? m * q : m); put(t, a, p === 1 ? m : m * p / q);   // Na2SO4, Al2(SO4)3 and so on
      t.crCl = salt === 'Cr-Cl';
    }
    return t;
  }

  // ---------- what is solid, what is dissolved ----------
  // Solid AB_k from amounts a and b in volume v, when [A][B]^k is over the solubility product.
  function over(a, b, k, v, ksp) {
    const q = x => (a - x) / v * Math.pow((b - k * x) / v, k);
    if (a <= 0 || b <= 0 || q(0) <= ksp) return 0;
    let lo = 0, hi = Math.min(a, b / k);
    for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (q(m) > ksp) lo = m; else hi = m; }
    return lo;
  }

  function settle(t) {
    const acid = Math.max(0, -t.base), left = {}, solids = [], add = (id, x, colour, form, slight) => { if (x > TINY) solids.push({ id, x, colour, form, slight: !!slight }); };
    Object.keys(t.n).forEach(k => { left[k] = t.n[k]; });
    const has = k => left[k] || 0, take = (k, x) => { left[k] = has(k) - x; };
    let base = Math.max(0, t.base);
    const sulfate = () => has('SO4') * (acid ? KA_HSO4 / (KA_HSO4 + acid / t.v) : 1);

    // Carbonates that do not dissolve in water stay solid until acid has used the carbonate up.
    [['Ca', 'white'], ['Cu', 'green'], ['Zn', 'white'], ['Ba', 'white']].forEach(([m, colour]) => {
      const x = Math.min(has(m), has('CO3')); take(m, x); take('CO3', x); add(m + 'CO3', x, colour, 'powder');
    });
    let x = Math.min(has('Ba'), has('SO4')); take('Ba', x); take('SO4', x); add('BaSO4', x, 'white', 'powder');
    if (!acid) { x = Math.min(has('Ba'), has('SO3')); take('Ba', x); take('SO3', x); add('BaSO3', x, 'white', 'powder'); }

    // Silver: halides in any tube; the others only without acid.
    [['I', 'yellow'], ['Br', 'cream'], ['Cl', 'white']].forEach(([a, colour]) => {
      const y = Math.min(has('Ag'), has(a)); take('Ag', y); take(a, y); if (y > TINY) solids.push({ id: 'Ag' + a, x: y, colour, form: 'curd', slight: false });
    });
    if (!acid) {
      x = Math.min(has('Ag') / 2, has('CO3')); take('Ag', 2 * x); take('CO3', x); add('Ag2CO3', x, 'paleYellow', 'powder');
      // Two sulfite ions hold one silver ion in solution, so a few drops leave no lasting solid.
      if (has('SO3')) { x = Math.max(0, Math.min((2 * has('Ag') - has('SO3')) / 3, has('Ag') / 2, has('SO3'))); take('Ag', 2 * x); take('SO3', x); add('Ag2SO3', x, 'white', 'powder'); }
    }

    // Lead and calcium salts that acids and other bottles can bring down.
    if (!base) {
      x = Math.min(has('Pb'), has('SO4')); take('Pb', x); take('SO4', x); add('PbSO4', x, 'white', 'powder');
      x = over(has('Pb'), has('I'), 2, t.v, KSP.PbI2); take('Pb', x); take('I', 2 * x); add('PbI2', x, 'brightYellow', 'powder');
      x = over(has('Pb'), has('Cl'), 2, t.v, t.hot ? KSP.PbCl2hot : KSP.PbCl2); take('Pb', x); take('Cl', 2 * x); add('PbCl2', x, 'white', t.needles ? 'needles' : 'powder');
    }
    if (has('Ca')) { x = over(has('Ca'), sulfate(), 1, t.v, KSP.CaSO4); take('Ca', x); take('SO4', x); add('CaSO4', x, 'white', 'powder', true); }

    // Hydroxides. Base goes to the metal ions first, then turns ammonium into ammonia, then stays as free hydroxide.
    const found = [];
    Object.keys(HYDROXIDE).forEach(m => {
      const h = HYDROXIDE[m], y = Math.min(has(m), base / h.n);
      if (y > TINY) { base -= y * h.n; found.push([m, y, has(m)]); }
    });
    const freeNH3 = Math.min(has('N'), base), freeOH = base - freeNH3;
    const complex = {};
    found.forEach(([m, y, all]) => {
      const h = HYDROXIDE[m], gone = (range, free) => (range && free > 0 ? free / ((between(range, t.j) - h.n) * all) : 0);
      const byOH = gone(h.strong, freeOH), byNH3 = gone(h.ammonia, freeNH3), part = Math.min(1, byOH + byNH3);
      take(m, y); complex[m] = { x: y * part, by: byNH3 > byOH ? 'ammonia' : 'strong' };
      const s = y * (1 - part);
      if (s > SEEN * all) add(m + 'OH', s, h.colour, h.form);
    });
    x = Math.min(has('Ca'), freeOH / 2); take('Ca', x); add('CaOH', x, 'white', 'powder');
    const haze = has('Ba') > 0 && freeOH > 0;   // a little carbonate is always there in real sodium hydroxide
    if (has('Ag') && t.base > 0) {              // brown silver oxide, which ammonia dissolves
      const y = freeNH3 > 3 * has('Ag') ? 0 : has('Ag'); take('Ag', y); add('Ag2O', y / 2, 'brown', 'powder');
    }
    if (has('Ag') && !base) { x = over(sulfate(), has('Ag'), 2, t.v, KSP.Ag2SO4); take('Ag', 2 * x); add('Ag2SO4', x, 'white', 'powder', true); }
    if (freeNH3 / t.v > AGCL_CLEARS) { const i = solids.findIndex(s => s.id === 'AgCl'); if (i >= 0) solids.splice(i, 1); }
    add('CuI', at(t, 'CuI'), 'offWhite', 'powder'); add('CuO', at(t, 'CuO'), 'black', 'powder'); add('PbMetal', at(t, 'PbMetal'), 'darkGrey', 'sponge'); add('MnO2', at(t, 'MnO2'), 'brown', 'powder');
    return { solids, haze, left, complex, freeNH3, freeOH, acid };
  }

  // ---------- what cannot be undone ----------
  const gas = (out, id, x) => { if (x > TINY) out[id] = (out[id] || 0) + x; };

  function react(t, out) {
    // Acid meets carbonate: fizz, warm or cold.
    if (t.base < 0 && at(t, 'CO3')) {
      let x = Math.min(at(t, 'CO3'), -t.base / 2);
      if (at(t, 'Ca') && at(t, 'SO4')) { x = Math.min(x, Math.max(0, 0.02 - t.coat)); t.coat += x; }  // calcium sulfate coats the solid
      put(t, 'CO3', -x); t.base += 2 * x; gas(out, 'CO2', x);
    }
    // Acid meets sulfite: it stays dissolved while the tube is cold.
    if (t.base < 0 && at(t, 'SO3')) { const x = Math.min(at(t, 'SO3'), -t.base / 2); put(t, 'SO3', -x); put(t, 'SO2', x); t.base += 2 * x; }
    if (t.base > 0 && at(t, 'SO2')) { const x = Math.min(at(t, 'SO2'), t.base / 2); put(t, 'SO2', -x); put(t, 'SO3', x); t.base -= 2 * x; }

    // Manganate(VII) takes electrons: 5 in acid, 3 otherwise. Bromide only gives them up when warm.
    if (at(t, 'MnO4')) {
      const each = t.base > TINY ? 3 : 5, before = at(t, 'MnO4');
      const give = [['SO2', 2, 'SO4', 1], ['SO3', 2, 'SO4', 1], ['Fe2', 1, 'Fe3', 1], ['I', 1, 'I2', 0.5]].concat(t.hot && t.base < 0 ? [['Br', 1, 'Br2', 0.5]] : []);
      give.forEach(([from, e, to, k]) => {
        const x = Math.min(at(t, from), at(t, 'MnO4') * each / e);
        if (x > TINY) { put(t, from, -x); put(t, to, x * k); put(t, 'MnO4', -x * e / each); }
      });
      if (each === 3) put(t, 'MnO2', before - at(t, 'MnO4'));
    }
    // Iodide with dissolved iron(III) or copper(II). Silver takes its iodide first.
    if (t.base <= 0) {
      const free = () => Math.max(0, at(t, 'I') - at(t, 'Ag'));
      let x = Math.min(at(t, 'Fe3'), free()); if (x > TINY) { put(t, 'Fe3', -x); put(t, 'I', -x); put(t, 'Fe2', x); put(t, 'I2', x / 2); }
      x = Math.min(at(t, 'CO3') ? 0 : at(t, 'Cu'), free() / 2); if (x > TINY) { put(t, 'Cu', -x); put(t, 'I', -2 * x); put(t, 'CuI', x); put(t, 'I2', x / 2); }
    }
    return out;
  }

  function add(t, bottle, drops) {
    if (t.kind) return t.kind === 'food' ? addFood(t, bottle, drops) : {};
    const out = {}, b = BOTTLES[bottle];
    for (let i = 0; i < drops; i++) {
      Object.keys(b).forEach(k => { if (k === 'NH3') put(t, 'N', b[k] * DROP); else if (k !== 'H' && k !== 'OH') put(t, k, b[k] * DROP); });
      t.base += ((b.OH || 0) + (b.NH3 || 0) - (b.H || 0)) * DROP; t.v += DROP;
      react(t, out);
    }
    if (t.foil && settle(t).freeOH > 0) gas(out, 'H2', 0.01);
    t.stood = false;
    return out;
  }

  function dropFoil(t) { t.foil = true; const out = {}; if (settle(t).freeOH > 0) gas(out, 'H2', 0.01); return out; }

  // One gentle warming. Several in a row drive all the ammonia off.
  function warm(t) {
    if (t.kind === 'food') { if (t.r === 'benedict') t.cook = 1; return {}; }
    const out = {}; t.hot = true; if (at(t, 'Cr') && !t.crCl && at(t, 'SO4')) t.greened = true;
    if (t.base < 0 && at(t, 'NO3')) {
      put(t, 'Fe3', at(t, 'Fe2')); put(t, 'Fe2', -at(t, 'Fe2'));                                  // dilute nitric acid oxidises iron(II)
      const x = 0.7 * at(t, 'SO2'); put(t, 'SO2', -x); put(t, 'SO4', x);                         // and most of the sulfite
    }
    react(t, out);
    if (t.base < 0) { gas(out, 'SO2', at(t, 'SO2')); put(t, 'SO2', -at(t, 'SO2')); }
    let s = settle(t);
    const blue = s.solids.find(q => q.id === 'CuOH');
    if (blue) { put(t, 'Cu', -blue.x); put(t, 'CuO', blue.x); t.base -= 2 * blue.x; }             // copper hydroxide loses water and turns black
    if (t.foil && s.freeOH > 0) {
      gas(out, 'H2', 0.02);
      const x = at(t, 'NO3'); put(t, 'NO3', -x); put(t, 'N', x); t.base += x;                     // nitrate becomes ammonia
      put(t, 'PbMetal', at(t, 'Pb')); put(t, 'Pb', -at(t, 'Pb'));             // aluminium pushes lead out
    }
    s = settle(t);
    const off = 0.5 * s.freeNH3 < 0.004 ? s.freeNH3 : 0.5 * s.freeNH3;
    if (off > TINY) { put(t, 'N', -off); t.base -= off; gas(out, 'NH3', off); }
    return out;
  }
  function cool(t) {   // lead chloride that had dissolved comes back as needles
    const much = () => settle(t).solids.reduce((n, s) => n + (s.id === 'PbCl2' ? s.x : 0), 0), was = much();
    t.hot = false; if (much() > was + 1e-4) t.needles = true;
  }
  const stand = t => { t.stood = true; };

  // ---------- what the student sees ----------
  function look(t) {
    if (t.kind) return t.kind === 'food' ? lookFood(t) : { liquid: 'colourless', solids: [], haze: false, clear: true };
    const s = settle(t), l = s.left, dis = k => (l[k] || 0) > SEEN * STRENGTH, c = m => (s.complex[m] ? s.complex[m].x : 0);
    let liquid = 'colourless';
    if (at(t, 'MnO4')) liquid = 'purple';
    else if (at(t, 'I2')) liquid = 'brown';
    else if (at(t, 'Br2')) liquid = 'yellowOrange';
    else if (c('Cu') > SEEN * STRENGTH) liquid = 'darkBlue';
    else if (c('Cr') > SEEN * STRENGTH) liquid = 'darkGreen';
    else if (dis('Cr')) liquid = t.crCl || t.greened ? 'green' : 'violet';
    else if (dis('Cu')) liquid = 'blue';
    else if (dis('Fe3')) liquid = 'yellowBrown';
    else if (dis('Fe2')) liquid = 'paleGreen';
    const solids = s.solids.map(q => ({ id: q.id, amount: q.x, colour: q.colour, form: q.form, slight: q.slight, brownTop: q.id === 'Fe2OH' && t.stood }));
    return { liquid, solids, haze: s.haze, clear: !solids.length && !s.haze };
  }

  // ---------- gases, flames, foods ----------
  /* Every test against every gas; a missing entry means no change. White smoke with ammonia is not proof on its own. */
  const PROBES = {
    redLitmus: { NH3: 'blue', Cl2: 'bleached' }, blueLitmus: { HCl: 'red', SO2: 'red', CO2: 'faintRed', Cl2: 'redThenBleached' },
    limewater: { CO2: 'milky', SO2: 'milky' }, litSplint: { H2: 'pop', O2: 'brighter', CO2: 'out', SO2: 'out', HCl: 'out', NH3: 'out' },
    glowingSplint: { O2: 'relights' }, manganatePaper: { SO2: 'colourless' }, ammoniaRod: { HCl: 'whiteSmoke', Cl2: 'whiteSmoke', SO2: 'whiteSmoke' }
  };
  const GASES = ['NH3', 'CO2', 'Cl2', 'H2', 'O2', 'SO2', 'HCl'];
  const probe = (id, g) => PROBES[id][g] || 'none';

  const FLAME = { Li: 'red', Na: 'yellow', K: 'lilac', Ca: 'orangeRed', Ba: 'lightGreen', Cu: 'blueGreen' };
  const flame = (salt, dirty) => { const f = FLAME[salt.split('-')[0]] || 'none'; return dirty && (f === 'lilac' || f === 'none') ? 'yellow' : f; };

  /* 0 none, 1 weak, 2 strong. */
  const FOOD_TESTS = ['starch', 'sugar', 'protein', 'fat', 'vitaminC'];
  const FOODS = {
    potato: [2, 0, 0, 0, 1], rice: [2, 0, 0, 0, 0], lentils: [2, 0, 2, 0, 0], glucose: [0, 2, 0, 0, 0], sucrose: [0, 0, 0, 0, 0],
    milk: [0, 2, 2, 2, 0], eggWhite: [0, 0, 2, 0, 0], peanuts: [1, 0, 2, 2, 0], orange: [0, 2, 0, 0, 2], oil: [0, 0, 0, 2, 0]
  };
  const FOOD_COLOURS = {
    starch: ['orangeBrown', 'blueBlack', 'blueBlack'], sugar: ['blue', 'green', 'brickRed'], protein: ['blue', 'lilac', 'violet'],
    fat: ['clear', 'cloudy', 'cloudyWhite'], vitaminC: ['blue', 'colourless', 'colourless']
  };
  // Benedict's solution stays blue until it is heated.
  /* ---------- gas-maker tubes: { kind: 'gas', gas, how, on } ----------
     `how` is what the label says. Every label is shared by two or three gases, so it never gives the gas away.
     Ammonia: ammonium chloride and sodium hydroxide. Sulfur dioxide: a sulfite in acid. Both wait to be warmed.
     Carbon dioxide: marble chips. Hydrogen: zinc. Both wait for acid. Oxygen (peroxide and manganese(IV) oxide), chlorine and hydrogen chloride come ready, under a stopper. */
  const MAKERS = { NH3: 'warm', SO2: 'warm', CO2: 'acid', H2: 'acid', O2: 'open', Cl2: 'open', HCl: 'open' };
  function start(t) { t.on = true; return { [t.gas]: 0.02 }; }

  /* ---------- food samples: { kind: 'food', food, lv, r, d, mixed, water, cook } ----------
     lv: how much of each of FOOD_TESTS is in it. r: the reagent in the tube. d: its drops. One reagent to a sample, except ethanol and then water. */
  const REAGENTS = { iodine: 'starch', benedict: 'sugar', biuret: 'protein', ethanol: 'fat', water: null, dcpip: 'vitaminC' };
  const VITC = [0, 4, 14];                       // drops of DCPIP that lose their colour: none, weak, strong
  const level = (t, test) => t.lv[FOOD_TESTS.indexOf(test)];
  const special = (kind, id) => (kind === 'gas' ? { kind, gas: id, how: MAKERS[id], on: false, v: 1 } : { kind, food: id, lv: FOODS[id].slice(), v: 1, r: null, d: 0, mixed: false, water: 0, cook: 0 });
  const fits = (t, b) => !t.r || (t.r === b && !t.water) || (t.r === 'ethanol' && b === 'water');
  function addFood(t, b, drops) { if (!fits(t, b)) return {}; t.v += drops * DROP; if (t.r === 'ethanol' && b === 'water') t.water += drops; else { t.r = b; t.d += drops; } return {}; }
  function shake(t) { if (t.kind === 'food' && t.r === 'ethanol' && !t.water) t.mixed = true; }   // fat has to dissolve in the ethanol first
  // `liquid` null: only the sample itself shows. `part`: how far the reagent colours it. `cook`: how far Benedict's solution has gone, 0 to 1.
  function lookFood(t) {
    const x = t.r && REAGENTS[t.r] ? level(t, REAGENTS[t.r]) : 0, o = { liquid: null, solids: [], haze: false, clear: true, food: t.food, part: Math.min(1, t.d / 4), weak: x === 1 };
    if (t.r === 'iodine') o.liquid = x ? 'blueBlack' : 'orangeBrown';
    if (t.r === 'biuret') o.liquid = x ? 'violet' : 'blue';
    if (t.r === 'dcpip' && t.d > VITC[x]) o.liquid = t.food === 'orange' ? 'pink' : 'darkBlue';   // DCPIP is pink in acid
    if (t.r === 'ethanol' && t.water && t.mixed && x) { o.liquid = 'cloudyWhite'; o.part = Math.min(1, t.water / 3); }
    if (t.r === 'benedict') {
      const q = x ? t.cook : 0; o.cook = q; o.liquid = q < 0.2 ? 'blue' : q < 0.45 ? 'green' : q < 0.65 ? 'yellow' : 'orange';
      if (q >= 0.9) { o.liquid = 'colourless'; o.solids = [{ id: 'Cu2O', amount: 0.09, colour: 'brickRed', form: 'powder' }]; o.clear = false; }
    }
    return o;
  }

  const food = (id, test, heated) => { const x = FOODS[id][FOOD_TESTS.indexOf(test)]; return FOOD_COLOURS[test][test === 'sugar' && !heated ? 0 : x]; };

  const api = { DROP, SAMPLE, STRENGTH, BOTTLES, SHELF, SALTS, INSOLUBLE, UNKNOWNS, HYDROXIDE, solidColour, tube, add, dropFoil, warm, cool, stand, settle, look, PROBES, GASES, probe, FLAME, flame, FOOD_TESTS, FOODS, FOOD_COLOURS, food, MAKERS, start, REAGENTS, VITC, fits, shake };
  root.TubeKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
