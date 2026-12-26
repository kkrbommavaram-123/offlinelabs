# Metals and reactions: notes

`node metals-lab/build.js` makes `dist/metals-lab.html` (one offline file). `node --test metals-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: what happens when two things meet on one of the nine benches, as keys, colours and equations. No page code and no text.
- `src/practicals.js`: the eight practicals, their hidden values, what a student can write down, and the marking.
- `src/draw.js`: the nine benches. The build packs the code and all text (`shared/pack.js`) to stay under 300 KB.
- `src/app.js`: the controls, the notebook, Practical Mode and the Discover puzzles.

## The rules behind the benches

- **Reactivity.** Potassium, sodium, calcium, magnesium, aluminium, zinc, iron, (hydrogen), copper, silver. A metal pushes every metal below it out of its salt solution, and every metal above hydrogen pushes hydrogen out of a dilute acid.
- **Aluminium.** Its oxide skin stops the reaction until the strip is rubbed. In sulfate solutions the skin grows back, so a real strip hardly reacts without a little common salt. The bench shows the reaction after rubbing and says this in a note, because the CBSE practical asks for aluminium.
- **Magnesium in an aluminium solution** gives bubbles of hydrogen and a white cloud. No aluminium metal forms in water. This test proves nothing about the order, and the lab says so. The other way round (aluminium in a magnesium solution, nothing happens) does.
- **Water and steam.** Potassium, sodium and calcium react with cold water; magnesium very slowly. Magnesium, zinc and iron react with steam. Potassium, sodium and calcium are never put into steam: the lab refuses and says why.
- **Acids with solids.** Metals give hydrogen, carbonates give carbon dioxide, oxides give neither. A burning splint pops in hydrogen and goes out in carbon dioxide; limewater turns milky with carbon dioxide only.
- **Acid, alkali and salt water.** Zinc gives hydrogen with dilute hydrochloric acid and with warm dilute sodium hydroxide, so it cannot tell them apart. Sodium carbonate fizzes only in the acid and just dissolves in the other two. The equation with sodium hydroxide is the one of the NCERT book, with sodium zincate as Na₂ZnO₂. In water the ion is [Zn(OH)₄]²⁻.
- **Litmus.** Red paper turns blue from pH 7 to 8.3 and blue paper turns red from pH 7 to 4.5, so a neutral liquid changes neither.
- **pH.** Each sample has one typical value. The colour of an indicator between two values is mixed. A reading one step away on the chart is right.
- **Rust.** Only a nail that meets both water and air rusts. Salt makes it faster.
- **Heating.** Wax melts, iodine turns to vapour, zinc oxide is yellow while hot: the solid is back when it is cold, and the mass is the same. Copper(II) sulfate crystals lose 36.1% of their mass as water, potassium manganate(VII) 10.1% as oxygen, copper(II) carbonate 35.6% as carbon dioxide. Each tube holds 2.00 g.
- **Halogens.** Chlorine pushes out bromine and iodine, bromine pushes out iodine. Bromine and iodine keep their own colour when nothing reacts, so both "No change" and the colour are accepted as a note.

## How a practical is marked

An answer counts as proved only when the student's own right notes leave no other answer. If one is missing, the lab names a test that would settle it.

- Order: each pair of neighbours has to be settled, directly or through a third metal or the acid.
- Acids: bubbles alone do not tell a metal from a carbonate.
- Rust: every answer needs the nail in water and air, and one more nail to compare it with.
- Bottles: the three salts are different, so two tests can be enough.
- Heating: a look in the flame is enough for a solid that comes back. For one that loses water or a gas the tube must be weighed too.
- Acid and alkali: litmus or sodium carbonate can name a bottle, zinc alone can only name the salt water. The two questions about the gases need the splint and the limewater.
- A wrong note is never praised: right and proved answers with a wrong row get "something in your notes is wrong", and the row is named.
- Slips that are named: an order upside down, hydrogen taken for carbon dioxide, the pH scale upside down, the colours of bromine and iodine swapped, the colour of bromine water taken for a bromide, a rust table read wrongly, two types of reaction swapped.

## Sources

- CBSE Class 10 science practicals 2026-27, in the syllabus copy of the Delhi education department (edustud.nic.in): pH of samples; hydrochloric acid and sodium hydroxide with litmus, zinc and solid sodium carbonate; the four types of reaction (quicklime with water, heating iron(II) sulfate crystals, iron nails in copper sulfate, sodium sulfate with barium chloride); zinc, iron, copper and aluminium in salt solutions.
- NCERT Science for Class 10, chapter 2, activities 2.3 to 2.5: zinc with an acid, zinc warmed with sodium hydroxide, carbonates with an acid. Class 10 lab manuals: sodium hydroxide does not react with sodium carbonate.
- Cambridge IGCSE Chemistry 0620 for 2026 to 2028: reactivity series with water, steam and acid; displacement from solutions (Supplement); rusting; halogen displacement; universal indicator and thymolphthalein.
- Royal Society of Chemistry (RSC Education): aluminium foil in copper(II) sulfate does nothing until salt breaks its skin; displaced copper looks almost black in the liquid; halogens and halides with a hydrocarbon layer; rusting tubes with calcium chloride, boiled water under oil, and salt water; potassium as 3 mm cubes and sodium as 4 mm cubes behind safety screens; magnesium in steam; zinc oxide yellow when hot.
- Chemguide: metals with water and steam. University of Wisconsin: aluminium chloride solution is acidic enough to give hydrogen with magnesium.
- pH values: USGS, the Cary Institute and TeachEngineering for lemon juice, vinegar, milk, rain and baking soda; Sigma-Aldrich and Fisher for limewater (12.4).
- Royal Horticultural Society: the colours of red cabbage juice.

## Settings and guesses to confirm with a chemistry teacher

- Zinc with dilute sodium hydroxide is slow. Some books use a concentrated and hot solution. The bench warms it in hot water and shows it after 5 minutes.
- Speeds: a strip is shown after 30 minutes and an acid test after 5 minutes. Oxides dissolve without heat here, though a real one often needs warming.
- pH: dilute hydrochloric acid 1, lemon juice 2.2, vinegar 2.9, rain 5.6, pure water 7, baking soda 8.3, soapy water 9.8, limewater 12.4, dilute sodium hydroxide 13, milk 6.6, washing soda 11.4.
- Soapy water 9.8: in a study of 64 bar soaps in Kerala, 53 had a pH between 9.01 and 10 (Tarun and others 2014, PMC4171909). Other lists give 7.5 to 10. Only "alkaline" and the reading on the chart are marked.
- Calcium with steam: school sources disagree on how violent it is, so the lab says "can be violent".
- Universal indicator has many brands. The chart here is the common school one, with violet from pH 11 up.
- Rust after one week: some in water, much in salt water. Real nails depend on the steel, the weather and the tube.

## Simplified

- Iron in steam gives Fe₃O₄, and heating iron(II) sulfate is written without its water of crystallisation.
- Copper(II) carbonate is written CuCO₃. The real green powder is a basic carbonate.
- Rust is written Fe₂O₃·xH₂O.
- Potassium manganate(VII): the usual school equation. The real residue is a mixture.
- Iodine also melts at 114 °C, which is hard to see under the vapour. The lab does not say that it skips the liquid.
- Hot zinc oxide loses a trace of oxygen and takes it back when it cools. That is far too little for this balance.
- Zinc and grease keep a nail free of rust for the whole week. A real coat with a deep scratch or a thin place can fail.

## Planned next

Practicals with a balance and a thermometer, in a lab of their own, because this file would pass 300 KB: mass before and after a reaction, the share of oxygen in air, water in crystals, the formula of an oxide, and the heat of a displacement and of a fuel.

## Languages

English was written first. The other nine are machine drafts and need a science teacher who teaches in that language. The tests check that every line is there and that its numbers and blanks match.
