// Words that must not get lost in a translation, in every lab, on every reading page and in every lesson plan. Run: node --test shared/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '../..');
const labs = fs.readdirSync(root).filter(d => fs.existsSync(path.join(root, d, 'src/strings.json')) && d.endsWith('-lab')).map(d => [d, JSON.parse(fs.readFileSync(path.join(root, d, 'src/strings.json'), 'utf8'))]);
const filesIn = (folder, name) => fs.readdirSync(path.join(root, folder)).filter(f => f.endsWith('.json')).map(f => [`${name} ${f}`, JSON.parse(fs.readFileSync(path.join(root, folder, f), 'utf8'))]).filter(([, S]) => S.en);
const pages = filesIn('offlinelabs-site/src/read', 'reading page'), plans = filesIn('offlinelabs-site/src/plans', 'lesson plan');

// Ordinary glasses do not keep acid or alkali out of the eyes
const GOGGLES = { hi: /सुरक्षा चश्म/, te: /రక్షణ (కళ్లద్దా|కళ్ళద్దా)/, ta: /பாதுகாப்புக் கண்ணாடி/, bn: /(সুরক্ষা|নিরাপত্তা) চশমা/, ar: /نظار(ات|ة) واقية/, es: /gafas de (protección|seguridad)/i, fr: /lunettes de (protection|sécurité)/i, pt: /óculos de (proteção|segurança)/i, sw: /miwani ya (kinga|usalama)/i };
test('where the English says goggles, every language says protective glasses', () => {
  const count = list => { let seen = 0; for (const [name, S] of list) for (const k in S.en) if (/goggles/i.test(S.en[k])) for (const code in GOGGLES) if (S[code]) { seen++; assert.match(S[code][k], GOGGLES[code], `${name} ${code} ${k}`); } return seen; };
  const inLabs = count(labs), onPages = count(pages); assert.ok(inLabs > 200, 'only ' + inLabs + ' lines were found in the labs'); assert.ok(onPages >= 81, 'only ' + onPages + ' lines were found on the reading pages'); assert.ok(count(plans) >= 9, 'no line was found in the lesson plans');
});

// Students see this line when one answer of two is wrong. In Telugu and Tamil "all the answers are not right" can be read as "every answer is wrong"
test('the line for a wrong answer says that at least one is wrong, not that all are', () => {
  const ONE = { te: /కనీసం ఒక/, ta: /குறைந்தது ஒரு/ }, with1 = labs.filter(([, S]) => S.en.fbNot);
  assert.ok(with1.length >= 20, 'only ' + with1.length + ' labs were found');
  for (const [name, S] of with1) for (const code in ONE) assert.match(S[code].fbNot, ONE[code], `${name} ${code}`);
});

// A strong acid splits up fully in water, however little of it there is. So for how much is dissolved the English says concentrated and dilute, never strong and weak.
// CBSE calls the grams in a litre of permanganate its strength, so that answer keeps the name.
test('the English does not call a solution strong or weak when it means concentrated or dilute', () => {
  const WHAT = '(sugar|salt|solution|liquid|soap|peroxide|iodide|permanganate|bottle)s?', WORD = '(strong|weak)(er|est)?';
  const BAD = new RegExp([`\\b${WORD} ${WHAT}\\b`, `\\bstrength of (the |a |an )?(\\w+ )?(${WHAT}|X)\\b(?! \\(g/L\\))`, `\\b${WHAT} (is|are|gets?) (still |equally |more |as )?${WORD}\\b`, '\\b(solution|peroxide|bottle)s? weakens?\\b', `\\bhow strong (is )?(the |an? )?(old )?${WHAT}\\b`, '\\bsolutions? of (the same|different) strength'].join('|'), 'i');
  for (const bad of ['in strong sugar solution', 'the stronger solution', 'the strength of the solution', 'The solution is stronger than', 'Strength of X = 0.100 mol/L', 'the strength of the iodide', 'Strength of hydrogen peroxide', 'Weak peroxide has less in it', 'Hydrogen peroxide gets weaker', 'an old bottle is weaker than its label says', 'How strong is an old bottle?', 'how strong the bottle still is', 'A bottle weakens with time']) assert.match(bad, BAD);
  const site = [['site', JSON.parse(fs.readFileSync(path.join(root, 'offlinelabs-site/src/strings.json'), 'utf8'))]];
  for (const [name, S] of [...labs, ...pages, ...plans, ...site]) for (const k in S.en) assert.doesNotMatch(String(S.en[k]), BAD, `${name} ${k}`);
});

// CBSE writes sulphur, sulphate and sulphuric. A student should not meet two spellings of one substance on the site
test('the English spells sulphur and its compounds with ph', () => {
  const site = [['site', JSON.parse(fs.readFileSync(path.join(root, 'offlinelabs-site/src/strings.json'), 'utf8'))]], build = fs.readFileSync(path.join(root, 'offlinelabs-site/build.js'), 'utf8').split('\n').filter(l => /^\s*about:/.test(l));
  const words = v => typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(words) : []; let seen = 0;
  const check = (name, list) => { for (const s of list) { seen += (s.match(/sulph/gi) || []).length; assert.doesNotMatch(s, /sulf/i, name); } };
  for (const [name, S] of [...labs, ...pages, ...plans, ...site]) check(name, words(S.en));
  check('build.js', build); assert.ok(build.length > 40 && seen > 400, `only ${seen} words in ${build.length} descriptions`);
});
