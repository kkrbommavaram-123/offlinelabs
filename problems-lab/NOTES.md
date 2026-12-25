# Titration problems: notes

`node problems-lab/build.js` makes `dist/problems-lab.html` (one offline file). `node --test problems-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: what is in the flask, its pH or voltage, its colour, and the exact end points. No page code and no text.
- `src/practicals.js`: the seven practicals, their hidden values, the set-ups, the answers and the typical mistakes.
- `src/draw.js`: the burette, the lens, the flask and the balance.
- `src/app.js`: the controls, Explore Mode, Practical Mode, the feedback and the Discover puzzles.

Teacher test numbers: 144 to 150.

## The rules behind the flask

- **Acids and bases.** The pH is found from the exact balance of charges, with every step of every weak acid. 25.0 mL from the pipette and 15 mL of rinsing water are in the flask at the start.
- **Hydrates of sodium carbonate.** Only the three that are known as crystals: 1, 7 and 10 molecules of water.
- **Limestone.** 1.3 g in 50.0 mL of 1.00 mol/L HCl, made up to 250 mL. With 65 to 88 % of calcium carbonate, the acid used is never equal to the acid left over. Otherwise a student who mixes them up would get the right answer.
- **Calcium hydroxide.** Its solubility lies on straight lines between table values from 0 to 40 °C. The hidden value is the temperature.
- **Carbonate with hydrogencarbonate.** V₁ and V₂ both count from the first reading. Phenolphthalein first, then methyl orange.
- **Iodine.** Electrons are counted. Starch that is added too early holds on to some iodine and lets it go slowly.
- **Iron(II) with dichromate.** The voltage follows the Nernst equation, and the indicator follows the voltage. Without phosphoric acid the violet comes a little early.

## How a practical is marked

At least three trials. The first one is the rough one and never counts. Two others must agree within 0.10 mL, and within 0.20 mL at the first of two end points. "Good" is within 1.5 % (2 % for the ratio of moles, 4 % and 10 % for the mixture). A whole number is right or wrong. If the arithmetic follows neither from the student's own line nor from the mean of the trials, the feedback names the slip, and the work is never "good".

## Sources

- Exam lists: WAEC Chemistry syllabus (copy at myschoolgist); KCSE Chemistry syllabus (copy at blogs.ubc.ca/dadaab), which has the dichromate titration but does not use the word basicity.
- Hydrates of sodium carbonate, and that washing soda loses water in dry air: Wikipedia, "Sodium carbonate".
- Solubility of calcium hydroxide (0.189, 0.182, 0.173, 0.160 and 0.141 g in 100 mL at 0, 10, 20, 30 and 40 °C): Wikipedia "Solubility table". Other tables give about 1.65 g/L at 20 °C. No mark depends on it, because the lab compares with its own value.
- pKa values: Truman State University and LibreTexts, table E1. Lactic acid (3.86): Wikipedia.
- Two end points of a carbonate mixture: NPTEL.
- Back titration of calcium carbonate: Royal Society of Chemistry (1.0 to 1.5 g, 50 mL of 1.00 mol/L HCl).
- Dichromate and iron(II), phosphoric acid, green to violet: LibreTexts, General Chemistry Laboratory 3.08. The indicator changes at 0.85 V, and starch is added near the end: LibreTexts, Analytical Chemistry, redox titrations.
- Dichromate is poisonous and can cause cancer: Royal Society of Chemistry and a safety data sheet of the University of Puerto Rico.
- Citric acid gives three H⁺ to sodium hydroxide: University of Waterloo.

## Simplifications and open guesses

- Guesses of our own: how much iodine early starch holds (3 %) and how fast it lets go (15 s), the limit for "too early", the formal potentials of iron (0.61 and 0.68 V) and dichromate (1.1 V), all colours, the limits for "good" and "fair", concentrations and masses.
- Solutions are ideal, at 25 °C, and mixed at once. No carbon dioxide escapes in the carbonate titrations.
- In a real flask the blue comes back some minutes after the iodine end point. The viva says so, the flask does not show it.
- For a chemistry teacher: the guesses above, and whether the masses and concentrations are what the exam uses.
- All languages except English are machine drafts.
