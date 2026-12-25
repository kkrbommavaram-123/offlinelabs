# Seeds, plants and soil: notes

A bench for young children (ages 8 to 14). `node garden-lab/build.js` makes `dist/garden-lab.html` (one offline file, kept under 300,000 bytes). `node --test garden-lab/test/*.test.js` runs the tests. On the site it is `/garden/`.

- `src/kernel.js`: the science of the five activities. No page code in it.
- `src/practicals.js`: the five investigations, their hidden values, checks, questions and reasons.
- `src/draw.js`, `src/app.js`: the picture and the controls.

It follows `balance-lab/` and the README section "A bench for young children".

## The five activities

| Activity | Change | Read | What a child finds |
| --- | --- | --- | --- |
| sprout | warmth of the soil | the day on which the bean comes up | 16, 11, 8 and 6 days at 15, 20, 25 and 30 °C; it needs water, but no light |
| grow | light | height after two weeks (cm) | the plant in the dark is the tallest, but thin and yellow |
| drink | number of leaves | water that is gone after a day (mL) | twice the leaves, twice the water |
| soil | kind of soil | water in the jar after an hour (mL) | clay holds back the most |
| rot | what is buried | what is left of 100 g after eight weeks | plants rot, plastic does not; dry or cold soil slows it down |

## Where it fits

NCERT Curiosity Class 6, chapter 10 (Living Creatures: Exploring their Characteristics, with the conditions a seed needs) and Class 8, chapter 2 (The Invisible Living World). Light, leaves and soil go beyond those chapters. None of this is a board practical.

## Sources

- Days until a bean comes up: J. F. Harrington's table, as printed by [Oregon State University](https://extension.oregonstate.edu/catalog/soil-temperature-conditions-vegetable-seed-germination) and the [University of California](https://ucanr.edu/node/166690): 16, 11, 8 and 6 days at 59, 68, 77 and 86 °F, and little or no germination at 50 °F and at 104 °F. Hence "below 10 °C or above 40 °C, beans do not sprout".
- A large oak gives about 151,000 L of water a year to the air: [USGS Water Science School](https://www.usgs.gov/water-science-school/science/evapotranspiration-and-water-cycle). The lab says "more than 100 000 litres".
- Water that runs through sand, loam and clay: the same shares as in `environ-lab/` (see its notes). Small stones let 95% through, which is our own setting.

## Guesses to confirm with a teacher

- Heights after two weeks: 26 cm in the dark, 20 in the shade, 15 at a window, 11 in full sun, with up to 6% more or less in each investigation. Only the order is well known. With little water a plant gets 80% as tall. A plant in the dark is taken to live on its seed for the whole two weeks.
- A leaf lets out 1.5 mL of water a day, half as much again in wind and 60% in the shade. Leaves on a real twig differ in size.
- The soil column holds back a share of what is poured, more if it is deeper. In real soil the first water is held and most of the later water runs through.
- Left of 100 g after eight weeks in warm, damp soil: banana peel 12 g, dead leaves 48 g, newspaper 66 g, plastic bag 100 g. Real times differ a lot. Dry soil slows rotting to a tenth and cold soil to 40%.
- English sentences are at most 16 words and below Grade 4 by the Flesch-Kincaid formula. No child has tried the lab.

## Not tested

- A real low-cost phone, children, and the read-aloud button with real voices.
- All translations are machine drafts that no native speaker has checked.
