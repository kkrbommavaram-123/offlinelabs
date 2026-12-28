# Making organic compounds: notes

`node synthesis-lab/build.js` makes `dist/synthesis-lab.html` (one offline file). `node --test synthesis-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: what each bench shows, the molar masses, the melting points and the equations. No page code and no text.
- `src/practicals.js`: the six practicals, their hidden values, what a student can write down, and the marking.
- `src/draw.js`: the six benches. Before a test starts, the picture is the same for every hidden sample, so it gives nothing away (`test/draw.test.js`).
- `src/app.js`: the controls, the notebook, Practical Mode and the Discover puzzles.

Teacher test numbers: 360 (dibenzalacetone), 361 (which compounds can condense), 362 (acetanilide), 363 (iodoform), 364 (p-nitroacetanilide), 365 (aniline yellow).

## The rules behind the benches

- **Dibenzalacetone.** One propanone reacts with two benzaldehydes. The hidden values are the mass of propanone (1.0 to 2.0 g) and the yield (60 to 85 %). With 4 mol of propanone for 1 mol of benzaldehyde the reaction mostly stops at benzalacetone, shown as an oil. With 4 mol of benzaldehyde for 1 mol of propanone the solid is sticky. Washed crystals are liquid at 107 °C, pure ones at 111 °C.
- **Which compounds can condense.** Propanone and acetophenone have hydrogen on the carbon next to C=O and give a yellow solid with benzaldehyde. Benzophenone and 2,2-dimethylpropanal have none and give no solid. X is one of three aldehydes and Y one of three ketones. The melting point of the product of X with Y names both, because all nine values are at least 5 °C apart.
- **Acetanilide.** 4, 5, 6 or 7 g of aniline and 3 to 9 g of ethanoic anhydride. The substance that is used up first sets the mass. The hidden values are the mass of aniline and the yield (55 to 80 %). The student finds the smallest mass of anhydride that uses up all the aniline.
- **Iodoform.** Bottles P and Q hold propan-1-ol and propan-2-ol, R and S hold pentan-2-one and pentan-3-one, in a hidden order. Then iodoform is made from 7 to 10 g of iodine with more than enough propanone and alkali: 3 I₂ give 1 CHI₃.
- **p-Nitroacetanilide.** 3.0 to 5.0 g of acetanilide with more than enough nitric acid. The hidden values are the mass, the yield (50 to 75 %) and which of the powders A and B is the para compound. Acetanilide gives a pale yellow solid, aniline a dark, sticky mass. The para compound (215 °C) comes out of cold ethanol, the ortho compound (93 °C) stays dissolved. The list on the page gives both melting points, so the melting point of one powder names both.
- **Aniline yellow.** 2.0 to 4.0 g of aniline become the diazonium salt, which is mixed with more than enough aniline. With sodium ethanoate (pH 4 to 5) a yellow solid comes out, with extra hydrochloric acid none. This first solid is diazoaminobenzene (98 °C). Warmed with aniline hydrochloride at 40 to 45 °C it rearranges into aniline yellow (125 °C). Both have the same formula, so the full mass is the same: one dye for each diazonium ion. The yield (40 to 65 %) counts from the aniline to the dye.

## How a practical is marked

An answer counts as proved only when the student's own right notes leave no other answer. If one is missing, the lab names the test that would settle it. "Everything right" is only said when no note is wrong. A yield is right within 2 points (1.5 for acetanilide, where working with the substance left over is only 2.3 points off in the closest case), the mass of benzaldehyde within 3 %, and the melting point within 2 °C. A reading of the balance may be rounded to 0.1 g, and one of the thermometer may be 1.5 °C off. Typical slips have a sentence of their own, such as equal masses instead of moles, only one benzaldehyde for each propanone, or a fraction that is upside down.

## Sources

- Exam lists: CBSE Class 12 Chemistry, "Preparation of organic compounds": acetanilide, dibenzalacetone, p-nitroacetanilide, aniline yellow or 2-naphthol aniline dye. JEE Main, practical chemistry: acetanilide, p-nitroacetanilide, aniline yellow, iodoform.
- Dibenzalacetone: Organic Syntheses, Coll. Vol. 2, p. 167 (2 mol : 1 mol, 20 to 25 °C, added in two halves; crude 104 to 107 °C, pure 110 to 111 °C; more benzaldehyde makes the product sticky, more acetone favours benzalacetone); ChemSpider SyntheticPages 771 (110 to 112 °C); Jasperse, Minnesota State University Moorhead.
- NCERT Class 12 laboratory manual, unit 10, for dibenzalacetone and acetanilide. **For a teacher:** its volumes for dibenzalacetone (3.2 mL of benzaldehyde, 2.3 mL of acetone) are about 1 mol to 1 mol. The equation and Organic Syntheses need 2 to 1, and the lab teaches 2 to 1.
- The nine melting points of the products: Boston College, Experiment 17, "Identification of an Unknown Aldehyde and an Unknown Ketone"; the "Aldol Condensation Puzzle" has the same table. It gives 113 °C for dibenzalacetone, and the lab uses 111 °C, as the other sources do.
- p-Nitroacetanilide: NCERT Class 12 laboratory manual, unit 10 (2 g of acetanilide in glacial ethanoic acid and concentrated sulphuric acid, the nitrating mixture added below 10 °C, then onto crushed ice; the ortho compound is yellow and stays in the ethanol). 214 to 216 °C: Nicolaus Copernicus University and Vedantu. o-Nitroacetanilide 91 to 94 °C: TCI. Why aniline is protected first, tar and the meta compound: NCERT Class 12 Chemistry, unit 13; 51 % para, 47 % meta and 2 % ortho from aniline: Allen.
- Aniline yellow: NCERT Class 12 laboratory manual, unit 10 (diazoaminobenzene, aniline and aniline hydrochloride at 40 to 45 °C for about an hour, weakly acidic). 123 to 126 °C, 197.24 g/mol, may cause cancer: Sigma-Aldrich; BYJU'S (pH 4 to 5, the same melting point). Diazoaminobenzene 98 °C, decomposes at about 130 °C and explodes when heated to 150 °C, reasonably anticipated to be a human carcinogen: US National Toxicology Program (the explosion also in CAMEO Chemicals, NOAA; Nicolaus Copernicus University gives 90 to 91 °C). First made in 1861, sold from 1864: Wikipedia.
- α-Hydrogen and the Cannizzaro reaction: NCERT Class 12 Chemistry, unit 12, exercise 12.7.
- Acetanilide: 114 °C (Vedantu), 113 to 114 °C (Nicolaus Copernicus University, which also adds zinc dust). Zinc keeps aniline from being oxidised: Vedantu, BYJU'S. Solubility 0.53 g at 0 °C and 5.5 g at 100 °C in 100 g of water: University of California, Santa Cruz.
- Iodoform, which compounds give it and how it is done: chemguide.co.uk. 393.73 g/mol, 119 °C: Wikipedia.
- Reading page "Condensation reactions": what a condensation is, and water at every link of a protein: LibreTexts, Organic Chemistry, 5.3 Condensation Reactions. Nylon and polyesters are condensation polymers: Royal Society of Chemistry. How much forms and why the crystals stick: the sources for dibenzalacetone above.
- Reading page "The iodoform test": CH₃CO and CH₃CH(OH), warming when no solid shows, three H atoms replaced and then a split by OH⁻: chemguide.co.uk. Ethanol gives the solid, methanol does not: Royal Society of Chemistry, "A test to distinguish between ethanol and methanol". Ethanoic acid gives none, because the alkali turns it into ethanoate: KCET question and solution at exambro.app; also BHU 1995 at SATHEE, IIT Kanpur. The page works out 3.9 g from 7.6 g of iodine with the molar masses of the lab.

- Reading page "Acetanilide from aniline": 1 g dissolves in 185 mL of water and in 20 mL of boiling water: Merck Index (at drugfuture.com), Phoenix College; Sigma-Aldrich gives 5 g/L, OECD SIDS 4 g/L at 20 °C, Wikipedia less than 0.56 g in 100 mL at 25 °C. University of Massachusetts has 5 g at 99 °C. The page rounds to 0.5 g and 5 g. **For a teacher:** the value of 0.53 g at 0 °C (University of California, Santa Cruz, see above) is probably one for room temperature. Then boiling water dissolves more than ten times as much as ice-cold water, and the viva answer in the lab says "about ten times". Sold against fever from 1886 as Antifebrin: Smithsonian National Museum of American History; it harms the blood and was replaced by paracetamol, which has one more –OH on the ring: US National Institutes of Health (NCATS), University of Bristol. "About 15 minutes" is the time in the lab.
- Reading page "p-Nitroacetanilide": the ortho compound dissolves better in ethanol: Mustansiriyah University, West Virginia University. Why mostly para: the same, and University of Missouri. A second –NO₂ group when it gets warm: Ankara University (polynitro compounds, below 10 °C). 51 % para, 47 % meta, 2 % ortho from aniline: NCERT Class 12, in several question banks. Protecting –NH₂ when amino acids are joined: PubMed 31879921. The tape on the window is our own picture.
- Reading page "Aniline yellow": first made in 1861: CAMEO, Museum of Fine Arts Boston; Wikipedia (sold from 1864). Azo dyes are more than half of all dyes: Heliyon 2020 (PMC7002841, "more than 60 %"), RSC Advances 2022 ("over 50 %"). Phenol gives an orange dye and 2-naphthol an orange-red one: NCERT Class 12 and LibreTexts (it calls the first one yellow-orange). Azobenzene takes up light best at 316 nm (Beilstein Journal of Organic Chemistry 9, 1) or 310 nm (Shimane University); the page says about 315 nm. Its amino compound does so at 380 nm: Shimane University. Methyl orange turns red in acid: the titration lab.

## Simplifications and open guesses

- Guesses of our own: all yields; what exactly 4 mol to 1 mol looks like, both ways; the colours; how little solid ethanoic acid alone gives after 15 minutes. The lab says "hardly any", and asks what turns *most* of the aniline into acetanilide. That the acid is much slower than the anhydride is not in doubt, but no source was found with this time. **For a teacher:** please look at this one first.
- Guesses of our own for the two newer benches: both yields, the colours, how dark and sticky the mass from aniline looks, and "no solid" with extra hydrochloric acid. In a real test tube a little solid may still come out. **For a teacher:** please look at this one too.
- Diazoaminobenzene can also turn into the dye slowly in acid without warming, and warming it too strongly gives tar. The lab shows only the two solids.
- The nitration of acetanilide gives a little of the ortho compound. The yield in the lab is that of the para compound after it is crystallised.
- Propanone and iodine also react without alkali, but slowly. The lab does not show this.
- Benzalacetophenone (chalcone) is shown only as a yellow solid. Its low melting point, about 57 °C, is not used.
- Benzophenone is a solid. It is dissolved in ethanol for the test, so the step is called "Test a compound", not "Test a liquid".
- Some compounds give iodoform only when they are warmed. The lab warms every tube.
- All results come in seconds. Real crystals need hours to form and to dry.
- Melting points are shown as one value, when all of the solid is liquid. Real samples melt over a range, and impure ones over a wide range.
- The fifth compound of the CBSE list, 2-naphthol aniline dye, is in `organic-lab/`.
- For a chemistry teacher: the guesses above and the words for the colours.
- All languages except English are machine drafts.
