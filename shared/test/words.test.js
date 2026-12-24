// Words that must not get lost in a translation, in every lab. Run: node --test shared/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '../..');
const labs = fs.readdirSync(root).filter(d => fs.existsSync(path.join(root, d, 'src/strings.json')) && d.endsWith('-lab')).map(d => [d, JSON.parse(fs.readFileSync(path.join(root, d, 'src/strings.json'), 'utf8'))]);

// Ordinary glasses do not keep acid or alkali out of the eyes
const GOGGLES = { hi: /सुरक्षा चश्म/, te: /రక్షణ (కళ్లద్దా|కళ్ళద్దా)/, ta: /பாதுகாப்புக் கண்ணாடி/, bn: /(সুরক্ষা|নিরাপত্তা) চশমা/, ar: /نظار(ات|ة) واقية/, es: /gafas de (protección|seguridad)/i, fr: /lunettes de (protection|sécurité)/i, pt: /óculos de (proteção|segurança)/i, sw: /miwani ya (kinga|usalama)/i };
test('where the English says goggles, every language says protective glasses', () => {
  let seen = 0;
  for (const [lab, S] of labs) for (const k in S.en) if (/goggles/i.test(S.en[k])) for (const code in GOGGLES) if (S[code]) { seen++; assert.match(S[code][k], GOGGLES[code], `${lab} ${code} ${k}`); }
  assert.ok(seen > 200, 'only ' + seen + ' lines were found');
});
