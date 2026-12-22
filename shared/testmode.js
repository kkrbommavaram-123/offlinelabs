// Test mode in a lab: the student types the teacher's code, does the practical, and gets a results file instead of the answer.
// Every exam-level lab uses this file, with testcode.js. The teacher's side is teacher-page/.
// The test is part of the practical (state.exam.test), so shared/save.js keeps it across a reload like everything else.
(function (root) {
  const C = root.OfflineTestCode;
  const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k != null)); return e; };
  const $ = id => document.getElementById(id);
  const attempt = f => { try { return f(); } catch (e) { return null; } };   // not every browser has everything

  /* lab.name          name of the lab, as in OfflineSave.start
     lab.practicals    what a teacher can set, filled in by the build from shared/unknowns.js
     lab.t(key)        the lab's text function
     lab.exam()        state.exam
     lab.make(id, rnd) new hidden values of a practical, as plain data
     lab.begin(id, h)  starts that practical and draws it. Without h it makes new hidden values as usual.
     lab.data()        the finished practical, as for the printed sheet (shared/sheet.js)
     lab.notes()       the lab's comments on the work, for the teacher
     lab.score()       [[question, answer, right answer, error], ...]; only if it does not follow from data().results
     Returns show(): call it at the end of renderExam(), each time the page is drawn. */
  function start(lab) {
    const t = lab.t, box = el('section', 'step-panel'), word = root.OfflineSheet.word;
    box.id = 'testBox'; document.querySelector('#panelExam .card-body').prepend(box);
    let wide = false, sure = false, failed = '', plain = '';   // form open; asking "are you sure"; what is wrong; message to copy by hand

    // The boxes to type in are made once and stay on the page, so that a new drawing or a reload loses nothing typed.
    const field = id => { const i = el('input', 'input-ctrl'), l = el('label', 'field-label'); i.id = id; i.type = 'text'; i.autocomplete = 'off'; l.htmlFor = id; i.onkeydown = e => { if (e.key === 'Enter') go(); }; return { i, l, all: el('div', 'field', l, i) }; };
    const code = field('testCode'), name = field('testName'), roll = field('testRoll');
    code.i.maxLength = 12; code.i.dir = 'ltr'; code.i.autocapitalize = 'characters'; code.i.spellcheck = false; name.i.maxLength = roll.i.maxLength = 60;
    const form = el('div', 'step-panel', code.all, el('div', 'param-grid', name.all, roll.all)), rest = el('div', 'step-panel');
    box.append(form, rest);
    const button = (id, key, click, cls = 'btn') => { const b = el('button', cls, t(key)); b.type = 'button'; b.id = id; b.onclick = click; return b; };

    function go() {
      const made = C.open(code.i.value, lab.practicals, lab.make), who = name.i.value.trim(), number = roll.i.value.trim();
      failed = typeof made === 'string' ? made : !who && !number ? 'tst.who' : '';
      if (!failed) {
        lab.begin(made.id, made.h);
        lab.exam().test = { code: made.code, name: who, roll: number, start: Date.now() };
        wide = false; name.i.value = roll.i.value = '';
      }
      show();
    }
    function leave() {   // back to an ordinary practical; the same code stays in the form, for the next student
      const e = lab.exam();
      code.i.value = C.pretty(e.test.code); name.i.value = roll.i.value = ''; wide = !!e.test.work; sure = false; plain = '';
      lab.begin(e.id); window.scrollTo(0, 0);
    }
    function finish(e) {   // what goes into the file is fixed at the moment of handing in
      const d = lab.data(), T = e.test;
      T.work = {
        v: 1, code: T.code, lab: lab.name, id: e.id, name: T.name, roll: T.roll, start: T.start, end: Date.now(), run: e.run, helped: !!e.helped, lang: document.documentElement.lang,
        score: lab.score ? lab.score() : d.results.map(r => [r[0][0], r[0][1], r[1][1], r[2] ? r[2][1] : '']),
        title: d.title, notes: (d.notes || []).filter(Boolean), tables: d.tables, graphs: d.graphs, calc: d.calc.filter(Boolean), said: lab.notes()
      };
      window.scrollTo(0, 0);
    }
    const about = w => [w.title, [w.name, w.roll].filter(Boolean).join(' · '), C.pretty(w.code) + ' · ' + new Date(w.end).toLocaleString(w.lang)];
    const text = w => [t('tst.head'), '', ...about(w), '', C.seal(w), ''].join('\n');
    const fileName = w => ['test', w.code, w.roll, w.name].filter(Boolean).join('-').replace(/[\s\\/:*?"<>|.\u2066\u2069]+/g, '-').slice(0, 80) + '.txt';
    const sent = () => { const T = lab.exam().test; if (T) T.saved = true; show(); };

    function saveFile() {
      const w = lab.exam().test.work, a = el('a'), url = URL.createObjectURL(new Blob([text(w)], { type: 'text/plain;charset=utf-8' }));
      a.href = url; a.download = fileName(w); document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000); sent();
    }
    const asFile = w => attempt(() => { const f = { files: [new File([text(w)], fileName(w), { type: 'text/plain' })] }; return navigator.canShare(f) ? f : null; });
    function copy() {   // the graph stays out: a message has less room than a file
      const said = text(Object.assign({}, lab.exam().test.work, { graphs: [] })), hand = () => { plain = said; show(); const a = $('testText'); a.focus(); a.select(); if (attempt(() => document.execCommand('copy'))) done(); };
      const done = () => { failed = 'tst.copied'; sent(); };
      const c = attempt(() => navigator.clipboard.writeText(said));
      if (c) c.then(done, hand); else hand();
    }
    // A second tap is needed before anything is deleted.
    const ask = (question, yes) => [el('p', 'check-bad', t(question)), el('div', 'btn-row', button('testYes', 'tst.yes', leave), button('testNo', 'tst.back', () => { sure = false; show(); }))];

    function show() {
      const e = lab.exam();
      if (!e) return;
      if (e.test && e.result && !e.test.work) finish(e);
      const T = e.test, w = T && T.work, list = $('selPractical');
      document.body.classList.toggle('in-test', !!T); document.body.classList.toggle('handed-in', !!w);
      if (list) list.disabled = !!T;
      const who = T && el('p', 'test-who', el('strong', '', t('tst.on') + ' ' , el('bdi', 'num', C.pretty(T.code))), el('span', '', [T.name, T.roll].filter(Boolean).join(' · ')));
      const told = failed && el('p', failed === 'tst.copied' ? 'note ok' : 'check-bad', t(failed));
      if (told) told.setAttribute('role', 'status');
      const kids = [];
      if (w) {
        const share = asFile(w);
        kids.push(who, el('h3', 'stage-title', t('tst.done')), el('p', 'exam-banner', t('tst.give')), el('div', 'btn-row', button('testSave', 'tst.file', saveFile, 'btn btn-primary'),
          share && button('testShare', 'tst.send', () => navigator.share(share).then(sent, () => {})), button('testCopy', 'tst.copy', copy)));
        if (plain) { const a = el('textarea', 'input-ctrl'); a.id = 'testText'; a.readOnly = true; a.value = plain; kids.push(a); }
        kids.push(told);
        if (T.saved) kids.push(...(sure ? ask('tst.wipe') : [button('testNext', 'tst.next', () => { sure = true; failed = ''; show(); })]));
      } else if (T) {
        kids.push(el('div', 'test-bar', who, sure ? null : button('testLeave', 'tst.leave', () => { sure = true; show(); }, 'btn btn-small')), el('p', 'note', t('tst.once')));
        if (sure) kids.push(...ask('tst.sure'));
      } else if (wide || e.step === 0) {
        if (!wide) kids.push(button('testHave', 'tst.have', () => { wide = true; show(); code.i.focus(); }));
        else {
          code.l.textContent = t('tst.code'); name.l.textContent = word('name'); roll.l.textContent = word('roll');
          kids.push(el('p', 'note', t('tst.keep')), told,
            e.maxStep ? el('p', 'note strong', t('tst.over')) : null,
            el('div', 'btn-row', button('testGo', 'tst.go', go, 'btn btn-primary'), button('testNo', 'tst.back', () => { wide = false; failed = ''; show(); })));
        }
      }
      form.classList.toggle('hidden', !!T || !wide);
      rest.replaceChildren(...kids.filter(Boolean));
      box.classList.toggle('hidden', !kids.length);
    }

    // A link such as /pendulum/#test-K7QF2M9X opens the form with the code in it. It is used once, so a reload stays where the student was.
    function link() {
      if (code.i.value && lab.exam() && !lab.exam().test) { wide = true; show(); }   // half-filled before a reload
      const m = /^#test-([\w-]+)$/.exec(location.hash);
      if (!m) return;
      attempt(() => history.replaceState(history.state, '', location.href.split('#')[0]));
      if (document.body.dataset.mode !== 'exam') $('tabExam').click();
      const T = lab.exam().test;
      if (T && T.code === C.tidy(m[1])) return;
      code.i.value = m[1]; wide = true; show();
    }
    setTimeout(link);   // after the lab has opened its saved work
    window.addEventListener('hashchange', link);
    return show;
  }
  root.OfflineTest = { start };
})(window);
