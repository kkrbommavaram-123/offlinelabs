# Animals, bones and teeth: notes for whoever changes this lab

- `src/kernel.js`: what a closer look at each specimen shows, and the numbers of ruler, angle scale and wall scale. No page code and no text.
- `src/practicals.js`: the nine practicals, their hidden specimens and the marking. A name is proved only when the notes rule out every other name in the list (`left`).
- `src/art.js`: the drawings of animals, bones, skulls and organs. `src/draw.js`: the benches and the lens. `src/app.js`: the page.
- `build.js` packs code and text (`shared/pack.js`). The shared scripts are packed too, because the lab would pass 300 KB. `src/shell.html` names them in one comment.

## What the exams ask for

- **CBSE 2026-27.** [Class 9](https://cbseacademic.nic.in/web_material/CurriculumMain27/SecPart1/ScienceSt_SecP1_2026-27.pdf): features of Amoeba, Hydra, tapeworm, Ascaris, earthworm, butterfly, snail and starfish. [Classes 11 and 12](https://cbseacademic.nic.in/web_material/CurriculumMain27/SecPart2/Biology_SecP2_2026-27.pdf): virtual specimens of Amoeba, Hydra, liver fluke, Ascaris, leech, earthworm, prawn, silkworm, honey bee, snail, starfish, shark, rohu, frog, lizard, pigeon and rabbit; the human skeleton and joints "with the help of virtual images/models only"; homologous and analogous organs. The silk moth stands for the silkworm and for the butterfly.
- **WAEC and KCSE.** Organs of a small mammal, a fish, a bird and an insect; teeth and dental formulae; bones, vertebrae and limbs; a heart cut open. Seen in unofficial copies of the syllabuses and in past papers on waeconline.org.ng.

## Where the facts and numbers come from

- **Groups.** Lumen Learning and OpenStax (Concepts of Biology, chapter 15) for flatworms, annelids and molluscs. 95 of 100 kinds of animals have no backbone, and about three of four are insects ([University of Hawaii](https://manoa.hawaii.edu/exploringourfluidearth/biological/invertebrates/what-invertebrate)). Five pairs of walking legs: decapods, "ten feet".
- **Classes.** Hearts with 2, 3 and 4 rooms: OpenStax Biology 40.1. The shark is *Scoliodon*, which bears live young (FishBase 906).
- **Height from the femur.** The femur is 26.74% of the height on average (Feldesman, 51 populations, 13,149 people), so height = femur × 3.74. The hidden femur has 40 to 49 cm, so the person is 150 to 183 cm tall. The other bones are drawn at 0.71 (humerus), 0.57 (forearm), 0.82 (lower leg), 0.34 (shoulder blade), 0.47 (hip bone) and 0.55 (rib) of the femur: our own rounding. They decide no mark.
- **Vertebrae.** Dartmouth anatomy, chapter 39. All but a handful of mammals have seven neck vertebrae, a giraffe too ([University of Cambridge](https://www.cam.ac.uk/research/news/how-sloths-got-their-long-neck)).
- **Joints.** OpenStax Anatomy and Physiology, chapter 9. Shoulder, elbow and forearm from a table of normal ranges (WikEM), the thumb from Cooney 1981 (53°, 42° and 17°). The model joints stay near these; the angles of the gliding joint are our own setting.
- **Limbs.** Wikipedia "Forelimb" and pictures of skeletons. A bat has a thin ulna, a horse walks on one finger.
- **Teeth.** Human 2123/2123, dog 3142/3143, cat 3131/3121, sheep 0033/3133, rabbit 2033/1023, rat 1003/1003 (Wikipedia "Dentition", LibreTexts). Some books count the lower canine of a sheep as a fourth incisor (MSD Veterinary Manual); the page says so.
- **Heart.** Left wall 12.3 ± 1.6 mm, right wall 3.8 ± 0.9 mm in healthy adults (Virchows Archiv 2021, doi 10.1007/s00428-021-03038-0, after Kitzman). The atria have 2 mm here: our own setting.
- **Organs.** Rat, pigeon and cockroach from dissection guides (Biology Corner, LibreTexts, Weber State University, Lander University). A rat has no gall bladder.

## Choices

- Amoeba is on the lists of the schools, but it is a protist. The page says that it is not an animal, and the site counts 20 animals.
- The specimens are drawings with the signs that matter. They are not to scale. The lens shows one sign at a time, often as a simple sketch.
- A misread number is told at once when it is far off. The limits are narrow where a small mistake would change the name: 2° for angles up to 5°, a quarter of a millimetre for the walls.
- Questions that no look can answer (`know`) are called right, not "proved".
- The heart is shown from the front, so its left side is on the right of the picture. In right-to-left languages the pictures are not turned round.
- No look asks for blood or cuts. The texts say that no animal has to die for the lesson and that nobody has to take part in a real dissection. Keep it that way.
- The lens on the back teeth shows upper premolars for dog and cat, and molars for the others. A dog's upper molars are blunt, but its cutting tooth is the last upper premolar.
- The lens must differ whenever the right words differ (`test/draw.test.js`). At first the dog's back teeth looked like human ones, and careful students lost marks.
- `test/draw.test.js` also draws every picture at eight moments. The lens starts small, and a circle with a radius below zero stops the bench for good.

## Not checked

No teacher, student or native speaker has tried the lab, and no real phone. The translations are machine drafts. Look first at the names of the joints and of the animal groups in Telugu, Tamil, Bengali and Swahili.
