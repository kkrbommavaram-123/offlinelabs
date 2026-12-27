// Builds the offlinelabs.org static site into ./public.
// Run from anywhere: node /path/to/offlinelabs-site/build.js
// It first rebuilds every lab marked "ready" in src/catalog.json, then:
//  - copies src/ to public/ and writes the pages from pages.js, in every language: public/read/ and public/fr/read/
//  - writes public/<lab>/index.html (web version: links home, loads src/offline.js that saves it), and the same for each language
//  - writes public/download/offlinelabs-<lab>.html (standalone file for WhatsApp/USB)
//  - writes the packages for places without internet (bundle/index.js): all labs in one ZIP, Kiwix, Kolibri
//  - writes public/teachers/ and its download, the teacher's side of test mode (teacher-page/)
//  - writes files.json, with a fingerprint of every file that can be saved on a phone, so each deploy renews only what has changed
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const { execFileSync } = require('child_process');
const older = require('./older.js');
const { codeOf } = require('../shared/build.js');
const { LANGS, DEFAULT, info, address, plain } = require('../shared/i18n.js');
const makePages = require('./pages.js');

const here = __dirname;
const src = path.join(here, 'src');
const out = path.join(here, 'public');

// Where each finished lab is built, the mark on its home button, and its description for search engines.
const LABS = {
  titration: { dir: 'titration-lab', mark: 'pH',
    about: 'Free offline acid-base titration simulator for CBSE Class XI practicals, in ten languages. Read the burette, watch the indicator, plot pH and work out percent error.' },
  circuits: { dir: 'circuit-lab', mark: 'Ω',
    about: "Free offline circuit simulator in ten languages. Wire cells, resistors and meters by touch, read the scales, and do the CBSE practicals on Ohm's law, resistivity, the metre bridge and the p-n junction diode." },
  meters: { dir: 'meters-lab', mark: 'V A',
    about: 'Free offline electricity simulator in ten languages. Find the e.m.f. and internal resistance of a cell, use a potentiometer, a metre bridge and a multimeter, turn a galvanometer into a voltmeter and test a thermistor and an LDR, as in the CBSE Class XII physics practicals.' },
  electronics: { dir: 'electronics-lab', mark: 'npn',
    about: 'Free offline electronics simulator in ten languages. Find the breakdown voltage of a Zener diode, draw the curves of an npn transistor and its current gain, compare rectifiers on an oscilloscope, test logic gates and De Morgan, and find the time constant of a capacitor.' },
  optics: { dir: 'optics-lab', mark: 'λ',
    about: 'Free offline optical bench simulator in ten languages. Slide lenses, mirrors and a screen to find the sharp image, trace rays through a glass slab and a prism, and do five CBSE light practicals.' },
  mirrors: { dir: 'mirrors-lab', mark: '∠ r',
    about: 'Free offline simulator of mirrors, glass blocks and lenses in ten languages. Find the image behind a plane mirror, a critical angle, a real and an apparent depth, the focal length of a convex mirror and a concave lens, the refractive index of a liquid, and the wavelength of a laser at a thin slit.' },
  microscope: { dir: 'microscope-lab', mark: 'µm',
    about: 'Free offline light microscope simulator in ten languages. Focus on ten slides, name the parts, measure cells with an eyepiece scale, and do practicals on stomata, plasmolysis, mitosis and pollen.' },
  slides: { dir: 'slides-lab', mark: '400×',
    about: 'Free offline collection of 25 prepared microscope slides in ten languages. Identify parenchyma, collenchyma and sclerenchyma, striped, smooth and cardiac muscle, sections of dicot and monocot roots, stems and leaves, budding Hydra, Paramecium, Spirogyra and bread mould, stages of meiosis, testis, ovary, blastula and pollen tubes, Entamoeba, malaria parasites, Ascaris eggs and ringworm.' },
  electro: { dir: 'electro-lab', mark: 'H₂',
    about: 'Free offline chemistry simulator in ten languages. Measure the voltage of a cell and how it changes with concentration, find a metal by electroplating, split water into hydrogen and oxygen, distil a mixture and grow crystals from a hot solution.' },
  plants: { dir: 'plants-lab', mark: 'O₂',
    about: 'Free offline plant biology simulator in ten languages. Measure photosynthesis with a lamp and a water plant, water uptake with a potometer, the respiration of germinating seeds, the lowest temperature for germination and the Rf of leaf pigments.' },
  osmosis: { dir: 'osmosis-lab', mark: 'Δ%',
    about: 'Free offline simulator of osmosis and diffusion in ten languages. Time acid in agar cubes, weigh dialysis bags and potato strips in sugar solution, test what passes through visking tubing, read a potato osmometer, and do the dye and ringing experiments with a stem.' },
  respire: { dir: 'respire-lab', mark: 'CO₂',
    about: 'Free offline simulator of photosynthesis and respiration in ten languages. Test variegated leaves for starch, find the best temperature for Elodea and for yeast, read hydrogencarbonate indicator, and show that germinating seeds give off carbon dioxide and heat.' },
  body: { dir: 'body-lab', mark: '72',
    about: 'Free offline simulator of the human body in ten languages. Investigate pulse rate and recovery after exercise, breathed-in and breathed-out air with limewater, a spirometer trace, a bell jar model of the chest, tests for urea, glucose, protein and bile salts in model urine, reaction time with a falling ruler, the blind spot, two-point discrimination and the knee jerk reflex.' },
  animals: { dir: 'animals-lab', mark: '2123',
    about: 'Free offline simulator of animals, bones and teeth in ten languages. Sort invertebrates and vertebrates by their features, name bones, vertebrae and types of joints, estimate height from a femur, tell homologous from analogous limbs, write dental formulae of human, dog, cat, sheep, rabbit and rat, name the chambers of the heart and identify organs of a rat, a fish, a pigeon and a cockroach.' },
  flowers: { dir: 'flowers-lab', mark: 'C₅',
    about: 'Free offline simulator of flowers, fruits and seeds in ten languages. Name the parts of a flower, tell plant families by their floral formula, sort racemose and cymose inflorescences, match flowers with wind, bees, birds, bats and moths, check emasculation and bagging, classify fruits, time a falling dandelion fruit, open a bean and a maize grain, compare epigeal and hypogeal seedlings, and tell algae, fungi, lichens, mosses, ferns, conifers and flowering plants apart.' },
  dna: { dir: 'dna-lab', mark: 'A–T',
    about: 'Free offline simulator of DNA and microbes in ten languages. Extract DNA from leaves, tell DNA from RNA with Chargaff’s rule, find silent, missense, nonsense and frameshift mutations, read a DNA paternity gel, map linked genes from recombination, classify fingerprints, sort bacteria, fungi, protozoa and viruses, read a Gram stain, count colonies from pond water, measure zones of antibiotic discs and compare ways to preserve food.' },
  leaves: { dir: 'leaves-lab', mark: 'cm²',
    about: 'Free offline simulator of leaves of dry and wet places in ten languages. Tell hydrophytes, xerophytes, halophytes and epiphytes by leaf, stem and root, compare sections of oleander, marram grass, aloe, water lily, Hydrilla and bean leaves, count stomata on both sides, measure the air in water plants, and compare the water that picked leaves lose.' },
  growth: { dir: 'growth-lab', mark: '90°',
    about: 'Free offline simulator of plant and animal responses in ten languages. Investigate phototropism, gravitropism with a clinostat, the region of growth in a root, taxis in a choice chamber, the nastic movement of Mimosa pudica, apical dominance and auxin, and transpiration at different temperatures.' },
  quadrat: { dir: 'quadrat-lab', mark: 'm²',
    about: 'Free offline quadrat simulator in ten languages. Count plants in squares drawn by lot, find the population density and the percentage frequency as in the CBSE Class XII biology practicals, and follow a transect from shade into sun.' },
  motion: { dir: 'motion-lab', mark: 'v / t',
    about: "Free offline simulator of motion and oscillation in ten languages. Draw distance-time and speed-time graphs, read a ticker tape, test Newton's second law, fire a spring gun, and time a loaded spring, a floating test tube, a bung on a string and a rule that rocks on a pipe." },
  environ: { dir: 'environ-lab', mark: '%',
    about: 'Free offline simulator for ecology fieldwork in ten languages. Read a wet and dry bulb hygrometer, a cup anemometer and a light meter in two places, compare how much water sand, loam and clay hold, test the pH of soil, and lower a Secchi disc into three waters.' },
  traits: { dir: 'traits-lab', mark: '3 : 1',
    about: 'Free offline genetics simulator in ten languages. Cross pea plants and snapdragons and count the seeds for the 3 : 1 and 9 : 3 : 3 : 1 ratios, do a test cross, draw a pedigree chart and find out how a trait is inherited, plot the heights of a class and compare continuous and discontinuous variation.' },
  pendulum: { dir: 'pendulum-lab', mark: 'T²',
    about: "Free offline pendulum simulator in ten languages. Measure the bob with vernier callipers, time its swings, find g and the length of a second's pendulum, and try the same swing on the Moon, Mars and Jupiter." },
  callipers: { dir: 'callipers-lab', mark: 'mm',
    about: 'Free offline simulator of vernier callipers, a screw gauge and a spherometer in ten languages. Read both scales, find the zero error, measure a cylinder, a beaker, a wire, an irregular sheet and a curved glass, and estimate the size of an oil molecule.' },
  sound: { dir: 'sound-lab', mark: 'Hz',
    about: 'Free offline resonance tube simulator in ten languages. Strike a tuning fork, move the water, find the loud places and measure the speed of sound, the end correction and the frequency of an unknown fork.' },
  waves: { dir: 'waves-lab', mark: 'f × λ',
    about: 'Free offline simulator of strings and waves in ten languages. Time a pulse on a slinky, tune a sonometer, find the frequency of the AC mains, make standing waves on a string, reflect, bend and spread ripples in a tank, and find the speed of sound from an echo.' },
  pressure: { dir: 'pressure-lab', mark: 'ρgh',
    about: "Free offline simulator of liquid pressure and Bernoulli's effect in ten languages. Lower a funnel into a liquid, find a relative density with a U-tube and with Hare's apparatus, watch water jets from a can, and see the pressure fall where water runs fast through a narrow pipe." },
  fluids: { dir: 'fluids-lab', mark: 'N/m',
    about: 'Free offline simulator of springs, liquids and gases in ten languages. Find a spring constant, the density of a liquid from its upthrust, a viscosity with falling balls, a surface tension by capillary rise and the pressure of a gas with Boyle\'s law.' },
  density: { dir: 'density-lab', mark: 'm/V',
    about: 'Free offline simulator of density and error bars in ten languages. Weigh a liquid in a measuring cylinder, measure a block with a ruler, drop a ball five times from each height, and draw a graph with error bars and its steepest and shallowest lines.' },
  stretch: { dir: 'stretch-lab', mark: 'Δl',
    about: "Free offline simulator of stretching and bending in ten languages. Hang loads on a long wire, turn the micrometer screw and find Young's modulus, bend a loaded metre rule, use it to weigh a stone, and see how its sag grows with the distance between its supports." },
  forces: { dir: 'forces-lab', mark: 'N·m',
    about: 'Free offline simulator of forces and moments in ten languages. Balance a metre rule, find a centre of gravity with a plumb line, use the parallelogram of forces, measure a coefficient of friction, hold a roller on a slope and weigh with a beam balance.' },
  photo: { dir: 'photo-lab', mark: 'hf',
    about: 'Free offline photoelectric effect simulator in ten languages. Shine ultraviolet lamps on a charged electroscope, stop electrons with a voltage, find the threshold frequency and the Planck constant, and see how the current grows with the brightness.' },
  magnets: { dir: 'magnets-lab', mark: 'N S',
    about: 'Free offline simulator of magnets and electromagnetism in ten languages. Draw field lines with a compass, measure the pull of an electromagnet and the force on a wire, push a magnet through a coil, compare direct and alternating current in an inductor and test charges with an electroscope.' },
  transfer: { dir: 'transfer-lab', mark: 'W',
    about: 'Free offline simulator of heat transfer and latent heat in ten languages. Find a specific heat capacity with a heater, the latent heat of ice and of steam, the dew point and the relative humidity, compare conductors and radiating surfaces, and watch convection and a bimetallic strip.' },
  heat: { dir: 'heat-lab', mark: '°C',
    about: 'Free offline heat simulator in ten languages. Plot the cooling curve of hot water, find a freezing point, measure the specific heat of a metal by the method of mixtures, and find the heat of neutralisation of an acid.' },
  redox: { dir: 'redox-lab', mark: 'e⁻',
    about: "Free offline permanganate titration simulator in ten languages. Weigh a standard, warm the flask, stop at the first pink that stays, and do the CBSE Class XII practicals with oxalic acid and Mohr's salt." },
  problems: { dir: 'problems-lab', mark: 'n=?',
    about: 'Free offline titration problems in ten languages. Find the water of crystallisation in washing soda, the basicity of an acid, the purity of limestone by back titration, the solubility of calcium hydroxide, two salts with two indicators, iodine with thiosulphate and iron with dichromate.' },
  testtube: { dir: 'testtube-lab', mark: 'Cu²⁺',
    about: 'Free offline test-tube bench in ten languages. Find the ions in an unknown salt with drops, flames and gases, name a gas with litmus, limewater and a splint, and test food for starch, sugar, protein, fat and vitamin C.' },
  metals: { dir: 'metals-lab', mark: 'Fe²⁺',
    about: 'Free offline simulator of metals and reactions in ten languages. Put metals in order of reactivity, test solids with dilute acid, tell an acid from an alkali, find the pH of samples, see what makes iron rust, sort four types of reaction and name salts with halogens.' },
  weigh: { dir: 'weigh-lab', mark: 'Δm',
    about: 'Free offline simulator of mass and heat in reactions, in ten languages. Check the law of conservation of mass, find the oxygen in air, the water in crystals and the formula of magnesium oxide, and measure the heat of a displacement and of a burning fuel.' },
  organic: { dir: 'organic-lab', mark: '–OH',
    about: 'Free offline organic chemistry simulator in ten languages. Name carbon compounds with bromine water, Tollens\' reagent, Fehling\'s solution and other tests, find nitrogen, sulphur and halogens, and make soap and an azo dye.' },
  mixtures: { dir: 'mixtures-lab', mark: 'Rf',
    about: 'Free offline simulator of colloids and separating mixtures in ten languages. Tell solutions, colloids and suspensions apart, separate dyes and metal ions on paper, make and clean a sol, test emulsifiers and treat muddy water.' },
  columns: { dir: 'columns-lab', mark: 'SiO₂',
    about: 'Free offline simulator of column and thin-layer chromatography in ten languages. Find the substances in a tablet, choose the solvent, learn what leaves a silica column first, collect pure tubes and follow a reaction on plates.' },
  crystals: { dir: 'crystals-lab', mark: '5H₂O',
    about: 'Free offline simulator of making and purifying salts in ten languages. Choose the right method for a salt, grow copper sulphate, Mohr\'s salt and alum crystals, clean an impure sample, find a melting point and work out the percentage yield.' },
  synthesis: { dir: 'synthesis-lab', mark: 'C=C',
    about: 'Free offline simulator of making organic compounds in ten languages. Make dibenzalacetone by a crossed aldol condensation, find out which compounds have alpha hydrogen, name an aldehyde and a ketone from a melting point, make acetanilide, p-nitroacetanilide and the azo dye aniline yellow, and use the iodoform reaction.' },
  rates: { dir: 'rates-lab', mark: '1/t',
    about: 'Free offline reaction rate simulator in ten languages. Time a cross that disappears in cloudy sulphur, collect gas from marble chips in a syringe, find an activation energy and the temperature at which an enzyme works fastest.' },
  catalyst: { dir: 'catalyst-lab', mark: '½ t',
    about: 'Free offline iodine clock, catalyst and enzyme simulator in ten languages. Time iodide with hydrogen peroxide and iodate with sulphite, find a catalyst, follow marble and acid by loss of mass, and test liver, potato and washing powder for enzymes.' },
  equilibrium: { dir: 'equilibrium-lab', mark: '⇌',
    about: 'Free offline chemical equilibrium simulator in ten languages. Shift the iron thiocyanate and cobalt chloride equilibria, see the common-ion effect on pH, find an equilibrium constant by titration, and test which changes can be undone.' },
  hardwater: { dir: 'hardwater-lab', mark: 'Ca²⁺',
    about: 'Free offline hard water simulator in ten languages. Shake soap and detergent with soft and hard water, find the ions that make scum, measure hardness by titration with soap solution, and compare boiling, washing soda, ion exchange and distilling.' },
  electrodes: { dir: 'electrodes-lab', mark: '+ −',
    about: 'Free offline electrolysis simulator in ten languages. Melt lead bromide and other solids until a lamp lights, test the gases from brine, acid and copper salts, and compare carbon with copper electrodes on a balance.' },
  gases: { dir: 'gases-lab', mark: 'O₂',
    about: 'Free offline simulator for making gases, in ten languages. Weigh seven gases, catch them over water or in an empty jar, dry ammonia and chlorine, and measure the oxygen from hydrogen peroxide.' },
  plan: { dir: 'plan-lab', mark: '1·2·3',
    about: 'Free offline trainer for planning experiments, in ten languages. Write a plan for six questions from physics, chemistry and biology, watch what happens when a helper does exactly what it says, and repair it, as in Cambridge IGCSE Papers 5 and 6.' },
  salt: { dir: 'salt-lab', mark: 'Mⁿ⁺',
    about: 'Free offline salt analysis simulator in ten languages. Test 53 salts with acids, flames, borax beads and the six group reagents, and find the anion and the cation of an unknown salt as in the CBSE Class XI and XII practicals.' },
  kitchen: { dir: 'kitchen-lab', mark: 'H₂O',
    about: 'Free offline science lab for children aged 8 to 13, in ten languages. Filter muddy water, separate iron, sand and salt, test what lets electricity through, use litmus and turmeric paper, and heat ice until it boils.' },
  garden: { dir: 'garden-lab', mark: '✿',
    about: 'Free offline plants and soil lab for children aged 8 to 14, in ten languages. Find the day a bean comes up at four temperatures, compare plants grown in light and dark, measure the water leaves drink, pour water through four soils and bury things to see what rots.' },
  balance: { dir: 'balance-lab', mark: 'N',
    about: 'Free offline forces lab for children aged 8 to 14, in ten languages. Balance a seesaw, lift a box with one to four ropes, pull a cart up ramps, find which surface grips best and measure how far a block slides.' },
  push: { dir: 'push-lab', mark: '⇄',
    about: 'Free offline lab about pushes and pulls for children aged 8 to 14, in ten languages. Find out what a magnet pulls, count paper clips through cards, load a foil boat until it sinks, time falls with four parachutes and measure how far a rubber band car rolls.' },
  sky: { dir: 'sky-lab', mark: '☀︎',
    about: "Free offline Earth and space lab for children aged 8 to 15, in ten languages. Measure a stick's shadow through the day, follow the noon Sun through the year, tilt the Earth, watch the Moon change and make eclipses." },
  glow: { dir: 'glow-lab', mark: '♪',
    about: 'Free offline light and sound lab for children aged 8 to 14, in ten languages. Make a shadow grow, test which sheets let light through, count toys in two mirrors, find out why a short string sounds higher and time the thunder after a flash.' },
  chance: { dir: 'measure-lab', mark: 'x, y',
    about: 'Free offline measuring, graphs and probability lab for children aged 8 to 15, in ten languages. Read a ruler, a protractor and a thermometer, tile areas and volumes, plot points, fit a line by eye and throw coins and dice 1000 times.' }
};
const fullCatalog = JSON.parse(fs.readFileSync(path.join(src, 'catalog.json'), 'utf8')), catalog = fullCatalog.labs;
const ready = Object.keys(catalog).filter(id => catalog[id].ready);
const labPath = (id, ...p) => path.join(here, '..', LABS[id].dir, ...p);
ready.forEach(id => execFileSync(process.execPath, [labPath(id, 'build.js')], { stdio: 'inherit' }));

fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(src, out, { recursive: true });
fs.writeFileSync(path.join(out, 'site.css'), older(fs.readFileSync(path.join(src, 'site.css'), 'utf8')));

function inject(html, pairs) {
  for (const [find, repl] of pairs) {
    if (!html.includes(find)) throw new Error('build: marker not found in lab: ' + find);
    html = html.replace(find, () => repl);
  }
  return html;
}

const readJson = f => JSON.parse(fs.readFileSync(path.join(here, f), 'utf8'));

// Texts of the site in every language
const strings = JSON.parse(fs.readFileSync(path.join(src, 'strings.json'), 'utf8'));
// Addresses in a message to forward open in the language of the message
for (const code in strings) if (code !== DEFAULT) for (const key in strings[code]) if (key.startsWith('first.')) strings[code][key] = strings[code][key].replace(/offlinelabs\.org\/(?=[a-z])/g, `offlinelabs.org${address(code, '/')}`);
const flat = (code, key) => plain(strings, code, key).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

// The web version of a lab or of the teacher's page, once for each language. All of them hold all languages, and
// shared/i18n.js shows the one in the address. Title, description and preview are what search engines and messages show.
// pairs: what else changes in the file; "home" is the link to the home page
// name: what the message "Saved: ..." calls it (src/offline.js)
function publish(html, url, { title, desc, img, name: called }, pairs) {
  for (const { code, dir } of LANGS) {
    const at = address(code, url), name = title(code);
    if (!called(code)) throw new Error(`build: no name for ${url} in ${code}`);
    fs.mkdirSync(path.join(out, at), { recursive: true });
    fs.writeFileSync(path.join(out, at, 'index.html'), inject(html, [
      ['<html lang="en"', `<html lang="${code}" dir="${dir}" data-path="${url}"`],
      // Near the top: a preview reads only the start of a file, and the styles of a lab are long
      [/<title>[^<]*<\/title>/.exec(html)[0], `<title>${name}</title>\n  <meta name="description" content="${desc(code)}" />\n  <meta name="theme-color" content="#083f4b" />\n  ${makePages.searchLinks(code, url)}\n` +
        `  <meta property="og:title" content="${name}" />\n  <meta property="og:description" content="${desc(code)}" />\n  <meta property="og:url" content="https://offlinelabs.org${at}" />\n` +
        `  <meta property="og:image" content="https://offlinelabs.org${img}" />`],
      ['</head>', HOME_LINKS],
      ...pairs(address(code, '/')),
      ['</body>', `  <script src="/offline.js" data-names="${JSON.stringify(Object.fromEntries(LANGS.map(l => [l.code, called(l.code)]))).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')}" defer></script>\n</body>`]
    ]));
  }
}

