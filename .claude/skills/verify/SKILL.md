---
name: verify
description: Check a lab, practical, puzzle or reading page for wrong science, wrong marking and unclear text before its pull request opens. Use after any change to numbers, marking, feedback, drawings or text that students see, and whenever asked to check or audit a lab.
---

# Verify: is it true, and is it marked fairly?

The unit tests show that the code does what we meant. They do not show that what we meant is right. Pull requests #25, #26, #27, #42 and #44 corrected mistakes in labs that were already merged. The examples below come from them. Students believe what they read here, so look for mistakes and try to prove the lab wrong.

## How much to check

| What changed | Do |
|---|---|
| A new lab, practical, bench or reading page | All parts |
| Numbers, marking, feedback or a drawing | Parts 1, 2, 3, 5 and 6 for that practical, and part 4 for new wording |
| Text only | Parts 1, 3, 4 and 5 for the lines that changed, then part 6 |
| Site layout or styles | Parts 5 and 6 |
| Docs, build or workflow files | Part 6 |

## 1. Facts

List every claim a student can see: constants, colours, equations, names, safety lines, viva answers, puzzle explanations, "why" texts. Do not trust your memory for any of them.

- Compare each one with a source outside this repository: the CBSE or NCERT text for the class, a university or government page, a data table. For a number that decides a mark, use two sources.
- Work out every equation, unit and worked example again, separately from the lab's code.
- Ask what a child could wrongly conclude. "Its soluble salts are poisonous" suggested that barium carbonate is safe. Tap water was called an insulator, only because one cell was too weak to move the needle.
- Count again whatever the site counts, such as "8 of 13 ions".

Found before: permanganate called a stronger oxidising agent than hydrogen peroxide, 20 to 32% of root tip cells dividing (it is 11 to 17%), turmeric called a root.

## 2. Marking

`kernel.js` and `practicals.js` of a lab load in Node (the titration lab keeps its practicals in `app.js`), so write a throwaway script and play hundreds of students with different hidden values.

- **Careful student:** reads every value as the lab shows it, rounds as a person would, and works it out by hand. Must come out "good", also at both ends of every range.
- **Careless student:** one typical mistake at a time, such as counting one swing too few, using the rough trial, reading from the wrong end or swapping two columns. Must not come out "good", and the feedback must name the real mistake.
- **Different but correct:** other accepted names and colours ("pale yellow" for silver bromide), an answer rounded to the digits asked for (0.13 for lead), either answer when two values tie, a line that misses zero slightly. Must never be called wrong.
- **Luck:** when a practical draws lots or adds scatter, measure how often honest work falls outside the limits, for the whole practical and not for one answer. Four answers that are each right 95 times in 100 are all right together only about 81 times in 100. Compare that with what the feedback says.

For each marking mistake you fix, add a unit test that fails without the fix.

## 3. What is shown against what is meant

- Each label names the value beside it. The silver cell said c₁ ÷ c₂ and showed c₁ ÷ c₂².
- Units are right everywhere, including the feedback. One practical gave a gas volume in mm.
- Feedback uses the readings it talks about. Titration once averaged in the rough trial.
- Every possible reading fits on the scale and on the graph.
- Let the clock run on after the experiment is over, stop it early, and press the buttons in the wrong order. Hot metal in water once seemed to warm up again by itself.

## 4. Languages

The tests check that lines, numbers and blanks match in all ten languages. They cannot see a changed meaning.

- Translate every new or changed line back into English and compare. Hindi and Swahili once said to "remove" halides, and Swahili said "strong" for "concentrated".
- Check safety lines, scientific terms and words like "not", "only" and "at least" first.
- These are still machine drafts. Say so in the pull request.

## 5. Look at it

```
node offlinelabs-site/build.js
node .claude/skills/verify/look.js <lab id>            # every step of every practical, phone size, English and Arabic
node .claude/skills/verify/look.js /read/density/ en,ar,ta
```

Open the pictures and look at them; the script only finds script errors, gaps in the text and things that are too wide. Compare each picture with the hidden value: scales, colours, levels, the direction of rays and arrows. In Arabic, formulas and signs must read from left to right. Play what the pictures cannot show (dragging, timers, Explore Mode, puzzles) in the browser.

## 6. Tests

Run the unit tests and build the site, then the browser tests for the lab you changed. CLAUDE.md has the commands. GitHub runs all of them for every lab.

## Report

Put this in the description of the pull request, in plain words. Use exactly this heading and these three labels, and keep the report up to date when you push again.

```
## Verify report
**Checked:** what you compared, with which sources, and how many simulated students of each kind
**Found and fixed:** each mistake, with what it said before and what it says now, or "nothing"
**Not checked:** everything you could not confirm
```

Never leave out the last part. A real phone, a teacher and native speakers are usually on it. If a file that students see has changed but nothing they see is different, write `**Not needed:**` and the reason under the heading instead.

Write sources and open guesses into the lab's `NOTES.md`. If you find a mistake outside your own change, report it and leave it for a separate pull request.
