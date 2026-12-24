/* The practicals: unknowns, what a tube can truly be said to show, and marking.
   No page code and no text: messages are returned as keys of strings.json.
   A test is a list of acts done to one tube: ['naoh', 5], ['warm'], ['foil'], ['hold', 'redLitmus'], ['flame', false].
   The same acts can be replayed on any salt, which is how the lab knows whether an answer was proved or only guessed. */
(function (root) {
  const K = root.TubeKernel || require('./kernel.js');
  const POSITIVE = ['NH4', 'Al', 'Ca', 'Cr', 'Cu', 'Fe2', 'Fe3', 'Pb', 'Zn'], NEGATIVE = ['CO3', 'SO3', 'Cl', 'Br', 'I', 'SO4', 'NO3'];
  const FLAME_ONLY = ['Na', 'K', 'Li', 'Ba'], COLOURED = ['Li', 'Na', 'K', 'Ca', 'Ba', 'Cu'], FOODS = Object.keys(K.FOODS), TESTS = K.FOOD_TESTS;
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
  function shuffle(rnd, list) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // Three different ions. Usually one from each group, so that every kind of test is needed; sometimes any three.
  function three(rnd, groups) {
    if (rnd() < 0.3) return shuffle(rnd, [...new Set(groups.flat())]).slice(0, 3);
    const out = []; groups.forEach(g => out.push(pick(rnd, g.filter(x => !out.includes(x))))); return shuffle(rnd, out);
  }
  const soluble = (rnd, c) => c + '-' + pick(rnd, K.SHELF[c].filter(a => a !== 'CO3'));
  // A teacher's test names the ion, gas or food of a tube (x.of). The salt with that ion follows from the tube's own number x.j.
  const SALT_OF = { positive: (c, j) => soluble(() => j, c), negative: a => 'Na-' + a, flame: (c, j) => soluble(() => j, c), gas: g => 'gas-' + g, food: f => 'food-' + f };
  const settle = (id, h) => Object.values(h).forEach(x => { if (x.of) x.salt = SALT_OF[id](x.of, x.j); });
  const LETTERS = ['A', 'B', 'C', 'D'];
  const named = salts => { const o = {}; salts.forEach((s, i) => { o[LETTERS[i]] = { salt: s }; }); return o; };

  /* kind: what is on the bench. cfg: how it is set up. ask: what has to be named. need: tests to write down for each sample.
     says: what the student can pick from. tests: the tests that may be suggested. */
  const PRACTICALS = {
    positive: {
      kind: 'salt', says: ['solid', 'liquid', 'gas'], tests: { c: ['naoh', 'naohPlenty', 'ammonia', 'ki', 'ammonium'] },
      right: 0, cfg: 'bottles', ask: ['c'], need: 1,
      make: rnd => named(three(rnd, [['Al', 'Zn', 'Pb'], ['Cu', 'Fe2', 'Fe3', 'Cr'], ['NH4', 'Ca', 'Al', 'Zn', 'Pb']]).map(c => soluble(rnd, c))),
      list: { c: POSITIVE }, rivals: salt => POSITIVE.map(c => (salt.startsWith(c + '-') ? salt : c + '-' + (K.SHELF[c].includes('NO3') && c !== 'NH4' ? 'NO3' : K.SHELF[c][0])))
    },
    negative: {
      kind: 'salt', says: ['solid', 'liquid', 'gas'], tests: { a: ['acid', 'sulfite', 'silver', 'barium', 'nitrate'] },
      right: 1, cfg: 'bottles', ask: ['a'], need: 1,
      make: rnd => named(three(rnd, [['Cl', 'Br', 'I'], ['SO4', 'NO3'], ['CO3', 'SO3']]).map(a => 'Na-' + a)),
      list: { a: NEGATIVE }, rivals: () => NEGATIVE.map(a => 'Na-' + a)
    },
    salt: {
      kind: 'salt', says: ['solid', 'liquid', 'gas', 'flame'], tests: { c: ['naoh', 'naohPlenty', 'ammonia', 'ki', 'ammonium', 'flame'], a: ['acid', 'sulfite', 'silver', 'barium', 'nitrate'] },
      right: 1, cfg: 'solid', ask: ['c', 'a'], need: 2,
      make: rnd => ({ A: { salt: pick(rnd, K.UNKNOWNS) } }),
      list: { c: POSITIVE.concat(FLAME_ONLY), a: NEGATIVE }, rivals: () => K.UNKNOWNS
    },
    flame: {
      kind: 'flame', says: ['flame'], tests: { c: ['flame'] }, right: 1, cfg: 'wire', ask: ['c'], need: 1,
      make: rnd => named(shuffle(rnd, COLOURED).slice(0, 4).map(c => soluble(rnd, c))),
      list: { c: COLOURED }, rivals: () => COLOURED.map(c => c + '-Cl')
    },
    gas: {
      kind: 'gas', says: ['gas'], tests: { g: Object.keys(K.PROBES) }, right: 1, cfg: 'probes', ask: ['g'], need: 1,
      make: rnd => named(shuffle(rnd, K.GASES).slice(0, 3).map(g => 'gas-' + g)),
      list: { g: K.GASES }, rivals: () => K.GASES.map(g => 'gas-' + g)
    },
    food: {
      kind: 'food', says: ['food'], right: 0, cfg: 'match', ask: TESTS, need: 1,
      make(rnd) {   // between them, the three samples hold at least four of the five things
        for (;;) { const f = shuffle(rnd, FOODS).slice(0, 3); if (TESTS.filter((x, i) => f.some(q => K.FOODS[q][i])).length >= 4) return named(f.map(q => 'food-' + q)); }
      }
    }
  };

  // ---------- setting up ----------
  // The bottles needed to tell the ions apart. Returns the first thing that is missing, or null.
  function missing(id, has) {
    const no = b => !has.includes(b);
    if (id === 'flame') return no('hcl') ? (has.includes('naoh') ? 'cfg.wireSodium' : 'cfg.wireAcid') : null;
    if (id === 'gas') return no('redLitmus') ? 'cfg.gasNH3' : no('glowingSplint') && no('litSplint') ? 'cfg.gasO2' : no('litSplint') ? 'cfg.gasH2' : no('limewater') ? 'cfg.gasCO2' : no('manganatePaper') ? 'cfg.gasSO2' : no('blueLitmus') && no('ammoniaRod') ? 'cfg.gasHCl' : null;
    if (id === 'positive') return no('naoh') || no('ammonia') ? 'cfg.twoAlkalis' : no('ki') && no('hcl') && no('h2so4') ? 'cfg.noLead' : null;
    if (no('hno3')) return has.includes('hcl') || has.includes('h2so4') ? 'cfg.wrongAcid' : 'cfg.noAcid';
    return no('agno3') ? 'cfg.noSilver' : no('bano3') ? 'cfg.noBarium' : no('kmno4') ? 'cfg.noSulfite' : no('naoh') ? 'cfg.noNitrate' : null;
  }
  const KIT = { positive: ['naoh', 'ammonia', 'ki'], negative: ['hno3', 'agno3', 'bano3', 'kmno4', 'naoh'], salt: Object.keys(K.BOTTLES), flame: ['hcl'], gas: Object.keys(K.PROBES), food: Object.keys(K.REAGENTS) };
  const MATCH = { starch: 'iodine', sugar: 'benedict', protein: 'biuret', fat: 'ethanol', vitaminC: 'dcpip' };
  const COLOURS = ['white', 'green', 'paleGreen', 'darkGreen', 'blue', 'blueGreen', 'violet', 'paleViolet', 'paleYellow', 'yellowBrown'];

  // ---------- what a tube shows ----------
  const PLAIN = { greyGreen: 'green', darkGreen: 'green', offWhite: 'white' };   // shades that a student may name simply
  /* Colours that books name differently: silver bromide is cream in Cambridge notes and pale yellow in Indian books, silver iodide yellow or pale yellow,
     lead iodide yellow or bright yellow. A dark blue or dark green liquid can be called blue or green. What the student says fits when one of these is true. */
  const ALSO = { 'gone.blue': ['gone.darkBlue'], 'gone.green': ['gone.darkGreen'], 'solid.paleYellow': ['solid.cream', 'solid.yellow'], 'solid.yellow': ['solid.paleYellow', 'solid.brightYellow'], 'solid.brown': ['solid.redBrown'] };
  const agrees = (set, say) => set.has(say) || (say === 'none' && set.has('none.last')) || (ALSO[say] || []).some(k => set.has(k));
  /* Everything that is true to say about a tube after these acts. `j` is the tube's own clearing point.
     `seen` gives the sign that the student really saw at the mouth, when the gas may have drifted away already. */
  function truths(salt, acts, j, seen) {
    const [what, id] = salt.split('-');
    if (what === 'gas') return truthsGas(id, acts, seen);
    if (what === 'food') return truthsFood(K.FOODS[id], acts, id);
    const t = K.tube(salt, j), start = K.look(t), gas = {}, true_ = new Set(), before = new Set();
    let last = null, manganate = false, turned = false, fizz = false, was = '', wasLiquid = start.liquid, moved = false;   // moved: the last step changed something that can be seen
    const breathe = out => { Object.keys(out).forEach(g => { gas[g] = 1; }); if (out.CO2 || out.H2) fizz = moved = true; };
    const picture = l => [l.liquid, l.haze, ...l.solids.map(s => s.id)].join();
    const settled = () => { const l = K.look(t); l.solids.forEach(s => before.add(s.colour)); if (picture(l) !== was) moved = true; return l.liquid; };
    settled();
    acts.forEach((a, n) => {
      last = null; was = picture(K.look(t)); wasLiquid = K.look(t).liquid; moved = false;
      if (K.BOTTLES[a[0]]) { for (let i = 0; i < a[1]; i++) { breathe(K.add(t, a[0], 1)); const now = settled(); if (a[0] === 'kmno4' && now !== 'purple' && now !== wasLiquid) turned = true; } if (a[0] === 'kmno4') manganate = true; }
      else if (a[0] === 'warm') { breathe(K.warm(t)); settled(); }
      else if (a[0] === 'foil') breathe(K.dropFoil(t));
      else if (a[0] === 'flame') { last = K.flame(salt, a[1]); true_.add('flame.' + last); }
    });
    acts.forEach((a, n) => {   // a gas test shows what came off at any time, before or after it was held there
      if (a[0] !== 'hold') return;
      const signs = Object.keys(gas).map(g => K.probe(a[1], g)).filter(s => s !== 'none');
      const s = seen && seen[n] ? seen[n] : signs.find(q => q !== 'out') || signs[0] || 'none';
      if (s !== 'none') true_.add('sign.' + a[1] + '.' + s);
      if (n === acts.length - 1) last = s;
    });
    const l = K.look(t);
    const solids = list => list.forEach(s => true_.add('solid.' + (PLAIN[s.colour] || s.colour)));
    solids(l.solids); if (t.hot) { K.cool(t); solids(K.look(t).solids); }   // the tube cools while the student is looking
    if ((l.haze || l.solids.some(s => s.slight)) && l.solids.every(s => s.amount < 0.04)) true_.add('haze');   // so little that the tube only looks cloudy
    if (!l.solids.length && [...before].length) true_.add('gone.' + (l.liquid === 'paleGreen' ? 'green' : l.liquid));
    if (fizz) true_.add('fizz');
    if (manganate) true_.add(l.liquid === 'purple' ? 'purple.stays' : l.liquid === 'brown' || l.liquid === 'yellowOrange' ? 'liquid.brown' : 'purple.gone');
    // "The liquid changes colour": since the start, or in the last step (blue, colourless, blue again). Manganate(VII) that stays purple brings its own colour, so it does not count,
    // but iodide turns brown first and purple only with more drops.
    if (manganate ? turned || l.liquid !== 'purple' : l.liquid !== start.liquid || l.liquid !== wasLiquid) true_.add('liquid.changed');
    if (!manganate && l.liquid !== start.liquid && (l.liquid === 'brown' || l.liquid === 'yellowBrown')) true_.add('liquid.brown');
    const quiet = !before.size && !l.haze && !fizz && l.liquid === start.liquid;
    if (last === 'none' || (quiet && ![...true_].some(k => /^(sign|flame|purple|liquid)/.test(k)))) true_.add('none');
    else if (!moved && last === null) true_.add('none.last');   // it fizzed with the acid, and then the silver nitrate did nothing: "No change" is a fair note
    return true_;
  }

  function truthsGas(gas, acts, seen) {
    const true_ = new Set(), on = acts.some(a => a[0] === 'start'); let last = 'none';
    acts.forEach((a, n) => { if (a[0] !== 'hold') return; last = seen && seen[n] ? seen[n] : on ? K.probe(a[1], gas) : 'none'; if (last !== 'none') true_.add('sign.' + a[1] + '.' + last); });
    if (last === 'none') true_.add('none'); return true_;
  }
  // "No change" is also true where the reagent keeps its own colour. `lv` can be a made-up food, which is how one nutrient is proved.
  function truthsFood(lv, acts, id) {
    const t = Object.assign(K.tube('food-' + id), { lv }), x = lv[TESTS.indexOf('vitaminC')]; let bleached = false;
    acts.forEach(a => { if (a[0] === 'warm') K.warm(t); else if (a[0] === 'shake') K.shake(t); else for (let i = 0; i < a[1]; i++) { K.add(t, a[0], 1); if (t.r === 'dcpip' && t.d <= K.VITC[x]) bleached = true; } });
    const l = K.look(t), same = k => new Set([k, 'none']);
    if (t.r === 'iodine') return l.liquid === 'blueBlack' ? new Set(['food.blueBlack']) : same('food.orangeBrown');
    if (t.r === 'benedict') return l.solids.length ? new Set(['food.brickRed']) : same('food.staysBlue');
    if (t.r === 'biuret') return l.liquid === 'violet' ? new Set(['food.violet']) : same('food.staysBlue');
    if (t.r === 'dcpip') return bleached ? new Set(['food.colourless']) : same('food.staysBlue');
    if (t.r === 'ethanol') return l.liquid === 'cloudyWhite' ? new Set(['food.cloudyWhite']) : id === 'milk' ? new Set(['none']) : same('food.clear');   // also clear before the water goes in
    return new Set(['none']);
  }

  /* What a student can pick, in groups. "A white precipitate" and so on. */
  const SAY = {
    solid: ['solid.white', 'solid.cream', 'solid.yellow', 'solid.brightYellow', 'solid.paleYellow', 'solid.green', 'solid.lightBlue', 'solid.redBrown', 'solid.brown', 'solid.black', 'solid.darkGrey', 'haze', 'gone.colourless', 'gone.blue', 'gone.darkBlue', 'gone.green', 'gone.darkGreen', 'gone.violet', 'gone.yellowBrown'],
    liquid: ['purple.gone', 'purple.stays', 'liquid.brown', 'liquid.changed'],
    gas: ['fizz', 'sign.limewater.milky', 'sign.redLitmus.blue', 'sign.redLitmus.bleached', 'sign.blueLitmus.red', 'sign.blueLitmus.faintRed', 'sign.blueLitmus.redThenBleached', 'sign.manganatePaper.colourless', 'sign.litSplint.pop', 'sign.litSplint.out', 'sign.litSplint.brighter', 'sign.glowingSplint.relights', 'sign.ammoniaRod.whiteSmoke'],
    flame: ['flame.none', 'flame.yellow', 'flame.lilac', 'flame.red', 'flame.orangeRed', 'flame.lightGreen', 'flame.blueGreen'],
    food: ['food.blueBlack', 'food.orangeBrown', 'food.brickRed', 'food.violet', 'food.staysBlue', 'food.colourless', 'food.cloudyWhite', 'food.clear']
  };
  const ALL = ['none'].concat(Object.values(SAY).flat());
  // The most telling true thing, to show beside a wrong observation. What was done last comes first: after a step that did nothing, that is "No change", unless a solid or a colour is there to see.
  function best(set, acts) {
    const last = acts && acts.length ? acts[acts.length - 1][0] : '', find = r => ALL.slice().reverse().find(k => k !== 'none' && r.test(k) && set.has(k));
    const first = last === 'hold' ? /^sign/ : last === 'flame' ? /^flame/ : /^h/.test(last) ? /^fizz/ : /^(solid|gone)/;
    if (set.has('none.last') && !find(/^(solid|haze|purple|liquid\.brown)/)) return 'none';
    return find(/^food/) || find(first) || find(/^(solid|gone|purple|liquid\.brown)/) || find(/^haze/) || find(/^(fizz|sign)/) || find(/^flame/) || (set.has('none') ? 'none' : find(/^liquid/)) || 'none';
  }

  // ---------- marking ----------
  /* Which salts still fit everything the student saw correctly. "The liquid changes colour" is true but says too little to rule anything out.
     Dissolved chromium(III) is violet or green, and that is no proof of the negative ion beside it. */
  const vague = { 'gone.green': 'gone.violet', 'gone.violet': 'gone.green' };
  const allows = (s, set, say, still) => (say === 'none' && still ? set.has('none') : say === 'liquid.changed' || agrees(set, say) || (s.startsWith('Cr-') && set.has(vague[say])));
  function fitting(id, salt, rows, j) {
    const still = rows.map(r => r.say === 'none' && truths(salt, r.acts, j).has('none'));   // nothing at all happened, so a rival may not have fizzed before
    return PRACTICALS[id].rivals(salt).filter(s => s === salt || rows.every((r, i) => !r.ok || r.faded || allows(s, truths(s, r.acts, j), r.say, still[i])));
  }
  const half = { c: s => s.split('-')[0], a: s => s.split('-')[1], g: s => s.split('-')[1] };
  // Tests to suggest: the one that parts the true ion from the one the student chose, and rules out the most others.
  const HELP = {
    naoh: [['naoh', 5]], naohPlenty: [['naoh', 25]], ammonia: [['ammonia', 25]], ki: [['ki', 5]], ammonium: [['naoh', 6], ['warm'], ['hold', 'redLitmus']], flame: [['flame', false]],
    acid: [['hno3', 6], ['hold', 'limewater']], silver: [['hno3', 6], ['agno3', 5]], barium: [['hno3', 6], ['bano3', 5]], sulfite: [['hcl', 6], ['warm'], ['hold', 'manganatePaper']], nitrate: [['naoh', 25], ['foil'], ['warm'], ['hold', 'redLitmus']]
  };
  Object.keys(K.PROBES).forEach(p => { HELP[p] = [['start'], ['hold', p]]; });
  const sign = (s, acts) => [...truths(s, acts, 0.5)].filter(k => k !== 'liquid.changed' && k !== 'none.last').sort().join();
  // A solid that did not dissolve has to go into acid before a test for its positive ion.
  const solidFirst = (part, salt, h) => part === 'c' && h !== 'flame' && K.INSOLUBLE.includes(salt);
  function split(id, part, salt, left, got) {
    const others = left.filter(s => half[part](s) !== half[part](salt)); let top = null, most = 0;
    PRACTICALS[id].tests[part].forEach(h => {
      const acts = (solidFirst(part, salt, h) ? [['hno3', 8]] : []).concat(HELP[h]), mine = sign(salt, acts), out = new Set(others.filter(s => sign(s, acts) !== mine).map(half[part])), n = out.size + (out.has(got) ? 100 : 0);
      if (n > most) { most = n; top = h; }
    });
    return top;
  }

  // Slips that lead to a wrong answer, found in what was done. Each is told once.
  function slips(id, salt, rows, got) {
    const out = new Set(), [c, a] = salt.split('-');
    if (id === 'gas') {
      const saw = k => rows.some(r => r.say === k);
      if (saw('sign.limewater.milky') && got !== a && [got, a].sort().join() === 'CO2,SO2') out.add('slip.limewater');
      if (saw('sign.ammoniaRod.whiteSmoke') && got !== a && ['HCl', 'Cl2', 'SO2'].includes(a)) out.add('slip.smoke');
      if (saw('sign.blueLitmus.red') && got !== a && [got, a].sort().join() === 'HCl,SO2') out.add('slip.litmus');
      return [...out];
    }
    if (id === 'food') {
      const lv = K.FOODS[a];
      rows.forEach(r => {
        const n = b => r.acts.filter(x => x[0] === b).reduce((q, x) => q + (x[1] || 1), 0), at = b => r.acts.findIndex(x => x[0] === b);
        if (n('benedict') && !n('warm')) out.add('slip.benedict');
        if (n('ethanol') && (!n('water') || !n('shake') || at('shake') > at('water'))) out.add('slip.ethanol');
        if (n('dcpip') > K.VITC[lv[4]] && lv[4] && r.say === 'food.staysBlue') out.add('slip.dcpip');
        if (a === 'peanuts' && n('iodine') && (!r.ok || !got)) out.add('slip.peanuts');
      });
      return [...out];
    }
    rows.forEach(r => {
      const at = b => r.acts.findIndex(x => x[0] === b), has = b => at(b) >= 0, first = (x, y) => has(x) && has(y) && at(x) < at(y);
      if (first('hcl', 'agno3')) out.add('slip.hcl');
      if (first('h2so4', 'bano3') || first('kmno4', 'bano3')) out.add('slip.h2so4');
      if ((has('agno3') && !first('hno3', 'agno3') && !first('hcl', 'agno3') && a === 'CO3') || (has('bano3') && !first('hno3', 'bano3') && !first('hcl', 'bano3') && !first('h2so4', 'bano3') && (a === 'CO3' || a === 'SO3'))) out.add('slip.noAcid');
      if (has('foil') && has('warm') && first('hno3', 'foil')) out.add('slip.nitric');
      if (id === 'salt' && has('foil') && has('warm') && c === 'NH4') out.add('slip.ammonium');
      if (id === 'salt' && has('kmno4') && (c === 'Fe2' || a === 'I')) out.add('slip.manganate');
      if (r.say === 'none' && !r.ok && r.acts.some(x => x[0] === 'naoh' && x[1] >= 8) && ['Al', 'Zn', 'Pb', 'Cr'].includes(c)) out.add('slip.fast');
      if (r.acts.some(x => x[0] === 'flame' && x[1])) out.add('slip.wire');
    });
    return [...out];
  }

  // Each nutrient on its own: proved when a correct note would not fit the same food with that nutrient the other way round.
  function markFood(u, salt, rows, answers) {
    const id = salt.split('-')[1], lv = K.FOODS[id];
    const sheet = TESTS.map((test, i) => {
      const truth = lv[i] > 0, got = !!answers[u + test], other = (truth ? [0] : [1, 2]).map(v => lv.map((q, n) => (n === i ? v : q)));
      return { test, truth, got, right: got === truth, proved: other.every(o => rows.some(r => r.ok && !truthsFood(o, r.acts, id).has(r.say))) };
    });
    return { u, food: id, sheet, right: sheet.every(x => x.right), proved: sheet.every(x => x.proved) };
  }

  /* exam: { id, h, rows, answers }. A row is { u, acts, say, ok, truth, faded }.
     Returns one mark for each ion asked: right, proved, the others that still fit, and a test that would have settled it. */
  function mark(exam) {
    const p = PRACTICALS[exam.id], marks = [], notes = [], add = list => list.forEach(s => { if (!notes.includes(s)) notes.push(s); });
    if (p.kind === 'food') {
      Object.keys(exam.h).forEach(u => { const rows = exam.rows.filter(r => r.u === u), salt = exam.h[u].salt; marks.push(markFood(u, salt, rows, exam.answers)); add(slips(exam.id, salt, rows, exam.answers[u + 'starch'])); });
      return { marks, notes };
    }
    Object.keys(exam.h).forEach(u => {
      const { salt, j } = exam.h[u], rows = exam.rows.filter(r => r.u === u), left = fitting(exam.id, salt, rows, j);
      p.ask.forEach(part => {
        const truth = half[part](salt), also = [...new Set(left.map(half[part]))].filter(x => x !== truth), got = exam.answers[u + part];
        const help = also.length ? split(exam.id, part, salt, left, got) : null;
        marks.push({ u, part, truth, got, right: got === truth, proved: !also.length, also, help, dissolve: !!help && solidFirst(part, salt, help), misread: rows.some(r => !r.ok) });
      });
      add(slips(exam.id, salt, rows, exam.answers[u + p.ask[0]]));
    });
    return { marks, notes };
  }
  // The headline: praise only when the answers are right and proved and every line in the notes is true.
  const grade = (exam, marks) => (!marks.every(m => m.right) ? 'not' : !marks.every(m => m.proved) ? 'some' : exam.rows.every(r => r.ok) ? 'all' : 'notes');

  // Ionic equations for the end of a practical. The same in every language.
  const EQUATION = {
    NH4: 'NH₄⁺ + OH⁻ → NH₃ + H₂O', Al: 'Al³⁺ + 3OH⁻ → Al(OH)₃,  Al(OH)₃ + OH⁻ → [Al(OH)₄]⁻', Ca: 'Ca²⁺ + 2OH⁻ → Ca(OH)₂', Cr: 'Cr³⁺ + 3OH⁻ → Cr(OH)₃,  Cr(OH)₃ + OH⁻ → [Cr(OH)₄]⁻',
    Cu: 'Cu²⁺ + 2OH⁻ → Cu(OH)₂,  Cu(OH)₂ + 4NH₃ → [Cu(NH₃)₄]²⁺ + 2OH⁻', Fe2: 'Fe²⁺ + 2OH⁻ → Fe(OH)₂', Fe3: 'Fe³⁺ + 3OH⁻ → Fe(OH)₃', Pb: 'Pb²⁺ + 2OH⁻ → Pb(OH)₂,  Pb²⁺ + 2I⁻ → PbI₂', Zn: 'Zn²⁺ + 2OH⁻ → Zn(OH)₂,  Zn(OH)₂ + 4NH₃ → [Zn(NH₃)₄]²⁺ + 2OH⁻',
    CO3: 'CO₃²⁻ + 2H⁺ → CO₂ + H₂O', SO3: 'SO₃²⁻ + 2H⁺ → SO₂ + H₂O', Cl: 'Ag⁺ + Cl⁻ → AgCl', Br: 'Ag⁺ + Br⁻ → AgBr', I: 'Ag⁺ + I⁻ → AgI', SO4: 'Ba²⁺ + SO₄²⁻ → BaSO₄', NO3: '3NO₃⁻ + 8Al + 5OH⁻ + 18H₂O → 3NH₃ + 8[Al(OH)₄]⁻'
  };

  const GAS_EQUATION = {
    NH3: 'NH₄Cl + NaOH → NH₃ + NaCl + H₂O', CO2: 'CaCO₃ + 2HCl → CO₂ + CaCl₂ + H₂O', H2: 'Zn + 2HCl → H₂ + ZnCl₂', O2: '2H₂O₂ → O₂ + 2H₂O', SO2: 'Na₂SO₃ + 2HCl → SO₂ + 2NaCl + H₂O', Cl2: 'Cl₂ + H₂O ⇌ HCl + HClO', HCl: 'HCl + NH₃ → NH₄Cl'
  };

  const api = { settle, COLOURED, MATCH, GAS_EQUATION, POSITIVE, NEGATIVE, PRACTICALS, LETTERS, KIT, COLOURS, missing, truths, agrees, SAY, ALL, best, fitting, split, solidFirst, slips, mark, grade, HELP, EQUATION, half };
  root.TubePracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