const HOME_LINKS = '  <link rel="manifest" href="/manifest.webmanifest" />\n' +
  '  <link rel="icon" href="/icons/favicon-48.png" sizes="48x48" />\n' +
  '  <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />\n</head>';
// The host drops ".html" from addresses, so the saved file name is set here. One rule names every page: ":splat" is what the star stands for.
// Not one rule for each file: Cloudflare allows 100 in all, and "offlinelabs-heat*" would also name "offlinelabs-heat-transfer".
// no-transform keeps the host from adding its analytics script to a file that must work without internet.
const saveAs = (address, name, clear = '') => `/download/${address}\n${clear}  Content-Disposition: attachment; filename="${name}"\n` +
  '  Cache-Control: public, max-age=0, must-revalidate, no-transform\n';

const sizes = {}, bundled = {};
let headers = fs.readFileSync(path.join(src, '_headers'), 'utf8') + saveAs('offlinelabs-*', 'offlinelabs-:splat.html');
for (const id of ready) {
  const { dir, mark, about } = LABS[id], { url, file } = catalog[id];
  const lab = fs.readFileSync(labPath(id, 'dist', dir + '.html'), 'utf8');
  // A practical must survive a reload (shared/save.js), so a lab that does not keep it cannot go live.
  if (!codeOf(lab).includes('OfflineSave.start(')) throw new Error(`build: ${dir} does not keep a practical after a reload. See "Lab" in the README.`);
  const brandFind = `<div class="brand-icon">${mark}</div>`;
  const headCommon = `  <meta name="description" content="${about}" />\n  <meta name="theme-color" content="#083f4b" />\n`;

  // Web version
  publish(lab, url, { title: code => flat(code, 'lab.' + id) + ' · Offline Labs', desc: code => (code === DEFAULT ? about : flat(code, `lab.${id}.text`)), img: `/img/${id}.jpg`, name: code => plain(strings, code, 'lab.' + id) },
    home => [[brandFind, `<a class="brand-icon" href="${home}" title="Offline Labs" style="text-decoration:none">${mark}</a>`]]);

  // Standalone download: no service worker, home link goes to the live site
  const dl = inject(lab, [
    ['</head>', headCommon + '</head>'],
    [brandFind, `<a class="brand-icon" href="https://offlinelabs.org/" title="offlinelabs.org" style="text-decoration:none">${mark}</a>`],
  ]);
  fs.mkdirSync(path.join(out, 'download'), { recursive: true });
  fs.writeFileSync(path.join(out, file), dl);
  bundled[id] = { html: inject(lab, [['</head>', headCommon + '</head>']]), mark, home: brandFind, url, file };
  sizes[id] = Math.ceil(Buffer.byteLength(dl) / 1024 / 5) * 5;
  console.log(id, 'download', (Buffer.byteLength(dl) / 1024).toFixed(1), 'KB');
}

