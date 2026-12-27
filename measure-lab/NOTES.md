# Measuring, graphs and chance: notes

The fourth bench for young children (ages 8 to 15). `node measure-lab/build.js` makes `dist/measure-lab.html` (one offline file, kept under 300,000 bytes). `node --test measure-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: the maths: ruler, angles, mixing, tiles, spring, line of best fit and random throws. No page code in it.
- `src/practicals.js`: the six investigations, their hidden values, checks, questions and reasons.
- `src/draw.js`, `src/app.js`: the picture and the controls.

It follows `sky-lab/` and the README section "A bench for young children". In `catalog.json` this lab is called `chance`.

## The six activities

| Activity | Change | Read | What a child finds |
| --- | --- | --- | --- |
| ruler | where the pencil starts (cm) | start and end, then the length | the length stays the same; count from start to end |
| angle | shape with 3, 4, 5, 6 or 8 corners | protractor with two rows of numbers | 60, 90, 108, 120 and 135 degrees; size does not matter |
| mix | cups of hot water | thermometer with lines of 2 °C | the mix is always in between |
| tile | width inside a string of 20 cm | number of tiles | 9, 16, 21, 24, 25: the square holds the most; layers give a volume |
| spring | number of marbles | length of the spring | the child places the (x, y) points and lays a straight line by eye |
| chance | throws for each of ten children | highest and lowest share of hits | the gap gets small with many throws |

Two typical mistakes get their own hint: taking the end mark for the length, and reading the wrong row of the protractor. In the chance activity, writing down only one of the two numbers gets one too.

## Where it fits

NCERT: Curiosity Class 6 chapters 5 (Measurement of Length and Motion) and 7 (Temperature and its Measurement); Ganita Prakash Class 6 chapters 2 (Lines and Angles), 4 (Data Handling and Presentation) and 6 (Perimeter and Area); Ganita Manjari Class 9 chapter 7 (Introduction to Probability). Chapter titles come from the web; the chapters were not read. None of this is a board practical.

## Choices and simplifications to confirm with a teacher

- The jug and the air take no heat, and a cup of hot water weighs as much as a cup of cold water. A real mix is a bit cooler, and the lab says so.
- A thing "at a slant" lies 25 degrees from the ruler, so the ruler shows about 91% of its length.
- The bare spring is 8 cm long. A small marble makes the soft spring about 1.2 cm longer. Each marble weighs up to 30% more or less than that (a wide spread, chosen to be easy to see), so that the points do not lie right on a line. Every new experiment gets new marbles.
- A line by eye counts as right when it lies close to the best straight line (least squares) at both ends. The exact limits are in `src/practicals.js`.
- Throws come from a seeded generator (sfc32), so a reload brings the same lines back. The chance of a hit is 1/2, 1/4 or 1/6 and never changes. Nothing pulls the lines together.
- The gap is the highest share of hits minus the lowest, in per cent, among ten children. By luck, 50 throws can now and then give a larger gap than 10; the questions ask the child to look at their own table.
- English sentences are at most 16 words and below Grade 4 by the Flesch-Kincaid formula. No child has tried the lab.

## The reading pages

Each activity has a page on the site (`offlinelabs-site/src/read/young/`). It takes "Why does it happen?", "At home" and "Now try it" from this bench, so a change here changes the page, too. Facts that only the pages have:

- A coin that is tossed 100 times shows exactly 50 stars about 8 times in 100, and 40 to 60 stars about 96 times in 100 (worked out in `offlinelabs-site/test/reading-young.test.js`).
- The lines in the drawing of the ten children come from a random generator, 10 and 1000 tosses for each child. One with a wide spread after 10 tosses was chosen.

## Not tested

- A real low-cost phone, Safari, children, and the read-aloud button with real voices.
- All translations are machine drafts that no native speaker has checked.
