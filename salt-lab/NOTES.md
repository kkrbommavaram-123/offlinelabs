# Unknown salt: notes

`node salt-lab/build.js` makes `dist/salt-lab.html` (one offline file, kept under 300,000 bytes). `node --test salt-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: the chemistry. The salts, what each test shows with each ion, the equations, which ions fit an observation, and the solubility of sulphides and hydroxides at any pH. No page code in it. The tests count atoms and charge in every equation, compare the results with tables written out again by hand, and check that solubility products give the same groups.
- `src/practicals.js`: the four practicals, the choice of liquid and the marking. A test plays the suggested route for all 53 salts and must end with one anion and one cation.
- `src/draw.js`, `src/app.js`: the picture and the controls.
- `src/strings.json` is plain text. The build squeezes it with `shared/pack.js`.

## Which practicals are in the CBSE syllabus (2026-27)

- Classes 11 and 12: one anion and one cation in a given salt, insoluble salts excluded, 8 marks. The lab has every ion on both lists. Oxalate is on the Class 12 list only. Arsenic is in the NCERT manual but not on the CBSE list, so it is left out.
- "Any salt" is the exam practical. The other three practicals are smaller sets for learning.

## Choices to confirm with a chemistry teacher

- Tests follow the NCERT Class XI laboratory manual, unit 7, read in a copy on the web.
- Carbonates, zinc sulphide and magnesium sulphite need dilute hydrochloric acid and are included, because they are common in schools.
- Phosphate and oxalate occur only as ammonium salts. With a metal they would fall in group III and need extra steps to remove.
- Hydrogen sulphide turns acidified dichromate paper green, just as sulphur dioxide does.
- Iron(III) makes group II milky with sulphur. Lead shows in group I and again in group II.
- Where a real tube can fairly be described in two ways, both answers count as right (`also` and `alt` in `kernel.js`).
- What a dry tube shows on heating is simplified for hydrated chlorides and for acetates. Calcium acetate gives water, then acetone and calcium carbonate, so vinegar is only an accepted answer there. For lead and zinc acetate we found water but no source for the vinegar smell.
- The marks out of 8 are our own split, not the marking scheme of a board. Tests on the dry salt count as hints, not proof.
- The graph: 0.03 M of each ion, 0.1 M hydrogen sulphide, pH 0.3 in group II and 8.25 in groups III and IV. The pKsp values are the forms that fall first from solution (Martell and Smith); all of them were checked in published tables (see below).
- Groups V and VI are not explained with solubility products: with the simple values magnesium carbonate should fall in group V, and at the bench it does not.

- An inference counts when the observation leaves three ions or fewer, alone or with the rows before it. It changes the feedback, not the marks.

## Checked against sources (2026-12-22)

- Borax bead colours: a web copy of the NCERT manual and Wikipedia, "Bead test".
- Brown ring with bromide, iodide and nitrite: IGNOU practical unit (egyankosh.ac.in, 123456789/79535) and saltanalysis.com.
- pKsp of ZnS (β), CoS (α), NiS (α), MnS (pink), PbS and CuS: periodni.com. Hydroxides: Harvey, Analytical Chemistry (LibreTexts).
- Barium carbonate is poisonous when swallowed: cameochemicals.noaa.gov, chemical 8302.
- Manganese with ferrocyanide: white in our table, "dirty pink" in a table from a university in Poznań, so both count.

## Left out

- Mixtures, insoluble salts, sodium and potassium salts.
- The charcoal cavity and cobalt nitrate tests, the chromyl chloride test, sodium cobaltinitrite and the potassium nitrite test for cobalt.
- The order of the groups is fixed. A group cannot be skipped.
- All translations are machine drafts that no native speaker has checked.
- Speed has not been measured on a real low-cost phone.
