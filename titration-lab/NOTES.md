# Titration lab v2: notes

Built on the uploaded file (kept in `reference/uploaded-original.html`). Build: `node build.js` → `dist/titration-lab.html` (about 170 KB, one file, works offline). Tests: `node --test test/kernel.test.js` (kernel) and `test/strings.test.js` (translations).

## Layout
- `src/kernel.js`: chemistry only (charge balance, any number of pKa values, indicator colour). No DOM.
- `src/app.js`: renderer, controls, Practical Mode. Calls the kernel for every pH.
- `src/strings.json`: all UI text in en, hi, te, ta, bn, ar, es. The language list and right-to-left handling are in `../shared/i18n.js`. Inlined as a JSON block.
- `src/shell.html`: markup and CSS.

## Guesses to check with teachers
- Target: CBSE. English is the default language (How, 2026-12-22; it was Hindi before). Practical Mode = CBSE Class XI acid-base practicals (2026-27 syllabus): NaOH vs standard oxalic acid (phenolphthalein), HCl vs standard Na2CO3 (methyl orange). Unknown is in the burette; n1M1V1 = n2M2V2.
- 10.00 mL pipette, 0.100 M standards, unknown 0.08-0.12 M (guesses; schools vary, some use M/20).
- Hindi text uses NCERT lab terms (अनुमापन, पाठ्यांक, समवर्ती पाठ्यांक, अंत्य बिंदु, तुल्यांक बिंदु) but needs a Hindi-medium chemistry teacher to check.
- Parallax size: 0.2 mL reading error at full eye offset.
- Indicator colours are hand-tuned absorbances, not measured spectra.
- "Indicator works" means it changes colour within 1% of the titre (or 0.1 mL).
- Concordant means within 0.10 mL.
- The feedback on readings and end points uses the two trials that agree, not the rough one. A V₂ more than 0.1 mL from their mean is pointed out.
- An indicator belongs to the equivalence point nearest in volume to where it changes (methyl red with oxalic acid: the second, though it is a poor choice).
- Praise ("lab-grade work") needs an answer that follows from the student's own trials (`proved` in `src/kernel.js`): two trials that agree, each titre within 0.12 mL of what the burette gave, V₂ within 0.1 mL of their mean, the right ratio, and a sum right to 1%. The limits are guesses: a careful student is within 0.05 mL, and 1% allows an answer with three figures.
- NCERT asks for concordant readings, and some copies of the manual ask for three. The lab accepts two.
- Trial 1 is the rough one and never counts as concordant, so a student needs at least three trials.
- Phenolphthalein is taken to change to the eye at pH 8.3 (first faint pink), although the middle of its range is 9.3.
- pH points in Practical Mode are logged at the true titre (to 0.01 mL), not a student-read value.
- Ideal solution (no activity coefficients), 25 °C, no CO2 from air.
- All translations are machine-quality drafts: each needs a native-speaking chemistry teacher. Layout was checked in Chrome with Noto fonts at phone and desktop width, not on a real phone.
- Arabic uses Western digits (0-9) and Latin units and symbols (mL, M, pH). The apparatus and graph are not mirrored.
- The liquid in the flask is drawn as if 22 mL were added, so a 10 mL sample is deep enough to show its colour. The volume used in the chemistry is not changed.
- The magnetic stirrer replaces swirling by hand. The white card behind the flask stands in for the white tile.