// The teacher's side of test mode: a page and a file to pass on, like a lab
const TEACHERS = '/teachers/', teachers = {};
{
  execFileSync(process.execPath, [path.join(here, '../teacher-page/build.js')], { stdio: 'inherit' });
  const html = fs.readFileSync(path.join(here, '../teacher-page/dist/teacher-page.html'), 'utf8'), file = '/download/offlinelabs-teachers.html', icon = '<div class="brand-icon">✓</div>';
  const top = '  <meta name="description" content="Set a science practical as a class test and collect the results without internet. Free, with no sign-up, in ten languages." />\n  <meta name="theme-color" content="#083f4b" />\n';
  const home = href => [icon, `<a class="brand-icon" href="${href}" title="Offline Labs" style="text-decoration:none">✓</a>`];
  publish(html, TEACHERS, { title: code => flat(code, 'teach.title') + ' · Offline Labs', desc: code => flat(code, 'teach.text'), img: '/img/share.jpg', name: code => readJson('../teacher-page/src/strings.json')[code].appTitle }, to => [home(to)]);
  fs.writeFileSync(path.join(out, file), inject(html, [['</head>', top + '</head>'], home('https://offlinelabs.org/')]));
  const save = /<a class="btn" href="\/download\/[^>]*><\/a>/.exec(html)[0];   // nothing to download inside the Kiwix file
  Object.assign(teachers, { html: inject(html, [['</head>', top + '</head>'], [save, ''], ['href="/first-lesson/"', 'href="../first-lesson/index.html"']]), mark: '✓', home: icon, url: TEACHERS, file });
}

