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

  // Did the student write a fair inference? An ion counts when the test narrows the list to three ions or fewer and it is one of them.
  function inference(row, truth) {
    const lists = ['anion', 'cation'].map(kind => K.fits(kind, row.test, row.tester, truth.obs)).filter(Boolean);
    if (row.inf === 'no') return lists.every(l => l.length !== 1);
    return lists.some(l => l.length <= 3 && l.includes(row.inf));
  }

  /* What the whole practical is worth, out of 8. This split is ours, not the marking scheme of a board:
     2 for each ion, 1 for each ion that the tests alone prove (dry tests are hints, so they do not count here), 1 for the formula, 1 for observations that are all right */
  function mark(salt, rows, answer) {
    const s = S[salt];
    const checked = rows.map(row => { const r = K.run(salt, row.test, row.tester); return { row, truth: r, obs: K.right(salt, row), inf: inference(row, r) }; });
    const seen = rows.map((r, i) => ({ test: r.test, tester: r.tester, obs: checked[i].obs ? r.obs : checked[i].truth.obs })).filter(r => K.TESTS[r.test].cat !== 'dry');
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
