# Organic tests: notes

`node organic-lab/build.js` makes `dist/organic-lab.html` (one offline file). `node --test organic-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: what each sample shows in each test, the soap and dye rules, and the equations. No page code and no text.
- `src/practicals.js`: the seven practicals, their hidden values, what a student can write down, and the marking.
- `src/draw.js`: the seven benches. Before a test starts, the picture is the same for every sample, so it gives nothing away (`test/draw.test.js`).
- `src/app.js`: the controls, the notebook, Practical Mode and the Discover puzzles.

## The rules behind the benches

- **One table.** `SEEN` lists, for each test and sample, everything that is true to write down. The first entry is the clearest one. A pair that is not in the table shows no change.
- **Either way.** Where a real tube can go both ways, "No change" stands beside the change. Both notes are right, and neither proves anything: bromine water with aldehydes, cold alkaline manganate(VII) with ethanol, iron(III) chloride with aniline, and Fehling's solution with egg white.
- **Elements.** The sodium extract is ready. The marking looks at all 16 mixtures of nitrogen, sulfur and one halogen, not only at the compounds in the list, so a halogen is never proved by leaving out names. Silver bromide counts as cream or pale yellow.
- **Soap.** The share of the oil that is soap grows evenly with time. The oil needs 10, 20 or 30 minutes, and this is the hidden value.
- **Dye.** One mole of aniline (93 g) gives one mole of 1-phenylazo-2-naphthol (248 g). Hidden: 1.6 to 2.4 g of aniline and a yield of 70 to 88 %.

## How a practical is marked

An answer counts as proved only when the student's own right notes leave no other answer. If one is missing, the lab names the test that leaves the fewest answers. A wrong name is met with the first right row that rules it out, and what that row would have shown. A wrong note is named, and "everything right" is only said when no note is wrong. The yield is right within 1.5 percentage points, which leaves room for rounding on the way.

## Sources

- CBSE 2026-27 (cbseacademic.nic.in): Class 10 Science, experiment 8 (acetic acid: odour, solubility in water, litmus, sodium hydrogencarbonate); Class 11 Chemistry (nitrogen, sulfur, chlorine in organic compounds); Class 12 Chemistry (tests for functional groups; preparation of one of five compounds, among them 2-naphthol aniline dye).
- NCERT laboratory manual for Class 12, unit 8 (read as a web copy): bromine water, Baeyer's test, ceric ammonium nitrate, neutral iron(III) chloride, 2,4-dinitrophenylhydrazine, Tollens' reagent, Fehling's solution (not with aromatic aldehydes), sodium hydrogencarbonate (not with phenol), the azo dye test.
- Course handouts of KFUPM (Chem 303) and Universitas Gadjah Mada: phenols give a brown or black solid with ceric ammonium nitrate; aldehydes and alcohols can decolourise manganate(VII); phenol and aniline take up bromine and give a white solid.
- Amrita vlab and IIT Kanpur (Sathee): sodium extract tests, silver halides with ammonia, blood-red thiocyanate, nitric acid drives out cyanide and sulfide.
- King Saud University (CLS 281): biuret, ninhydrin and xanthoproteic tests and their times.
- Cambridge IGCSE Chemistry 0620 for 2026 to 2028, topics 11.5 and 11.7; WAEC and KCSE syllabuses (unofficial copies).
- Royal Society of Chemistry: bromine water with hexane and cyclohexene. Soap: cbselibrary.com. Dye: HBCSE, CUHK and Vedantu (0 to 5 °C, orange-red solid).

## Simplifications and open guesses

- The times on the clock are typical ones. So are the share of the dye that is left at 15 °C (half) and at 30 °C (12 %), the yield, and the water in damp dye (35 % extra).
- Bromine water with an alkene gives mostly the bromohydrin. The equation shows the dibromide, as school books do.
- Carboxylic acids show no change with neutral iron(III) chloride. A salt of the acid would give a red or buff colour.
- Ethanoic acid is dilute, so it does not burn.
- Copper(II) oxide in dilute hydrochloric acid gives a blue or blue-green liquid (the copper oxide activity in the NCERT Class 10 book, as described on physicscatalyst.com). The picture is blue, and the text names both.
- Heating with sodium, Millon's reagent, bromine, phenol and aniline are for the teacher only. The lab says so next to the bench.
- Not in this lab: the other four CBSE compounds (such as acetanilide), esters as a bench of their own, and phosphorus in the sodium extract.
- All languages except English are machine drafts.
