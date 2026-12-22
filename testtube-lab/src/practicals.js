/* The practicals: unknowns, what a tube can truly be said to show, and marking.
   No page code and no text: messages are returned as keys of strings.json.
   A test is a list of acts done to one tube: ['naoh', 5], ['warm'], ['foil'], ['hold', 'redLitmus'], ['flame', false].
   The same acts can be replayed on any salt, which is how the lab knows whether an answer was proved or only guessed. */
(function (root) {
  const K = root.TubeKernel || require('./kernel.js');
  const POSITIVE = ['NH4', 'Al', 'Ca', 'Cr', 'Cu', 'Fe2', 'Fe3', 'Pb', 'Zn'], NEGATIVE = ['CO3', 'SO3', 'Cl', 'Br', 'I', 'SO4', 'NO3'];
  const FLAME_ONLY = ['Na', 'K', 'Li', 'Ba'];
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
  function shuffle(rnd, list) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // Three different ions. Usually one from each group, so that every kind of test is needed; sometimes any three.
  function three(rnd, groups) {
    if (rnd() < 0.3) return shuffle(rnd, [...new Set(groups.flat())]).slice(0, 3);
    const out = []; groups.forEach(g => out.push(pick(rnd, g.filter(x => !out.includes(x))))); return shuffle(rnd, out);
  }
  const soluble = (rnd, c) => c + '-' + pick(rnd, K.SHELF[c].filter(a => a !== 'CO3'));
  const LETTERS = ['A', 'B', 'C'];
  const named = salts => { const o = {}; salts.forEach((s, i) => { o[LETTERS[i]] = { salt: s }; }); return o; };

  const PRACTICALS = {
    positive: {
      right: 0, cfg: 'bottles', ask: ['c'], need: 1,
      make: rnd => named(three(rnd, [['Al', 'Zn', 'Pb'], ['Cu', 'Fe2', 'Fe3', 'Cr'], ['NH4', 'Ca', 'Al', 'Zn', 'Pb']]).map(c => soluble(rnd, c))),
      list: { c: POSITIVE }, rivals: salt => POSITIVE.map(c => (salt.startsWith(c + '-') ? salt : c + '-' + (K.SHELF[c].includes('NO3') && c !== 'NH4' ? 'NO3' : K.SHELF[c][0])))
    },
    negative: {
      right: 1, cfg: 'bottles', ask: ['a'], need: 1,
      make: rnd => named(three(rnd, [['Cl', 'Br', 'I'], ['SO4', 'NO3'], ['CO3', 'SO3']]).map(a => 'Na-' + a)),
      list: { a: NEGATIVE }, rivals: () => NEGATIVE.map(a => 'Na-' + a)
    },
    salt: {
      right: 1, cfg: 'solid', ask: ['c', 'a'], need: 2,
      make: rnd => ({ A: { salt: pick(rnd, K.UNKNOWNS) } }),
      list: { c: POSITIVE.concat(FLAME_ONLY), a: NEGATIVE }, rivals: () => K.UNKNOWNS
    }
  };

  // ---------- setting up ----------
  // The bottles needed to tell the ions apart. Returns the first thing that is missing, or null.
  function missing(id, has) {
    const no = b => !has.includes(b);
    if (id === 'positive') return no('naoh') || no('ammonia') ? 'cfg.twoAlkalis' : no('ki') && no('hcl') && no('h2so4') ? 'cfg.noLead' : null;
    if (no('hno3')) return has.includes('hcl') || has.includes('h2so4') ? 'cfg.wrongAcid' : 'cfg.noAcid';
    return no('agno3') ? 'cfg.noSilver' : no('bano3') ? 'cfg.noBarium' : no('kmno4') ? 'cfg.noSulfite' : no('naoh') ? 'cfg.noNitrate' : null;
  }
  const KIT = { positive: ['naoh', 'ammonia', 'ki'], negative: ['hno3', 'agno3', 'bano3', 'kmno4', 'naoh'], salt: Object.keys(K.BOTTLES) };
  const COLOURS = ['white', 'green', 'paleGreen', 'darkGreen', 'blue', 'blueGreen', 'violet', 'paleViolet', 'paleYellow', 'yellowBrown'];

  // ---------- what a tube shows ----------
  const PLAIN = { greyGreen: 'green', darkGreen: 'green', offWhite: 'white' };   // shades that a student may name simply
  /* Everything that is true to say about a tube after these acts. `j` is the tube's own clearing point.
     `seen` gives the sign that the student really saw at the mouth, when the gas may have drifted away already. */
  function truths(salt, acts, j, seen) {
    const t = K.tube(salt, j), start = K.look(t), gas = {}, true_ = new Set(), before = new Set();
    let last = null, manganate = false, fizz = false;
    const breathe = out => { Object.keys(out).forEach(g => { gas[g] = 1; }); if (out.CO2 || out.H2) fizz = true; };
    const settled = () => K.look(t).solids.forEach(s => before.add(s.colour));
    settled();
    acts.forEach((a, n) => {
      last = null;
      if (K.BOTTLES[a[0]]) { for (let i = 0; i < a[1]; i++) { breathe(K.add(t, a[0], 1)); settled(); } if (a[0] === 'kmno4') manganate = true; }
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
    if (l.haze) true_.add('haze');
    if (!l.solids.length && [...before].length) true_.add('gone.' + l.liquid);
    if (fizz) true_.add('fizz');
    if (manganate) true_.add(l.liquid === 'purple' ? 'purple.stays' : l.liquid === 'brown' || l.liquid === 'yellowOrange' ? 'liquid.brown' : 'purple.gone');
    if (l.liquid === 'brown' && !manganate) true_.add('liquid.brown');
    const quiet = !before.size && !l.haze && !fizz && l.liquid === start.liquid;
    if (last === 'none' || (quiet && ![...true_].some(k => /^(sign|flame|purple|liquid)/.test(k)))) true_.add('none');
    return true_;
  }

  /* What a student can pick, in groups. "A white precipitate" and so on. */
  const SAY = {
    solid: ['none', 'solid.white', 'solid.cream', 'solid.yellow', 'solid.brightYellow', 'solid.paleYellow', 'solid.green', 'solid.lightBlue', 'solid.redBrown', 'solid.brown', 'solid.black', 'solid.darkGrey', 'haze', 'gone.colourless', 'gone.darkBlue', 'gone.darkGreen'],
    liquid: ['purple.gone', 'purple.stays', 'liquid.brown'],
    gas: ['fizz', 'sign.limewater.milky', 'sign.redLitmus.blue', 'sign.redLitmus.bleached', 'sign.blueLitmus.red', 'sign.blueLitmus.faintRed', 'sign.manganatePaper.colourless', 'sign.litSplint.pop', 'sign.litSplint.out', 'sign.glowingSplint.relights', 'sign.ammoniaRod.whiteSmoke'],
    flame: ['flame.none', 'flame.yellow', 'flame.lilac', 'flame.red', 'flame.orangeRed', 'flame.lightGreen', 'flame.blueGreen']
  };
  const ALL = Object.values(SAY).flat();
  // The most telling true thing, to show beside a wrong observation. What was done last comes first.
  function best(set, acts) {
    const last = acts && acts.length ? acts[acts.length - 1][0] : '', find = r => ALL.slice().reverse().find(k => k !== 'none' && r.test(k) && set.has(k));
    const first = last === 'hold' ? /^sign/ : last === 'flame' ? /^flame/ : /^h/.test(last) ? /^fizz/ : /^(solid|haze|gone)/;
    return find(first) || find(/^(solid|haze|gone|purple|liquid)/) || find(/^(fizz|sign)/) || find(/^flame/) || 'none';
  }

  // ---------- marking ----------
  // Which salts still fit everything the student saw correctly.
  function fitting(id, salt, rows, j) {
    return PRACTICALS[id].rivals(salt).filter(s => s === salt || rows.every(r => !r.ok || r.faded || truths(s, r.acts, j).has(r.say)));
  }
  const half = { c: s => s.split('-')[0], a: s => s.split('-')[1] };
  // Tests to suggest: the one that parts the true ion from the one the student chose, and rules out the most others.
  const HELP = {
    naoh: [['naoh', 5]], naohPlenty: [['naoh', 25]], ammonia: [['ammonia', 25]], ki: [['ki', 5]], ammonium: [['naoh', 6], ['warm'], ['hold', 'redLitmus']], flame: [['flame', false]],
    acid: [['hno3', 6], ['hold', 'limewater']], silver: [['hno3', 6], ['agno3', 5]], barium: [['hno3', 6], ['bano3', 5]], sulfite: [['hcl', 6], ['warm'], ['hold', 'manganatePaper']], nitrate: [['naoh', 25], ['foil'], ['warm'], ['hold', 'redLitmus']]
  };
  const ORDER = { c: ['naoh', 'naohPlenty', 'ammonia', 'ki', 'ammonium', 'flame'], a: ['acid', 'sulfite', 'silver', 'barium', 'nitrate'] };
  const sign = (s, acts) => [...truths(s, acts, 0.5)].sort().join();
  // A solid that did not dissolve has to go into acid before a test for its positive ion.
  const solidFirst = (part, salt, h) => part === 'c' && h !== 'flame' && K.INSOLUBLE.includes(salt);
  function split(part, salt, left, got) {
    const others = left.filter(s => half[part](s) !== half[part](salt)); let top = null, most = 0;
    ORDER[part].forEach(h => {
      const acts = (solidFirst(part, salt, h) ? [['hno3', 8]] : []).concat(HELP[h]), mine = sign(salt, acts), out = new Set(others.filter(s => sign(s, acts) !== mine).map(half[part])), n = out.size + (out.has(got) ? 100 : 0);
      if (n > most) { most = n; top = h; }
    });
    return top;
  }

  // Slips that lead to a wrong answer, found in what was done. Each is told once.
  function slips(id, salt, rows) {
    const out = new Set(), [c, a] = salt.split('-');
    rows.forEach(r => {
      const at = b => r.acts.findIndex(x => x[0] === b), has = b => at(b) >= 0, first = (x, y) => has(x) && has(y) && at(x) < at(y);
      if (first('hcl', 'agno3')) out.add('slip.hcl');
      if (first('h2so4', 'bano3') || first('kmno4', 'bano3')) out.add('slip.h2so4');
      if ((has('agno3') && !first('hno3', 'agno3') && !first('hcl', 'agno3') && a === 'CO3') || (has('bano3') && !first('hno3', 'bano3') && !first('hcl', 'bano3') && !first('h2so4', 'bano3') && (a === 'CO3' || a === 'SO3'))) out.add('slip.noAcid');
      if (has('foil') && has('warm') && first('hno3', 'foil')) out.add('slip.nitric');
      if (id === 'salt' && has('foil') && has('warm') && c === 'NH4') out.add('slip.ammonium');
      if (id === 'salt' && has('kmno4') && (c === 'Fe2' || a === 'I')) out.add('slip.manganate');
      if (r.say === 'none' && r.acts.some(x => x[0] === 'naoh' && x[1] >= 8) && ['Al', 'Zn', 'Pb', 'Cr'].includes(c)) out.add('slip.fast');
      if (r.acts.some(x => x[0] === 'flame' && x[1])) out.add('slip.wire');
    });
    return [...out];
  }

  /* exam: { id, h, rows, answers }. A row is { u, acts, say, ok, truth, faded }.
     Returns one mark for each ion asked: right, proved, the others that still fit, and a test that would have settled it. */
  function mark(exam) {
    const p = PRACTICALS[exam.id], marks = [], notes = [];
    Object.keys(exam.h).forEach(u => {
      const { salt, j } = exam.h[u], rows = exam.rows.filter(r => r.u === u), left = fitting(exam.id, salt, rows, j);
      p.ask.forEach(part => {
        const truth = half[part](salt), also = [...new Set(left.map(half[part]))].filter(x => x !== truth), got = exam.answers[u + part];
        const help = also.length ? split(part, salt, left, got) : null;
        marks.push({ u, part, truth, got, right: got === truth, proved: !also.length, also, help, dissolve: !!help && solidFirst(part, salt, help), misread: rows.some(r => !r.ok) });
      });
      slips(exam.id, salt, rows).forEach(s => { if (!notes.includes(s)) notes.push(s); });
    });
    return { marks, notes };
  }

  // Ionic equations for the end of a practical. The same in every language.
  const EQUATION = {
    NH4: 'NH₄⁺ + OH⁻ → NH₃ + H₂O', Al: 'Al³⁺ + 3OH⁻ → Al(OH)₃,  Al(OH)₃ + OH⁻ → [Al(OH)₄]⁻', Ca: 'Ca²⁺ + 2OH⁻ → Ca(OH)₂', Cr: 'Cr³⁺ + 3OH⁻ → Cr(OH)₃,  Cr(OH)₃ + OH⁻ → [Cr(OH)₄]⁻',
    Cu: 'Cu²⁺ + 2OH⁻ → Cu(OH)₂,  Cu(OH)₂ + 4NH₃ → [Cu(NH₃)₄]²⁺ + 2OH⁻', Fe2: 'Fe²⁺ + 2OH⁻ → Fe(OH)₂', Fe3: 'Fe³⁺ + 3OH⁻ → Fe(OH)₃', Pb: 'Pb²⁺ + 2OH⁻ → Pb(OH)₂,  Pb²⁺ + 2I⁻ → PbI₂', Zn: 'Zn²⁺ + 2OH⁻ → Zn(OH)₂,  Zn(OH)₂ + 4NH₃ → [Zn(NH₃)₄]²⁺ + 2OH⁻',
    CO3: 'CO₃²⁻ + 2H⁺ → CO₂ + H₂O', SO3: 'SO₃²⁻ + 2H⁺ → SO₂ + H₂O', Cl: 'Ag⁺ + Cl⁻ → AgCl', Br: 'Ag⁺ + Br⁻ → AgBr', I: 'Ag⁺ + I⁻ → AgI', SO4: 'Ba²⁺ + SO₄²⁻ → BaSO₄', NO3: '3NO₃⁻ + 8Al + 5OH⁻ + 18H₂O → 3NH₃ + 8[Al(OH)₄]⁻'
  };

  const api = { POSITIVE, NEGATIVE, PRACTICALS, LETTERS, KIT, COLOURS, missing, truths, SAY, ALL, best, fitting, split, solidFirst, slips, mark, HELP, EQUATION, half };
  root.TubePracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
