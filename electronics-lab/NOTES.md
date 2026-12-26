# Notes on the electronics lab

Six benches: a Zener diode with a resistor, an npn transistor in common emitter, a supply with one diode or a bridge on an oscilloscope, a logic chip with two switches and a lamp, a capacitor with a resistor, and a capacitor on an alternating voltage. Nine practicals: `zener`, `input`, `output`, `gain`, `rect`, `gates`, `morgan`, `charge` and `accap`. The practicals `rect`, `gates` and `morgan` have no graph, so they have four steps.

## Which exams ask for it

- Haryana Board, Class 12 physics list on the board's own site (the file names no year): Zener curve and breakdown voltage, curves and gains of a transistor in common emitter, finding the base with a multimeter, logic gates as a project: [PDF](https://bseh.org.in/uploads/files/7de0aedbf3141032c7676d8f791c26fe.pdf).
- Pakistan Federal Board, HSSC physics, exams from 2026 on: a capacitor through a resistor with its time constant, current against capacitance on alternating voltage, half-wave and full-wave rectification: [PDF](https://mail.fbise.edu.pk/ModelPaper/2025/Practical%20Based%20Assessment%20Composite/Final%20Physics%20PBA%20HSSC%20Merged.pdf).
- Bangladesh, HSC 2023, second paper: bridge rectifier, gate circuits with a chip and their truth tables: [PDF of the Jashore board](https://www.jessoreboard.gov.bd/uploads/syllabus_hsc_2023/07.%20Physics%202nd%20Paper%202023.pdf).
- Andhra Pradesh, question bank of 2014: input and output curves of a transistor with both resistances and the current gain: [PDF](https://bieap.apcfss.in/Uploads/syllabus_Uploads/Physics_Practical_QuestionBank_F.pdf).
- Senegal, Terminale S programme, chapters P9 and P10: a capacitor that fills and empties, the time constant, a capacitor on alternating voltage: [Office du Baccalauréat](https://officedubac.sn/wp-content/uploads/2026/01/Programme_Sciences-Physiques_Tle_LS.pdf).
- Only read in unofficial copies: Uttar Pradesh, Rajasthan, Tamil Nadu and ISC Class 12, and the KCSE syllabus, which has rectification with diodes. The KCSE syllabus asks for no practical on it.

## Where the numbers come from

- npn transistor: VBE 0.55 to 0.70 V at 2 mA and at most 0.77 V at 10 mA, current gain 110 to 800 in groups, VCE in saturation 0.09 V at 10 mA ([data sheet of the BC547](https://www.uv.es/~maicasj/lcsp/ds/bc547.pdf)). A gain between 20 and 500 is usual ([notes of IIT (ISM) Dhanbad](https://people.iitism.ac.in/~sarun/notes/nphc206/48_tconf.html)).
- Zener diode: 7 to 10 Ω at 5 mA for 6.2 to 8.2 V, 25 Ω for 5.6 V, at most 47 to 70 mA ([data sheet of the BZX55C](https://mm.digikey.com/Volume0/opasdata/d220001/medias/docus/3530/BZX55C-Rev.08.pdf)). On the bench the current stays below 38 mA.
- Chips: pin 7 to minus and pin 14 to plus in the 7400, 7402, 7404, 7408 and 7432 ([pin plans](https://www.cse.sc.edu/~mgv/csce211sp09/circuits/74xxSeries.pdf)). Unused inputs go to plus or minus, and an output gives about 5 mA ([Texas Instruments on the 74HC family](https://ti.com/lit/pdf/scla007)). So the lamp of `morgan` gets 2.5 to 5 mA.
- Capacitor: 37% left and 63% filled after one time constant, use in timers, filters and power supplies ([OpenStax, RC circuits](https://openstax.org/books/university-physics-volume-2/pages/10-5-rc-circuits)); the current is a quarter of a wave ahead of the voltage, X = 1 ÷ (2πfC), effective value = highest value ÷ √2 ([OpenStax, AC circuits](https://openstax.org/books/university-physics-volume-2/pages/15-2-simple-ac-circuits)).

## Our own choices, to be checked by a teacher

- The current gain (80 to 220), the Early voltage (40 to 80 V), and the resistance of the base (0.2 to 0.5 kΩ, still more than in many small transistors, so that the upper part of the curve is nearly straight). `gain` leaves the Early voltage out.
- A silicon diode in the rectifiers takes 0.7 V as soon as it conducts. A real one takes less at a small current, so real peaks are a little rounder and higher.
- The supply of `rect` and `accap` has 64 to 95 Hz, like a signal generator. With 50 or 60 Hz the answer could be guessed without a measurement.
- Meters without errors. The voltmeter takes no current, so the capacitor does not empty through it. A cheap meter with 10 MΩ would shorten the time constant by about 1%.
- The clock of the capacitor runs five times faster than a real one, and the page says so. A timer opens the switch, so that nobody has to read a falling number.
- `input` counts the readings from 40 µA on as the steep part. The true answer is the slope of the best line through perfect readings there.

## Left out

- Warming of the diode and of the transistor, the leakage current of the capacitor, and a pnp transistor.
- The voltage gain of an amplifier. Some boards ask for it.
- The parts lists name 74HC chips, because older 7400 and 74LS chips can hardly light the lamp from a high output.
- The bridge needs a supply that is not joined to earth: the minus side of many signal generators and the clip of most oscilloscopes are both joined to earth, and together they short-circuit one diode ([Hackaday](https://hackaday.com/2014/12/03/scope-noob-bridge-rectifier), [EE World](https://www.eeworldonline.com/perils-of-oscilloscope-ground-and-power-ground-faq/)). The page says so.
- `accap` needs up to 52 mA at 8.8 V. A weak signal generator cannot give that, so the parts list asks for 60 mA. The resistor of `zener` turns up to 0.45 W into heat, so the list asks for 1 W.

The texts in the nine other languages are machine drafts. No teacher has read them yet.

## How a practical is marked

- `zener` 2.5 and 5%, `input` 12 and 24%, `output` 8 and 16%, `gain` 3 and 6%, `rect` 5 and 10% (effective voltage 6 and 12%), `charge` and `accap` 4 and 8%. With these limits a line that a hand lays 0.7% of the paper beside the best one is good in at least 94 of 100 cases.
- The hidden values keep away from answers that a wrong method gives (review of 25 December 2026). `zener`: VZ 5.6 to 7.5 V, so that the supply at which the current begins (8 V), or the last one without a current (4 V), is not the answer. `input`: the input resistance lies between 590 and 890 Ω, away from 1,000, because there the slope upside down gives the same number. The question before the experiment gives 1,500 Ω, far from every answer. `rect`: the supply has at least 6 V, because at 5 V the highest voltage behind the bridge was the effective voltage of the supply. `accap`: the closed box is never within 8% of a capacitor of the list, so naming the nearest one is not right.
- "Good" also needs right readings, arithmetic that follows from the student's own line or table, and a line near the points (8% of the height of the graph, 4% of its width for the Zener diode, as in the other labs).
- `zener`: the arithmetic may be 2% off, not 3% as elsewhere, because the voltage at a large current is only 2 to 4% too high. That voltage is now named as wrong arithmetic. Near 13 mA it is less than 2% too high and still counts as good in about 4 of 10 cases: many school books accept it. The scale of V begins at 3 V, so that one small square is 0.2 V: a student who reads VZ off the graph, up to half a small square beside the line, is not blamed.
- `zener`: the breakdown voltage is right with or without a minus sign (`number()` in `practicals.js`). The free graph of the lab counts backward voltages as negative.
- A practical that was saved with an older, larger hidden value gets a wider scale (`range` of `zener` and `input`), and a ring that would then stand beside the paper goes back to the start (`onPaper` in app.js).
- The points of the line are printed with enough digits (`spot`), so that two rings close together still lead to the right answer.
- `gates` and `morgan`: the student may go on only when the tests leave one gate for each chip. Three right gates are good, two are fair.
- Set-up mistakes with their own message: the voltage of the diode, of the base or of the lamp forgotten, mA in place of A, µA mixed up with mA, a zero too few or too many for the third band.
- Test numbers 256 to 264, the first ones above 255. A teacher page that was downloaded before them cannot read their results.
