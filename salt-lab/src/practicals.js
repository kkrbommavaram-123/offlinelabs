/* The four salt practicals: which salts can turn up, how the solution is made, and the marking.
   No DOM and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.SaltKernel || require('./kernel.js');
  const all = Object.keys(K.SALTS), S = K.SALTS;
  const GASES = ['CO3', 'S', 'SO3', 'NO2', 'Ac'];
  /* salts: the salts that can turn up;  right: the correct prediction */
  const PRACTICALS = {
    gas: { salts: all.filter(id => GASES.includes(S[id].anion)), right: 1 },
    colour: { salts: all.filter(id => S[id].colour !== 'cWhite'), right: 2 },
    white: { salts: all.filter(id => S[id].colour === 'cWhite' && S[id].cation !== 'NH4' && !GASES.includes(S[id].anion)), right: 0 },
    any: { salts: all, right: 1 }
  };
  const pick = (list, rnd) => list[Math.min(list.length - 1, Math.floor(rnd() * list.length))];
  // First the anion and then the salt, so that a rare anion turns up as often as chloride. Never the same salt twice running.
  function draw(id, rnd, last) {
    const list = PRACTICALS[id].salts.filter(s => s !== last), anion = pick([...new Set(list.map(s => S[s].anion))], rnd);
    return pick(list.filter(s => S[s].anion === anion), rnd);
  }

  const SOLVENTS = ['water', 'hcl', 'h2so4'];
  const needed = salt => (S[salt].acid ? 'hcl' : 'water');
  // Is the solvent right? Null when it is, otherwise the key of what to say.
  function check(salt, solvent) {
    if (!solvent) return 'chkSolvent';
    if (solvent === needed(salt)) return null;
    return solvent === 'water' ? 'chkCloudy' : solvent === 'hcl' ? 'chkEarly' : 'chkSulphate';
  }

  /* Did the student write a fair inference from what they saw? An ion counts when it fits and the observation leaves three
     ions or fewer, alone or together with the rows before it: a brown ring fits four ions, but it proves nitrate once
     halides and nitrite are ruled out. A test that shows nothing cannot borrow from the rows before it. */
  function inference(row, truth, obs = truth.obs, before = []) {
    const seen = { test: row.test, tester: row.tester, obs }, kinds = ['anion', 'cation'].filter(kind => K.fits(kind, row.test, row.tester, obs));
    const fits = kind => K.fits(kind, row.test, row.tester, obs);
    if (row.inf === 'no') return kinds.every(kind => fits(kind).length !== 1);
    const shows = !['none', (K.TESTS[row.test].show || {})['']].includes(obs);
    return kinds.some(kind => fits(kind).includes(row.inf) && (fits(kind).length <= 3 || (shows && K.left(kind, before.concat(seen)).length <= 3)));
  }

  /* What the whole practical is worth, out of 8. This split is ours, not the marking scheme of a board:
     2 for each ion, 1 for each ion that the tests alone prove (dry tests are hints, so they do not count here), 1 for the formula, 1 for observations that are all right */
  function mark(salt, rows, answer) {
    const s = S[salt];
    const truths = rows.map(row => K.run(salt, row.test, row.tester));
    const all = rows.map((row, i) => ({ test: row.test, tester: row.tester, obs: K.right(salt, row) ? row.obs : truths[i].obs }));   // an accepted answer counts as written
    const checked = rows.map((row, i) => ({ row, truth: truths[i], obs: K.right(salt, row), inf: inference(row, truths[i], all[i].obs, all.slice(0, i)) }));
    const seen = all.filter(r => K.TESTS[r.test].cat !== 'dry');
    const still = { anion: K.left('anion', seen), cation: K.left('cation', seen) };
    const parts = [
      ['anion', answer.anion === s.anion ? 2 : 0, 2], ['cation', answer.cation === s.cation ? 2 : 0, 2],
      ['proofA', still.anion.length === 1 ? 1 : 0, 1], ['proofC', still.cation.length === 1 ? 1 : 0, 1],
      ['formula', answer.formula === K.formula(s.cation, s.anion) ? 1 : 0, 1], ['seen', rows.length && checked.every(c => c.obs) ? 1 : 0, 1]
    ];
    return { checked, still, parts, total: parts.reduce((a, p) => a + p[1], 0) };
  }

  const api = { PRACTICALS, SOLVENTS, GASES, draw, needed, check, inference, mark, LEAST: 3 };
  root.SaltPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
