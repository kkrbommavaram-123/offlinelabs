/* Animals, bones and teeth: what can be seen or measured on nine benches.
   No page code and no text. A bench is plain data: { kind, of, look, n, ... }. of: the specimen; look: the part or the test; n is 0 before the closer look and 1 after it.
   groups: animals without a backbone;  classes: animals with a backbone;  bones: seven human bones;  spine: human vertebrae;  joints: how far a joint moves;
   limbs: front limbs;  teeth: skulls of mammals;  heart: a heart that is cut open;  organs: what lies inside a rat, a fish, a bird and an insect */
(function (root) {
  const table = (looks, rows) => Object.fromEntries(Object.entries(rows).map(([of, line]) => [of, Object.fromEntries(line.split(' ').map((v, i) => [looks[i], v]))]));
  const LOOKS = {
    groups: ['build', 'skin', 'move', 'rings', 'gut'], classes: ['cover', 'air', 'pump', 'young', 'limbs'], bones: ['shape', 'top', 'low', 'length'], spine: ['body', 'spike', 'sides'], joints: ['bend', 'side', 'turn'],
    limbs: ['upper', 'lower', 'fingers', 'job'], teeth: ['upjaw', 'lowjaw', 'back'], heart: ['wall', 'tube'], organs: ['form', 'holds']
  };
  // What a careful student sees. One line for each specimen, in the order of LOOKS. '#' is a number, which value() works out.
  const TAB = {
    groups: table(LOOKS.groups, {
      amoeba: 'none thin feet no bubble', hydra: 'rays soft arms no one', fluke: 'sides soft suckers no one', tapeworm: 'sides soft suckers chain nogut', ascaris: 'sides tough bend no two',
      earthworm: 'sides soft bristles rings two', leech: 'sides soft suckers rings two', prawn: 'sides case jointed parts two', bee: 'sides case jointed parts two', silkmoth: 'sides case jointed parts two', snail: 'sides shell foot no two', starfish: 'rays spiny tubefeet no two'
    }),
    classes: table(LOOKS.classes, {
      shark: 'rough slits c2 live fins', rohu: 'scales flap c2 eggs fins', frog: 'wet both c3 eggs four', lizard: 'dry lungs c3part shell four', snake: 'dry lungs c3part shell nolimbs',
      pigeon: 'feathers sacs c4 shell wings', rabbit: 'hair lungs c4 milk four', bat: 'hair lungs c4 milk skinwings', dolphin: 'smooth lungs c4 milk flippers'
    }),
    bones: table(LOOKS.bones, {
      scapula: 'flat shallow point #', humerus: 'one ball spool #', forearm: 'pair hook wrist #', hip: 'bowl deep loop #', femur: 'one neck knuckles #', shin: 'pair plate ankle #', rib: 'curved facets gristle #'
    }),
    spine: table(LOOKS.spine, { atlas: 'ring none hole', axis: 'peg split hole', neck: 'block split hole', chest: 'block long ribs', loin: 'block broad plain', sacrum: 'joined ridge wide' }),
    limbs: table(LOOKS.limbs, { bat: 'one thin # fly', bird: 'one two # fly', dolphin: 'one two # swim', horse: 'one thin # walk', cat: 'one two # walk', butterfly: 'nobone nobone # fly' }),
    teeth: table(LOOKS.teeth, { human: '# # bumps', dog: '# # blades', cat: '# # blades', sheep: '# # ridges', rabbit: '# # ridges', rat: '# # bumps' }),
    heart: table(LOOKS.heart, { ra: '# frombody', la: '# fromlungs', rv: '# tolungs', lv: '# tobody' }),
    organs: table(LOOKS.organs, {
      lungs: 'spongy air', heart: 'cone rooms', liver: 'lobes solid', stomach: 'bag food', gut: 'coil food', caecum: 'pouch food', spleen: 'strip solid', kidney: 'bean layers', bladder: 'clear yellow',
      gills: 'comb leaves', swim: 'silver air', fishkidney: 'strip solid', crop: 'bag seeds', gizzard: 'hard grit', airsac: 'clear air', airtubes: 'branches air', threads: 'threads waste', icrop: 'bag food'
    })
  };
  const GROUP = { amoeba: 'protist', hydra: 'cnidarian', fluke: 'flatworm', tapeworm: 'flatworm', ascaris: 'roundworm', earthworm: 'annelid', leech: 'annelid', prawn: 'arthropod', bee: 'arthropod', silkmoth: 'arthropod', snail: 'mollusc', starfish: 'echinoderm' };
  const CLASS = { shark: 'gristlefish', rohu: 'bonyfish', frog: 'amphibian', lizard: 'reptile', snake: 'reptile', pigeon: 'birds', rabbit: 'mammal', bat: 'mammal', dolphin: 'mammal' };
  const HOME = { rat: ['lungs', 'heart', 'liver', 'stomach', 'gut', 'caecum', 'spleen', 'kidney', 'bladder'], fish: ['gills', 'swim', 'fishkidney'], pigeon: ['crop', 'gizzard', 'airsac'], insect: ['airtubes', 'threads', 'icrop'] };   // the animal in which an organ lies
  const JOINTS = ['ball', 'hinge', 'pivot', 'saddle', 'glide', 'fixed'];

  // Teeth in one half of a jaw: incisors, canines, premolars, molars. The upper jaw first.
  const TEETH = { human: ['2123', '2123'], dog: ['3142', '3143'], cat: ['3131', '3121'], sheep: ['0033', '3133'], rabbit: ['2033', '1023'], rat: ['1003', '1003'] };
  const add = digits => [...String(digits)].reduce((a, d) => a + Number(d), 0), total = of => 2 * (add(TEETH[of][0]) + add(TEETH[of][1]));
  const FINGERS = { bat: 5, bird: 3, dolphin: 5, horse: 1, cat: 5, butterfly: 0 };
  // The length of each bone beside the femur of the same skeleton
  const PART = { scapula: 0.34, humerus: 0.71, forearm: 0.57, hip: 0.47, femur: 1, shin: 0.82, rib: 0.55 }, TIMES = 3.74;   // a person is about 3.74 times as tall as the femur is long
  const half = v => Math.round(v * 2) / 2;

  /* The number that an instrument shows.  b.femur: cm;  b.angles: degrees for each kind of joint;  b.left, b.right: mm of the two lower walls of the heart */
  function number(b) {
    if (b.kind === 'bones') return half(b.femur * PART[b.of]);
    if (b.kind === 'joints') return b.angles[b.of][LOOKS.joints.indexOf(b.look)];
    if (b.kind === 'limbs') return FINGERS[b.of];
    if (b.kind === 'teeth') return Number(TEETH[b.of][b.look === 'upjaw' ? 0 : 1]);
    return { ra: 2, la: 2, rv: b.right, lv: b.left }[b.of];
  }
  const inst = b => ({ bones: b.look === 'length' ? 'length' : 'see', joints: 'angle', limbs: b.look === 'fingers' ? 'fingers' : 'see', teeth: b.look === 'back' ? 'see' : 'digits', heart: b.look === 'wall' ? 'wall' : 'see' }[b.kind] || 'see');
  const NEAR = { length: 0.5, angle: 3, fingers: 0, digits: 0, wall: 0.25 };     // how far a reading may be off
  const STEP = { length: 0.5, angle: 1, fingers: 1, digits: 1, wall: 0.5 };      // how finely it can be read
  const says = b => [...new Set(Object.values(TAB[b.kind]).map(r => r[b.look]))];
  const reading = b => (inst(b) === 'see' ? TAB[b.kind][b.of][b.look] : number(b));
  // Near 0 a protractor has to be read more closely: 0 is not 5
  const near = (i, read, right) => (i === 'see' ? read === right : Math.abs(read - right) <= (i === 'angle' && right <= 5 ? 2 : NEAR[i]) + 1e-9);
  // How far a joint moves in one direction: not at all, a little, or far
  const much = v => (v < 3 ? 0 : v <= 20 ? 1 : 2), MOVES = { ball: [2, 2, 2], hinge: [2, 0, 0], pivot: [0, 0, 2], saddle: [2, 2, 1], glide: [1, 1, 1], fixed: [0, 0, 0] };
  /* Could this specimen give this reading? This is how the notes prove an answer: every other specimen is ruled out. */
  function fits(kind, of, look, read) {
    if (kind === 'joints') return MOVES[of][LOOKS.joints.indexOf(look)] === much(read);
    if (kind === 'heart' && look === 'wall') return ({ ra: read < 3, la: read < 3, rv: read > 2 && read < 8, lv: read > 8 }[of]);
    if (kind === 'bones' && look === 'length') return true;                        // a length alone tells no bone
    const v = TAB[kind][of][look]; return v === '#' ? number({ kind, of, look }) === read : v === read;
  }

  const api = { LOOKS, TAB, GROUP, CLASS, HOME, JOINTS, TEETH, FINGERS, PART, TIMES, MOVES, NEAR, STEP, add, total, half, number, inst, says, reading, near, much, fits };
  root.AnimalsKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
