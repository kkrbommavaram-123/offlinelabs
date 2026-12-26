# Making organic compounds: notes

`node synthesis-lab/build.js` makes `dist/synthesis-lab.html` (one offline file). `node --test synthesis-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: what each bench shows, the molar masses, the melting points and the equations. No page code and no text.
- `src/practicals.js`: the four practicals, their hidden values, what a student can write down, and the marking.
- `src/draw.js`: the four benches. Before a test starts, the picture is the same for every hidden sample, so it gives nothing away (`test/draw.test.js`).
- `src/app.js`: the controls, the notebook, Practical Mode and the Discover puzzles.

Teacher test numbers: 360 (dibenzalacetone), 361 (which compounds can condense), 362 (acetanilide), 363 (iodoform).

## The rules behind the benches

- **Dibenzalacetone.** One propanone reacts with two benzaldehydes. The hidden values are the mass of propanone (1.0 to 2.0 g) and the yield (60 to 85 %). With 4 mol of propanone for 1 mol of benzaldehyde the reaction mostly stops at benzalacetone, shown as an oil. With 4 mol of benzaldehyde for 1 mol of propanone the solid is sticky. Washed crystals are liquid at 107 °C, pure ones at 111 °C.
- **Which compounds can condense.** Propanone and acetophenone have hydrogen on the carbon next to C=O and give a yellow solid with benzaldehyde. Benzophenone and 2,2-dimethylpropanal have none and give no solid. X is one of three aldehydes and Y one of three ketones. The melting point of the product of X with Y names both, because all nine values are at least 5 °C apart.
- **Acetanilide.** 4, 5, 6 or 7 g of aniline and 3 to 9 g of ethanoic anhydride. The substance that is used up first sets the mass. The hidden values are the mass of aniline and the yield (55 to 80 %). The student finds the smallest mass of anhydride that uses up all the aniline.
- **Iodoform.** Bottles P and Q hold propan-1-ol and propan-2-ol, R and S hold pentan-2-one and pentan-3-one, in a hidden order. Then iodoform is made from 7 to 10 g of iodine with more than enough propanone and alkali: 3 I₂ give 1 CHI₃.

## How a practical is marked

An answer counts as proved only when the student's own right notes leave no other answer. If one is missing, the lab names the test that would settle it. "Everything right" is only said when no note is wrong. A yield is right within 2 points (1.5 for acetanilide, where working with the substance left over is only 2.3 points off in the closest case), the mass of benzaldehyde within 3 %, and the melting point within 2 °C. A reading of the balance may be rounded to 0.1 g, and one of the thermometer may be 1.5 °C off. Typical slips have a sentence of their own, such as equal masses instead of moles, only one benzaldehyde for each propanone, or a fraction that is upside down.

## Sources

- Exam lists: CBSE Class 12 Chemistry, "Preparation of organic compounds": acetanilide, dibenzalacetone, p-nitroacetanilide, aniline yellow or 2-naphthol aniline dye. JEE Main, practical chemistry: acetanilide, p-nitroacetanilide, aniline yellow, iodoform.
- Dibenzalacetone: Organic Syntheses, Coll. Vol. 2, p. 167 (2 mol : 1 mol, 20 to 25 °C, added in two halves; crude 104 to 107 °C, pure 110 to 111 °C; more benzaldehyde makes the product sticky, more acetone favours benzalacetone); ChemSpider SyntheticPages 771 (110 to 112 °C); Jasperse, Minnesota State University Moorhead.
- NCERT Class 12 laboratory manual, unit 10, for dibenzalacetone and acetanilide. **For a teacher:** its volumes for dibenzalacetone (3.2 mL of benzaldehyde, 2.3 mL of acetone) are about 1 mol to 1 mol. The equation and Organic Syntheses need 2 to 1, and the lab teaches 2 to 1.
- The nine melting points of the products: Boston College, Experiment 17, "Identification of an Unknown Aldehyde and an Unknown Ketone"; the "Aldol Condensation Puzzle" has the same table. It gives 113 °C for dibenzalacetone, and the lab uses 111 °C, as the other sources do.
- α-Hydrogen and the Cannizzaro reaction: NCERT Class 12 Chemistry, unit 12, exercise 12.7.
- Acetanilide: 114 °C (Vedantu), 113 to 114 °C (Nicolaus Copernicus University, which also adds zinc dust). Zinc keeps aniline from being oxidised: Vedantu, BYJU'S. Solubility 0.53 g at 0 °C and 5.5 g at 100 °C in 100 g of water: University of California, Santa Cruz.
- Iodoform, which compounds give it and how it is done: chemguide.co.uk. 393.73 g/mol, 119 °C: Wikipedia.

## Simplifications and open guesses

- Guesses of our own: all yields; what exactly 4 mol to 1 mol looks like, both ways; the colours; how little solid ethanoic acid alone gives after 15 minutes. The lab says "hardly any", and asks what turns *most* of the aniline into acetanilide. That the acid is much slower than the anhydride is not in doubt, but no source was found with this time. **For a teacher:** please look at this one first.
- Propanone and iodine also react without alkali, but slowly. The lab does not show this.
- Benzalacetophenone (chalcone) is shown only as a yellow solid. Its low melting point, about 57 °C, is not used.
- Benzophenone is a solid. It is dissolved in ethanol for the test, so the step is called "Test a compound", not "Test a liquid".
- Some compounds give iodoform only when they are warmed. The lab warms every tube.
- All results come in seconds. Real crystals need hours to form and to dry.
- Melting points are shown as one value, when all of the solid is liquid. Real samples melt over a range, and impure ones over a wide range.
- Not covered: p-nitroacetanilide and aniline yellow. The azo dye bench is in `organic-lab/`.
- For a chemistry teacher: the guesses above and the words for the colours.
- All languages except English are machine drafts.
