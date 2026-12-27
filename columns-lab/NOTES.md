# Column chromatography: notes

`node columns-lab/build.js` makes `dist/columns-lab.html` (one offline file). `node --test columns-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: how far each compound moves on silica, when it leaves a column, what each tube holds, and what a plate of the reaction shows. No page code and no text.
- `src/practicals.js`: the five practicals, their hidden values, what a student can write down, and the marking.
- `src/draw.js`: the plate, the column with its recorder, and the ten tubes. Before a test starts, the picture is the same for every hidden sample, so it gives nothing away (`test/draw.test.js`).
- `src/app.js`: the controls, the notebook, Practical Mode and the Discover puzzles.

Teacher test numbers: 343 to 347. Paper chromatography is in `mixtures-lab`, and leaf pigments are in the plants lab; they are not repeated here.

## The rules behind the benches

- **One rule for plates and columns.** k is the time on the silica divided by the time in the solvent, and it falls as a power of the share of ethyl acetate: k = (half ÷ share)^1.3. On a plate Rf = 1 ÷ (1 + k). The same compound leaves a column after V = V₀ ÷ Rf, where V₀ is the liquid that the packed column holds. So the highest spot always leaves first.
- **A tablet on a plate.** The four known substances and the tablet stand on one plate. The spots have no colour; they show only under a UV lamp or in iodine vapour. The ruler may be read 1.5 mm too high or too low, and Rf is right within 0.04.
- **The solvent.** The lower spot is the product. The best of five mixes gives it an Rf from 0.2 to 0.35. In the best mix it is 0.24 to 0.31, and in the mixes beside it the value lies clearly outside the range.
- **What leaves first.** X holds three of six compounds. Their order is the order of the sources below. Pairs on which sources differ (benzyl alcohol and aniline, benzyl alcohol and benzanilide) are never in one mixture.
- **Ten tubes.** 200 mg of ferrocene and acetylferrocene, 10 mL in each tube. V₀ is chosen so that exactly one tube holds both. The share of pure acetylferrocene is right within 1.6 percentage points.
- **A reaction.** Benzyl acetate becomes benzyl alcohol. The hidden value is the first plate without the starting material: 15, 20, 25 or 30 minutes.

## How a practical is marked

An answer counts as proved only when the student's own right notes leave no other answer. If one is missing, the lab names the test that would settle it. "Everything right" is only said when no note is wrong.

## Sources

- What is asked in India: JEE Main names adsorption, column and thin-layer chromatography. 7 January 2020, shift 2: benzanilide, aniline and acetophenone on silica leave in the order acetophenone, benzanilide, aniline. 11 April 2023: the highest spot leaves the column first. JEE Main 2022: thin-layer chromatography is adsorption chromatography (all three read at canvasclasses, not on the official papers).
- Rf of the painkillers on silica in ethyl acetate: Stevens Institute of Technology, a student report (caffeine 0.08, paracetamol 0.24, aspirin 0.45, ibuprofen 0.60). The Royal Society of Chemistry gives the same order, UV at 254 nm or iodine, a pencil line 1 cm from the bottom, a fume cupboard, and never to look into the lamp.
- Ferrocene (yellow, Rf 0.79) and acetylferrocene (orange, Rf 0.31), fractions checked on plates, put together, evaporated and weighed; both poisonous: University of Delaware. The yellow band first, then the orange one: also Thermo Fisher Scientific.
- Order on silica (hydrocarbons, esters, ketones, amines, alcohols): University of Wisconsin, thin-layer chromatography handout.
- Rf about 0.3 for a column, sand on top, no cracks, never let it run dry, the least solvent for the mixture, one spot from each fraction: University of Rochester, "Not Voodoo". Column volumes = 1 ÷ Rf: Biotage.
- Benzyl acetate with ethanol and potassium hydroxide, a plate every 5 minutes, finished after 20 minutes, three lanes with both in the middle one: L. Nichols, Organic Chemistry Lab Techniques (LibreTexts), 2.3B.
- Reading page "Following a reaction": the same chapter for the three lanes and for the end of a reaction (the spot of the starting material is gone). The Rf of 0.35 on the page is the lab's own value for benzyl alcohol in 31 % ethyl acetate, not a measured one.

## Simplifications and open guesses

- Guesses of our own: the share at which each of the six compounds, benzyl acetate and benzyl alcohol has Rf 0.5; the power 1.3; how sharp the peaks are (800 plates, a very well packed column; with 500, the feet of two peaks in the puzzle "Three peaks, please" still touched); the two compounds in the solvent practical; that 1 mg in a tube still gives a spot; how fast the reaction runs; and that the solvent never climbs exactly as far.
- A plate runs in seconds here, and in several minutes in a real lab. Real spots smear, and real peaks have tails.
- Rf values change with the plate, the damp in the air and the jar. The values of the tablet come from one report.
- The colours of the peaks in the third practical only tell them apart. The compounds have no colour.
- Sharper peaks than those of a school column are used in the third practical, so that no two peaks run into each other.
- All languages except English are machine drafts.
