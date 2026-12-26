# Making and purifying salts: notes

`node crystals-lab/build.js` makes `dist/crystals-lab.html` (one offline file). `node --test crystals-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: what each bench shows, the masses, the solubilities, the melting ranges and the equations. No page code and no text.
- `src/practicals.js`: the eight practicals, their hidden values, what a student can write down, and the marking.
- `src/draw.js`: the eight benches. Before a test starts, the picture is the same for every hidden sample, so it gives nothing away (`test/draw.test.js`).
- `src/app.js`: the controls, the notebook, Practical Mode and the Discover puzzles.

Teacher test numbers: 136 to 143.

## The rules behind the benches

- **Which method.** A table says what each method does for each of six salts. An excess of a solid works when the solid does not dissolve, a titration when the base dissolves, and mixing when the salt does not dissolve.
- **Copper sulfate.** 50.0 mL of sulfuric acid of 0.40, 0.55, 0.70 or 0.80 mol/L. The substance that is used up first sets the mass of crystals (CuSO₄·5H₂O, 249.7 g/mol).
- **Common salt.** 25.0 mL of sodium hydroxide and hydrochloric acid of 0.40 mol/L. The hidden values are the volume of acid (18 to 28 mL) and the first reading of the burette (0 to 3 mL).
- **Insoluble salt.** Barium sulfate or barium carbonate. Acid tells them apart. The wash water is free of chloride after 3 to 6 washes, and this is the hidden value.
- **Recrystallising.** Solubility at the hot temperature, at 20 °C and at 0 °C says how much dissolves and how much comes back. Alum and copper sulfate bring water of their own, and this is counted.
- **Melting points.** Mixtures are worked out as ideal ones: ln x = -H/R (1/T - 1/Tm). A mixture starts to melt at the eutectic point and is all liquid at the higher of the two curves. Urea and cinnamic acid both melt at 133 °C, so only a mixture tells them apart.
- **Mohr's salt and potash alum.** The two salts join in the ratio of their formula. The first mass is given, and the student finds the smallest second mass that uses it up.
- **Potassium iron(III) oxalate.** One mole of FeCl₃ gives one mole of K₃[Fe(C₂O₄)₃]·3H₂O. All the other substances are in excess. The mass is worked out for the salt without water, 162.2 g/mol, so the list of materials says "anhydrous". The source gives 3.5 g of "FeCl₃" and does not say which form. With as much FeCl₃·6H₂O, 270.3 g/mol, a student gets at most 60% of the mass that the lab works out.

## How a practical is marked

An answer counts as proved only when the student's own right notes leave no other answer. If one is missing, the lab names the test that would settle it. "Everything right" is only said when no note is wrong. A yield is right within 2 points, the volume of acid within 0.2 mL, the mass of salt within 3 %, and the melting point is right wherever a reading of the first or the last melting counts as right, from 2.5 °C below the true value to 1.5 °C above it.

## Sources

- Exam lists: CBSE 2026-27, Class 11 and 12 Chemistry; Cambridge IGCSE Chemistry 0620 for 2026 to 2028, topics 7.3 (precipitation is Supplement) and 12.4; KCSE syllabus, Form 2, 9.0.0 Salts (copy at blogs.ubc.ca/dadaab); WAEC.
- Mohr's salt and potash alum: NIOS laboratory manual (10 g FeSO₄·7H₂O, 5 g ammonium sulfate, 2 to 3 mL of dilute sulfuric acid; 3 g K₂SO₄ and 12 g Al₂(SO₄)₃·18H₂O); BYJU'S.
- Potassium iron(III) oxalate: Testbook (3.5 g FeCl₃, 4 g KOH, 4 g oxalic acid, 5.5 g potassium oxalate). Light reduces iron(III) to iron(II) and sets carbon dioxide free: Wikipedia, "Potassium ferrioxalate". Iron(II) oxalate is yellow: University of Massachusetts.
- Copper sulfate from copper oxide, common salt by titration (methyl orange, a second run without indicator, 0.4 mol/L, 25 mL), purifying alum: Royal Society of Chemistry.
- Lead(II) sulfate covers lead carbonate: BYJU'S. Barium sulfate and carbonate with acid, silver nitrate for chloride: chemguide.co.uk.
- Solubility in 100 g of water: copper sulfate without its water 14.3, 20.5 and 39.5 g at 0, 20 and 60 °C (sciencemadness wiki) or 14.8, 20.8 and 39.1 g (science-and-fun.de); the lab uses 14.3, 20.7 and 40. Alum without its water: 2.96, 6.01 and 24.75 g at 0, 20 and 60 °C (crystalls.info; atomistry.com has the same 24.75 g). That is 57 g of crystals in 100 g of water at 60 °C; Kremer Pigmente and rhetos.de give 58.5 g. Until December 2026 the lab used 33.3 g, which stands in some tables (seilnacht.com, bocsci.com) but would be 85 g of crystals. When it was corrected, the sample went from 20 g to 13.5 g, so every teacher code kept its sample and its right volume of hot water. Benzoic acid: sciencemadness wiki and ChemicalBook.
- Melting points: table of Minnesota State University Moorhead (Jasperse); NIST Chemistry WebBook (naphthalene 353.2 K, acetanilide 388 K, benzoic acid 395.5 K, cinnamic acid 406 K, urea 406 K, salicylic acid 432 K).
- Heats of melting, NIST WebBook, in kJ/mol: naphthalene 19.1, acetanilide 21.7, benzoic acid 18.0, cinnamic acid 22.2, urea 14.5 (12.9 to 15.0 in the list), salicylic acid 24.6.
- How to take a melting point, fast and slow heating, mixed melting points: West Virginia University; City College of San Francisco.

## Simplifications and open guesses

- Guesses of our own: yields of 60 to 88 %, how many washes the solid needs, that the crude sample starts to melt 6 °C below the end, and how far the thermometer is ahead when the bath is heated too fast (3 and 7 °C).
- Real mixtures are not ideal. Some start to melt at other temperatures than the lab shows.
- Hot water is 100 °C for benzoic acid and 60 °C for the two salts. All results come in seconds; real crystals need hours.
- Mohr's salt without acid gives the same mass here, only a brown solid. In a real lab the yield would fall too.
- The thiocyanate test on the oxalate is left out, because sources do not agree on what it shows.
- Barium, lead and oxalate compounds are poisonous. The lab says so beside the benches, and lead sulfate is for the screen only.
- For a chemistry teacher: the guesses above, and the words for the colours.
- All languages except English are machine drafts.
