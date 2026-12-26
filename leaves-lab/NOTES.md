# Leaves of dry and wet places: notes for whoever changes this lab

- `src/kernel.js`: what a closer look at each plant, leaf and stalk shows, and the numbers of counter, balance and squared paper. No page code and no text.
- `src/practicals.js`: the five practicals, their hidden specimens and the marking. A name is proved only when the notes rule out every other name in the list.
- `src/draw.js`: the bench and the lens. `src/app.js`: the page.
- `build.js` packs code and text (`shared/pack.js`). The page on the site has about 215 KB of the 300 KB allowed, so there is room for more benches.

## What the exams ask for

- **Tamil Nadu Class 12**, [botany practical](https://cdn1.byjus.com/wp-content/uploads/2023/03/Tamil-Nadu-Board-Class-12_Botany-Practical_English_Medium.pdf): the section of a Nerium (oleander) leaf, and the ecological adaptations of Eichhornia, Opuntia, Avicennia and Vanda.
- **KCSE**: how xerophytes and hydrophytes are suited to where they live (a common essay).
- **Cambridge IGCSE 0610**, 18.2, Supplement: adaptive features of hydrophytes and xerophytes.
- **ISC Class 12** practical syllabus: adaptations of water plants and desert plants. **WAEC** Biology Paper 2, 2015, question 3(d).
- **Not CBSE 2026-27.** It does not ask for these plants, so the CBSE page does not list the lab.
- **Shown elsewhere, only linked here.** Stomata of a common leaf: microscope lab. Prepared sections of leaves and stems: slides lab. Wind, damp air and water loss: living plants lab.

## Where the facts and numbers come from

- **Pores on 1 mm².** Bean 40 above and 281 below, maize 52 and 68 ([Eckerson 1908](https://www.journals.uchicago.edu/doi/pdf/10.1086/329698)). Water lilies 196 to 784, upper side only ([Kaul 1976](https://digitalcommons.unl.edu/bioscifacpub/1462/)). The square of 0.05 mm² keeps the counts small enough to count by eye.
- **Oleander.** Pores only in pits with hairs on the lower side, several layers of tall green cells (University of British Columbia, Biology 210). About 120 to 130 pores on 1 mm² of the whole leaf.
- **Aloe.** 21 to 31 pores on 1 mm² on both sides, cuticle 13 to 19 µm ([Revista Chilena de Historia Natural 2014](https://doi.org/10.1186/s40693-014-0013-3)).
- **Marram grass** rolls when its large hinge cells lose water (University of Melbourne). Its pores are then inside.
- **Floating leaves** often cannot close their pores ([PMC5586356](https://pmc.ncbi.nlm.nih.gov/articles/PMC5586356/)). "Many", not "all".
- **Mangrove (Avicennia)** gives off salt through glands on the leaf. Its breathing roots stand up out of the mud.
- **Prickly pear.** Wide roots near the surface, food made in the green stem, pores open mostly at night (University of Edinburgh). Its spines are changed leaves.
- **Air in water plants.** Up to about 60 % of a leaf. The shares of air in the pieces of stalk (practical 4) are made up, and the page says so.
- **Water loss.** With closed pores, about 0.18 mg from each cm² in an hour for oleander and about 1.4 for crop plants (Schuster and others, J. Exp. Bot. 2017, 68:5271). The rate of the water lily is a guess: higher, because its pores stay open. The method (picked leaves, cut ends closed, weighed again) is a common one (Frontiers in Plant Science 2020, 603581).

- **Wax.** That a thick layer of wax means little water lost is what schools teach and what mark schemes ask for. Research reviews do not support it as a general rule: how much water passes does not follow the thickness of the cuticle or the amount of wax (Riederer and Schreiber, J. Exp. Bot. 2001), and Schuster and others (2017) find no proof that this barrier is adapted to dry places. The lab keeps the school answer, for whole leaves with closed or hidden pores.

## Sources for the five reading pages

The pages `wheregrow`, `savewater`, `floatleaf`, `stalkair` and `leafloss` take their numbers from Explore Mode (`SIZE` in `src/app.js`). `offlinelabs-site/test/reading-leaves.test.js` stops when the two differ. Read as search extracts, not as full papers:

- **Giant water lily.** Leaves up to 3 m wide that carry a small child ([PMC8827653](https://pmc.ncbi.nlm.nih.gov/articles/PMC8827653)).
- **Water hyacinth** doubles in 6 to 18 days ([University of Florida](https://edis.ifas.ufl.edu/publication/AG385/pdf)). The page says "can double in two weeks" in warm water.
- **Yellow water lily.** Several litres of air a day go in through the young leaves and come out through older ones (Dacey, Science 1980, 210:1017).
- **Carbon dioxide** spreads about 10 000 times more slowly in water than in air ([PMC2707917](https://pmc.ncbi.nlm.nih.gov/articles/PMC2707917/)).
- **Hydrilla.** The leaf is mostly two layers of cells ([report ADA242194](https://apps.dtic.mil/sti/pdfs/ADA242194.pdf)). School sites disagree on whether it has pores. Most say none, and so does the lab.
- **Cactus.** Spines are changed leaves, the stem makes the food, and the roots lie shallow and spread wide ([Bristol](https://botanic-garden.bristol.ac.uk/?p=2702)).
- **Marram grass** gets less carbon dioxide when it is rolled up, and grows slowly ([University of Melbourne](https://ila-online-tutorials.science.unimelb.edu.au/ilt-plants-arid-land/grassland/marramGrassLeaf1.html)).
- **Picked leaves** lose water fast at first and slowly once their pores are closed ([Duursma and others 2018](https://hal.inrae.fr/hal-02627387)).
- **Guesses.** The air in the roll of a leaf (18 g of water vapour in each m³) is an example, and the page says "say". That small holes let water into only a few rooms of a stalk follows from the thin walls between them. No source was found for a number.

## Choices

- Everything is a simple drawing, not to scale. The lens shows one sign at a time, and the red dot in the small picture shows where.
- The area is one side of each leaf. The page says so.
- The stem of the water lily is the thick one that lies in the mud. What floats up to the leaf is a leaf stalk. An early version showed the stalk as the stem.
- The bunch from the garden is always the largest, so it loses the most grams but not the most from each cm². Its area is chosen so that the grams lost never equal the rate.
- "Largest loss ÷ smallest loss" is written as a division. "How many times the lowest is the highest" was hard to read.
- The share of air is asked for the piece with the most air. In a piece of a land plant, 20 cm³ weighs about 18 g, so a division by the mass came out right within the limit.
- Dividing by the last mass, or using 20 − first mass, gives nearly the same share of air. Both count as right.
- Oleander is very poisonous. Every text about cutting says: only a ready-made slide, never cut it. Keep that. In French, "lame" is both a slide and a blade, so that line says "préparation microscopique".
- Water hyacinth spreads fast and chokes lakes. The precautions say never to let it reach a river or lake. Keep that too.
- A hidden value must not be called `n`, `q` or `busy`: these are names of the animation state.
- `test/draw.test.js` checks that the lens differs whenever the right words differ. Look at every specimen with every look when you change one.

## Names of plants

School book names were taken where there is one. Hyacinth जलकुंभी, గుర్రపు డెక్క, ஆகாயத்தாமரை, কচুরিপানা, ورد النيل, gugu maji. Prickly pear नागफनी, నాగజెముడు, சப்பாத்திக்கள்ளி, ফণীমনসা, التين الشوكي, nopal, mpungate. Mangrove मैंग्रोव, మడ చెట్టు, அலையாத்தி மரம், mkoko. Marram grass has no common name in the Indian languages and Swahili: the English word is written in their letters, or "marram" stays.

## Not checked

No teacher, student or native speaker has tried the lab, and no real phone or Safari. The translations are machine drafts. Look first at the plant names, and at the words for leaf stalk, pit, bunch and waxy layer.
