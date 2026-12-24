// Words that must not get lost in a translation, in every lab and on every reading page. Run: node --test shared/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '../..');
const labs = fs.readdirSync(root).filter(d => fs.existsSync(path.join(root, d, 'src/strings.json')) && d.endsWith('-lab')).map(d => [d, JSON.parse(fs.readFileSync(path.join(root, d, 'src/strings.json'), 'utf8'))]);
const reading = path.join(root, 'offlinelabs-site/src/read'), pages = fs.readdirSync(reading).filter(f => f.endsWith('.json')).map(f => ['reading page ' + f, JSON.parse(fs.readFileSync(path.join(reading, f), 'utf8'))]).filter(([, S]) => S.en);

// Ordinary glasses do not keep acid or alkali out of the eyes
const GOGGLES = { hi: /सुरक्षा चश्म/, te: /రక్షణ (కళ్లద్దా|కళ్ళద్దా)/, ta: /பாதுகாப்புக் கண்ணாடி/, bn: /(সুরক্ষা|নিরাপত্তা) চশমা/, ar: /نظار(ات|ة) واقية/, es: /gafas de (protección|seguridad)/i, fr: /lunettes de (protection|sécurité)/i, pt: /óculos de (proteção|segurança)/i, sw: /miwani ya (kinga|usalama)/i };
test('where the English says goggles, every language says protective glasses', () => {
  const count = list => { let seen = 0; for (const [name, S] of list) for (const k in S.en) if (/goggles/i.test(S.en[k])) for (const code in GOGGLES) if (S[code]) { seen++; assert.match(S[code][k], GOGGLES[code], `${name} ${code} ${k}`); } return seen; };
  const inLabs = count(labs), onPages = count(pages); assert.ok(inLabs > 200, 'only ' + inLabs + ' lines were found in the labs'); assert.ok(onPages >= 81, 'only ' + onPages + ' lines were found on the reading pages');
});
