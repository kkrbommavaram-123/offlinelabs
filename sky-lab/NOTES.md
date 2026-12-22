# Sky, seasons and shadows: notes

The third bench for young children (ages 8 to 15). `node sky-lab/build.js` makes `dist/sky-lab.html` (one offline file, kept under 300,000 bytes). `node --test sky-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: the Sun, the Moon and the eclipses. No page code in it.
- `src/practicals.js`: the five investigations, their hidden values, checks, questions and reasons.
- `src/draw.js`, `src/app.js`: the picture and the controls. The map on the globe is made from Natural Earth (public domain), in squares of 2 degrees.

It follows `balance-lab/` and the README section "A bench for young children".

## The five activities

| Activity | Change | Read | What a child finds |
| --- | --- | --- | --- |
| shadow | time of day | length of the shadow (cm) | shortest at noon, and it points away from the Sun |
| season | month | height of the noon Sun (degrees) | the Sun climbs higher in summer; the lean of the Earth is the cause, not the distance |
| tilt | lean of the Earth | hours of light in one turn | no lean, no seasons: every day has 12 hours |
| moon | day of the Moon month | lit squares on the face | we see more or less of the sunlit half; it is not the Earth's shadow |
| eclipse | height of the Moon above the line | dark squares on the face | an eclipse needs a full or new Moon that is also on the line |

Six places: Tromsø, London, Delhi, Mexico City, Nairobi and Sydney. South of the equator the noon Sun is usually in the north, the seasons are swapped and the lit side of the Moon is turned. In Delhi, Mexico City and Nairobi the lab shows what really happens there, such as a Sun almost overhead or, inside the tropics, a noon shadow that changes side.

## Where it fits

NCERT Curiosity: Class 6 chapter 12 (Beyond Earth), Class 7 chapter 12 (Earth, Moon, and the Sun), Class 8 chapter 11 (Keeping Time with the Skies). Chapter titles come from a web search; the chapters were not read. None of this is a board practical.

## What was checked

Noon height, height and direction at 8 o'clock, and day length were compared with PyEphem for six places in four months. Heights agree within 0.3 degrees and day lengths within 0.03 hours. The tests keep those values.

## Choices and simplifications to confirm with a teacher

- The clock shows Sun time: 12:00 is when the Sun is highest. A real clock can differ by an hour or more.
- Each month is shown on its 21st day (2026).
- Sunrise and sunset are for the middle of the Sun, without the bending of light in the air. Real days are about 7 to 12 minutes longer in most of these places, and longer still in Tromsø.
- The Moon month is 29.53 days and the Moon moves steadily. The real Moon can be more than half a day early or late.
- The Moon is drawn as it looks when it is low, setting before the full Moon and rising after it. Its tilt depends on the place only, not on the month.
- The Moon passes 363,300 km (near) or 405,500 km (far) away. The Earth's full shadow is pure geometry, without the 2% that the air adds.
- A solar eclipse is seen from the middle of the day side of the Earth.
- Heights in the eclipse picture are to scale; distances and the Sun are not, and the picture says so.
- The tape is 240 cm long. Longer shadows are not measured.
- English sentences are at most 16 words and below Grade 4 by the Flesch-Kincaid formula. No child has tried the lab.

## Not tested

- A real low-cost phone, Safari, children, and the read-aloud button with real voices.
- All translations are machine drafts that no native speaker has checked.
