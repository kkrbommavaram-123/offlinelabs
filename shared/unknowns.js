// Test mode: what a teacher can set in each practical. Used only in Node, by the builds of the labs and of the teacher's page.
// Rules, because codes that teachers have already written down must keep working:
//  - `n` is part of every code. Never change or reuse one; a new practical takes the next free number (at most 127).
//  - Never change `from`, `to`, `step` or `list` of a practical that is live. Give it a new `n` instead.
// name: key of the practical's name, when it is not p.<id>
// set: the values the teacher chooses. An empty list means that the code alone decides the hidden values.
//   at      where the value goes in the hidden values of the practical, such as "X" or "f.0"
//   label   key in the lab's strings.json, or plain signs that need no translation;  unit: shown after the value
//   from, to, step   a range of numbers;  list: other values;  text: how to find the words for a value in strings.json
const range = (at, label, unit, from, to, step) => ({ at, label, unit, from, to, step });
const SALTS = () => require('../salt-lab/src/practicals.js').PRACTICALS;
const salt = id => [{ at: 'salt', label: 'appTitle', list: SALTS()[id].salts }];
const LABS = {
  titration: { dir: 'titration-lab', practicals: {
    oxalic: { n: 1, name: 'sysOxalic', set: [range('trueConc', 'lblSubmitMolarity', 'M', 0.08, 0.12, 0.0005)] },
    carbonate: { n: 2, name: 'sysCarbonate', set: [range('trueConc', 'lblSubmitMolarity', 'M', 0.08, 0.12, 0.0005)] }
  } },
  circuits: { dir: 'circuit-lab', practicals: {
    ohm: { n: 3, set: [range('X', 'ans.X', 'Ω', 4, 8, 0.05)] },
    series: { n: 4, set: [{ at: 'R1', label: 'R₁', unit: 'Ω', list: [3, 4, 5] }, { at: 'R2', label: 'R₂', unit: 'Ω', list: [6, 7, 8] }] },
    resistivity: { n: 5, set: [] },
    bridge: { n: 6, set: [range('X', 'ans.X', 'Ω', 3, 8, 0.05)] },
    diode: { n: 7, set: [{ at: 'model', label: 'propModel', list: ['si', 'ge'], text: 'mat.' }] }
  } },
  optics: { dir: 'optics-lab', practicals: {
    focal: { n: 8, set: [range('f.0', 'ans.fl', 'cm', 10, 18, 0.1), range('f.1', 'ans.fm', 'cm', 10, 18, 0.1)] },
    lens: { n: 9, set: [range('f', 'ans.f', 'cm', 10, 16, 0.1)] },
    mirror: { n: 10, set: [range('f', 'ans.f', 'cm', 10, 16, 0.1)] },
    slab: { n: 11, set: [range('glass.nd', 'ans.n', '', 1.48, 1.62, 0.01)] },
    prism: { n: 12, set: [range('glass.nd', 'ans.n', '', 1.5, 1.58, 0.01)] }
  } },
  microscope: { dir: 'microscope-lab', practicals: {
    size: { n: 13, set: [] },
    stomata: { n: 14, set: [range('density.0', 'ans.lower', '/mm²', 65, 105, 1), range('density.1', 'ans.upper', '/mm²', 18, 40, 1)] },
    plasmolysis: { n: 15, set: [range('sap', 'ans.half', 'mol/L', 0.24, 0.42, 0.01)] },
    mitosis: { n: 16, set: [range('index', 'ans.index', '%', 11, 17, 0.5)] },
    pollen: { n: 17, set: [range('rate', 'ans.rate', 'µm/min', 3, 6, 0.1)] }
  } },
  pendulum: { dir: 'pendulum-lab', practicals: {
    second: { n: 18, set: [] },
    mass: { n: 19, set: [range('top', 'length', 'cm', 50, 95, 1)] },
    damping: { n: 20, set: [] },
    planet: { n: 21, set: [{ at: 'world', label: 'propWorld', list: ['moon', 'mars', 'venus', 'jupiter', 'titan'], text: 'world.' }] }
  } },
  sound: { dir: 'sound-lab', practicals: {
    speed: { n: 22, set: [range('t', 'lblTemp', '°C', 15, 35, 0.5)] },
    end: { n: 23, set: [] },
    // Not within 12 Hz of a known fork (320 and 426.7 Hz), as in the lab itself
    fork: { n: 24, set: [{ at: 'x', label: 'ans.f', unit: 'Hz', list: Array.from({ length: 196 }, (_, i) => 285 + i).filter(f => [320, 426.7].every(k => Math.abs(f - k) >= 12)) }] },
    modes: { n: 25, set: [range('t', 'lblTemp', '°C', 18, 32, 1)] }
  } },
  redox: { dir: 'redox-lab', practicals: {
    oxalic: { n: 26, set: [range('M', 'ans.M', 'M', 0.0175, 0.0225, 0.0001)] },
    mohr: { n: 27, set: [range('M', 'ans.M', 'M', 0.0175, 0.0225, 0.0001)] },
    tablet: { n: 28, set: [range('mg', 'ans.mg', 'mg', 54, 68, 0.5)] },
    peroxide: { n: 29, set: [range('pc', 'ans.pc', '%', 2.1, 3.1, 0.05)] }
  } },
  salt: { dir: 'salt-lab', practicals: {
    gas: { n: 30, set: salt('gas') }, colour: { n: 31, set: salt('colour') }, white: { n: 32, set: salt('white') }, any: { n: 33, set: salt('any') }
  } }
};
// What one lab needs to open a code: the same list without the words for the teacher
const forLab = id => Object.fromEntries(Object.entries(LABS[id].practicals).map(([p, { n, set }]) => [p, { n, set: set.map(({ at, from, to, step, list }) => (list ? { at, list } : { at, from, to, step })) }]));
module.exports = { LABS, forLab };
