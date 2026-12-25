# Strings and waves: notes

`node waves-lab/build.js` makes `dist/waves-lab.html` (one offline file). `node --test waves-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: the physics. How fast waves run, what swings and how strongly, and where ripples go. No page code and no text.
- `src/practicals.js`: the ten practicals, their hidden values, the set-up checks, the best line and the answers. Messages are returned as keys.
- `src/draw.js`: the pictures, on a phone and on a wide screen, and the close-up of each scale.
- `src/app.js`: the controls, the film, the stopwatch, the graph, the puzzles and Practical Mode.

## The physics

g = 9.8 N/kg everywhere.

- **pulse**: a spring that is stretched further has a stronger pull and fewer coils in each metre. One trip takes √(mass ÷ stiffness), whatever the length. This is exact for a spring whose own length is small. A held end turns the pulse upside down, a loose end does not.
- **wire, mains, loops**: v = √(T ÷ μ), and a wire swings strongly when a whole number of half waves fits on it. The tests follow a chain of 60 beads step by step and find the same times. How sharp the resonance is, is a guess (0.8% for a wire, 1.6% for the string).
- **mains**: the current in the brass wire turns round twice in each cycle, so the force goes up once and down once: the wire follows the mains. An electromagnet pulls steel at both peaks of the current, so the wire swings twice as often. A push in the middle makes no even number of loops.
- **ripple, bounce, shallow, gap**: (2πf)² = (gk + σk³ ÷ ρ) tanh(kh), with water at 20 °C. Water about 5 mm deep gives nearly the same speed at all frequencies of the practical, which is why the line through zero works. It is within 8% from 5 to 15 Hz.
- **shallow**: sin i ÷ sin r = λ₁ ÷ λ₂, from the same relation.
- **gap**: the first quiet direction has a sin θ = λ. The tests add up 80 small waves in the gap and find the same angle to 0.6°. In water the edges of the gap and the walls blur this. The lab shows the angle as if it were sharp.
- **echo**: 331.3 √(1 + c ÷ 273.15) m/s in dry air. The student claps in step with the echo, and 20 claps are timed.

## How a practical is marked

- All ten graphs are lines through zero with one ring. The ring starts far from every possible answer, so a ring that nobody has moved is never marked as good.
- The answer is compared with the hidden value, and the arithmetic with the student's own line or with the best one (to 2% and the rounding). An answer rounded to two figures counts as well, so 1.46 written as 1.5 gets no note about the arithmetic. It must still lie within the limit for "good" itself. When only the rounding took it out of that limit, the feedback says so and asks for three digits. The feedback names each reading that was written down wrongly, each row with a wrong number of trips, claps or loops (with that number), and each row where the watch was stopped more than 0.35 s off or the wire did not swing most (more than 1.2% off).
- The student's own line must lie close to the points too, also when the answer is worked out from the readings without it: at the last point, at most 8% of the height of the graph from the best line. The answer from the student's own line must also be at least fair, beside the true one or the one from the best line. A line within 2% is always close enough, because a finger hardly lays it better. A line that is close to the best one through all the points but one is fine too, because a student may rightly pass by a slip. So work with a ring that was never moved is never "good". The other labs use the same rule. When the line passes one reading by, its answer is still compared with the true one or the one through all the readings, so no point can be left out to make a wrong line right.
- Good and fair results: 5 and 10% for `pulse`, `tension`, `ripple` and `gap`; 4 and 8% for `bounce` and `shallow`; 3 and 6% for `length`, `mains`, `loops` and `echo`. A result is "good" only when none of these mistakes was made.
- The crooked protractor of `bounce` and `gap` shows 82 to 86 or 94 to 98 on the normal, never nearly 90, so a student who takes it for a straight one is not "good". The angle asked for in `bounce` is never 44 to 46°, because 90° − u would then be right too. Tests count both.
- A reading of `shallow`, `gap` or `ripple` may be one small line beside the nearest one, as in the set-up: the true value often lies between two lines.
- An answer typed with three figures, such as 1.30, does not count as rounded to two.
- Accepted: in `bounce` the law r = i gives the right answer without the graph.
- One clap too few near the wall (echo after less than 0.42 s) is not always named, because it cannot be told from a hand that was 0.3 s off. One clap too many in the reading at 100 steps is not named, and the result still "good", for about 8 in 100 simulated students with up to 0.1 s of slip. From 120 steps on it is always named.

## Where the numbers and facts come from

- Sonometer with a changing length and with a changing load, fork of 256 Hz, paper rider: NCERT Laboratory Manual Physics XI, experiment 15 (kelm107.pdf). In the CBSE list 2025-26: class XI section B, 8 and 9; class XII section A, 6.
- Brass or other conducting wire between the poles of a horseshoe magnet, with the force following the current: BIT Mesra, Physics laboratory, "Sonometer". Electromagnet, with twice the frequency: BYJU's, "frequency of AC mains with a sonometer".
- Ripple tank with a shallow plate about 2 mm under the water, strobe, sin θ₁ ÷ v₁ = sin θ₂ ÷ v₂, and a sin θ = λ for a gap of about 3 cm: University of Toronto, "Wave Phenomena".
- Slowest ripples, 1.7 cm long and 0.23 m/s: Wikipedia, "Capillary wave". The lab's own relation gives the same.
- Clap and echo, about 340 m/s: University of New South Wales, Physclips.
- Slinky for class 9: Vedantu. Reflection at a held and at a loose end: Penn State, D. Russell, "Reflection of waves from boundaries".
- Speed of sound for a temperature: √(γRT) in Stanford CCRMA, "Speed of sound in air", gives 343 m/s at 20 °C, as here.
- The thick wire of the free work has 1.2 g/m, so that the highest fork finds its place on the scale also with the smallest load. The dial ends at 130 Hz, because the lightest string needs 121 Hz for four loops.
- Not from a source: the sizes and masses on the benches, the time of one trip along the spring (0.6 to 1 s), the frequency of the mains between 47 and 53 Hz. Real mains stay much closer to 50 or 60 Hz; the spread is there so that the answer cannot be guessed.

## In the exam lists

- CBSE Class 9: pulse on a slinky. Class 11: sonometer, length and tension. Class 12: frequency of the mains.
- Cambridge IGCSE: ripple tank, and speed of sound by the echo. WAEC: ripple tank and sonometer. KCSE: waves and stationary waves, and the echo method.
- IGCSE, WAEC and KCSE were compared only with the list of practicals for this project and with unofficial pages, not with the official syllabus.

## Simplified

- Pulses and ripples do not die away, and the ends of the wire do not give way.
- The mass of a hanger is known exactly, and the pulley has no friction. On a real sonometer it makes the tension in the wire differ from the load.
- The pictures are not all to scale. The swinging of the wire is drawn much slower and wider than it is.
- The magnet is drawn with one pole behind the wire and one in front, because only then the force points up and down.

## Languages

English was written first. The other nine are machine drafts and need a science teacher who teaches in that language. The tests check that every line is there and that its numbers and blanks match.