// The start script, and the texts of all languages (see src/lang.js)
const reading = require('./reading.js');
for (const code in strings) for (const key in strings[code]) if (key.startsWith('topic.')) strings[code][key] = reading.tie(strings[code][key]);   // "−273 °C" on one line
const lessonPlans = require('./plans.js');
const labLanguages = Object.fromEntries(ready.map(id => [id, JSON.parse(fs.readFileSync(labPath(id, 'src', 'strings.json'), 'utf8'))]));
for (const code in strings) for (const id of ready) strings[code][`lab.${id}.facts`] = strings[code][`lab.${id}.facts`].replace('{size}', sizes[id]);
// One Discover puzzle of each exam-level lab is shown on /young/, in the lab's own words
for (const code in strings) for (const [id, first] of fullCatalog.puzzles) strings[code]['puzzle.' + id] = labLanguages[id][code][`d.${first}.task`];
const lessonWords = lessonPlans.texts(strings, labLanguages, fullCatalog.labs);   // before first.b1 gets the names of the pendulum lab
// The first lesson names the buttons that teachers and students will see, so it takes their words from the lab and the test pages
const testWords = readJson('../shared/testmode.json'), teacherWords = readJson('../teacher-page/src/strings.json'), discoverWords = readJson('../shared/discover.json');
for (const code in strings) {
  const lab = labLanguages.pendulum[code], test = testWords[code];
  const names = { exam: lab.modeExam, practical: lab['p.mass'], lock: lab.btnLock, read: lab.btnReadIt, start: lab.watchStart, pendulum: lab.appTitle, puzzle: lab['d.heavy.name'],
    discover: discoverWords[code]['dis.tab'], code: test['tst.have'], file: test['tst.file'], copy: test['tst.copy'], add: teacherWords[code]['tch.add'], size: sizes.pendulum };
  for (const key in strings[code]) if (key.startsWith('first.')) strings[code][key] = strings[code][key].replace(/\{(\w+)\}/g, (_, name) => {
    if (names[name] == null) throw new Error(`build: no words for {${name}} in ${code} ${key}`);
    return names[name];
  });
}
fs.writeFileSync(path.join(out, 'lang.js'), fs.readFileSync(path.join(here, '..', 'shared', 'i18n.js'), 'utf8') + fs.readFileSync(path.join(src, 'lang.js'), 'utf8'));
const writeWords = () => fs.writeFileSync(path.join(out, 'words.js'), 'window.SITE_STRINGS = ' + JSON.stringify(strings) + ';\n');

