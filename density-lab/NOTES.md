# Density and error bars: notes

`node density-lab/build.js` makes `dist/density-lab.html` (one offline file). `node --test density-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: the physics of the three benches, and the lines through zero and through the bars. No page code and no text.
- `src/practicals.js`: the benches in time, the three practicals, their hidden values, the set-up checks and the marking. Messages are returned as keys.
- `src/draw.js`: the pictures, the window with the curved surface and the rulers, on a phone and on a wide screen.
- `src/app.js`: the controls, the graph, the puzzles and Practical Mode.

The density of an irregular solid by displacement of water is not here: it is the practical `density` of `fluids-lab`.

## The physics

- **Liquid**: the balance shows the cylinder and the liquid, m = m₀ + ρ V. The practical draws m against V, so the start of the line is the empty cylinder. The surface climbs the glass at the edge; it is read at its lowest point. The curve is drawn larger than it is.
- **Block**: m = ρ l b h. Sides to 0.1 cm.
- **Ball**: it bounces back to h = k H, and each of the five drops is off by up to 5 cm, evenly spread. The camera reads whole centimetres.
- Explore Mode, in g/cm³: alcohol 0.79, cooking oil 0.92, water 1.00, salt water 1.15, glycerine 1.26; wood 0.6, acrylic 1.18, glass 2.5, aluminium 2.7, iron 7.9. Balls: old tennis ball 0.45, new tennis ball 0.55, hard rubber ball 0.80 of the height.

Left out: the drag of the air on the ball, the change of k with the speed, and the thin film of liquid that stays on the glass.

## Error bars

- The point is the mean h of five drops. The bar goes from h − Δh to h + Δh, and Δh is half of the spread (highest minus lowest, divided by 2). Some courses use other rules, such as the standard deviation.
- Two lines through zero that still pass through every bar: the steepest and the shallowest. k is half-way between their slopes and Δk is half of the difference.
- The label at the end gives a value for k. It agrees when it lies between k − Δk and k + Δk. It is chosen well inside or well outside.
- The scatter of a practical is drawn again until the true line passes through all five bars with room to spare and the two slopes differ by at least 0.048. A real ball gives no such promise.

## How a practical is marked

- All three have five steps: predict, read one scale (or work out one Δh), take readings, draw the graph, work out the answer.
- Good and fair: 3 and 6% for `liquid`, 4 and 8% for `solid`, 5 and 10% for k, 20 and 40% for Δk. A result is "good" only when the readings and the arithmetic are right too. An answer rounded to two digits is right, and Δk may be rounded to one digit.
- Named mistakes: V and m in each other's place, a number written down wrongly, the whole spread in place of half of it, a line that misses a bar by more than 0.8% of the height of the paper (about 2 pixels on a phone, 0.6 to 1.3 cm), the slope of one line given as k, lengths that are all off to the same side, a scale on which the bars do not fit or use less than half of the paper, an answer that does not follow from the lines, and a wrong comparison with the label.
- Rings that were never moved are never "good". "Good" also needs the student's own line, even when the answer is worked out from the readings without it: at the first and the last point it may be at most 8% of the height of the graph from the best one, as in the other labs. The answer that the line gives must also be at least fair, beside the best line's answer or the true one, because a line near every point can still be tilted too far. A line within 2% of that height is always close enough. One misread value that the line rightly passes by does not count against the line; it is named as a wrong reading. For the error bars, the bars that the two lines miss are the check, and the gap between the lines: the Δk that they give must be at least fair, so two lines on top of each other are never "good".
- Hidden values: the liquid 0.79 to 0.92 or 1.08 to 1.26 g/cm³, the block 0.5 to 2.9 g/cm³ but never 0.95 to 1.05, the ball 0.50 to 0.80. Close to 1, V ÷ m would be as good as m ÷ V, and the density of water a lucky guess. The lab names neither the liquid nor the material.
- Test numbers: 89, 113 and 121, numbers that were left free below 128, because the range for physics (170 to 211) is used up.

## Where the numbers and facts come from

- The mass of the empty cylinder, then more and more liquid; a ruler for a regular solid: WJEC, "Determination of the density of liquids and solids".
- Choice of scales and error bars that go from the lowest to the highest value: CBSE Class 11 physics activity, "To plot a graph for a given set of data, with proper choice of scales and error bars". There the bars come from the accuracy of a single reading. This lab uses half of the spread of five readings; the oral question about error bars explains both. A teacher should compare this with the manual of the school.
- Steepest and shallowest line within the bars, half of the difference as the uncertainty: savemyexams.com, on uncertainties and graphs for A level physics.
- A new tennis ball of the usual types 2 and 3 falls from 254 cm and must come back to between 135 and 147 cm: ITF, Rules of Tennis 2026, Appendix I (the range) and Wikipedia, "Tennis ball" (the height). The fast type 1 has 138 to 151 cm.
- Densities: ajdesigner.com, "Density of common materials" (ethanol 0.789, olive oil 0.915, glass 2.5, aluminium 2.7, iron 7.87, pine 0.5, oak 0.75); engineeringtoolbox.com (ethanol 0.789 at 20 °C, glycerol 1.26); hypertextbook.com (cooking oils 0.91 to 0.93). Acrylic 1.18: Wikipedia, "Poly(methyl methacrylate)". Salt water of 1.15 is about 20% salt.
- Reading page about oil and water: never water on burning oil, but a lid (Fire and Rescue NSW, "Cooking fire safety"; South Australian Metropolitan Fire Service, "Cooking safety").
- Not from a source: the old tennis ball (0.45), the rubber ball (0.80), the scatter of 5 cm, and the sizes on the benches.

## In the exam lists

- Cambridge IGCSE and KCSE: `liquid` and `solid`. CBSE Class 11: `bars` (activity: graph with a proper choice of scales and error bars).
- The names come from the list of practicals for this project. They were not compared with the official syllabuses.

## Languages

All texts except English are machine drafts. No native speaker or science teacher has read them. In Arabic, a formula is one left-to-right piece: the marks U+2066 and U+2069 in `strings.json` do that.
