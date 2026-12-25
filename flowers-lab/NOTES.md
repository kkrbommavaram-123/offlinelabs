# Flowers, fruits and seeds: notes for whoever changes this lab

- `src/kernel.js`: what a closer look at each specimen shows, and the numbers of stopwatch and ruler. No page code and no text.
- `src/practicals.js`: the eleven practicals, their hidden specimens and the marking. A name is proved only when the notes rule out every other name in the list (`left`).
- `src/art.js`: the drawings of the plants. `src/draw.js`: the benches and the lens. `src/app.js`: the page.
- `build.js` packs code and text (`shared/pack.js`), the shared scripts too. The lab has 296 KB and its page on the site 299 KB of the 300 KB allowed, so a new bench needs its own lab.

## What the exams ask for

- **CBSE 2026-27.** [Class 9](https://cbseacademic.nic.in/web_material/CurriculumMain27/SecPart1/ScienceSt_SecP1_2026-27.pdf): parts of a flower with stamens and pistil, and specimens of the plant groups. Class 10: embryo of a dicot seed. [Classes 11 and 12](https://cbseacademic.nic.in/web_material/CurriculumMain27/SecPart2/Biology_SecP2_2026-27.pdf): a flower of a family with its floral formula, flower clusters, pollination by wind, insects and birds, controlled pollination, lichens, root nodules and Cuscuta.
- **Cambridge IGCSE, WAEC, KCSE, Pakistan, Tamil Nadu and Tanzania.** Flowers, fruits and seeds cut open, how seeds travel, seedlings with seed leaves above or below the soil, sorting of plants. Seen in the lists of the boards, in past papers on waeconline.org.ng, and in unofficial copies for WAEC and KCSE.
- **Not in this lab.** Leaves of dry and wet places (KCSE, Tamil Nadu Class 12), other families (Poaceae, Asteraceae, Apocynaceae, Euphorbiaceae, Musaceae), panicle and cyathium.

## Where the facts and numbers come from

- **Families.** Characters and formulas from study material for Class 11 ([manabadi.co.in](https://www.manabadi.co.in), Morphology of flowering plants), families of [sathee.iitk.ac.in](https://sathee.iitk.ac.in). Hibiscus: BYJU'S prints C(5), because the petals hang together at the very base; many books and this lab print C5. Lily family: six stamens in two whorls and three chambers ([BYJU'S](https://byjus.com/neet/floral-formula-of-liliaceae)). That page prints P(3+3) for the onion, whose petals are joined; the lily drawn here has separate ones, so P3+3.
- **Flower clusters.** The examples (radish, chaff-flower, candytuft, coriander, sunflower, jasmine, begonia) from the same material and from Allen. The head of a large sunflower has more than 1000 flowers (PMC9977281).
- **Who brings the pollen.** Pollination syndromes of the US Forest Service. *Nicotiana alata* opens and smells at night. The baobab is visited by bats, in southern Africa by moths (University of the Witwatersrand). The page says that these signs are rules of thumb.
- **Coral tree.** Red, much nectar and no scent, visited by birds, also by insects ([SANBI, Erythrina afra](https://pza.sanbi.org/node/10207)).
- **Birds and scent.** Flowers that birds visit often have little scent. That birds smell badly is an old belief ([review](https://pmc.ncbi.nlm.nih.gov/articles/PMC2692081)), so the page does not say it.
- **Fruits.** Lists of the College of Saint Benedict and of the same Class 11 material. "A fruit has two scars, a seed one" is a rule of East African school books.
- **Falling.** A dandelion fruit falls at 39.1 cm/s (Cummins 2018, *Nature*), a maple fruit at 1.10 m/s (arXiv 2010.12553). Hence 4.6 to 5.8 s and 1.7 to 2.1 s for 2 m. The compact fruits fall like stones: 0.64 s without air. A coconut can float for about 110 days (Oxford University Herbaria).
- **Seeds and seedlings.** WAEC papers with examiners' comments, Nickrent (Southern Illinois University) for scutellum, coleoptile and coleorhiza. Onion comes up with its seed leaf bent like a knee ([US seed testing rules](https://www.law.cornell.edu/cfr/text/7/201.56-7)); one lecture calls it hypogeal, which does not fit.
- **Heights of the seedlings** are made up. The page says so.
- **Groups and partners.** OpenStax Biology and LibreTexts. Dodder takes from both kinds of tubes, most mistletoes only from the water tubes ([Southern Illinois University](https://parasiticplants.siu.edu/Terms.html)). About 9 of 10 kinds of land plants are flowering plants (Morris, *Biology: How Life Works*).
- **From general knowledge only:** iodine stays yellow-brown on the shield, shoot and root of a maize grain.

## Choices

- The specimens are drawings with the signs that matter. They are not to scale. The lens shows one sign at a time, often as a simple sketch.
- The "achene" of the sunflower is strictly a cypsela, because it comes from an ovary below the other parts. School books call it an achene, and so does the page.
- A lichen can hold a cyanobacterium instead of an alga. The page speaks of an alga only.
- "No tubes for water" in mosses: a few large ones have simple water-carrying cells.
- Castor seeds are very poisonous when chewed ([Cornell University](https://poisonousplants.ansci.cornell.edu/toxicagents/ricin.html)). The page says so on the bench with the seedlings. Keep it.
- The heights never decide a name, so a misread height costs only the number.
- Questions that no look can answer (`know`) are called right, not "proved".
- One lens picture can serve several specimens with the same answer, but it must not show another plant. Where it did (an onion with two seed leaves, an umbel like a raceme), the specimen has its own picture, named `'above onion'` in `PIC`. Look at every specimen with every look when you change one.
- `test/draw.test.js` checks that the lens differs whenever the right words differ, and draws every picture at eight moments.
- The teacher's code holds the hidden specimens only where the values fit (`shared/unknowns.js`). In the other practicals the teacher cannot choose them, but the same code gives every student the same ones.

## Not checked

No teacher, student or native speaker has tried the lab, and no real phone. The translations are machine drafts. In Swahili, moss is "kuvumwani" and fern "kangaga" ([biology glossary of New York University](https://docs.steinhardt.nyu.edu/pdfs/metrocenter/atn293/biology/hs_living_environment_swahili.pdf); the TUKI dictionary has the same words for [moss](https://swahili-dictionary.com/english-swahili/moss_moss) and [fern](https://swahili-dictionary.com/english-swahili/fern_fern)). Lichen keeps its English name, as in the Swahili OpenStax book: the glossary says "ukungu" and TUKI ["kuvu, ukungu"](https://swahili-dictionary.com/english-swahili/lichen_lichen), and these also mean fungus, mould and mist. Look first at the names of the flower clusters, the kinds of fruit and the seed parts in Telugu, Tamil, Bengali and Swahili.
