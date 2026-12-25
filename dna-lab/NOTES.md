# DNA and microbes: notes for whoever changes this lab

- `src/kernel.js`: what a closer look at each specimen shows, and the numbers of counter and ruler. No page code and no text.
- `src/practicals.js`: the eleven practicals, their hidden specimens and the marking. A name is proved only when the notes rule out every other name in the list.
- `src/draw.js`: the benches and the lens. `src/app.js`: the page.
- `build.js` packs code and text (`shared/pack.js`), the shared scripts too. The page on the site has about 290 KB of the 300 KB allowed. One more bench does not fit.

## What the exams ask for

- **CBSE 2026-27.** [Classes 11 and 12](https://cbseacademic.nic.in/web_material/CurriculumMain27/SecPart2/Biology_SecP2_2026-27.pdf): isolate DNA from spinach, green pea seeds, papaya or banana; identify bacteria and Oscillatoria. In the theory: linkage and crossing over, the genetic code, DNA fingerprinting.
- **Tamil Nadu Class 12**, botany practical: linkage maps (Ex. 18), isolation of DNA (Ex. 23).
- **WAEC** ([syllabus copy](https://waec2027.com/wp-content/uploads/2026/08/BIOLOGY.pdf), not the board's own site): sort fingerprints into arches, loops, whorls and compounds; microbes in air and water by colour and pattern of growth; high temperature, antibiotics, antiseptics, salt and drying; ways to keep food.
- **Pakistan (FBISE), HSSC**: antibiotic sensitivity by disc diffusion (Experiment 6), use and misuse of antibiotics (7).
- **Cambridge IGCSE 0610**: base pairs, mutation, circular DNA of bacteria, protein coat of viruses, antibiotics and resistance.
- **Not in this lab.** Blood groups (FBISE), a real PCR, enzymes for cloning. Yeast, amoeba, bread mould and the malaria parasite under the microscope are in the microscope and slides labs, Mendel and pedigrees in the traits lab.

## Where the facts and numbers come from

- **DNA out of leaves.** [CUNY open lab](https://openlab.citytech.cuny.edu) and BYJU'S. Diphenylamine with acid turns blue with DNA in boiling water. "Water instead of alcohol" is a made-up mistake: the DNA is there but stays dissolved.
- **Shares of the bases.** Human DNA: A 29.3, T 30.0, G 20.7, C 20.0 % (Chargaff). The numbers of the single strands are made up. Single-stranded DNA and double-stranded RNA occur in some viruses.
- **The gene** is the start of the human beta globin gene (NM_000518.4). Codon 6 GAG to GTG is the change of sickle cell disease. GAA also stands for glutamic acid, TAG means stop.
- **DNA bands.** Lengths are made up. "1 of 10 strangers fits in one test" is made up too, to practise the product rule. Real labs test about 20 places and want more than one misfit.
- **Linked genes.** 1 % of new mixtures is one map unit. Published distances in fruit flies: black to purple 5.9, purple to curved 19.5, black to curved 23.7. The hidden shares lie near these. The middle gene is found from the sizes only.
- **Fingerprints.** Arch no delta, loop one, whorl and double loop two. Loops about 65 %, whorls 30 %, arches 5 %. The ridge counts are made up. An arch counts as 0.
- **Gram stain.** Maricopa Colleges and LibreTexts. Staphylococcus, Streptococcus and Bacillus are Gram-positive; E. coli, Neisseria, Vibrio and Spirillum are Gram-negative.
- **Growing microbes.** Safety from the Microbiology in Schools Advisory Committee (MISAC): below 30 °C, lids taped, looked at closed, killed before they are thrown away. A dish can be counted when it has 30 to 300 colonies.
- **Antibiotics.** OpenStax Microbiology 14.6 and the EUCAST disc method. Circles of two different antibiotics cannot be compared without a table. The disc is 6 mm wide.
- **Food.** Bacteria double in 20 to 60 minutes at their best (LibreTexts). *Clostridium botulinum* does not grow below pH 4.6, and its spores survive boiling (FSIS).

## Choices

- Everything is a simple drawing, not to scale. The lens shows one sign at a time.
- Killing or stopping bacteria is told apart by rubbing a little onto a new dish. Real labs use a more careful test (the smallest amount that kills).
- A narrow clear circle is named by what is seen ("only stops growth, narrow circle"), not by a cause. The antibiotic can be weak, or it can spread badly.
- Rubbing bacteria onto a new dish means opening the dish, so the text says that only the teacher does it. Keep that.
- The length in the picture is the width of a thread for Oscillatoria and the width of a spore head for bread mould. Explore Mode says so.
- "Can be the father" is never "is the father". The page says so, and that everyone must agree to a test.
- The bacteria are told apart by colour, shape and how they lie. A real lab needs more tests to name one.
- "Oscillatoria" and the names of bacteria keep their Latin form in all languages.
- The lab shows only harmless uses. It gives no recipe for growing germs from sick people and says never to do it. Keep the safety line at the foot of the page.
- The hidden number of colonies is called `m`, not `q`: `q` is the state of the animation, and the dish was drawn empty.
- The limits for a wrong share are narrow (0.1 for new mixtures), so that "new ÷ old" is not taken as right.
- `test/draw.test.js` checks that the lens differs whenever the right words differ, and draws every picture at eight moments. Look at every specimen with every look when you change one.
- The teacher's code holds the hidden specimens only where the values fit (`shared/unknowns.js`). In the other practicals the same code still gives every student the same ones.

## Not checked

No teacher, student or native speaker has tried the lab, and no real phone or Safari. The translations are machine drafts. Look first at the words for strand, triplet, linked genes, crossing over, ridge, loop and whorl in Hindi, Telugu, Tamil, Bengali and Swahili.
