/* Balance, pulleys and ramps: the science of the five activities. No page code in it.
   Every picture and every instrument shows a value worked out here. Forces are in newtons, lengths in cm unless a name says otherwise. */
(function (root) {
  const G = 9.81, RAD = Math.PI / 180;

  // ---------- 1. the seesaw ----------
  /* Turning effects are counted in blocks × marks. The middle of the beam hangs a little below its pivot, as in a real balance,
     so a beam that is not level comes to rest at a tilt instead of falling over. Its ends rest on stops. */
  const STIFF = 8, STOP = 13 * RAD;
  const net = ({ blocks, place, weight, loadAt }) => blocks * place - weight * loadAt;   // above 0: the blocks' side goes down
  const restsAt = s => Math.max(-STOP, Math.min(STOP, Math.atan(net(s) / STIFF)));
  // One small step of the swinging beam. tilt in radians, turn in radians a second
  function swing({ tilt, turn }, s, dt) {
    const inertia = 6 + 0.12 * (s.blocks * s.place ** 2 + s.weight * s.loadAt ** 2);
    turn += (net(s) * Math.cos(tilt) - STIFF * Math.sin(tilt)) * 9 / inertia * dt; turn *= Math.exp(-2.2 * dt); tilt += turn * dt;
    if (Math.abs(tilt) > STOP) { tilt = Math.sign(tilt) * STOP; turn *= -0.2; }
    return { tilt, turn };
  }
  // The whole number of blocks that makes the beam level at a mark, or null when no whole number does
  function blocksFor(place, weight, loadAt, most = 12) { const n = weight * loadAt / place; return Number.isInteger(n) && n <= most ? n : null; }

  // ---------- 2. pulleys ----------
  /* `ropes` parts of one rope hold the box, and the rope runs over as many wheels. Each wheel passes on only a share of the pull,
     because it rubs on its axle. With two ropes or more, a small block with wheels goes up together with the box. */
  const PASSES = { oiled: 0.97, dry: 0.87 }, HOOK = { 1: 0, 2: 0.3, 3: 0.3, 4: 0.5 };
  function pulley({ ropes, load, wheels }, up = 20) {
    const e = PASSES[wheels]; let share = 0;
    for (let i = 1; i <= ropes; i++) share += Math.pow(e, i);
    return { pull: (load + HOOK[ropes]) / share, rope: up * ropes };
  }

  // ---------- 3. a cart on a ramp ----------
  const ROLL = 0.02;   // rolling resistance of the cart, as a share of the force on its wheels
  function slope({ length, height, load }) {
    const a = Math.asin(height / length);
    return { angle: a / RAD, pull: load * (Math.sin(a) + ROLL * Math.cos(a)), run: length * Math.cos(a) };
  }

  // ---------- 4. a block on a board that is tilted ----------
  /* Friction coefficients for a block at rest: [wooden block, block with a rubber sheet under it]. Typical values; real ones vary.
     A block starts to slide when tan(angle) is more than this number, whatever its weight. */
  const GRIP = { ice: [0.05, 0.12], tray: [0.22, 0.5], wood: [0.4, 0.7], cloth: [0.52, 0.75], sand: [0.72, 0.92] };
  const MOVING = 0.75;   // a sliding block rubs with this share of the grip it had at rest
  const grip = ({ surface, base }, extra = 1) => GRIP[surface][base === 'rubber' ? 1 : 0] * extra;
  const slipsAt = (s, extra) => Math.atan(grip(s, extra)) / RAD;
  // metres slid after t seconds on a board at `angle` degrees
  function slid(angle, mu, t) { const a = G * (Math.sin(angle * RAD) - MOVING * mu * Math.cos(angle * RAD)); return Math.max(0, a) * t * t / 2; }

  // ---------- 5. a block let go on a smooth ramp, then a flat floor ----------
  const FLOOR = { tiles: 0.28, mat: 0.42, grass: 0.6 }, SMOOTH = 0.05, SLANT = 30 * RAD;
  // How far it gets on the floor. The energy from the height is used up by rubbing, first on the ramp and then on the floor.
  const onFloor = ({ height, floor }, extra = 1) => height * (1 - SMOOTH / Math.tan(SLANT)) / (FLOOR[floor] * extra);
  /* Where the block is t seconds after it is let go: cm along the ground, below 0 while it is on the ramp. The bottom of the ramp is taken as smoothly curved. */
  function track(s, extra, t) {
    const down = G * (Math.sin(SLANT) - SMOOTH * Math.cos(SLANT)) * 100, L = s.height / Math.sin(SLANT), t1 = Math.sqrt(2 * L / down);
    if (t < t1) return { x: -(L - down * t * t / 2) * Math.cos(SLANT), done: false };
    const v = down * t1, stop = FLOOR[s.floor] * extra * G * 100, u = Math.min(t - t1, v / stop);
    return { x: v * u - stop * u * u / 2, done: t - t1 >= v / stop };
  }

  const api = { G, RAD, STOP, net, restsAt, swing, blocksFor, PASSES, HOOK, pulley, ROLL, slope, GRIP, MOVING, grip, slipsAt, slid, FLOOR, SMOOTH, SLANT, onFloor, track };
  root.BalanceKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
