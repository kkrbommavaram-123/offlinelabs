// Test mode: what a teacher can set in each practical. Used only in Node, by the builds of the labs and of the teacher's page.
// Rules, because codes that teachers have already written down must keep working:
//  - `n` is part of every code. Never change or reuse one; 1 to 255 are all used. A new practical takes the next free number from the range of its subject: see CLAUDE.md.
//  - Never change `from`, `to`, `step` or `list` of a practical that is live. Give it a new `n` instead.
// name: key of the practical's name, when it is not p.<id>
// set: the values the teacher chooses. An empty list means that the code alone decides the hidden values.
//   at      where the value goes in the hidden values of the practical, such as "X" or "f.0"
//   label   key in the lab's strings.json, or plain signs that need no translation;  unit: shown after the value
//   from, to, step   a range of numbers;  list: other values;  text: how to find the words for a value in strings.json
//   say     a function (words of one language, value) that makes the name of a value, when it is not one key of strings.json
// differ: true when no two of the values may be the same. All of them then have the same list.
// A value that others hang on (the metal decides the salt, say): the lab's own settle(h) brings those into line.
const range = (at, label, unit, from, to, step) => ({ at, label, unit, from, to, step });
const steps = (from, to, step) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => Number((from + i * step).toFixed(6)));   // for a range with a gap in it
const SALTS = () => require('../salt-lab/src/practicals.js').PRACTICALS;
const salt = id => [{ at: 'salt', label: 'appTitle', list: SALTS()[id].salts }];
// Test tubes: what is in tube A, B, C ... The practical makes the salt from it (settle in testtube-lab/src/practicals.js).
const tubes = (letters, label, list, text) => ({ differ: true, set: [...letters].map(u => ({ at: u + '.of', label, unit: u, list, text })) });
// Metals, solids and bottles with a letter on them: the letter itself is the hidden value.
const bottles = (letters, label, list, text) => ({ differ: true, set: [...letters].map(u => ({ at: u, label, unit: u, list, text })) });
// The closed chips and circuits of the electronics lab. A circuit is named by the single gate that does the same work, as the student names it
const chipsOf = list => ({ differ: true, set: ['P', 'Q', 'R'].map(u => ({ at: u, label: 'propGate', unit: u, list, say: (w, v) => (require('../electronics-lab/src/kernel.js').NET[v] || { same: v }).same.toUpperCase() })) });
// The two dyes or metal ions on lane X
const pairsOf = kind => require('../mixtures-lab/src/kernel.js').pairs(kind).map(p => p.join('+'));
const saltWords = (w, s, code) => { const [c, a] = s.split('-'), name = w.salt.replace('{c}', w['i.' + c]).replace('{a}', w['i.' + a]); return code === 'fr' ? name.replace(/ de (?=[aeiou])/i, ' d’') : name; };
const LABS = {
  titration: { dir: 'titration-lab', practicals: {
    oxalic: { n: 1, name: 'sysOxalic', set: [range('trueConc', 'lblSubmitMolarity', 'M', 0.08, 0.12, 0.0005)] },
    carbonate: { n: 2, name: 'sysCarbonate', set: [range('trueConc', 'lblSubmitMolarity', 'M', 0.08, 0.12, 0.0005)] }
  } },
  circuits: { dir: 'circuit-lab', practicals: {
    ohm: { n: 3, set: [range('X', 'ans.X', 'Ω', 4, 8, 0.05)] },
    series: { n: 4, set: [{ at: 'R1', label: 'R₁', unit: 'Ω', list: [3, 4, 5] }, { at: 'R2', label: 'R₂', unit: 'Ω', list: [6, 7, 8] }] },
    resistivity: { n: 5, set: [] },
    bridge: { n: 6, set: [range('X', 'ans.X', 'Ω', 3, 8, 0.05)] },
    diode: { n: 7, set: [{ at: 'model', label: 'propModel', list: ['si', 'ge'], text: 'mat.' }] }
  } },
  optics: { dir: 'optics-lab', practicals: {
    focal: { n: 8, set: [range('f.0', 'ans.fl', 'cm', 10, 18, 0.1), range('f.1', 'ans.fm', 'cm', 10, 18, 0.1)] },
    lens: { n: 9, set: [range('f', 'ans.f', 'cm', 10, 16, 0.1)] },
    mirror: { n: 10, set: [range('f', 'ans.f', 'cm', 10, 16, 0.1)] },
    slab: { n: 11, set: [range('glass.nd', 'ans.n', '', 1.48, 1.62, 0.01)] },
    prism: { n: 12, set: [range('glass.nd', 'ans.n', '', 1.5, 1.58, 0.01)] }
  } },
  microscope: { dir: 'microscope-lab', practicals: {
    size: { n: 13, set: [] },
    stomata: { n: 14, set: [range('density.0', 'ans.lower', '/mm²', 65, 105, 1), range('density.1', 'ans.upper', '/mm²', 18, 40, 1)] },
    plasmolysis: { n: 15, set: [range('sap', 'ans.half', 'mol/L', 0.24, 0.42, 0.01)] },
    mitosis: { n: 16, set: [range('index', 'ans.index', '%', 11, 17, 0.5)] },
    pollen: { n: 17, set: [range('rate', 'ans.rate', 'µm/min', 3, 6, 0.1)] }
  } },
  pendulum: { dir: 'pendulum-lab', practicals: {
    second: { n: 18, set: [] },
    mass: { n: 19, set: [range('top', 'length', 'cm', 50, 95, 1)] },
    damping: { n: 20, set: [] },
    planet: { n: 21, set: [{ at: 'world', label: 'propWorld', list: ['moon', 'mars', 'venus', 'jupiter', 'titan'], text: 'world.' }] }
  } },
  sound: { dir: 'sound-lab', practicals: {
    speed: { n: 22, set: [range('t', 'lblTemp', '°C', 15, 35, 0.5)] },
    end: { n: 23, set: [] },
    // Not within 12 Hz of a known fork (320 and 426.7 Hz), as in the lab itself
    fork: { n: 24, set: [{ at: 'x', label: 'ans.f', unit: 'Hz', list: Array.from({ length: 196 }, (_, i) => 285 + i).filter(f => [320, 426.7].every(k => Math.abs(f - k) >= 12)) }] },
    modes: { n: 25, set: [range('t', 'lblTemp', '°C', 18, 32, 1)] }
  } },
  redox: { dir: 'redox-lab', practicals: {
    oxalic: { n: 26, set: [range('M', 'ans.M', 'M', 0.0175, 0.0225, 0.0001)] },
    mohr: { n: 27, set: [range('M', 'ans.M', 'M', 0.0175, 0.0225, 0.0001)] },
    tablet: { n: 28, set: [range('mg', 'ans.mg', 'mg', 54, 68, 0.5)] },
    peroxide: { n: 29, set: [range('pc', 'ans.pc', '%', 2.1, 3.1, 0.05)] }
  } },
  salt: { dir: 'salt-lab', practicals: {
    gas: { n: 30, set: salt('gas') }, colour: { n: 31, set: salt('colour') }, white: { n: 32, set: salt('white') }, any: { n: 33, set: salt('any') }
  } },
  rates: { dir: 'rates-lab', practicals: {
    conc: { n: 34, set: [{ at: 'ask', label: 'propAmount', unit: 'mL', list: [15, 25, 35, 45] }, range('t', 'propTemp', '°C', 18, 28, 1)] },
    temp: { n: 35, set: [] },
    gas: { n: 36, set: [range('c', 'propAcid', 'mol/L', 0.22, 0.31, 0.01)] },
    starch: { n: 37, set: [] }
  } },
  heat: { dir: 'heat-lab', practicals: {
    cool: { n: 38, set: [{ at: 'water', label: 'propWater', unit: 'mL', list: [200, 220, 240, 260, 280, 300] }] },
    melt: { n: 39, set: [{ at: 'sample', label: 'propSample', list: ['lauric', 'myristic', 'palmitic', 'stearic'], text: 's.' }] },
    mix: { n: 40, set: [{ at: 'metal', label: 'propMetal', list: ['aluminium', 'iron', 'copper', 'lead'], text: 'm.' }] },
    neut: { n: 41, set: [] },
    dissolve: { n: 366, set: [range('cup', 'lbl.beaker', 'J/°C', 30, 90, 1)] }
  } },
  fluids: { dir: 'fluids-lab', practicals: {
    spring: { n: 42, set: [range('k', 'ans.k', 'N/m', 20, 45, 0.1)] },
    float: { n: 43, set: [{ at: 'rho', label: 'ans.rho', unit: 'g/cm³', list: [0.79, 0.92, 1, 1.15, 1.26] }] },
    ball: { n: 44, set: [range('eta', 'ans.eta', 'Pa s', 0.95, 1.6, 0.01)] },
    tube: { n: 45, set: [range('T', 'ans.T', 'mN/m', 38, 73, 1)] },
    gas: { n: 46, set: [range('fill', 'P × V', 'kPa mL', 4300, 5400, 20), { at: 'ask', label: 'propV', unit: 'mL', list: [22, 28, 35, 45] }] },
    warm: { n: 66, set: [range('air', 'propAir', 'cm', 12, 15.5, 0.1), { at: 'ask', label: 'propTemp', unit: '°C', list: [12, 28, 42, 58, 72] }] },
    density: { n: 67, set: [{ at: 'metal', label: 'propMetal', list: ['lead', 'copper', 'brass', 'iron', 'aluminium'], text: 'b.' }] }
  } },
  pressure: { dir: 'pressure-lab', practicals: {
    depth: { n: 205, set: [{ at: 'rho', label: 'ans.rho', unit: '', list: steps(800, 1250, 5).filter(v => Math.abs(v - 1000) >= 40) }] },
    utube: { n: 206, set: [range('rd', 'ans.rd', '', 0.78, 0.9, 0.01)] },
    hare: { n: 207, set: [range('rd', 'ans.rd', '', 1.15, 1.3, 0.01)] },
    pipe: { n: 208, set: [range('thin', 'lbl.pipe', '', 7, 9, 0.1)] }
  } },
  plants: { dir: 'plants-lab', practicals: {
    light: { n: 47, set: [range('cap', 'ans.cap', 'mm³', 7, 13, 0.1)] },
    // damp air, still air, wind: the amount of water decides which
    shoot: { n: 48, set: [{ at: 'loss', label: 'ans.loss', unit: 'mm³', list: [[30, 45], [80, 120], [150, 200]].flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => (a + i) / 10)) }] },
    seed: { n: 49, set: [range('use', 'ans.use', 'mm³', 140, 250, 1)] },
    sprout: { n: 50, set: [range('base', 'ans.base', '°C', 6, 11, 0.1)] },
    leaf: { n: 51, set: [{ at: 'spot', label: 'propSpot', list: ['carotene', 'xanthophyll', 'chlorophyllA', 'chlorophyllB'], text: 'spot.' }] }
  } },
  electro: { dir: 'electro-lab', practicals: {
    cell: { n: 52, set: [{ at: 'left', label: 'propLeft', list: ['zinc', 'iron', 'nickel'], text: 'm.' }] },
    plate: { n: 53, set: [{ at: 'metal', label: 'propMetal', list: ['copper', 'silver', 'nickel', 'zinc'], text: 'm.' }] },
    water: { n: 54, set: [] },
    distil: { n: 55, set: [{ at: 'first', label: 'propFirst', list: ['acetone', 'methanol', 'alcohol'], text: 'f.' }, range('part', 'propPart', 'mL', 11, 31, 1)] },
    crystal: { n: 56, set: [{ at: 'hot', label: 'T₁', unit: '°C', list: [50, 55, 60, 65] }, { at: 'cold', label: 'T₂', unit: '°C', list: [20, 25, 30] }] }
  } },
  testtube: { dir: 'testtube-lab', practicals: {
    positive: Object.assign({ n: 57 }, tubes('ABC', 'ansIon', ['NH4', 'Al', 'Ca', 'Cr', 'Cu', 'Fe2', 'Fe3', 'Pb', 'Zn'], 'i.')),
    negative: Object.assign({ n: 58 }, tubes('ABC', 'ansIon', ['CO3', 'SO3', 'Cl', 'Br', 'I', 'SO4', 'NO3'], 'i.')),
    salt: { n: 59, set: [{ at: 'A.salt', label: 'lblSalt', list: require('../testtube-lab/src/kernel.js').UNKNOWNS, say: saltWords }] },
    flame: Object.assign({ n: 60 }, tubes('ABCD', 'ansIon', ['Li', 'Na', 'K', 'Ca', 'Ba', 'Cu'], 'i.')),
    gas: Object.assign({ n: 61 }, tubes('ABC', 'ansGas', ['NH3', 'CO2', 'Cl2', 'H2', 'O2', 'SO2', 'HCl'], 'gs.')),
    food: Object.assign({ n: 62 }, tubes('ABC', 'ansFood', ['potato', 'rice', 'lentils', 'glucose', 'sucrose', 'milk', 'eggWhite', 'peanuts', 'orange', 'oil'], 'fd.'))
  } },
  quadrat: { dir: 'quadrat-lab', practicals: {
    density: { n: 63, set: [range('d', 'ans.dens', '/m²', 6, 14, 0.5), { at: 'who', label: 'propWho', list: ['A', 'B', 'C', 'D'], text: 'who.' }] },
    frequency: { n: 64, set: [{ at: 'group', label: 'pattern.groups', list: ['A', 'B', 'C', 'D'], text: 'who.' }] },
    shade: { n: 65, set: [range('half', 'ans.half', 'klx', 36, 52, 1)] }
  } },
  photo: { dir: 'photo-lab', practicals: {   // the range of physics ends at 211, so these take numbers that were left free below 128
    leaf: Object.assign({ n: 122 }, bottles('PQR', 'ans.plate', ['magnesium', 'zinc', 'copper', 'gold'], 'mat.')),
    stop: { n: 123, set: [range('f0', 'ans.f0', '', 3.4, 4.7, 0.05)] },
    bright: { n: 124, set: [range('D', 'ans.D', '', 22, 58, 1)] }
  } },
  density: { dir: 'density-lab', practicals: {   // the range of physics is full, so these take numbers that were left free below 128
    liquid: { n: 89, set: [{ at: 'rho', label: 'ans.rho', unit: '', list: steps(0.79, 1.26, 0.01).filter(v => Math.abs(v - 1) >= 0.0799) }] },
    solid: { n: 113, set: [{ at: 'rho', label: 'ans.dens', unit: '', list: steps(0.5, 2.9, 0.05).filter(v => Math.abs(v - 1) >= 0.0799) }] },
    bars: { n: 121, set: [range('k', 'ans.k', '', 0.5, 0.8, 0.01)] }
  } },
  waves: { dir: 'waves-lab', practicals: {
    pulse: { n: 189, set: [range('L', 'lbl.pulse', '', 250, 400, 1)] },
    length: { n: 190, set: [range('mu', 'ans.mu', '', 0.6, 1, 0.01)] },
    tension: { n: 191, set: [range('mu', 'ans.mu', '', 0.6, 1, 0.01)] },
    mains: { n: 192, set: [range('hz', 'ans.hz', '', 47, 53, 0.1)] },
    loops: { n: 193, set: [range('mu', 'ans.mu', '', 1, 2.4, 0.01)] },
    ripple: { n: 194, set: [range('mag', 'lbl.ripple', '', 13, 20, 0.1)] },
    bounce: { n: 195, set: [{ at: 'zero', label: 'lbl.bounce', unit: '', list: [82, 83, 84, 85, 86, 94, 95, 96, 97, 98] }] },
    shallow: { n: 196, set: [range('h2', 'propShallow', 'mm', 1.5, 3.5, 0.1)] },
    gap: { n: 197, set: [range('f', 'do.ripple', 'Hz', 13, 17, 1)] },
    echo: { n: 198, set: [range('ten', 'lbl.echo', '', 600, 800, 1)] }
  } },
  stretch: { dir: 'stretch-lab', practicals: {
    wire: { n: 209, set: [range('Y', 'ans.Y', '', 100, 210, 5)] },
    end: { n: 210, set: [range('stone', 'ans.stone', '', 120, 290, 5)] },
    middle: { n: 211, set: [range('Y', 'ans.E', '', 9, 14, 0.1)] },
    span: { n: 88, set: [range('far', 'ans.far', '', 60, 88, 1)] }   // the range of physics ends at 211, so this one takes a number that was left free below 128
  } },
  forces: { dir: 'forces-lab', practicals: {
    lever: { n: 90, set: [range('X', 'ans.X', 'g', 70, 145, 1)] },
    card: { n: 91, set: [] },
    knot: { n: 92, set: [range('S', 'ans.S', 'N', 3.2, 4.4, 0.05)] },
    block: { n: 93, set: [range('mu', 'ans.mu', '', 0.25, 0.55, 0.01), range('block', 'lbl.block', 'N', 1.5, 3, 0.1)] },
    slope: { n: 94, set: [range('W', 'ans.W', 'N', 3.5, 6.5, 0.1)] },
    beam: { n: 95, set: [range('box', 'ans.box', 'g', 18, 32, 0.5), range('one', 'ans.one', 'g', 4.5, 8, 0.1)] }
  } },
  motion: { dir: 'motion-lab', practicals: {
    ramp: { n: 179, set: [range('slope', 'propSlope', '°', 1.4, 2.6, 0.02)] },
    ticker: { n: 180, set: [range('a', 'ans.a', '', 0.6, 0.9, 0.02)] },
    trolley: { n: 181, set: [range('M', 'ans.M', '', 1.1, 1.5, 0.01)] },
    shot: { n: 182, set: [range('v', 'ans.v', '', 3.2, 4.6, 0.02)] },
    double: { n: 183, set: [range('keep', 'ans.keep', '', 78, 92, 1)] },
    drop: { n: 184, set: [range('d', 'lbl.drop', '', 1.8, 3, 0.02)] },
    spring: { n: 185, set: [range('k', 'ans.k', '', 14, 28, 0.1)] },
    tube: { n: 186, set: [range('rho', 'ans.rho', '', 0.8, 1.25, 0.01)] },
    whirl: { n: 187, set: [range('bung', 'ans.bung', '', 16, 28, 0.1)] },
    rule: { n: 188, set: [range('w', 'lbl.rule', '', 0.5, 0.8, 0.01)] }
  } },
  mirrors: { dir: 'mirrors-lab', practicals: {
    plane: { n: 170, set: [range('d', 'propD', 'cm', 3.5, 7.5, 0.1)] },
    half: { n: 171, set: [range('n', 'ans.n', '', 1.45, 1.62, 0.01)] },
    depth: { n: 172, set: [range('n', 'ans.n', '', 1.48, 1.66, 0.01)] },
    convex: { n: 173, set: [range('f', 'ans.fm', '', 10, 16, 0.1)] },
    concave: { n: 174, set: [range('f', 'ans.fl', '', 16, 24, 0.1)] },
    liquid: { n: 175, set: [range('n', 'ans.n', '', 1.33, 1.48, 0.01)] },
    pool: { n: 176, set: [range('n', 'ans.n', '', 1.33, 1.48, 0.01)] },
    pair: { n: 177, set: [range('f', 'ans.fx', '', 15, 28, 0.1), { at: 'pick', label: 'propLens', unit: 'cm', list: [10, 15, 20, 30, -60] }] },
    slit: { n: 178, set: [range('nm', 'ans.nm', '', 510, 670, 1)] }
  } },
  callipers: { dir: 'callipers-lab', practicals: {
    rod: { n: 199, set: [range('D', 'ans.D', '', 2.2, 3.4, 0.01)] },
    beaker: { n: 200, set: [range('D', 'ans.Di', '', 4.5, 6.5, 0.01)] },
    wire: { n: 201, set: [range('d', 'ans.d', '', 0.4, 1.2, 0.01)] },
    lamina: { n: 202, set: [range('t', 'ans.t', '', 1.2, 2.5, 0.01)] },
    lens: { n: 203, set: [range('R', 'ans.R', '', 15, 30, 0.1)] },
    oil: { n: 204, set: [range('t', 'ans.nm', '', 1.7, 2.3, 0.1)] }
  } },
  meters: { dir: 'meters-lab', practicals: {
    length: { n: 68, set: [range('ohm', 'ans.ohm', 'Ω', 4, 8, 0.1)] },
    cell: { n: 69, set: [range('emf', 'ans.emf', 'V', 1.4, 1.6, 0.01), range('r', 'ans.r', 'Ω', 0.7, 1.6, 0.1)] },
    potent: { n: 70, set: [range('emf', 'ans.two', 'V', 1.2, 1.55, 0.01)] },
    bridge: { n: 71, set: [range('R1', 'R₁', 'Ω', 3, 5, 0.1), range('R2', 'R₂', 'Ω', 6, 9, 0.1)] },
    galv: { n: 72, set: [range('G', 'ans.G', 'Ω', 60, 110, 1), range('k', 'ans.fom', 'µA', 22, 28, 0.5)] },
    convert: { n: 73, set: [{ at: 'top', label: 'outTop', unit: 'V', list: [1.5, 3, 6, 15] }] },
    thermo: { n: 74, set: [range('R0', 'ans.R0', 'Ω', 80, 120, 1), range('cup', 'ans.cup', '°C', 22, 68, 1)] },
    light: { n: 75, set: [range('n', 'ans.n', '', 1.2, 1.7, 0.05)] },
    parts: { n: 76, set: [{ at: 'ohm', label: 'ans.value', unit: 'Ω', list: [220, 330, 470, 680, 1000, 1500, 2200, 3300, 4700, 6800] }] }
  } },
  magnets: { dir: 'magnets-lab', practicals: {
    map: { n: 114, set: [range('high', 'ans.high', '', 3.5, 5.5, 0.1), { at: 'north', label: 'ans.north', list: ['A', 'B'] }] },
    wire: { n: 115, set: [range('earth', 'ans.earth', '', 25, 42, 1)] },
    pull: { n: 116, set: [range('W', 'lbl.pull', '', 3, 6, 0.1)] },
    force: { n: 117, set: [range('B', 'ans.B', '', 60, 140, 1)] },
    push: { n: 118, set: [range('N', 'ans.N', '', 250, 600, 10)] },
    choke: { n: 119, set: [range('R', 'ans.R', '', 9, 14, 0.1), range('mH', 'ans.mH', '', 50, 80, 1)] },
    charge: { n: 120, set: ['P', 'Q', 'R', 'S'].map(at => ({ at, label: 'colBall', unit: at, list: ['pos', 'neg', 'none'], text: 'ch.' })) }
  } },
  transfer: { dir: 'transfer-lab', practicals: {
    elec: { n: 77, set: [range('c', 'ans.c', '', 1.9, 3.9, 0.05), range('I', 'propAmps', 'A', 2, 3, 0.05)] },
    joule: { n: 78, set: [range('R', 'ans.R', '', 2, 5.5, 0.1)] },
    ice: { n: 79, set: [] }, steam: { n: 96, set: [] },
    dew: { n: 97, set: [range('dew', 'ans.dew', '', 10, 20, 0.5)] },
    rods: { n: 98, set: [{ at: 'kX', label: 'ans.k', unit: '', list: steps(130, 330, 5).filter(k => k <= 200 || k >= 260) }] },
    face: { n: 99, set: [range('part', 'ans.part', '', 25, 60, 1)] }
  } },
  metals: { dir: 'metals-lab', practicals: {
    order: Object.assign({ n: 80 }, bottles('ABCD', 'ansMetal', ['Mg', 'Al', 'Zn', 'Fe', 'Cu', 'Ag'], 'm.')),
    acid: Object.assign({ n: 81 }, bottles('PQR', 'ansSolid', ['Mg', 'Zn', 'Fe', 'MgO', 'ZnO', 'CuO', 'MgCO3', 'CuCO3', 'Na2CO3'], 'x.')),
    ph: Object.assign({ n: 82 }, bottles('ABCD', 'ansSample', ['hcl', 'lemon', 'vinegar', 'rain', 'water', 'soda', 'soap', 'limewater', 'naoh'], 'sm.')),
    rust: { n: 83, set: [] }, types: { n: 84, set: [] },
    halogen: Object.assign({ n: 85 }, bottles('PQR', 'ansBottle', ['Cl', 'Br', 'I'], 'k.')),
    bases: Object.assign({ n: 86 }, { differ: true, set: [...'PQR'].map(u => ({ at: u, label: 'ansBottle', unit: u, list: ['hcl', 'naoh', 'nacl'], say: (w, v) => w[{ hcl: 'acid.hcl', naoh: 'sm.naoh', nacl: 'b.nacl' }[v]] })) }),
    heating: Object.assign({ n: 87 }, bottles('ABCD', 'f.stuff', ['wax', 'iodine', 'znO', 'vitriol', 'manganate', 'malachite'], 'u.'))
  } },
  weigh: { dir: 'weigh-lab', practicals: {
    mass: { n: 107, set: [range('salt', 'Na₂CO₃', 'g', 0.5, 1, 0.05)] },
    air: { n: 108, set: [range('air', 'read.vol', '', 60, 80, 1)] },
    crystal: { n: 109, set: [{ at: 'salt', label: 'f.salt', list: ['vitriol', 'epsom', 'barium'], text: 'salt.' }, range('mass', 'f.salt', 'g', 2.5, 4.5, 0.05)] },
    oxide: { n: 110, set: [range('mass', 'metal.Mg', 'g', 0.72, 1.32, 0.02)] },
    swap: { n: 111, set: [{ at: 'metal', label: 'f.metal', list: ['Zn', 'Fe'], text: 'metal.' }, { at: 'c', label: 'CuSO₄', unit: 'mol/L', list: [0.4, 0.5] }] },
    fuel: { n: 112, set: [{ at: 'fuel', label: 'f.fuel', list: ['methanol', 'ethanol', 'propanol', 'butanol'], text: 'fuel.' }, { at: 'water', label: 'liquid.water', unit: 'g', list: [100, 150, 200] }] }
  } },
  organic: { dir: 'organic-lab', practicals: {
    acid: Object.assign({ n: 100 }, bottles('ABCD', 'ansSample', ['ethanoicAcid', 'hcl', 'ethanol', 'water', 'naoh', 'oil'], 'x.')),
    family: Object.assign({ n: 101 }, bottles('ABCD', 'ansSample', ['hexane', 'hexene', 'ethanol', 'ethanoicAcid'], 'x.')),
    groups: Object.assign({ n: 102 }, bottles('PQR', 'ansSample', ['cyclohexene', 'ethanol', 'phenol', 'ethanal', 'benzaldehyde', 'propanone', 'ethanoicAcid', 'benzoicAcid', 'aniline'], 'x.')),
    nitro: Object.assign({ n: 367 }, bottles('PQR', 'ansSample', ['nitrobenzene', 'nitroester', 'aniline', 'toluidine', 'benzaldehyde', 'naphthalene'], 'x.')),
    elements: Object.assign({ n: 103 }, bottles('PQ', 'ansSample', ['acetanilide', 'thiourea', 'tosylic', 'chlorobenzoic', 'chloroacetanilide', 'bromoacetanilide', 'iodoform', 'naphthalene'], 'x.')),
    food: Object.assign({ n: 104 }, bottles('ABCD', 'ansSample', ['glucose', 'sucrose', 'starch', 'eggWhite', 'glycine'], 'x.')),
    soap: { n: 105, set: [{ at: 'need', label: 'f.min', unit: 'min', list: [10, 20, 30] }] },
    dye: { n: 106, set: [range('m', 'x.aniline', 'g', 1.6, 2.4, 0.1), range('y', 'ans.yield', '%', 70, 88, 1)] }
  } },
  osmosis: { dir: 'osmosis-lab', practicals: {
    size: { n: 212, set: [{ at: 'acid', label: 'f.acid', unit: 'mol/L', list: [0.05, 0.1, 0.2] }, range('temp', 'f.temp', '°C', 15, 30, 5)] },
    speed: { n: 213, set: [] },
    bag: { n: 214, differ: true, set: [...'PQR'].map(u => ({ at: u, label: 'f.bag', unit: u, list: [0, 0.5, 1], say: (w, v) => w[{ 0: 'a.s0', 0.5: 'a.s05', 1: 'a.s1' }[v]] })) },
    pores: Object.assign({ n: 215 }, bottles('PQR', 'f.bag', ['starch', 'glucose', 'both', 'none'], 'fill.')),
    strip: { n: 216, set: [range('iso', 'ask.strip.zero', 'mol/L', 0.24, 0.42, 0.02)] },
    cup: Object.assign({ n: 217 }, bottles('PQR', 'f.cup', ['sugar', 'water', 'boiled'], 'type.')),
    stem: Object.assign({ n: 218 }, bottles('ABC', 'f.twig', ['whole', 'ring', 'wood'], 'twig.'))
  } },
  environ: { dir: 'environ-lab', practicals: {
    air: { n: 254, set: [{ at: 'field', label: 'open', list: ['P', 'Q'], say: (w, v) => v }] },
    soil: Object.assign({ n: 255 }, bottles('PQR', 'f.sample', ['sand', 'loam', 'clay'], 'type.'))
  } },
  mixtures: { dir: 'mixtures-lab', practicals: {
    tell: Object.assign({ n: 128 }, bottles('ABCD', 'ansSample', ['salt', 'sugar', 'alum', 'starch', 'milk', 'eggWhite', 'soil', 'chalk', 'sand'], 'x.')),
    split: { n: 129, set: [] },
    dyes: { n: 130, set: [{ at: 'mix', label: 'p.dyes', list: pairsOf('dyes'), say: (w, v) => v.split('+').map(k => w['s.' + k]).join(' + ') }] },
    ions: { n: 131, set: [{ at: 'mix', label: 'p.ions', list: pairsOf('ions'), say: (w, v) => v.split('+').map(k => ({ Ni: 'Ni²⁺', Co: 'Co²⁺', Cu: 'Cu²⁺', Fe: 'Fe³⁺' }[k])).join(' + ') }] },
    sol: Object.assign({ n: 132 }, bottles('PQ', 'ansSample', ['ironSol', 'aluminiumSol', 'starchSol', 'gumSol', 'gelatinSol'], 's.')),
    dialysis: { n: 133, set: [{ at: 'need', label: 'ask.time', list: [4, 5, 6, 7], say: (w, v) => v * 30 + ' min' }] },
    emulsion: Object.assign({ n: 134 }, bottles('ABC', 'ansSample', ['soap', 'detergent', 'eggYolk', 'sugar', 'saltAdd'], 'agent.')),
    water: { n: 135, set: [{ at: 'best', label: 'ask.dose', unit: 'mg/L', list: [20, 30, 40, 50] }] }
  } },
  columns: { dir: 'columns-lab', practicals: {
    tablet: { n: 343, set: [{ at: 'mix', label: 'run.X', list: ['caffeine+paracetamol', 'caffeine+aspirin', 'caffeine+ibuprofen', 'paracetamol+aspirin', 'paracetamol+ibuprofen'], say: (w, v) => v.split('+').map(k => w['s.' + k]).join(' + ') }] },
    solvent: { n: 344, set: [{ at: 'best', label: 'ask.best', unit: '%', list: [10, 20, 40] }] },
    order: { n: 345, set: [{ at: 'mix', label: 'run.X', list: ['naph+ketone+aniline', 'naph+ketone+alcohol', 'naph+ester+aniline', 'naph+ester+alcohol', 'ketone+amide+aniline', 'naph+amide+aniline'], say: (w, v) => v.split('+').map(k => w['s.' + k]).join(' + ') }] },
    tubes: { n: 346, set: [range('load', 'q.tubes.0', 'mg', 110, 130, 1)] },
    watch: { n: 347, set: [{ at: 'done', label: 'ask.time', unit: 'min', list: [15, 20, 25, 30] }] }
  } },
  respire: { dir: 'respire-lab', practicals: {
    starch: { n: 219, set: [] },
    warm: { n: 220, set: [range('best', 'ask.warm.best', '°C', 24, 36, 2)] },
    shade: { n: 221, set: [{ at: 'same', label: 'ask.shade.still', unit: 'cm', list: [30, 40, 50] }] },
    seeds: Object.assign({ n: 222 }, bottles('PQR', 'f.flask', ['live', 'bare', 'dead'], 'type.')),
    heat: Object.assign({ n: 223 }, bottles('PQR', 'f.flask', ['alive', 'boiled', 'mould'], 'type.')),
    yeast: { n: 224, set: [range('best', 'ask.yeast.best', '°C', 35, 42, 1)] }
  } },
  traits: { dir: 'traits-lab', practicals: {
    peas: { n: 249, set: [{ at: 'P', label: 'ask.peas.P', list: ['YY', 'Yy'], say: (w, v) => v }, { at: 'Q', label: 'ask.peas.Q', list: ['YY', 'Yy'], say: (w, v) => v }] },
    two: { n: 250, set: [{ at: 'first', label: 'f.from', list: ['same', 'other'], text: 'first.' }] },
    family: { n: 251, set: [{ at: 'way', label: 'ask.family.way', list: ['dominant', 'recessive', 'xlinked'], text: 'a.' }] },
    heights: { n: 252, set: [] },
    kinds: { n: 253, set: [] }
  } },
  slides: { dir: 'slides-lab', practicals: {
    tissue: Object.assign({ n: 241 }, bottles('PQR', 'f.slide', ['par', 'col', 'scl'], 'type.')),
    muscle: Object.assign({ n: 242 }, bottles('PQR', 'f.slide', ['str', 'smo', 'car'], 'type.')),
    section: Object.assign({ n: 243 }, bottles('PQRS', 'f.slide', ['droot', 'mroot', 'dstem', 'mstem'], 'type.')),
    leaf: { n: 244, set: [{ at: 'P', label: 'f.slide', unit: 'P', list: ['dleaf', 'mleaf'], text: 'type.' }, { at: 'up', label: 'ask.leaf.up', list: ['A', 'B'], say: (w, v) => v }] },
    multiply: Object.assign({ n: 245 }, bottles('PQRS', 'f.slide', ['hydra', 'paramecium', 'spirogyra', 'mould'], 'type.')),
    meiosis: { n: 246, set: [{ at: 'n', label: 'ask.meiosis.pairs', list: [6, 7, 8] }] },
    newlife: Object.assign({ n: 247 }, bottles('PQRS', 'f.slide', ['testis', 'ovary', 'blast', 'stigma'], 'type.')),
    germs: Object.assign({ n: 248 }, bottles('PQRS', 'f.slide', ['entamoeba', 'malaria', 'ascaris', 'ringworm'], 'type.'))
  } },
  body: { dir: 'body-lab', practicals: {
    pulse: { n: 232, set: [{ at: 'rest', label: 'when.rest', list: [16, 17, 18, 19, 20], say: (w, v) => 4 * v + ' /min' }, range('back', 'ask.pulse.back', 'min', 4, 6, 1)] },
    air: { n: 233, set: [{ at: 'out', label: 'ask.air.out', list: ['P', 'Q'], say: (w, v) => v }, { at: 'm', label: 'ask.air.milky', list: [6, 8, 10] }] },
    breath: { n: 234, set: [] },
    jar: Object.assign({ n: 235 }, bottles('PQR', 'f.jar', ['tight', 'hole', 'blocked'], 'type.')),
    urine: { n: 236, set: [] },
    ruler: { n: 237, set: [] },
    eye: { n: 238, set: [range('f', 'ask.eye.times', '', 4.3, 4.9, 0.1)] },
    skin: { n: 239, set: [] },
    knee: Object.assign({ n: 240 }, bottles('PQRS', 'f.spot', ['thigh', 'cap', 'below', 'shin'], 'spot.'))
  } },
  growth: { dir: 'growth-lab', practicals: {
    tip: { n: 225, set: [range('a', 'read.angle', '', 30, 54, 1)] },
    down: Object.assign({ n: 226 }, bottles('PQR', 'f.dish', ['still', 'turn', 'cut'], 'type.')),
    zones: { n: 227, set: [{ at: 'peak', label: 'ask.zones.peak', list: [3, 4, 5] }, range('total', 'ask.zones.total', 'mm', 12, 22, 1)] },
    crawl: { n: 228, set: [] },
    touch: { n: 229, set: [range('v', 'ask.touch.speed', 'mm/s', 20, 30, 1)] },
    side: { n: 230, set: [range('r', 'ask.side.rate', 'mm/d', 3.5, 5.5, 0.5)] },
    warm: { n: 231, set: [range('f', 'ask.warm.times', '', 1.6, 2.4, 0.1)] }
  } },
  crystals: { dir: 'crystals-lab', practicals: {
    way: { n: 136, set: [] },
    excess: { n: 137, set: [{ at: 'c', label: 'H₂SO₄', unit: 'mol/L', list: [0.4, 0.55, 0.7, 0.8] }, range('y', 'ans.yield', '%', 60, 88, 1)] },
    neutral: { n: 138, set: [range('V', 'ans.volume', 'mL', 18, 28, 0.1)] },
    precip: { n: 139, set: [{ at: 'need', label: 'f.n', list: [3, 4, 5, 6], say: (w, v) => v + ' ×' }] },
    clean: { n: 140, set: [{ at: 'what', label: 'f.sample', list: require('../crystals-lab/src/kernel.js').PURES, say: (w, v) => { const [k, pure] = v.split('-'); return `${w['s.' + (k === 'vitriol' ? 'copperSulfate' : k)]}, ${pure} %`; } }] },
    melt: { n: 141, set: [{ at: 'X', label: 'ask.melt.who', list: ['naphthalene', 'acetanilide', 'benzoic', 'cinnamic', 'urea', 'salicylic'], text: 's.' }] },
    double: { n: 142, set: [{ at: 'salt', label: 'f.salt', list: ['mohr', 'alum'], text: 's.' }, range('y', 'ans.yield', '%', 60, 88, 1)] },
    oxalate: { n: 143, set: [range('m', 'FeCl₃', 'g', 3, 4.5, 0.1), range('y', 'ans.yield', '%', 60, 88, 1)] }
  } },
  synthesis: { dir: 'synthesis-lab', practicals: {
    dba: { n: 360, set: [range('m', 'CH₃COCH₃', 'g', 1, 2, 0.1), range('y', 'ans.yield', '%', 60, 85, 1)] },
    pair: { n: 361, set: [{ at: 'X', label: 'ask.pair.X', list: ['benzal', 'cinnamal', 'tolual'], text: 's.' }, { at: 'Y', label: 'ask.pair.Y', list: ['propanone', 'pentanone', 'hexanone'], text: 's.' }] },
    amide: { n: 362, set: [{ at: 'size', label: 'C₆H₅NH₂', unit: 'g', list: [0, 1, 2, 3], say: (w, v) => ['4.0', '5.0', '6.0', '7.0'][v] }, range('y', 'ans.yield', '%', 55, 80, 1)] },
    iodoform: { n: 363, set: [{ at: 'alcohol', label: 's.propan2', list: ['P', 'Q'], say: (w, v) => w.ansBottle.replace('{u}', v) }, { at: 'ketone', label: 's.pentan2', list: ['R', 'S'], say: (w, v) => w.ansBottle.replace('{u}', v) }, range('y', 'ans.yield', '%', 50, 80, 1)] },
    nitro: { n: 364, set: [{ at: 'para', label: 'p.nitro', list: ['A', 'B'], say: (w, v) => w.ansPowder.replace('{u}', v) }, range('m', 'C₆H₅NHCOCH₃', 'g', 3, 5, 0.1), range('y', 'ans.yield', '%', 50, 75, 1)] },
    yellow: { n: 365, set: [range('m', 'C₆H₅NH₂', 'g', 2, 4, 0.1), range('y', 'ans.yield', '%', 40, 65, 1)] }
  } },
  problems: { dir: 'problems-lab', practicals: {
    water: { n: 144, set: [{ at: 'x', label: 'ans.x', list: [1, 7, 10], say: (w, v) => 'Na₂CO₃·' + v + 'H₂O' }] },
    basic: { n: 145, set: [{ at: 'acid', label: 'lblWhich', list: ['ethanoic', 'lactic', 'malonic', 'succinic', 'malic', 'tartaric', 'citric'], text: 'acid.' }] },
    chalk: { n: 146, set: [range('pc', 'ans.pc', '%', 65, 88, 0.5)] },
    lime: { n: 147, set: [range('T', 'f.temp', '°C', 10, 40, 1)] },
    pair: { n: 148, set: [range('a', 'Na₂CO₃', 'mol/L', 0.02, 0.04, 0.001), range('b', 'NaHCO₃', 'mol/L', 0.02, 0.04, 0.001)] },
    iodine: { n: 149, set: [range('c', 'I₂', 'mol/L', 0.04, 0.06, 0.0005)] },
    iron: { n: 150, set: [range('pc', 'ans.left', '%', 75, 96, 0.5)] }
  } },
  catalyst: { dir: 'catalyst-lab', practicals: {
    iodide: { n: 151, set: [range('c', 'ask.iodide.c', 'mol/L', 0.03, 0.09, 0.002)] },
    iodate: { n: 152, set: [range('want', 'read.time', '', 32, 50, 1)] },
    powder: Object.assign({ n: 153 }, bottles('PQR', 'f.p', ['good', 'poor', 'inert'], 'type.')),
    loss: { n: 154, set: [range('lost', 'ask.loss.lost', 'g', 0.6, 1.2, 0.01)] },
    tissue: { n: 155, set: [{ at: 'boiled', label: 'ask.tissue.boiled', list: ['liver', 'muscle', 'potato', 'leaf'], text: 'tissue.' }] },
    discs: { n: 156, set: [{ at: 'x', label: 'ask.discs.x', list: [3, 5, 7, 9, 11], say: (w, v) => w.count.replace('{n}', v) }] },
    wash: { n: 157, set: [{ at: 'bio', label: 'f.box', list: ['A', 'B'], say: (w, v) => w.box.replace('{u}', v) }, range('best', 'ask.wash.best', '°C', 40, 60, 10)] }
  } },
  equilibrium: { dir: 'equilibrium-lab', practicals: {
    iron: Object.assign({ n: 158 }, bottles('ABCD', 'f.add', ['iron', 'thio', 'alkali', 'water'], 'type.')),
    cobalt: { n: 159, set: [{ at: 'acid', label: 'ask.cobalt.acid', list: ['A', 'B'], say: (w, v) => w.bottle.replace('{u}', v) }, range('x', 'ask.cobalt.x', '°C', 14, 44, 1)] },
    common: Object.assign({ n: 160 }, bottles('PQR', 'f.solid', ['ethanoate', 'ammonium', 'salt'], 'type.')),
    ester: { n: 161, set: [range('k', 'ask.ester.k', '', 2.4, 5, 0.1)] },
    reverse: { n: 162, set: [] }
  } },
  electronics: { dir: 'electronics-lab', practicals: {   // the first numbers above 255: physics takes 256 to 340
    zener: { n: 256, set: [range('vz', 'ans.vz', 'V', 5.6, 7.5, 0.1)] },
    input: { n: 257, set: [{ at: 'pin', label: 'lbl.input', list: [1, 2, 3] }] },
    output: { n: 258, set: [range('beta', 'ans.beta', '', 100, 190, 5), range('va', 'V (Early)', 'V', 40, 80, 5)] },
    gain: { n: 259, set: [range('beta', 'ans.beta', '', 80, 220, 2)] },
    rect: { n: 260, set: [range('f', 'ans.f', 'Hz', 64, 95, 1), range('top', 'Vₚ', 'V', 6, 7.8, 0.2)] },
    gates: Object.assign({ n: 261 }, chipsOf(['and', 'or', 'nand', 'nor', 'xor'])),
    morgan: Object.assign({ n: 262 }, chipsOf(['nn', 'no', 'na', 'nr'])),
    charge: { n: 263, set: [range('C', 'ans.C', 'µF', 180, 400, 10), { at: 'R', label: 'lbl.charge', unit: 'kΩ', list: [68, 82, 100] }] },
    accap: { n: 264, set: [range('f', 'ans.freq', 'Hz', 64, 95, 1), { at: 'X', label: 'ans.X', unit: 'µF', list: steps(1.6, 8.8, 0.1).filter(x => [2.2, 3.3, 4.7, 6.8].every(c => Math.abs(c / x - 1) > 0.08)) }] }
  } },
  hardwater: { dir: 'hardwater-lab', practicals: {
    clean: Object.assign({ n: 163 }, bottles('PQR', 'f.water', ['least', 'medium', 'most'], 'a.')),
    ions: { n: 164, set: ['X', 'Y'].map(u => ({ at: u, label: 'f.salt', unit: u, list: ['hard', 'soft'], text: 'a.' })) },
    measure: { n: 165, set: [{ at: 'x', label: 'ask.measure.x', unit: 'mg/L', list: require('../hardwater-lab/src/practicals.js').XS }] },
    soften: Object.assign({ n: 166 }, bottles('ABC', 'f.water', ['temp', 'perm', 'both'], 'type.'))
  } },
  electrodes: { dir: 'electrodes-lab', practicals: {
    melt: Object.assign({ n: 167 }, bottles('PQR', 'f.stuff', ['leadBromide', 'zincChloride', 'leadIodide', 'tin', 'wax'], 'stuff.')),
    gases: { n: 168, set: [{ at: 'XY', label: 'f.liquid', unit: 'X + Y', list: require('../electrodes-lab/src/practicals.js').TWO, say: (w, v) => v.split('-').map(k => w['liquid.' + k]).join(' + ') }, { at: 'Z', label: 'f.liquid', unit: 'Z', list: ['copperSulfate', 'copperChloride'], text: 'liquid.' }] },
    copper: { n: 169, set: [range('amps', 'f.amps', 'A', 1.2, 1.8, 0.05), range('pure', 'ask.copper.pure', '%', 80, 95, 1)] }
  } },
  gases: { dir: 'gases-lab', practicals: {
    jar: Object.assign({ n: 125 }, bottles('PQR', 'f.gas', require('../gases-lab/src/kernel.js').SHELF, 'gas.')),
    dry: Object.assign({ n: 126 }, bottles('ABC', 'f.dryer', ['lime', 'chloride', 'beads'], 'dryer.')),
    oxygen: { n: 127, set: [range('c', 'ask.oxygen.conc', 'mol/L', 0.3, 0.8, 0.02)] }
  } },
  plan: { dir: 'plan-lab', practicals: {
    cool: { n: 340, set: [range('room', 'set.room', '°C', 18, 30, 1)] },
    lamp: { n: 339, set: [range('amps', 'set.amps', 'A', 0.3, 0.6, 0.01)] },
    solub: { n: 341, set: [{ at: 'salt', label: 'set.salt', list: ['chloride', 'ammonium', 'nitrate'], text: 'salt.' }, { at: 't', label: 'set.t', unit: '°C', list: [40, 50, 60] }] },
    make: { n: 342, set: [range('y', 'ask.make.yield', '%', 60, 88, 1)] },
    wind: { n: 426, set: [range('base', 'set.base', 'mm', 40, 56, 1)] },
    dough: { n: 427, set: [range('rise', 'set.rise', '%', 90, 130, 2)] }
  } },
  // Where the five animals must come from five groups, or a wing and a flipper must be there, the code alone decides.
  animals: { dir: 'animals-lab', practicals: {
    groups: { n: 428, set: [] },
    classes: { n: 429, set: [] },
    bones: { n: 430, set: [range('femur', 'type.femur', 'cm', 40, 49, 0.5)] },
    spine: Object.assign({ n: 431 }, bottles('PQRST', 'f.u', ['atlas', 'axis', 'neck', 'chest', 'loin', 'sacrum'], 'type.')),
    joints: Object.assign({ n: 432 }, bottles('PQRST', 'f.u', ['ball', 'hinge', 'pivot', 'saddle', 'glide', 'fixed'], 'type.')),
    limbs: { n: 433, set: [] },
    teeth: Object.assign({ n: 434 }, bottles('PQR', 'f.u', ['human', 'dog', 'cat', 'sheep', 'rabbit', 'rat'], 'type.')),
    heart: { n: 435, set: [range('left', 'type.lv', 'mm', 11, 14, 0.5), range('right', 'type.rv', 'mm', 3, 4.5, 0.5)] },
    organs: { n: 436, set: [] }
  } },
  // Two of these specimens can have the same name, or a cyme must be there: then the code alone decides.
  flowers: { dir: 'flowers-lab', practicals: {
    parts: { n: 441, set: [] },
    family: Object.assign({ n: 442 }, bottles('PQRS', 'f.u', ['solan', 'faba', 'lili', 'brassi', 'malva'], 'type.')),
    inflo: { n: 443, set: [] },
    agent: Object.assign({ n: 444 }, bottles('PQRS', 'f.u', ['maize', 'sage', 'coral', 'baobab', 'tobacco'], 'type.')),
    cross: { n: 445, set: [] },
    fruit: { n: 446, set: [] },
    spread: { n: 447, set: [range('fall', 'type.parachute', 's', 4.6, 5.8, 0.1), range('spin', 'type.winged', 's', 1.7, 2.1, 0.1)] },
    seed: { n: 448, set: [] },
    sprout: { n: 449, set: [] },
    kinds: { n: 450, set: [] },
    partner: { n: 451, set: [] }
  } },
  // Two of these specimens can have the same name, or one must be there: then the code alone decides which they are.
  dna: { dir: 'dna-lab', practicals: {
    thread: Object.assign({ n: 454 }, bottles('PQRS', 'f.u', ['clean', 'nogrind', 'nosoap', 'noprotease', 'noalcohol'], 'type.')),
    bases: { n: 455, set: [range('a', 'look.a', '%', 27, 33, 1)] },
    gene: { n: 456, set: [] },
    match: { n: 457, set: [] },
    link: { n: 458, set: [range('r1', 'type.near', '%', 5, 8, 0.5), range('r2', 'type.middle', '%', 16, 20, 0.5)] },
    finger: { n: 459, set: [] },
    who: { n: 460, set: [range('len', 'look.image', 'mm', 16, 30, 1)] },
    gram: { n: 461, set: [] },
    plate: { n: 462, set: [range('m', 'look.quarter', '', 10, 18, 1)] },
    disc: { n: 463, set: [] },
    keep: { n: 464, set: [] }
  } },
  // Seven plants in five places are more than a code can hold, so there the code alone decides.
  leaves: { dir: 'leaves-lab', practicals: {
    place: { n: 465, set: [] },
    cut: Object.assign({ n: 466 }, bottles('PQRST', 'f.u', ['oleander', 'marram', 'aloe', 'lily', 'hydrilla', 'bean'], 'type.')),
    pores: { n: 467, set: [range('up', 'type.lily', '', 12, 18, 1), range('low', 'type.bean', '', 13, 16, 1), range('pit', 'type.oleander', '', 6, 8, 1)] },
    air: { n: 468, set: [range('v1', 'type.hyacinth', '%', 56, 64, 1), range('v2', 'type.lily', '%', 46, 50, 1), range('v3', 'type.bean', '%', 3, 7, 1), range('v4', 'type.cactus', '%', 9, 13, 1)] },
    loss: { n: 469, set: [range('r1', 'type.lily', 'mg/cm²/h', 2.6, 3.2, 0.05), range('r2', 'type.bean', 'mg/cm²/h', 1.1, 1.4, 0.05), range('r3', 'type.oleander', 'mg/cm²/h', 0.12, 0.2, 0.01)] }
  } }
};
// What one lab needs to open a code: the same list without the words for the teacher
const forLab = id => Object.fromEntries(Object.entries(LABS[id].practicals).map(([p, { n, set }]) => [p, { n, set: set.map(({ at, from, to, step, list }) => (list ? { at, list } : { at, from, to, step })) }]));
module.exports = { LABS, forLab };
