# Comparing electrodes: notes for whoever changes this lab

- `src/kernel.js`: what the lamp, the thermometer, the eye, the test papers and the balance show on the three benches. No page code and no text.
- `src/practicals.js`: the three practicals, their hidden values and the marking. An answer is proved only when the notes hold the readings that it needs. A reading that is taken again replaces the older one.
- `src/draw.js`: the benches. `src/app.js`: the page. `build.js` packs code and text (`shared/pack.js`).
- It is a file of its own, because `electro-lab` is already 273 KB.

## What it covers

- Cambridge IGCSE 0620, section 4.1 ([syllabus 2026 to 2028](https://www.cambridgeinternational.org/Images/697205-2026-2028-syllabus.pdf)): molten lead(II) bromide, concentrated aqueous sodium chloride and dilute sulfuric acid with inert electrodes (Core), aqueous copper(II) sulfate with inert and with copper electrodes (Supplement).
- KCSE: electrolysis of brine, dilute sulfuric acid and copper(II) sulfate solution. The syllabus we read is an unofficial copy.

## Where the facts come from

- **Lead bromide.** The lamp lights only when it is molten; brown bromine, molten lead, fume cupboard ([RSC](https://edu.rsc.org/experiments/electrolysis-of-molten-leadii-bromide/1725.article)). Melts at 371 °C ([ATSDR, table 4-2](https://www.atsdr.cdc.gov/ToxProfiles/tp13-c4.pdf)); RSC says 373 °C, and an answer may be off by 5 °C.
- **Zinc chloride.** The lamp, chlorine and zinc ([RSC](https://edu.rsc.org/experiments/electrolysis-of-molten-zinc-chloride/826.article)). 290 °C ([Wikipedia](https://en.wikipedia.org/wiki/Zinc_chloride)).
- **Lead iodide.** 402 °C ([ATSDR, table 4-2](https://www.atsdr.cdc.gov/ToxProfiles/tp13-c4.pdf), [Sigma-Aldrich](https://sigmaaldrich.com/TO/en/product/aldrich/203602)); Wikipedia gives 410 °C. Bright yellow, darker when hot ([Wikipedia](https://en.wikipedia.org/wiki/Lead(II)_iodide)). Tin melts at 232 °C.
- **Solutions.** Concentrated salt solution gives chlorine, very dilute mainly oxygen; copper sulfate gives copper and oxygen ([Chemguide](https://chemguide.co.uk/inorganic/electrolysis/solutions.html)). Gas tests: Cambridge syllabus, section 12.5.
- **Weighing.** Rinse and dry before weighing; the deposit can fall off ([RSC](https://edu.rsc.org/experiments/quantitative-electrolysis-of-aqueous-copperii-sulfate/1883.article)). The mass follows Faraday's law with 96 485 C/mol and 63.55 g/mol.
- **Purifying copper.** Copper from the furnace is 98 to 99.5 % pure ([Chemguide](https://chemguide.co.uk/inorganic/extraction/copper.html)). Silver and gold fall as sludge, zinc and iron dissolve and stay in the solution, and small amounts of impurities lower the conductivity ([LibreTexts](https://chem.libretexts.org/Bookshelves/General_Chemistry/ChemPRIME_(Moore_et_al.)/17%3A_Electrochemical_Cells/17.05%3A_Refining_of_Copper)).

## Our own settings

- Wax melts at 58 °C (candle waxes differ). Molten lead iodide is drawn dark red-brown.
- Carbon loses 0.02 g in one hour. Oxygen does attack carbon, but how fast depends on the rod.
- The impure electrode holds 80 to 95 % copper, much less than real blister copper, so that a balance with 0.01 g shows the difference. All of the rest falls as mud. With zinc or iron in it, a little less copper would dissolve than settles.
- Indicator paper is red in the acid, purple beside the electrode in salt solution, and orange in copper salts.
- The tubes always hold enough gas for a test. Chlorine dissolves in water, so in a real cell less of it collects at first.
- Very dilute salt solution gives oxygen only. A real cell gives a little chlorine too; the site says so on its About page.

## Choices

- By default the bottles P, Q and R never hold three salts, so that the lamp has something to tell apart. A teacher's code can hold three salts.
- X and Y come from acid, concentrated and very dilute salt solution and are never the same. The code stores them as one pair (`XY`).
- Teacher test numbers 167, 168 and 169. With them the block for chemistry (128 to 169) is full.
- Hidden ranges are chosen so that the mistakes named in `slips` never give a right answer. `test/practicals.test.js` checks this.

## Not checked

- No chemistry teacher has tried the lab. The nine translations are machine drafts. No real phone and no Safari.
