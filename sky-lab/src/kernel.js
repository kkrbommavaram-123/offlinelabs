/* Sky, seasons and shadows: where the Sun, the Earth and the Moon are, and what follows from it. No page code in it.
   Every picture and every instrument shows a value worked out here. Angles are in degrees, lengths in cm or km as named.
   Time is Sun time: 12 is the moment when the Sun is highest. North, east and anything above the Earth's path are positive. */
(function (root) {
  const RAD = Math.PI / 180, sin = a => Math.sin(a * RAD), cos = a => Math.cos(a * RAD), tan = a => Math.tan(a * RAD);
  const asin = x => Math.asin(Math.max(-1, Math.min(1, x))) / RAD, turn = a => ((a % 360) + 360) % 360;
  const LEAN = 23.44;   // the tilt of the real Earth

  // ---------- the year ----------
  const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  /* How far round its path the Earth is on the 21st of a month: 0 in March, 90 in June, 180 in September, 270 in December.
     The short formula for the Sun of the Astronomical Almanac, good to about 0.01 degrees; the year 2026 stands for every year. */
  function season(month) {
    const n = (Date.UTC(2026, MONTHS.indexOf(month), 21, 12) - Date.UTC(2000, 0, 1, 12)) / 864e5, g = 357.528 + 0.9856003 * n;
    return turn(280.460 + 0.9856474 * n + 1.915 * sin(g) + 0.020 * sin(2 * g));
  }
  // The latitude that has the Sun straight above it. This is where the seasons come from: no tilt, no change.
  const overhead = (lon, lean = LEAN) => asin(sin(lean) * sin(lon));

  // ---------- places ----------
  const PLACES = { tromso: [69.6, 19], london: [51.5, 0], delhi: [28.6, 77.2], mexico: [19.4, -99.1], nairobi: [-1.3, 36.8], sydney: [-33.9, 151.2] };

  // ---------- the Sun in the sky ----------
  // height above the horizon, and the direction along the ground: 0 north, 90 east, 180 south, 270 west
  function sun(lat, dec, hour) {
    const H = (hour - 12) * 15, up = sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(H);
    const east = -cos(dec) * sin(H), north = cos(lat) * sin(dec) - sin(lat) * cos(dec) * cos(H);
    return { height: asin(up), side: turn(Math.atan2(east, north) / RAD), east, north, up };
  }
  // Hours from sunrise to sunset, for the middle of the Sun and without the bending of light in the air
  function daylight(lat, dec) { const x = -tan(lat) * tan(dec); return x <= -1 ? 24 : x >= 1 ? 0 : 2 * Math.acos(x) / RAD / 15; }
  // Hours of light since midnight
  const lightSince = (lat, dec, hours) => { const half = daylight(lat, dec) / 2; return Math.max(0, Math.min(hours, 12 + half) - (12 - half)); };
  // cm of shadow behind an upright stick, or null when the Sun is down
  const shadow = (stick, height) => (height > 0 ? stick / tan(height) : null);

  // ---------- the Moon month ----------
  const MONTH = 29.53;   // days from one new Moon to the next, on average
  const moonAt = day => 360 * day / MONTH;   // how far the Moon has gone round, seen from the Earth: 0 new, 180 full
  const lit = day => (1 - cos(moonAt(day))) / 2;   // lit part of the face; also the lit part of a line across it
  const PHASES = ['new', 'crescent', 'half', 'gibbous', 'full', 'gibbous', 'half', 'crescent'];
  const phase = day => PHASES[Math.round(turn(moonAt(day)) / 45) % 8];
  const grows = day => turn(moonAt(day)) < 180;
  /* Where the lit side points when the Moon is low in the sky: [right, up]. Growing, it is seen as it sets in the west;
     shrinking, as it rises in the east. The Sun is then below the horizon on that side. */
  const litSide = (lat, day) => [(grows(day) ? 1 : -1) * sin(lat), -cos(lat)];

  // ---------- eclipses ----------
  const EARTH = 6371, MOON = 1737, SUN = 696000, SUNWAY = 149.6e6;   // radii and the distance to the Sun, km
  const AWAY = { near: 363300, far: 405500 };   // the Moon at its usual nearest and farthest, km
  // Radius of the Earth's full shadow where the Moon goes through it
  const shade = far => EARTH - (SUN - EARTH) * AWAY[far] / SUNWAY;
  const overlap = (a, b) => Math.max(0, Math.min(a[1], b[1]) - Math.max(a[0], b[0]));
  /* `high`: km that the Moon is above the line through the Sun and the Earth, in the middle of its path.
     Full Moon: the part of a line up the Moon that lies in the full shadow of the Earth.
     New Moon: the part of a line up the Sun that the Moon covers, seen from the middle of the day side of the Earth. */
  function eclipse({ moon, high, far }) {
    if (moon === 'full') { const s = shade(far); return { hidden: overlap([-s, s], [high - MOON, high + MOON]) / (2 * MOON), disc: MOON, cover: s, off: high }; }
    const way = AWAY[far] - EARTH, disc = Math.asin(SUN / SUNWAY) / RAD, cover = Math.asin(MOON / way) / RAD, off = Math.atan(high / way) / RAD;
    return { hidden: overlap([-disc, disc], [off - cover, off + cover]) / (2 * disc), disc, cover, off };
  }
  // Does the lighter outer shadow of the new Moon still touch the Earth somewhere?
  const touches = ({ high, far }) => high < EARTH + MOON + (SUN + MOON) * AWAY[far] / SUNWAY;

  const api = { RAD, LEAN, MONTHS, season, overhead, PLACES, sun, daylight, lightSince, shadow, MONTH, moonAt, lit, phase, grows, litSide, EARTH, MOON, AWAY, shade, eclipse, touches };
  root.SkyKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
