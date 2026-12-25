# Permanganate titration: notes

`node redox-lab/build.js` makes `dist/redox-lab.html` (one offline file, kept under 300,000 bytes). `node --test redox-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: the chemistry. Amounts of everything in the flask, how fast they react, the temperature, the colour and the potential of a platinum wire. No page code in it. Tested against hand calculations and against conservation of electrons and manganese.
- `src/practicals.js`: the four practicals, their hidden values, checks and answers.
- `src/draw.js`, `src/app.js`: the picture and the controls.
- `src/strings.json` is plain text. The build squeezes it with `shared/pack.js`.

This is a lab of its own and not part of `titration-lab/`: that kernel solves for pH, this one follows a reaction in time.

Work is saved as it was at the last thing the student did (a drop, the eye, the heater). After a reload the flask reacts and cools on from there, with the heater off.

## Which practicals are in the CBSE syllabus (Class 12, 2026-27)

- Molarity of KMnO₄ against a standard solution of oxalic acid, and of ferrous ammonium sulphate (Mohr's salt). The syllabus says that students weigh the standards themselves, so the lab asks for that. It gives no concentrations.
- Iron in a tablet and the strength of hydrogen peroxide are not CBSE practicals. They are there for any student and for the Topics page.

## Guesses to confirm with a chemistry teacher

- 0.100 M standards in 250 mL, a 10 mL pipette, permanganate near 0.02 M, 10 mL of 1 M sulphuric acid in the flask. Schools vary.
- Oxalic acid: the first drop takes about 10 s to fade at 60 °C and well over a minute at 25 °C, and later drops 1 to 2 s when warm. The rate constants and activation energies are chosen to give that. They are not from a paper.
- Oxalic acid breaks down slowly above 60 °C, by a few percent in two minutes at 95 °C.
- Hydrochloric acid makes the titre 2 to 5% too high and nitric acid 2 to 8% too low. The direction is well known, the size is a guess.
- Brown manganese dioxide forms when free acid falls below about 0.03 M.
- A flask warms by 2.5 °C a second and cools with a time constant of 7 minutes.
- Pink is seen from 0.000005 M permanganate. Colours are tuned by eye.
- The upper edge of the meniscus is read, because the liquid is dark. Parallax is 0.2 mL at full eye offset, as in the acid-base lab.
- Trials agree when they are within 0.10 mL. The first trial never counts.
- Feedback changes at 1% and 3% error, or 1.5% and 4% for the tablet and the peroxide. This is not the CBSE marking scheme.
- "Good" also needs the student's own line, even when the answer is worked out from the titres without it. It may be 0.16 mL (8% of the height of the graph) from the mean of the two trials that agree. The line starts 0.4 mL or more below them, so work with a line that was never moved is never "good". `shared/test/lines.test.js` checks this.
- The arithmetic is only called wrong when the answer fits neither the student's line nor the mean of the two trials that agree.
- The peroxide percentage is grams in 100 mL.

## Checked against sources (2026-12-22)

- Potentials: MnO₄⁻/Mn²⁺ 1.51 V, H₂O₂/H₂O 1.763 V, O₂/H₂O₂ 0.695 V (opentextbc.ca, Introductory Chemistry, appendix of standard reduction potentials). So permanganate is not a stronger oxidising agent than peroxide; what matters is that it lies above O₂/H₂O₂.
- Heating to 50 to 60 °C, sulphuric acid and not hydrochloric or nitric acid (a school web page, vedantu.com). The upper limit of 70 °C in the lab is still a guess: that page gives 60 to 70 °C in one place and 50 to 60 °C in another.

## Left out

- Dissolving and making up the solution, rinsing the burette, and pipetting errors.
- Air oxidising iron(II), water of crystallisation lost from old crystals, and permanganate that weakens in light.
- Manganese dioxide that dissolves again in hot oxalic acid.
- The voltage is shown only for iron(II) in sulphuric acid. A platinum wire in oxalic acid or peroxide does not settle at a value that theory predicts.
- All translations are machine drafts that no native speaker has checked.
- Speed has not been measured on a real low-cost phone.
- Praise needs an answer that follows from the student's own trials: both trials that agree have titres within 0.12 mL of what the burette gave, and the answer fits the student's line, or the mean of the two trials, within the limit for "good" (1% or 1.5%). These limits are guesses.
