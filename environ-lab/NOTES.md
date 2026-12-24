# Measuring the environment: notes for whoever changes this lab

- `src/kernel.js`: humidity, wind, light, soils and waters, and how every instrument is read. No page code and no text.
- `src/practicals.js`: the two practicals, their hidden values and the marking. An answer is proved only when the notes hold the readings that it needs.
- `src/draw.js`: the pictures. `src/app.js`: the page. `build.js` packs code and text (`shared/pack.js`).

## Where the numbers come from

- **Humidity.** Magnus formula for the pressure of water vapour, and the psychrometer formula with A = 0.000662 per °C at 1013 hPa, which is for a wet bulb in moving air. The table in step 4 comes from it. It agrees within 1.5% with a printed school table (WHRO, Virginia), and `test/kernel.test.js` checks that. Tables for a hygrometer in still air (A = 0.0008) give a few percent less.
- **The two places.** Open field: 29 to 34 °C, 6 to 9 °C difference, 45 to 90 turns, 50 000 to 95 000 lux. Under trees: 3 to 7 °C cooler, 1 to 3 °C difference, 4 to 14 turns, 1200 to 6000 lux. In real woods the highest temperature of the day is often about 4 °C below that of open land, and more than 10 °C only in extreme cases. Usual tables say 100 000 lux in full sun, 10 000 lux in the shade of one tree and less in a wood. The combination is our own setting for a warm, sunny day.
- **Anemometer.** One turn stands for 2 m of wind. This is our own number, and the text says that real instruments have their own.
- **Soil texture.** Sand falls apart, loam cracks when it is bent, clay bends into a smooth ring: the ring method of the FAO (Global Soil Doctors, field exercise P01a), made simpler.
- **Water in the soil.** 50 mL of water on 50 mL of dry soil in a funnel with cotton wool, the method of WAEC and of Nigerian school notes. How much runs through (sand 39 to 42 mL, loam 29 to 33, clay 21 to 23) is our own setting. It lies between the field capacity and the saturation in the table of the Soil Management Guide of Manitoba, for soil that was poured in loosely. The order is what schools find, but real samples differ a lot. A real clay also needs far longer than the others, an hour or more. The lab says so (`real.soil`).
- **Water content.** Share of the fresh mass, as in school books. Soil science divides by the dry mass. The lab names this mistake (`slip.bydry`).
- **pH.** 5, 7 and 8, not linked to the kind of soil.
- **Discs in water.** 420, 90 and 25 cm. Enough light for plants reaches about 2.7 times this depth. So "at a depth of 1 m it is dark" is right for the river (0.7 m).

## Choices

- In Practical Mode the picture has the same background for both places and the same colour for all three soils. Otherwise the picture would give the answer away.
- The humidity may be 2% off, because printed tables differ by about that much. Under the trees, the wrong row of the table often gives nearly the same number. The lab then cannot tell the two ways apart, and it says "right".
- Temperatures are whole degrees, and the student has to read them exactly. The light may be one step off.
- A kind of soil is proved by the water test or by the roll. Drying and pH do not prove it.
- In Practical Mode nothing has to be waited for. After each note the next instrument, place or soil comes by itself.
