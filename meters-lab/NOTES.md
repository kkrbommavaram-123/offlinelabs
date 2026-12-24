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
- The bands for good and fair work are our choice.
- The knob of the supply stops at 0.9 of the wanted range, so that no needle leaves its scale (see `VERIFICATION.md`).

## Languages

English was written first. The other nine are machine drafts and need a science teacher who teaches in that language. The tests check that every line is there and that its numbers and blanks match.
