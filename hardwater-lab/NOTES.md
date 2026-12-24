# Hard water and soap: notes for whoever changes this lab

- `src/kernel.js`: what the ruler, the eye or the burette shows on the four benches. No page code and no text.
- `src/practicals.js`: the four practicals, their hidden waters and the marking. An answer is proved only when the notes hold the readings that it needs. A reading that is taken again replaces the older one.
- `src/draw.js`: the benches. `src/app.js`: the page. `build.js` packs code and text (`shared/pack.js`).

## What it covers

- CBSE Class 10: cleaning power of soap in soft and in hard water ([curriculum 2026-27](https://cbseacademic.nic.in/web_material/CurriculumMain27/SecPart1/Science_SecP1_2026-27.pdf)).
- KCSE Form 4: causes and types of hardness, and how to remove them ([syllabus copy](https://blogs.ubc.ca/dadaab/files/2015/12/Handout-7.1-KCSE-Chemistry-Syllabus.pdf)).
- WAEC: hardness, comparing degrees of hardness, soapless detergents ([syllabus copy](https://myschoolgist.com/wp-content/uploads/2016/05/CHEMISTRY.pdf)). The Cambridge IGCSE 0620 practicals do not list hardness, so it has no line there.

## Where the numbers come from

- **Names.** Soft up to 60, moderately hard up to 120, hard up to 180, very hard above, in mg/L as calcium carbonate ([USGS](https://www.usgs.gov/water-science-school/science/hardness-water)). The same page says that hard water is not a health problem. The practical "Soap in soft and hard water" uses only waters that fit the names soft, hard and very hard.
- **Titration.** 50 mL of water, small portions of soap, foam that lasts 30 s ([WJEC](https://www.wjec.co.uk/media/d0lduz4j/determination-of-the-amount-of-hardness-in-water-using-soap-solution.pdf)). Its results give about 0.042 mL of soap per mg/L; the lab hides a value from 0.036 to 0.046. One calcium ion binds two soap ions, so the line is straight. The volume for distilled water, 1 to 2 mL, is our own setting.
- **Which ions.** Calcium and magnesium ([RSC](https://edu.rsc.org/resources/what-ions-cause-hardness-in-water/1788.article)). Iron(II) does it too; it is left out, because it is rare in drinking water.
- **Treatments.** Boiling and filtering, washing soda, an ion exchanger, and their equations ([RSC](https://edu.rsc.org/experiments/how-can-hardness-in-water-be-removed/1734.article)); distilling is in the KCSE syllabus. Causes of the two kinds, brine for a used exchanger, EDTA, and what is good and bad about hard water: [Institute of Education notes](https://instituteofeducation.ie/wp-content/uploads/2020/11/Chemistry_LC_Notes_Hardness_in_Water.pdf), [RSC](https://edu.rsc.org/download?ac=10983), [North Dakota State University](https://www.ndsu.edu/agriculture/extension/publications/water-softening-ion-exchange). The hardness that stays, 20 mg/L after boiling or washing soda and 3 mg/L after the exchanger, is our own setting.
- **Foam.** The height of the foam, the curve for the detergent and the hardness of rain, tap, well and sea water (5, 100, 280 and 6300 mg/L) are our own typical values. Tap and well water differ from place to place.
- **Safety.** Laboratory soap solution is often made with alcohol and is highly flammable; sodium carbonate irritates the eyes (RSC page above).

## Choices

- The calcium and magnesium salts of a detergent dissolve in water, those of soap do not ([RSC](https://edu.rsc.org/download?ac=508612)).
- The detergent stands for the common soapless kind. A few detergents do weaken in very hard water, which is why the foam gets a little lower here too.
- The hidden hardness may be off by 7 mg/L: readings that the notes accept lead at most 6 away. A student who uses plain proportion, and so forgets the soap for distilled water, lands within 7 above about 230 mg/L, and now and then from 200 mg/L up. The feedback names the mistake there too. A student who reads the graph a little wrong can meet the same number by chance and gets the same advice. No hidden water has 95 to 105 mg/L, because there 100 ÷ hardness and hardness ÷ 100 are too close to tell apart, and none has the hardness of a known water.
- The share of temporary hardness may be off by 2.5 points.
- Both burette benches use 50 mL of water, so that volumes of soap can be compared straight away.
- Hidden ranges are chosen so that the mistakes named in `slips` never give a right answer. `test/practicals.test.js` checks this.

## Not checked

- No chemistry teacher has tried the lab. The nine translations are machine drafts. No real phone and no Safari.
