# Meters and wires: notes

`node meters-lab/build.js` makes `dist/meters-lab.html` (one offline file). `node --test meters-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: every bench as a small circuit, solved from Ohm's and Kirchhoff's laws. No page code and no text.
- `src/practicals.js`: the nine practicals, their hidden values, the readings, the graph and the answers. Messages are returned as keys.
- `src/draw.js`: the dials, the wire with its jockey, the multimeter and the lamps.
- `src/app.js`: the controls, the graph and Practical Mode. It follows `plants-lab/src/app.js`.

The file holds much text. So the build also packs the four files above, not only the languages. `codeOf` in `shared/build.js` unpacks them for the tests.

## Practicals

Voltage along a wire; internal resistance of a cell; comparing two cells with a potentiometer; series and parallel with a metre bridge; galvanometer by half deflection; galvanometer into a voltmeter (with the shunt for an ammeter); resistance and temperature; LDR and distance; telling parts apart with a multimeter. The house lamps and the circuit with mistakes are for free exploring and for puzzles.

They were chosen from the CBSE Class 12 physics list 2026-27, Cambridge IGCSE, WAEC and KCSE. The WAEC and KCSE lists are unofficial copies.

## Simplified

- The wire of the bridge and the potentiometer has no end errors. The tips name them, and a viva answer says why the two gaps are swapped.
- The multimeter sends a steady 0.1 mA to measure resistance and 1 mA for the diode test. It shows OL when a part needs more than 2 V. It measures resistance and tests diodes; its AC, voltage and current settings cannot be used. The CBSE activity also asks for those.
- A capacitor starts from zero each time the leads are swapped. A real one must be discharged first.
- The house lamps keep the resistance they have when hot. A cold lamp takes far more current for a moment.
- The fuse melts at once above 5 A. A real one takes longer when the current is only a little too large.
- The LDR sees the lamp only. The lamp is a point of light.
- The needles and coils never bend or burn. The tips say what a real meter would do.

## Settings and guesses to confirm with a physics teacher

- Parts have typical values that we chose; nothing was measured on real parts. They are constants in `src/kernel.js` and `src/practicals.js`.
- The label of the galvanometer in "voltmeter" gives a figure of merit that is a few per cent wrong on purpose, so that calibration has a point.
- The bands for good and fair work are our choice. Work is only called good when at most one reading is wrong and the answers follow from the student's own line or table (`mark` in `src/practicals.js`). An answer rounded to two figures counts as well, so 12.4 written as 12 gets no note about the arithmetic. It must still lie within the limit for "good" itself. When only the rounding took it out of that limit, the feedback says so and asks for three digits. The full scale is the exception: the label (1.5 V) is a copy, however close the line comes to it. The line itself must also lie close to the readings: at most 8% of the height of the graph from the best one at the first and the last point, with an answer that is at least "fair". A line within 2% of that height is always close enough, because a finger on a small phone hardly lays it better. In the bridge practical, whose answers come from the table, the slope must be within 10% of 1. `start()` puts the rings far from every possible answer. When the line passes one reading by, its answer is still compared with the true one or the one through all the readings, so no point can be left out to make a wrong line right.
- Half deflection accepts G = S, and the shunt accepts I₀G ÷ I. Both are common approximations, at most about 3.5% away from the exact values.
- The cup temperature may be estimated between two rows, so the nearest row is accepted when it lies within 6%.
- The knob of the supply stops at 0.9 of the wanted range, so that no needle leaves its scale.

## Sources (read on 24 December 2026 through a tool that summarises pages)

- Half deflection, G = RS ÷ (R − S) and k = E ÷ ((R + G)θ): [BYJU'S](https://byjus.com/physics/determine-resistance-galvanometer-half-detection-method-find-figure-merit).
- Series resistance and shunt, ideal meters: [Vedantu](https://www.vedantu.com/iit-jee/conversion-of-galvanometer-to-ammeter-and-voltmeter).
- E₁ ÷ E₂ = l₁ ÷ l₂: [BYJU'S](https://byjus.com/physics/to-compare-the-emf-of-two-given-primary-cells-using-potentiometer-experiment). It gives no value for the Daniell cell. [Wikipedia](https://en.wikipedia.org/wiki/Daniell_cell) has about 1.10 V. The 1.08 V of the lab has no source we could read; the lab gives this value to the student, so no mark depends on it.
- V = E − Ir, dry cell 1.54 V, nickel cell 1.25 V, internal resistance grows with age: [College Physics](https://openbooks.lib.msu.edu/collegephysics2/chapter/electromotive-force-terminal-voltage-2/). Most power when the load equals r: [HyperPhysics](https://hyperphysics.gsu.edu/hbase/electric/powtran.html).
- Copper: 0.00393 for each °C at 20 °C ([Cirris](https://cirris.com/temperature-coefficient-of-copper/)), which is 0.00427 counted from 0 °C. Platinum 0.0039 ([HyperPhysics](https://hyperphysics.gsu.edu/hbase/electric/restmp.html)). Another [table](https://www.allaboutcircuits.com/textbook/reference/chpt-3/temperature-coefficients-of-resistance/) has 0.0040 for copper and 0.0037 for platinum, and almost zero for constantan.
- LDR: a slope (gamma) of 0.7 ± 0.1 for the common type [GL5528](https://www.digikey.sg/htmldatasheets/production/2014143/0/0/1/gl5528.html). The practical uses 0.6 to 0.85, slightly beyond that type.
- Diode test, 0.5 to 0.8 V for silicon, OL the other way, red lead on the anode: [Fluke](https://www.fluke.com/en-us/learn/blog/digital-multimeters/how-to-test-diodes). LEDs read about 1.6 V on one meter: [Fluke](https://www.fluke.com/en-vn/learn/blog/electrical/tip-diode-test-on-leds). Red LEDs need 1.6 to 2.2 V, blue and white ones 2.5 to 4 V: [CircuitBread](https://www.circuitbread.com/ee-faq/the-forward-voltages-of-different-leds).
- Class 12 practicals: the [CBSE list of 2025-26](https://www.cbseacademic.nic.in/web_material/CurriculumMain26/SrSec/Physics_SrSec_2025-26.pdf).

## Languages

English was written first. The other nine are machine drafts and need a science teacher who teaches in that language. The tests check that every line is there and that its numbers and blanks match.
