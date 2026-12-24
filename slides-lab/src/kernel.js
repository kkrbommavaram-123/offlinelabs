/* What can be seen on each prepared slide, and where to look for it. No page code and no text.
   A bench is plain data: { type, look }: the slide, and what the student looks at.
   The optics come from microscope-lab (window.ScopeKernel), the places of the cells from slides.js. */
(function (root) {
  const S = root.ScopeSlides && root.ScopeSlides.GROUPS ? root.ScopeSlides : require('./slides.js'), { GROUPS } = S;   // in Node the slides of microscope-lab may be there already
  const groupOf = type => Object.keys(GROUPS).find(g => GROUPS[g].includes(type));

  // What a careful student sees: one key of strings.json (say.<key>) for each slide and each look
  const TRUTH = {
    tissue: { walls: { par: 'thin', col: 'corners', scl: 'thick' }, inside: { par: 'alive', col: 'alive', scl: 'hole' }, colour: { par: 'green', col: 'green', scl: 'red' } },
    muscle: { shape: { str: 'long', smo: 'pointed', car: 'branched' }, bands: { str: 'bands', smo: 'nobands', car: 'bands' }, nuclei: { str: 'edge', smo: 'middle', car: 'middle' } },
    section: { whole: { droot: 'star', mroot: 'turns', dstem: 'ring', mstem: 'strewn' }, skin: { droot: 'roothairs', mroot: 'roothairs', dstem: 'stemhairs', mstem: 'smooth' }, centre: { droot: 'pipes', mroot: 'soft', dstem: 'soft', mstem: 'mixed' } },
    leaf: { layers: { dleaf: 'twokinds', mleaf: 'onekind' }, pores: { dleaf: 'low', mleaf: 'equal' }, vein: { dleaf: 'up', mleaf: 'up' } },   // low, up: turned into side A or B by reading()
    multiply: { close: { hydra: 'bump', paramecium: 'waist', spirogyra: 'bridge', mould: 'cases' }, many: { hydra: 'oneparent', paramecium: 'oneparent', spirogyra: 'twoparents', mould: 'oneparent' } },
    meiosis: { cell: null },   // the stage of the marked cell
    newlife: { whole: { testis: 'tubes', ovary: 'rounds', blast: 'ball', stigma: 'grains' }, close: { testis: 'tails', ovary: 'onebig', blast: 'clump', stigma: 'growing' } },
    germs: { what: { entamoeba: 'eater', malaria: 'rings', ascaris: 'egg', ringworm: 'threads' }, around: { entamoeba: 'waste', malaria: 'blood', ascaris: 'waste', ringworm: 'scales' } }
  };
  const STAGES = ['paired', 'lined', 'apart', 'two', 'four'], LETTERS = 'PQRST';
  const looks = g => Object.keys(TRUTH[g]);
  // Everything that can be answered for one look, always in the same order
  const says = b => { const g = groupOf(b.type); return g === 'meiosis' ? STAGES : b.look === 'pores' ? ['moreA', 'moreB', 'equal'] : b.look === 'vein' ? ['sideA', 'sideB'] : [...new Set(Object.values(TRUTH[g][b.look]))]; };
  // up: the side of a leaf that lies on the upper face, A or B.  A is at the top of the picture.
  function reading(b) {
    const g = groupOf(b.type); if (g === 'meiosis') return STAGES[b.order[LETTERS.indexOf(b.cell)]];
    const v = TRUTH[g][b.look][b.type]; return v === 'up' ? 'side' + b.up : v === 'low' ? 'more' + (b.up === 'A' ? 'B' : 'A') : v;
  }
  const near = (read, truth) => read === truth;

  /* Where the microscope goes for each look: [place, field]. place: a part, a spot or [x, y] on the slide; field: µm across the picture. */
  const VIEW = {
    par: { walls: ['thinwall', 300], inside: ['nucleus', 240], colour: ['thinwall', 460] }, col: { walls: ['corner', 200], inside: ['nucleus', 160], colour: ['corner', 460] }, scl: { walls: ['thickwall', 140], inside: ['lumen', 110], colour: ['thickwall', 460] },
    str: { shape: [[0, 0], 1300], bands: ['band', 150], nuclei: ['edgenucleus', 340] }, smo: { shape: ['spindle', 320], bands: ['spindle', 150], nuclei: ['onenucleus', 260] }, car: { shape: ['branch', 300], bands: ['band', 110], nuclei: ['onenucleus', 220] },
    droot: { whole: [[0, 0], 1300], skin: ['epidermis', 900], centre: [[0, 0], 270] }, mroot: { whole: [[0, 0], 1700], skin: ['epidermis', 900], centre: [[0, 0], 540] }, dstem: { whole: [[0, 0], 3700], skin: ['cuticle', 900], centre: [[0, 0], 1500] }, mstem: { whole: [[0, 0], 4400], skin: ['cuticle', 900], centre: [[0, 0], 1500] },
    dleaf: { layers: [[230, 0], 460], pores: [[-420, 0], 820], vein: [[0, 0], 270] }, mleaf: { layers: [[74, 0], 300], pores: [[0, 0], 640], vein: [[0, 0], 160] },
    hydra: { close: ['bud', 1500], many: [[-60, 330], 4500] }, paramecium: { close: ['waist', 330], many: ['waist', 520] }, spirogyra: { close: ['bridge', 330], many: ['bridge', 560] }, mould: { close: ['sporecase', 700], many: [[0, 60], 3300] },
    meiosis: { cell: [[0, 0], 96] },
    testis: { whole: [[0, 0], 3700], close: ['sperm', 230] }, ovary: { whole: [[0, 0], 3500], close: ['eggcell', 700] }, blast: { whole: [[0, 0], 230], close: ['innermass', 120] }, stigma: { whole: [[0, -330], 1500], close: ['sprout', 420] },
    entamoeba: { what: ['amoebabody', 46], around: [[0, 0], 220] }, malaria: { what: ['malariaring', 34], around: ['whitecell', 150] }, ascaris: { what: ['eggyolk', 110], around: [[0, 0], 460] }, ringworm: { what: ['fungusthread', 190], around: ['skinscale', 220] }
  };
  // The whole slide first, as every microscope work starts
  const START = { par: 1500, col: 1000, scl: 800, str: 1800, smo: 1500, car: 900, droot: 1800, mroot: 2100, dstem: 4300, mstem: 4500, dleaf: 1500, mleaf: 900, hydra: 4500, paramecium: 1500, spirogyra: 1500, mould: 3600, meiosis: 480, testis: 3700, ovary: 3500, blast: 260, stigma: 2400, entamoeba: 460, malaria: 180, ascaris: 1000, ringworm: 800 };

  // Explore Mode: the width of the picture (µm) when a part is looked for. The number after the type is for all other parts of that slide.
  const FIND = {
    par: [240], col: [180], scl: [130], str: [260, { band: 150 }], smo: [280], car: [240, { band: 130 }],
    droot: [420, { roothair: 1000, cortex: 760 }], mroot: [420, { roothair: 1100, cortex: 900, xylem: 640, pith: 640 }], dstem: [560, { collenchyma: 360, cambium: 420, pith: 1300, cortex: 700 }], mstem: [620, { ground: 1200, sclerenchyma: 520 }],
    dleaf: [360, { stoma: 160, cuticle: 220 }], mleaf: [240, { stoma: 130, cuticle: 160 }],
    hydra: [1700], paramecium: [330, { bignucleus: 200, contractile: 180, cilia: 170 }], spirogyra: [330], mould: [700, { hypha: 1200, rhizoid: 1500, stalk: 1500, spore: 260 }],
    meiosis: [84], testis: [420, { sperm: 230, leydig: 260 }], ovary: [700, { folliclecells: 420, youngfollicle: 420, antrum: 1100, yellowbody: 1200 }], blast: [170], stigma: [620, { style: 1200, grain: 260, papilla: 300, tube: 420 }],
    entamoeba: [50, { cyst: 60 }], malaria: [40, { whitecell: 60 }], ascaris: [120], ringworm: [200, { skinscale: 260 }]
  };
  const field = (type, part) => (FIND[type][1] || {})[part] || FIND[type][0];

  // The lens for a field: the strongest one that still shows it. The rest is done by a magnifier in front of the eyepiece.
  const LENS = [4500, 1800, 450, 180], WIDEST = 4500, CLOSEST = 24;
  const lens = f => { let i = 0; while (i < 3 && LENS[i + 1] >= f * 0.999) i++; return i; };

  const api = { S, GROUPS, groupOf, TRUTH, STAGES, LETTERS, looks, says, reading, near, VIEW, START, FIND, field, LENS, WIDEST, CLOSEST, lens };
  root.SlidesKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
