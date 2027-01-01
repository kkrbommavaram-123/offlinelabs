/* Organic tests: what happens on one of the eight benches.
   No page code and no text: it returns keys such as "solid.red", and equations, which are the same in every language.
   kind   acid, family, groups, nitro, food, elements: a sample and one test;  soap: oil boiled with an alkali;  dye: an azo dye from aniline */
(function (root) {
  // ---------- samples and tests of the six test-tube benches ----------
  const KINDS = {
    acid: { samples: ['ethanoicAcid', 'hcl', 'ethanol', 'water', 'naoh', 'oil'], tests: ['smell', 'litmusBlue', 'litmusRed', 'mix', 'bicarb', 'mg', 'cuo'] },
    family: { samples: ['hexane', 'hexene', 'ethanol', 'ethanoicAcid'], tests: ['br', 'mno4', 'bicarb', 'mix', 'burn'] },
    groups: { samples: ['cyclohexene', 'ethanol', 'phenol', 'ethanal', 'benzaldehyde', 'propanone', 'ethanoicAcid', 'benzoicAcid', 'aniline'], tests: ['br', 'baeyer', 'ceric', 'ferric', 'dnp', 'tollens', 'fehling', 'bicarb', 'azo'] },
    nitro: { samples: ['nitrobenzene', 'nitroester', 'aniline', 'toluidine', 'benzaldehyde', 'naphthalene'], tests: ['ferrous', 'azo', 'tin', 'tollens', 'zinc'] },
    food: { samples: ['glucose', 'sucrose', 'starch', 'eggWhite', 'glycine'], tests: ['fehling', 'hydro', 'iodine', 'biuret', 'ninhydrin', 'xantho', 'millon'] },
    elements: { samples: ['acetanilide', 'thiourea', 'tosylic', 'chlorobenzoic', 'chloroacetanilide', 'bromoacetanilide', 'iodoform', 'naphthalene'], tests: ['iron', 'prusside', 'lead', 'silver', 'ammonia'] }
  };
  const FORMULA = {
    ethanoicAcid: 'CH₃COOH', hcl: 'HCl', ethanol: 'C₂H₅OH', water: 'H₂O', naoh: 'NaOH', oil: '', hexane: 'C₆H₁₄', hexene: 'C₆H₁₂', cyclohexene: 'C₆H₁₀', phenol: 'C₆H₅OH', ethanal: 'CH₃CHO', benzaldehyde: 'C₆H₅CHO',
    propanone: '(CH₃)₂CO', benzoicAcid: 'C₆H₅COOH', aniline: 'C₆H₅NH₂', nitrobenzene: 'C₆H₅NO₂', nitroester: 'NO₂C₆H₄COOCH₃', toluidine: 'CH₃C₆H₄NH₂', glucose: 'C₆H₁₂O₆', sucrose: 'C₁₂H₂₂O₁₁', starch: '', eggWhite: '', glycine: 'H₂NCH₂COOH',
    acetanilide: 'C₈H₉NO', thiourea: 'CS(NH₂)₂', tosylic: 'C₇H₈SO₃', chlorobenzoic: 'C₇H₅ClO₂', chloroacetanilide: 'C₈H₈ClNO', bromoacetanilide: 'C₈H₈BrNO', iodoform: 'CHI₃', naphthalene: 'C₁₀H₈'
  };
  const FAMILY = { hexane: 'alkane', hexene: 'alkene', ethanol: 'alkanol', ethanoicAcid: 'alkanoic' }, FAMILIES = ['alkane', 'alkene', 'alkanol', 'alkanoic'];
  const GROUP = { cyclohexene: 'alkene', ethanol: 'alcohol', phenol: 'phenol', ethanal: 'aldehyde', benzaldehyde: 'aldehyde', propanone: 'ketone', ethanoicAcid: 'acid', benzoicAcid: 'acid', aniline: 'amine', nitrobenzene: 'nitro', nitroester: 'nitro', toluidine: 'amine', naphthalene: 'plain' };
  const GROUPS = ['alkene', 'alcohol', 'phenol', 'aldehyde', 'ketone', 'acid', 'amine'], NITRO = ['nitro', 'amine', 'aldehyde', 'plain'];   // plain: a compound with none of the groups that are asked for
  // What the sodium extract of a compound can hold. x: the halogen
  const ELEMENTS = {
    acetanilide: { n: true, s: false, x: 'none' }, thiourea: { n: true, s: true, x: 'none' }, tosylic: { n: false, s: true, x: 'none' }, chlorobenzoic: { n: false, s: false, x: 'Cl' },
    chloroacetanilide: { n: true, s: false, x: 'Cl' }, bromoacetanilide: { n: true, s: false, x: 'Br' }, iodoform: { n: false, s: false, x: 'I' }, naphthalene: { n: false, s: false, x: 'none' }
  };

  /* What can be seen, for each test and sample. The first key is the clearest one, the others are true as well.
     A pair that is not in the list shows no change. Where a real tube can go either way, "none" stands beside the change:
     both notes are right, and neither proves anything. */
  const SEEN = {
    smell: { ethanoicAcid: ['smell.vinegar'], ethanol: ['smell.spirit'] },
    litmusBlue: { ethanoicAcid: ['paper.red'], hcl: ['paper.red'] }, litmusRed: { naoh: ['paper.blue'] },
    mix: { ethanoicAcid: ['mix.one'], hcl: ['mix.one'], ethanol: ['mix.one'], water: ['mix.one'], naoh: ['mix.one'], oil: ['mix.two'], hexane: ['mix.two'], hexene: ['mix.two'] },
    bicarb: { ethanoicAcid: ['fizz'], benzoicAcid: ['fizz'], hcl: ['fizz'] }, mg: { ethanoicAcid: ['fizz'], hcl: ['fizz'] }, cuo: { ethanoicAcid: ['turn.blue'], hcl: ['turn.blue'] },
    br: { hexane: ['top.orange', 'none'], hexene: ['fade.orange'], cyclohexene: ['fade.orange'], phenol: ['solid.white', 'fade.orange'], aniline: ['solid.white', 'fade.orange'], ethanal: ['none', 'fade.orange'], benzaldehyde: ['none', 'fade.orange'] },
    mno4: { hexene: ['fade.purple'], ethanol: ['fade.purple'] }, burn: { hexane: ['flame.little', 'flame.yellow'], hexene: ['flame.yellow'], ethanol: ['flame.blue'] },
    baeyer: { cyclohexene: ['solid.brown', 'fade.purple'], phenol: ['solid.brown', 'fade.purple'], ethanal: ['solid.brown', 'fade.purple'], benzaldehyde: ['solid.brown', 'fade.purple'], aniline: ['solid.brown', 'fade.purple'], ethanol: ['none', 'solid.brown', 'fade.purple'] },
    ceric: { ethanol: ['turn.red'], phenol: ['solid.brown'], aniline: ['solid.brown'] }, ferric: { phenol: ['turn.violet'], aniline: ['none', 'solid.brown'] },
    dnp: { ethanal: ['solid.orange'], benzaldehyde: ['solid.orange'], propanone: ['solid.orange'] }, tollens: { ethanal: ['mirror'], benzaldehyde: ['mirror'] },
    fehling: { ethanal: ['solid.red'], glucose: ['solid.red'], eggWhite: ['none', 'turn.violet'] }, azo: { aniline: ['dye'], toluidine: ['dye'] },
    // Tin and zinc turn the nitro group into something else first. An amine gives the dye without tin, and an aldehyde the silver without zinc
    ferrous: { nitrobenzene: ['turn.brown'], nitroester: ['turn.brown'] }, tin: { nitrobenzene: ['dye'], nitroester: ['dye'], aniline: ['dye'], toluidine: ['dye'] },
    zinc: { nitrobenzene: ['solid.dark', 'mirror'], nitroester: ['solid.dark', 'mirror'], benzaldehyde: ['mirror', 'solid.dark'] },
    hydro: { glucose: ['solid.red'], sucrose: ['solid.red'], starch: ['solid.red'], eggWhite: ['none', 'turn.violet'] }, iodine: { starch: ['turn.black'] }, biuret: { eggWhite: ['turn.violet'] },
    ninhydrin: { eggWhite: ['turn.violet'], glycine: ['turn.violet'] }, xantho: { eggWhite: ['turn.orange'] }, millon: { eggWhite: ['solid.red'] }
  };
  const HALIDE = { silver: { Cl: ['solid.white'], Br: ['solid.cream', 'solid.yellow'], I: ['solid.yellow'] }, ammonia: { Cl: ['solid.goes'], Br: ['solid.partly'], I: ['solid.stays'] } };
  const extract = (e, test) => ({ iron: e.n && ['turn.blue'], prusside: e.s && ['turn.violet'], lead: e.s && ['solid.black'] }[test] || (HALIDE[test] || {})[e.x] || ['none']);
  const see = (sample, test) => (ELEMENTS[sample] ? extract(ELEMENTS[sample], test) : (SEEN[test] || {})[sample] || ['none']);

  // How a test is done. min: minutes on the clock;  hot: in a beaker of hot water;  force: how strongly it fizzes
  const TESTS = {
    smell: { min: 0 }, litmusBlue: { min: 0 }, litmusRed: { min: 0 }, mix: { min: 1 }, bicarb: { min: 1 }, mg: { min: 2 }, cuo: { min: 5, hot: true }, br: { min: 1 }, mno4: { min: 5, hot: true }, burn: { min: 0 },
    baeyer: { min: 1 }, ceric: { min: 1 }, ferric: { min: 1 }, dnp: { min: 5 }, tollens: { min: 5, hot: true }, fehling: { min: 5, hot: true }, azo: { min: 2 }, ferrous: { min: 1 }, tin: { min: 15 }, zinc: { min: 10 },
    hydro: { min: 15, hot: true }, iodine: { min: 1 }, biuret: { min: 2 }, ninhydrin: { min: 4, hot: true }, xantho: { min: 4, hot: true }, millon: { min: 3, hot: true },
    iron: { min: 5 }, prusside: { min: 1 }, lead: { min: 1 }, silver: { min: 2 }, ammonia: { min: 3 }
  };
  const force = (sample, test) => (!see(sample, test).includes('fizz') ? 0 : test === 'mg' ? { hcl: 1, ethanoicAcid: 0.35 }[sample] : { hcl: 1, ethanoicAcid: 0.8, benzoicAcid: 0.5 }[sample]);

  // ---------- soap ----------
  /* w: { with: naoh or water, min: minutes of boiling, look }.  need: the minutes that this oil needs until none is left.
     drop: a drop of the mixture in water;  salt: common salt stirred in;  shake: a little of it shaken with pure water */
  const TIMES = [5, 10, 20, 30], LOOKS = ['drop', 'salt', 'shake'];
  const turned = s => (s.with === 'naoh' ? Math.min(1, s.min / s.need) : 0);   // the share of the oil that is soap
  function soap(s) {
    const p = turned(s);
    return { drop: p === 1 ? ['drop.clear'] : ['drop.oil'], salt: p === 1 ? ['salt.solid'] : p ? ['salt.oil', 'salt.solid'] : ['salt.oil'], shake: p === 1 ? ['lather.much'] : p ? ['lather.little'] : ['lather.none'] }[s.look];
  }

  // ---------- the dye: 1-phenylazo-2-naphthol ----------
  /* w: { temp: 3, 15 or 30 °C, naph: 2-naphthol in naoh or in water, look: see, damp or dry }.  m: grams of aniline;  y: percent yield of a good run.
     One mole of aniline (93 g) gives one mole of dye (248 g). The other substances are in excess. */
  const ANILINE = 93, DYE = 248, TEMPS = [3, 15, 30], KEPT = { 3: 1, 15: 0.5, 30: 0.12 }, DAMP = 1.35;
  const theory = m => m * DYE / ANILINE, cut = x => Math.round(x * 100) / 100;
  const dry = s => cut(theory(s.m) * s.y / 100 * KEPT[s.temp] * (s.naph === 'naoh' ? 1 : 0.08));
  const weigh = s => (s.look === 'damp' ? cut(dry(s) * DAMP) : dry(s));
  const percent = s => dry(Object.assign({}, s, { temp: 3, naph: 'naoh' })) / theory(s.m) * 100;
  const dye = s => (s.naph !== 'naoh' ? (s.temp === 30 ? ['dye.none', 'dye.tar'] : ['dye.none']) : { 3: ['dye.much'], 15: ['dye.little'], 30: ['dye.tar'] }[s.temp]);

  // ---------- all benches ----------
  const truths = s => new Set(s.kind === 'soap' ? soap(s) : s.kind === 'dye' ? (s.look === 'see' ? dye(s) : []) : see(s.sample, s.test));
  const BICARB = (a, salt) => `${a} + NaHCO₃ → ${salt} + H₂O + CO₂`, ALDEHYDE = (a, b) => ({ tollens: `${a} + 2[Ag(NH₃)₂]⁺ + 3OH⁻ → ${b}⁻ + 2Ag + 4NH₃ + 2H₂O`, fehling: `${a} + 2Cu²⁺ + 5OH⁻ → ${b}⁻ + Cu₂O + 3H₂O` });
  const HYDRAZINE = 'C₆H₃(NO₂)₂NHNH₂', ZONE = 'NNHC₆H₃(NO₂)₂ + H₂O', SPLIT = 'C₁₂H₂₂O₁₁ + H₂O → 2C₆H₁₂O₆';
  const DIAZO = 'C₆H₅NH₂ + HNO₂ + H⁺ → C₆H₅N₂⁺ + 2H₂O', COUPLE = 'C₆H₅N₂⁺ + C₁₀H₇O⁻ → C₆H₅N=NC₁₀H₆OH';
  // The nitro group with iron(II) hydroxide, with tin and acid, and with zinc and ammonium chloride. a: the compound, b: the amine, d: its ion, c: the hydroxylamine
  const NITRO_EQ = (a, b, d, c) => ({ ferrous: `${a} + 6Fe(OH)₂ + 4H₂O → ${b} + 6Fe(OH)₃`, tin: `2${a} + 3Sn + 14H⁺ → 2${d} + 3Sn⁴⁺ + 4H₂O`, zinc: `${a} + 2Zn + 4NH₄⁺ → ${c} + 2Zn²⁺ + 4NH₃ + H₂O` });
  const EQ = {
    nitrobenzene: NITRO_EQ('C₆H₅NO₂', 'C₆H₅NH₂', 'C₆H₅NH₃⁺', 'C₆H₅NHOH'), nitroester: NITRO_EQ('NO₂C₆H₄COOCH₃', 'NH₂C₆H₄COOCH₃', 'NH₃C₆H₄COOCH₃⁺', 'NHOHC₆H₄COOCH₃'),
    toluidine: { azo: 'CH₃C₆H₄N₂⁺ + C₁₀H₇O⁻ → CH₃C₆H₄N=NC₁₀H₆OH' },
    ethanoicAcid: { bicarb: BICARB('CH₃COOH', 'CH₃COONa'), mg: '2CH₃COOH + Mg → (CH₃COO)₂Mg + H₂', cuo: '2CH₃COOH + CuO → (CH₃COO)₂Cu + H₂O' }, hcl: { bicarb: BICARB('HCl', 'NaCl'), mg: '2HCl + Mg → MgCl₂ + H₂', cuo: '2HCl + CuO → CuCl₂ + H₂O' },
    benzoicAcid: { bicarb: BICARB('C₆H₅COOH', 'C₆H₅COONa') }, hexane: { burn: '2C₆H₁₄ + 19O₂ → 12CO₂ + 14H₂O' }, hexene: { br: 'C₆H₁₂ + Br₂ → C₆H₁₂Br₂', burn: 'C₆H₁₂ + 9O₂ → 6CO₂ + 6H₂O' },
    ethanol: { burn: 'C₂H₅OH + 3O₂ → 2CO₂ + 3H₂O', mno4: '5C₂H₅OH + 4MnO₄⁻ + 12H⁺ → 5CH₃COOH + 4Mn²⁺ + 11H₂O' },
    cyclohexene: { br: 'C₆H₁₀ + Br₂ → C₆H₁₀Br₂', baeyer: '3C₆H₁₀ + 2MnO₄⁻ + 4H₂O → 3C₆H₁₀(OH)₂ + 2MnO₂ + 2OH⁻' }, phenol: { br: 'C₆H₅OH + 3Br₂ → C₆H₂Br₃OH + 3HBr' }, aniline: { br: 'C₆H₅NH₂ + 3Br₂ → C₆H₂Br₃NH₂ + 3HBr', azo: COUPLE },
    ethanal: Object.assign({ dnp: `CH₃CHO + ${HYDRAZINE} → CH₃CH=${ZONE}` }, ALDEHYDE('CH₃CHO', 'CH₃COO')), benzaldehyde: { dnp: `C₆H₅CHO + ${HYDRAZINE} → C₆H₅CH=${ZONE}`, tollens: ALDEHYDE('C₆H₅CHO', 'C₆H₅COO').tollens }, propanone: { dnp: `(CH₃)₂CO + ${HYDRAZINE} → (CH₃)₂C=${ZONE}` },
    glucose: { fehling: ALDEHYDE('C₅H₁₁O₅CHO', 'C₅H₁₁O₅COO').fehling, hydro: ALDEHYDE('C₅H₁₁O₅CHO', 'C₅H₁₁O₅COO').fehling }, sucrose: { hydro: SPLIT }
  };
  const SILVER = { Cl: 'Cl', Br: 'Br', I: 'I' };
  function equation(s) {
    if (s.kind === 'soap') return turned(s) ? 'C₃H₅(OCOR)₃ + 3NaOH → C₃H₅(OH)₃ + 3RCOONa' : null;
    if (s.kind === 'dye') return s.naph !== 'naoh' ? null : s.temp === 30 ? 'C₆H₅N₂⁺ + H₂O → C₆H₅OH + N₂ + H⁺' : COUPLE;
    const e = ELEMENTS[s.sample]; if (!e) return (EQ[s.sample] || {})[s.test] || null;
    if (s.test === 'iron') return e.n ? '3[Fe(CN)₆]⁴⁻ + 4Fe³⁺ → Fe₄[Fe(CN)₆]₃' : null; if (s.test === 'prusside') return e.s ? 'S²⁻ + [Fe(CN)₅NO]²⁻ → [Fe(CN)₅NOS]⁴⁻' : null; if (s.test === 'lead') return e.s ? 'Pb²⁺ + S²⁻ → PbS' : null;
    const x = SILVER[e.x]; return !x ? null : s.test === 'ammonia' && x === 'Cl' ? 'AgCl + 2NH₃ → [Ag(NH₃)₂]⁺ + Cl⁻' : `Ag⁺ + ${x}⁻ → Ag${x}`;
  }

  const api = { KINDS, FORMULA, FAMILY, FAMILIES, GROUP, GROUPS, NITRO, ELEMENTS, SEEN, TESTS, TIMES, LOOKS, TEMPS, ANILINE, DYE, DIAZO, COUPLE, extract, see, force, turned, soap, dye, theory, dry, weigh, percent, truths, equation };
  root.OrganicKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