// The home page drawing runs the lab's own chemistry
fs.writeFileSync(path.join(out, 'hero.js'), fs.readFileSync(labPath('titration', 'src', 'kernel.js'), 'utf8') + fs.readFileSync(path.join(src, 'hero.js'), 'utf8'));
fs.cpSync(path.join(here, '..', 'shared', 'fonts'), path.join(out, 'fonts'), { recursive: true });

// Pages, from pages.js + catalog.json + tracks/*.json
const options = {
  lessonWords,
  labels: id => LANGS.filter(l => labLanguages[id][l.code]).map(l => `<bdi lang="${l.code}">${l.name}</bdi>`).join(' · ')
};

// Packages for places without internet. They come first, because the home page gives their sizes.
writeWords();
const packages = require('./bundle/index.js').build({
  here, strings, catalog: fullCatalog, labs: bundled, teachers, site: makePages(strings, { ...options, bundle: true }),
  siteFiles: ['/site.css', '/page.js', '/lang.js', '/words.js', '/hero.js', '/fonts/barlow-semi-condensed-500.woff2', '/fonts/barlow-semi-condensed-600.woff2',
    '/icons/icon-192.png', '/icons/favicon-48.png', ...ready.map(id => `/img/${id}.jpg`)]
});
const MB = bytes => (bytes / 1024 / 1024).toFixed(1);
console.log('all labs ZIP', MB(packages.zip), 'MB; Kiwix', MB(packages.zim), 'MB');
for (const code in strings) for (const key of ['offline.all1', 'offline.kiwix2'])
  strings[code][key] = strings[code][key].replace('{count}', ready.length).replace('{zip}', MB(packages.zip)).replace('{zim}', MB(packages.zim));
