# Meters and wires: check of 24 December 2026

The version of pull request 59, which was live, was checked again after it was published. Three mistakes were found and fixed.

## Found and fixed

| Where | Mistake | Fix |
| --- | --- | --- |
| Practical "Galvanometer as a voltmeter" | At knob 5 the needle left the scale in about half of all experiments (up to 31.6 of 30 divisions). The practical needs all five readings, so a student could not read the last one. | The knob now stops at 0.9 of the range. The needle stays at 29 divisions or below. |
| Explore: thick wire with 2 Ω; two new cells in series | The ammeter was asked for 0.67 A on a scale to 0.6 A, and the voltmeter for 3.1 V on a scale to 3 V. New cells gave 1.55 V though the picture says 1.5 V. | The thick wire has 2.6 Ω instead of 2 Ω. A new cell gives 1.5 V. |
| Half deflection, explanation at the end | "Half of the current goes through the shunt." It is a little more than half. | "About half", in all ten languages. |

An earlier test let a needle go 6% past the end of its scale, which hid the first mistake. It now allows nothing beyond the end, and a new test does the same for free exploring. Both fail on the old code.

## Checked, nothing wrong

- **Physics.** 2,102 random settings of eight benches were worked out a second time with closed formulas, in another language and without the lab's code. They agree to 12 digits. The multimeter's parts and the circuit with mistakes were only checked by reading the code and by the lab's own tests.
- **Marking.** 2,000 simulated students for each of the eight practicals with a graph read every scale to half a small line (balance points to 0.3 cm). All results were marked "good".
- **Feedback.** A misread scale, two swapped lengths, a slip of ten and a wrong prediction were each named correctly. A wrong set-up value does not let the student go on.
- **English texts**, viva answers and puzzles were read line by line.
- **In the browser** (Chromium): all nine practicals on a phone-sized screen in English, 55 reloads, 90 printed sheets, six puzzles, nine teacher tests, and a reload without a connection. All 501 unit tests pass.

## Compared with sources

- Half deflection, G = RS ÷ (R − S) and k = E ÷ ((R + G)θ): [BYJU'S](https://byjus.com/physics/determine-resistance-galvanometer-half-detection-method-find-figure-merit).
- Copper: 0.00393 for each °C at 20 °C ([Cirris](https://cirris.com/temperature-coefficient-of-copper/)), which is 0.00427 when counted from 0 °C, as in the lab.
- LDR: a slope (gamma) of 0.7 ± 0.1 for the common type [GL5528](https://www.digikey.sg/htmldatasheets/production/2014143/0/0/1/gl5528.html). The practical uses 0.6 to 0.85, so its top end is slightly above that type.
- Class 12 practicals: the [CBSE list of 2025-26](https://www.cbseacademic.nic.in/web_material/CurriculumMain26/SrSec/Physics_SrSec_2025-26.pdf). The nine CBSE rows on the site match items on it.

These pages were read through a tool that summarises them.

## Still open

- The CBSE multimeter activity also asks for voltage, AC current and continuity. The lab only has resistance and the diode test.
- No physics teacher has checked the lab and no real phone was used.
- The nine translations were not read again. They are machine drafts.
- A practical saved before this fix with a reading at knob 5 shows that reading with knob number 0.
