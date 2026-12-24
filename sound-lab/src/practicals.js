/* The four resonance tube practicals: hidden values, set-ups, checks and answers.
   No DOM and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.SoundKernel || require('./kernel.js');
  const between = (rnd, a, b, d) => Number((a + rnd() * (b - a)).toFixed(d));
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
  const LOW = 3, HIGH = 108, NOTES = [80, 1200];   // cm: how far the water can go; Hz: what the loudspeaker can play
  const FORKS = [256, 288, 320, 341.3, 384, 426.7, 480, 512];   // a school set, from C to C
  const TUBES = [2, 3, 4, 5, 6];   // cm, inside

  /* The tube and what stands around it. Lengths in cm, t in °C, f in Hz.
     source  fork or speaker;  unknown: the fork has no number on it
     level   depth of the water below the mouth of the tube;  shift: how far the zero of the scale is below the mouth
     marks   the two rings on the tube, as depths, or null;  view: what is drawn inside the tube */
  const stand = over => Object.assign({ source: 'fork', unknown: false, f: 512, d: 3, t: 25, level: 8, shift: 0, marks: [null, null], view: 'none' }, over);
  const systemOf = s => K.tube({ d: s.d / 100, t: s.t });
  const reading = s => s.level - s.shift;
  // The two loud places, in cm, for the fork and the tube on the stand
  const loudPlaces = s => { const S = systemOf(s); return [1, 2].map(n => K.place(S, s.f, n) * 100); };
  // The loud note nearest to the one that is playing: [quarter waves in the tube, Hz]
  function loudNote(s) {
    const S = systemOf(s), list = [1, 2, 3, 4, 5, 6].map(n => [2 * n - 1, K.note(S, s.level / 100, n)]);
    return list.reduce((a, b) => (Math.abs(b[1] - s.f) < Math.abs(a[1] - s.f) ? b : a));
  }

  const twice = o => ({ x: 1000 / o.f, y: 2 * (o.r[1] - o.r[0]) });   // whole wave against the time of one vibration (ms)
  const waves = { x0: 0, x: 4.2, y0: 0, y: 160, xl: 'T = 1/f (ms)', yl: 'λ (cm)' };

  /* need: readings asked for;  tol: percent errors for "good" and "fair";  free: what the student may change
     point(row): its place on the graph, or null for the unknown fork;  from(line, exam): the answer that the line gives */
  const PRACTICALS = {
    speed: {
      need: 5, right: 1, cfg: 'thermo', free: ['fork', 'level'], tol: [3, 6],
      make: rnd => ({ t: between(rnd, 30, 70, 0) / 2, d: between(rnd, 2.6, 3.6, 1) }),
      setup: h => stand({ t: h.t, d: h.d }),
      point: twice, range: () => waves,
      answers: h => [{ id: 'v', value: K.air(h.t).c, unit: 'm/s', digits: 0, any: true, from: L => L.m * 10 }],
      guess: h => 3 * K.air(h.t).c, unit: 'm'
    },
    end: {
      need: 5, right: 1, cfg: 'zero', free: ['tube', 'level'], tol: [10, 20],
      make: rnd => ({ t: between(rnd, 18, 32, 0), f: pick(rnd, [426.7, 480, 512]), shift: between(rnd, 0.6, 1.1, 1) * (rnd() < 0.5 ? -1 : 1) }),
      setup: h => stand({ t: h.t, f: h.f, shift: h.shift, d: 3 }),
      point: o => ({ x: o.d, y: (o.r[1] - 3 * o.r[0]) / 2 }), range: () => ({ x0: 0, x: 7, y0: 0, y: 2.5, xl: 'd (cm)', yl: 'e (cm)' }),
      answers: h => {   // from the loudest places themselves, found without any reading error
        const pts = TUBES.map(d => { const [a, b] = loudPlaces(stand({ t: h.t, f: h.f, d })); return { x: d, y: (b - 3 * a) / 2 }; });
        return [{ id: 'k', value: K.fit(pts).m, unit: '', digits: 2, any: true, from: L => L.m }];
      },
      guess: () => 1.8, unit: 'cm'
    },
    fork: {
      need: 5, right: 0, cfg: 'zero', free: ['fork', 'level'], tol: [3, 6], known: [256, 320, 426.7, 512],
      make: rnd => { let x; do x = between(rnd, 285, 480, 0); while ([320, 426.7].some(f => Math.abs(f - x) < 12)); return { x, t: between(rnd, 18, 32, 0), d: between(rnd, 2.6, 3.6, 1), shift: between(rnd, 0.6, 1.1, 1) * (rnd() < 0.5 ? -1 : 1) }; },
      setup: h => stand({ t: h.t, d: h.d, shift: h.shift }),
      point: o => (o.unknown ? null : twice(o)), range: () => waves,
      answers: h => [{ id: 'f', value: h.x, unit: 'Hz', digits: 0, from: (L, e) => { const o = e.rows.find(q => q.unknown); return o && L.m > 0 ? 1000 * L.m / (twice(o).y - L.c) : null; } }],
      guess: () => 512 * 68 / 85, unit: 'Hz'
    },
    modes: {
      need: 4, right: 1, cfg: 'level', free: ['note'], tol: [3, 6],
      make: rnd => ({ t: between(rnd, 18, 32, 0), d: between(rnd, 2.6, 3.6, 1), level: between(rnd, 56, 70, 1) }),
      setup: h => stand({ source: 'speaker', f: 100, t: h.t, d: h.d, level: h.level }),
      point: o => ({ x: o.r[0], y: o.r[1] }), range: (pts = []) => ({ x0: 0, x: pts.some(q => q.x > 8) ? 12 : 8, y0: 0, y: 1200, xl: 'n', yl: 'f (Hz)' }),
      answers: h => [{ id: 'v', value: K.air(h.t).c, unit: 'm/s', digits: 0, any: true, from: (L, e) => 0.04 * longer(e) * L.m }],
      guess: () => 420, unit: 'Hz'
    }
  };
  const longer = e => e.read + 0.3 * e.h.d;   // the column as the student read it, with the part above the mouth, in cm

  // Can the graph be drawn? Null when it can, otherwise the key of what is missing. LEAST counts points on the graph.
  const LEAST = 3;
  const missing = (p, rows) => (rows.filter(o => p.point(o)).length < LEAST ? 'toastMore' : p.known && !rows.some(o => o.unknown) ? 'toastUnknown' : null);
  // ---------- the student's own line ----------
  // What the student's rings say, in the form that from() takes
  function drawn(L) { const m = L.length > 1 ? (L[1].y - L[0].y) / (L[1].x - L[0].x) : 0; return { m, c: L[0].y - m * L[0].x }; }
  const points = (id, rows) => rows.map(PRACTICALS[id].point).filter(Boolean);
  /* Where the rings start: so far from every possible answer that a line nobody has moved is never taken for one that was laid. */
  function start(id, rows, h) {
    const a = PRACTICALS[id].range(points(id, rows)), at = (x, y) => ({ x: a.x0 + (a.x - a.x0) * x, y: a.y0 + (a.y - a.y0) * y });
    return [at(0.2, 0.9), at(0.8, 0.1)];
  }
  /* Does the student's line lie away from the readings? It may be at most 8% of the height of the graph from the best one, at the first and the last point.
     The answer that the line gives must also be at least "fair", beside the best line's answer or the true one.
     A line within 2% of that height is always close enough (FINE): a finger on a small phone hardly lays it better.
     One reading may be a slip that the student rightly passed by, so a line close to the best one through the others is close enough. Its answer still counts beside the true one
     or the one through all the readings: no point is left out to make a wrong line right. */
  const FINE = 0.02, CLOSE = 0.08;
  function away(id, rows, h, rings) {
    const p = PRACTICALS[id], L = drawn(rings), all = points(id, rows), a = p.range(all), e = { h, rows, read: h.level }, whole = K.fit(all);
    const off = pts => {
      const b = K.fit(pts), xs = pts.map(q => q.x);
      const far = p.answers(h).some(q => [q.value, q.from(whole, e)].every(v => !(Math.abs(q.from(L, e) / v - 1) <= p.tol[1] / 100)));
      const gaps = [Math.min(...xs), Math.max(...xs)].map(x => Math.abs(L.c + L.m * x - b.c - b.m * x));
      return !(Math.max(...gaps) <= (far ? FINE : CLOSE) * (a.y - a.y0));
    };
    return off(all) && !(all.length > LEAST && all.some(o => !off(all.filter(q => q !== o))));
  }

  // Is the set-up right? Null when it is, otherwise the key of what to fix. `read` is the value the student typed.
  function check(p, h, s, read) {
    if (p.cfg === 'zero') return Math.abs(s.shift) <= 0.1 + 1e-9 ? null : 'chkZero';
    if (!(read > 0)) return 'chkEmpty';
    if (p.cfg === 'thermo') return Math.abs(read - h.t) <= 0.5 ? null : 'chkThermo';
    return Math.abs(read - h.level) <= 0.11 ? null : 'chkLevel';
  }

  /* "Any point on the line" gives the slope only when the line runs exactly through zero. This is the line from zero to its lowest
     point in use (a ring or a reading), so an answer between the two was worked out correctly. */
  function fromZero(L, rings, pts) {
    const x = Math.min(...[...rings, ...pts].map(q => q.x).filter(v => v > 0 && L.m * v + L.c > 0));
    return { m: L.m + L.c / x, c: 0 };
  }
  const agrees = (got, list, share) => { const own = list.filter(v => v > 0); return got >= Math.min(...own) * (1 - share) && got <= Math.max(...own) * (1 + share); };

  const api = { PRACTICALS, fromZero, agrees, FORKS, TUBES, LOW, HIGH, NOTES, LEAST, stand, systemOf, reading, loudPlaces, loudNote, longer, missing, points, drawn, start, away, check };
  root.SoundPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
