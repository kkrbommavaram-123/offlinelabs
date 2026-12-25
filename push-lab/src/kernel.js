/* Pushes and pulls: the science of the five activities. No page code in it.
   Every picture and every instrument shows a value worked out here. Lengths are in cm unless a name says otherwise. */
(function (root) {
  const G = 9.8;

  // ---------- 1. what a magnet pulls ----------
  /* The force in newtons that pulls the magnet off a thing. Iron and steel are the only ones here that a magnet pulls.
     A sheet of paper in between keeps the two apart, so the pull is weaker. */
  const PULL = { nail: 2.6, tin: 4.4, foil: 0, wire: 0, wood: 0, plastic: 0 }, MAGNET = { strong: 1, weak: 0.5 }, SHEET = { bare: 1, paper: 0.7 };
  const force = ({ thing, magnet, sheet }, extra = 1) => PULL[thing] * MAGNET[magnet] * SHEET[sheet] * extra;

  // ---------- 2. through cardboard ----------
  /* Paper clips that hang under a magnet with 1 mm cards in between. The pull falls with the square of the distance,
     counted from a point 2 mm inside the magnet. A big clip weighs half as much again as a small one. */
  const CLIP = { small: 1, big: 1.5 }, HOLD = { strong: 1, weak: 0.7 };
  const clips = ({ cards, magnet, clip }, extra = 1) => Math.round(18 * extra * HOLD[magnet] / CLIP[clip] / (1 + cards / 2) ** 2);

  // ---------- 3. a foil boat ----------
  /* A square boat with straight sides, folded from thick foil. It floats until the water it pushes aside weighs as much as
     the boat and its load, and goes under when the water comes over the edge. Masses in g, water in g for each cm³. */
  const FOIL = 0.027, WATER = { fresh: 1, salty: 1.2 }, WEIGHT = 10;   // foil: g for each cm², 0.1 mm thick;  one little weight: 10 g
  const shell = ({ base, side }) => FOIL * (base * base + 4 * base * side);
  const deep = (b, load) => (shell(b) + load * WEIGHT) / (WATER[b.water] * b.base * b.base);   // how deep the boat sits in the water with so many weights
  const carries = b => Math.floor((WATER[b.water] * b.base * b.base * b.side - shell(b)) / WEIGHT + 1e-9);

  // ---------- 4. a parachute ----------
  /* A square of thin plastic with a toy under it, dropped in still air. The air pushes back with the square of the speed.
     This is the exact answer for such a fall. Without a parachute the toy falls as if there were no air. */
  const AIR = 1.2, DRAG = 0.8, TOY = { light: 0.01, heavy: 0.03 };   // kg/m³;  no unit, for the whole area of the cloth;  kg, parachute and all
  const steady = ({ size, toy }) => Math.sqrt(2 * TOY[toy] * G / (AIR * DRAG * (size / 100) ** 2));   // m/s, once it no longer gets faster
  function fall(b) {   // seconds from the hand to the ground;  high in m
    if (!b.size) return Math.sqrt(2 * b.high / G);
    const v = steady(b), q = Math.exp(G * b.high / v ** 2); return v / G * Math.log(q + Math.sqrt(q * q - 1));
  }
  function fallen(b, t) { if (!b.size) return Math.min(b.high, G * t * t / 2); const v = steady(b); return Math.min(b.high, v * v / G * Math.log(Math.cosh(G * t / v))); }   // m after t seconds

  // ---------- 5. a car and a rubber band ----------
  /* The stretched band gives the car a push. Twice the stretch stores four times the energy, and rubbing takes the same amount for
     each cm of the way. So the way grows with the square of the stretch. */
  const FLOOR = { smooth: 1, carpet: 0.5 }, CAR = { empty: 1, full: 0.5 };
  const roll = ({ back, floor, car }, extra = 1) => 4 * back * back * FLOOR[floor] * CAR[car] * extra;

  const api = { PULL, MAGNET, SHEET, force, CLIP, HOLD, clips, WATER, WEIGHT, shell, deep, carries, TOY, steady, fall, fallen, FLOOR, CAR, roll };
  root.PushKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