writeWords();
// "!" takes away what the rule for the pages has set for the ZIP file
headers += saveAs('offlinelabs-all-labs.zip', 'offlinelabs-all-labs.zip', '  ! Content-Disposition\n  ! Cache-Control\n') + saveAs('offlinelabs.zim', `offlinelabs.org_mul_all_${packages.month}.zim`);
const site = makePages(strings, options);
for (const { id } of reading.list) fs.writeFileSync(path.join(out, reading.file(id)), site.readFile(id, 'alone'));
for (const { id } of lessonPlans.list) fs.writeFileSync(path.join(out, lessonPlans.file(id)), site.planFile(id, 'alone'));
for (const file of fs.readdirSync(path.join(out, 'download')))
  if (!/^offlinelabs-.+\.html$|^offlinelabs-all-labs\.zip$|^offlinelabs\.zim$/.test(file)) throw new Error(`build: no rule in _headers names the download ${file}`);
fs.writeFileSync(path.join(out, '_headers'), headers);
for (const dir of ['read', 'plans']) fs.rmSync(path.join(out, dir), { recursive: true });   // build inputs, not served
for (const { code } of LANGS) {
  const { pages, notFound } = code === DEFAULT ? site : makePages(strings, { ...options, code });
  for (const url in pages) {
    const folder = path.join(out, address(code, url));
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(path.join(folder, 'index.html'), pages[url]);
  }
  fs.writeFileSync(path.join(out, address(code, '/404.html')), notFound);
}
fs.writeFileSync(path.join(out, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  LANGS.flatMap(({ code }) => [...Object.keys(site.pages), ...site.readyLabs, TEACHERS].map(u => `  <url><loc>https://offlinelabs.org${address(code, u)}</loc></url>\n`)).join('') + '</urlset>\n');
// Build inputs that are not served
for (const f of ['strings.json', 'catalog.json', 'chalk.json', 'scene.svg']) fs.rmSync(path.join(out, f));
for (const f of fs.readdirSync(path.join(src, 'tracks'))) fs.rmSync(path.join(out, 'tracks', f));

// What a phone can save for use without internet: src/offline.js saves the page that is open and, if the reader wants them, all.
// The English pages and /words.js are enough for all languages (see src/sw.js). The order here is the order of "Save all labs".
const diskOf = u => path.join(out, u.endsWith('/') ? u + 'index.html' : u), bytesOf = u => fs.readFileSync(diskOf(u));
const finger = data => crypto.createHash('sha256').update(data).digest('hex').slice(0, 12);   // as fingerprint() in src/keep.js
const SHELL = ['/offline.js', '/not-saved/'], sets = [[]], files = {};
const needsOf = url => {   // scripts, styles, fonts and icons that a page loads
  const html = fs.readFileSync(diskOf(url), 'utf8'), found = [...html.matchAll(/<(?:link|script|img)\b[^>]*?\b(?:src|href)="(\/[^"]+)"/g)].map(m => m[1]).filter(u => /\.\w+$/.test(u) && !u.startsWith('/img/'));
  if (found.includes('/site.css')) found.push(...[...fs.readFileSync(diskOf('/site.css'), 'utf8').matchAll(/url\((\/[^)]+)\)/g)].map(m => m[1]));
  if (found.includes('/lang.js')) found.push('/words.js');   // written into the page by src/lang.js when another language is wanted
  return [...new Set(found)].filter(u => !SHELL.includes(u));
};
const setOf = list => { const at = sets.findIndex(s => s.join() === list.join()); return at < 0 ? sets.push(list) - 1 : at; };
const urls = Object.keys(site.pages), long = u => /^\/(read|lessons)\/./.test(u);
const needs = Object.fromEntries([...urls, ...site.readyLabs, TEACHERS].map(u => [u, needsOf(u)]));
for (const u of [...Object.values(needs).flat(), ...urls.filter(u => !long(u)), ...site.readyLabs, TEACHERS, ...urls.filter(long), ...ready.map(id => `/img/${id}.jpg`), '/icons/icon-512.png', '/icons/maskable-512.png']) {
  if (!files[u]) files[u] = [finger(bytesOf(u)), /\.(jpg|png|woff2)$/.test(u) ? bytesOf(u).length : zlib.gzipSync(bytesOf(u)).length, setOf(needs[u] || [])];
}
const add = list => list.reduce((sum, n) => sum + n, 0);   // size: bytes to load. space: bytes on the phone, where the files stand unpacked
fs.writeFileSync(path.join(out, 'files.json'), JSON.stringify({ size: add(Object.values(files).map(f => f[1])), space: add(Object.keys(files).map(u => bytesOf(u).length)), count: ready.length, sets, files }));

