# Making gases: notes for whoever changes this lab

- `src/kernel.js`: what the balance, the syringe, the test papers, the jars and the measuring cylinder show on the three benches. No page code and no text.
- `src/practicals.js`: the three practicals, their hidden values and the marking. An answer is proved only when the notes hold the readings that it needs. A reading that is taken again replaces the older one.
- `src/draw.js`: the benches. `src/app.js`: the page. `build.js` packs code and text (`shared/pack.js`).

## What it covers

- KCSE: prepare hydrogen, oxygen, carbon dioxide, ammonia, chlorine, hydrogen chloride and sulfur dioxide, dry and collect them. The syllabus we read is an unofficial copy.
- WAEC: laboratory preparation, collection and drying of the same gases. Also an unofficial copy.
- Not on the Cambridge IGCSE and CBSE pages: we did not find these preparations in their practical lists.
- The test tubes lab has the tests that identify a gas. This lab has making, weighing, collecting and drying.

## Where the facts come from

- **Reagents and collection.** [Doc Brown](https://fmea.docbrown.info/page13/ChemicalTests/GasPreparation.htm), [RSC](https://edu.rsc.org/resources/generating-collecting-and-testing-gases/693.article).
- **Ammonia.** Dried over quicklime, collected with the mouth of the jar down, and not dried with sulfuric acid, because they react ([WAEC marking scheme](https://waeconline.org.ng/e-learning/Chemistry/chem226nq5.html)). Calcium chloride forms CaCl₂·8NH₃ with it.
- **Solubility.** g in 100 g of water at 20 °C from Kaye and Laby ([table](https://www.wiredchemist.com/chemistry/data/solubilities-gases)), turned into mL with 24 055 mL/mol. `test/kernel.test.js` repeats the sum. The value for hydrogen chloride (72 g in 100 g) was not found in a source that we opened. It decides nothing: all of the gas dissolves from 5 mL per mL of water up.
- **Weighing a gas.** Closed syringe, plunger pinned out, balance set to zero ([RSC](https://edu.rsc.org/experiments/determining-relative-molecular-mass-by-weighing-gases/832.article)). With an empty syringe of the same size, the push of the air is the same both times.
- **Molar volume.** 24 000 mL at room temperature, as in Cambridge IGCSE. Air 28.96 g/mol.
- **Oxygen.** 2H₂O₂ → 2H₂O + O₂, so 1 mL of a 1 mol/L solution gives 12 mL.

## Our own settings

- The flask gives just one jar of gas. Over water, "all" means that at least 75 mL of 100 mL would be left after shaking with 20 mL of water, and "some" at least 5 mL. So chlorine fills only a part of the jar. Many books collect it over salt water or with the mouth of the jar up.
- In an empty jar a gas must differ from air by more than 20 % to fill the jar. So oxygen (10 % heavier) fills a part only. Some books accept it with the mouth of the jar up.
- Sulfur dioxide and hydrogen chloride dissolve completely in 20 mL of water, and ammonia too.
- Drying agents work completely and never fill up. Damp gas always leaves drops on the cold glass.
- Hydrogen chloride is left out of the drying bench: from concentrated sulfuric acid it comes out nearly dry. The hydrogen chloride that comes with chlorine is named in a viva question only.
- The first bubbles are air from the flask. The flask has about 30 mL of air. The later gas always relights the splint.
- Water vapour over the water (about 2 mL in 100 mL) is left out, and the page says so.
- Hidden strength of the peroxide: 0.3 to 0.8 mol/L. The colours of the gases are stronger than in reality.

## Choices

- Hydrogen is drawn as a small tube of the gas that burns at its mouth, not as a splint inside the jar: in pure hydrogen a splint goes out.
- Two gases count as told apart only when the syringe or the balance can show the difference: more than twice the error that a reading may have. So shaking alone does not tell oxygen from hydrogen.
- When every reading was accepted, a number that follows from them is right, also where it lies outside the usual limit.
- P, Q and R are always three different gases, one lighter and one heavier than air. Any way that fills the whole jar counts.
- Teacher test numbers 125, 126 and 127, which were free. With them all of 1 to 127 are taken. For the numbers above 127 see `CLAUDE.md`.
- The printed sheet shows the drying readings as a table with one line for each mixture, because up to 50 readings do not fit on a page.
- Hidden ranges are chosen so that the mistakes named in `slips` never give a right answer. `test/practicals.test.js` checks this.
- The French text avoids "nulle part": the test for the printed sheet looks for the word "null".

## Not checked

- No chemistry teacher has tried the lab. The nine translations are machine drafts. No real phone and no Safari.
