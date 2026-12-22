// The drawing on the home page is a real titration: 10 mL of 0.1 M HCl with 0.1 M NaOH and
// phenolphthalein. Every pH and colour comes from the lab's own chemistry kernel.
(function () {
  var K = window.TitrationKernel, svg = document.getElementById('scene');
  if (!K || !svg) return;
  var $ = function (id) { return document.getElementById(id); };
  var END = 10.06, V = 0, raf = 0, last = 0, pts = [], drop = 0;
  var ph = function (v) { return K.pH('strong_acid', 0.1, 10, 0.1, v); };
  var X = function (v) { return 428 + v / 12 * 138; }, Y = function (p) { return 408 - p / 14 * 148; };

  function show() {
    var p = ph(V), c = K.indicatorRGB('phenolphthalein', p, 0.9);
    var rgb = 'rgb(' + c.map(function (x, i) { return Math.round(x * [0.94, 0.98, 0.98][i]); }).join(',') + ')';
    $('s-liq').setAttribute('fill', rgb); $('s-top').setAttribute('fill', rgb); $('s-cast').setAttribute('fill', rgb);
    $('s-ph').textContent = p.toFixed(2);
    $('s-curve').setAttribute('points', pts.join(' '));
    $('s-dot').setAttribute('cx', X(V)); $('s-dot').setAttribute('cy', Y(p));
    $('s-bur').setAttribute('y', 40 + V * 9); $('s-bur').setAttribute('height', 232 - V * 9);
  }
  function add(dv) { V = Math.min(END, V + dv); pts.push(X(V).toFixed(1) + ',' + Y(ph(V)).toFixed(1)); }
  function reset(v) { V = 0; pts = []; add(0); while (V < v) add(0.05); }
  function tick(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    // fast at first, then drop by drop near the end point, as in a real titration
    add(dt * (V < 8.5 ? 3.2 : V < 9.7 ? 1 : 0.22));
    drop = (drop + dt * 2.6) % 1;
    $('s-drop').setAttribute('transform', 'translate(0 ' + (drop * drop * 128).toFixed(1) + ')');
    show();
    if (V < END) raf = requestAnimationFrame(tick); else stop();
  }
  function stop() { $('s-drop').style.opacity = 0; $('s-tap').setAttribute('transform', 'rotate(0 200 292)'); }
  function run(from) {
    cancelAnimationFrame(raf); reset(from); show();
    $('s-drop').style.opacity = 1; $('s-tap').setAttribute('transform', 'rotate(90 200 292)');
    last = performance.now(); raf = requestAnimationFrame(tick);
  }
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  reset(END); show(); stop();
  $('again').addEventListener('click', function () { run(0); });
  if (!calm) run(8.2);
})();