// The script that saves, the page for what is not saved, and the service worker that shows both
const keep = fs.readFileSync(path.join(src, 'keep.js'), 'utf8');
const savedWords = Object.fromEntries(LANGS.map(({ code }) => [code, Object.fromEntries(['saving', 'saved', 'lost', 'full', 'cannot'].map(k => [k, plain(strings, code, 'save.' + k)]))]));
fs.writeFileSync(path.join(out, 'offline.js'), keep + fs.readFileSync(path.join(src, 'offline.js'), 'utf8').replace('@WORDS@', () => JSON.stringify(savedWords)));
fs.mkdirSync(path.join(out, 'not-saved'));
fs.writeFileSync(path.join(out, 'not-saved/index.html'), site.notSaved);
for (const f of ['keep.js', 'unsaved.js']) fs.rmSync(path.join(out, f));
const worker = keep + fs.readFileSync(path.join(src, 'sw.js'), 'utf8').replace('@SHELL@', JSON.stringify(SHELL)).replace('@LANGS@', LANGS.map(l => l.code).filter(c => c !== DEFAULT).join('|'));
const version = finger(worker + SHELL.map(u => finger(bytesOf(u))).join());
fs.writeFileSync(path.join(out, 'sw.js'), worker.replace('@VERSION@', version));

let total = 0;
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else total += fs.statSync(p).size; } })(out);
console.log('public/ built, version', version, '-', (total / 1024).toFixed(1), 'KB total');
