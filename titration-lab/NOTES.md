# Titration lab v2: notes

Built on the uploaded file (kept in `reference/uploaded-original.html`). Build: `node build.js` → `dist/titration-lab.html` (about 128 KB, one file, works offline). Tests: `node --test test/kernel.test.js` (11 pass).

## Layout
- `src/kernel.js`: chemistry only (charge balance, any number of pKa values, indicator colour). No DOM.
- `src/app.js`: renderer, controls, Practical Mode. Calls the kernel for every pH.
- `src/strings.json`: all UI text in en, te, hi, es. Inlined as a JSON block.
- `src/shell.html`: markup and CSS.

## Guesses to check with teachers
- Target: CBSE, Hindi first (decided by How, 2026-12-21). Practical Mode = CBSE Class XI acid-base practicals (2026-27 syllabus): NaOH vs standard oxalic acid (phenolphthalein), HCl vs standard Na2CO3 (methyl orange). Unknown is in the burette; n1M1V1 = n2M2V2.
- 10.00 mL pipette, 0.100 M standards, unknown 0.08-0.12 M (guesses; schools vary, some use M/20).
- Hindi text uses NCERT lab terms (अनुमापन, पाठ्यांक, समवर्ती पाठ्यांक, अंत्य बिंदु, तुल्यांक बिंदु) but needs a Hindi-medium chemistry teacher to check.
- Parallax size: 0.2 mL reading error at full eye offset.
- Indicator colours are hand-tuned absorbances, not measured spectra.
- "Indicator works" means it changes colour within 1% of the titre (or 0.1 mL).
- Concordant means within 0.10 mL.
- pH points in Practical Mode are logged at the true titre (to 0.01 mL), not a student-read value.
- Ideal solution (no activity coefficients), 25 °C, no CO2 from air.
- New te/hi/es strings are machine-quality drafts: need a native speaker. Telugu and Hindi rendering was not checked on a real phone (the test machine has no Indic fonts).
