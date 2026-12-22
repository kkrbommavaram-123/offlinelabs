// The printable lab sheet and the viva questions of a practical. Every lab with exam practicals uses this file and sheet.css.
// After the student submits an answer, a button opens the sheet: one page with blanks for the name, the aim, the
// apparatus, the student's own readings and graph, the result, precautions and five questions for the viva. The page then
// prints it, or saves it as a PDF. See "Printable sheet" in the README for what a lab has to provide.
(function (root) {
  // print button, print, close, "with answers", hint for the viva, then the words on the sheet
  const WORDS = ['open', 'print', 'close', 'answers', 'hint', 'name', 'class', 'roll', 'date', 'aim', 'apparatus', 'readings', 'graph', 'calc', 'result', 'care', 'viva', 'sign', 'marks'];
  const TEXT = {
    en: ['Print lab sheet', 'Print or save as PDF', 'Close', 'Print the answers too (for teachers)', 'Say your answer aloud first. Then tap the question to check it.', 'Name', 'Class', 'Roll number', 'Date', 'Aim', 'Apparatus', 'Observations', 'Graph', 'Calculation', 'Result', 'Precautions', 'Viva questions', 'Teacher’s signature', 'Marks'],
    hi: ['लैब शीट प्रिंट करें', 'प्रिंट करें या PDF में सहेजें', 'बंद करें', 'उत्तर भी प्रिंट करें (शिक्षकों के लिए)', 'पहले अपना उत्तर बोलकर दें। फिर जाँचने के लिए प्रश्न पर टैप करें।', 'नाम', 'कक्षा', 'रोल नंबर', 'तारीख', 'उद्देश्य', 'उपकरण और सामग्री', 'प्रेक्षण', 'ग्राफ़', 'गणना', 'परिणाम', 'सावधानियाँ', 'मौखिक प्रश्न (वाइवा)', 'शिक्षक के हस्ताक्षर', 'अंक'],
    te: ['ల్యాబ్ షీట్‌ను ప్రింట్ చేయండి', 'ప్రింట్ చేయండి లేదా PDFగా సేవ్ చేయండి', 'మూసివేయండి', 'జవాబులను కూడా ప్రింట్ చేయండి (ఉపాధ్యాయుల కోసం)', 'ముందుగా మీ జవాబును పైకి చెప్పండి. తర్వాత సరిచూసుకోవడానికి ప్రశ్నపై నొక్కండి.', 'పేరు', 'తరగతి', 'రోల్ నంబర్', 'తేదీ', 'ఉద్దేశ్యం', 'పరికరాలు, పదార్థాలు', 'పరిశీలనలు', 'గ్రాఫ్', 'గణన', 'ఫలితం', 'జాగ్రత్తలు', 'మౌఖిక ప్రశ్నలు (వైవా)', 'ఉపాధ్యాయుల సంతకం', 'మార్కులు'],
    ta: ['ஆய்வகத் தாளை அச்சிடவும்', 'அச்சிடவும் அல்லது PDF ஆகச் சேமிக்கவும்', 'மூடவும்', 'விடைகளையும் அச்சிடவும் (ஆசிரியர்களுக்கு)', 'முதலில் உங்கள் விடையைச் சத்தமாகச் சொல்லுங்கள். பிறகு சரிபார்க்கக் கேள்வியைத் தட்டவும்.', 'பெயர்', 'வகுப்பு', 'பதிவு எண்', 'தேதி', 'நோக்கம்', 'கருவிகளும் பொருள்களும்', 'உற்றுநோக்கல்கள்', 'வரைபடம்', 'கணக்கீடு', 'முடிவு', 'முன்னெச்சரிக்கைகள்', 'வாய்மொழிக் கேள்விகள்', 'ஆசிரியர் கையொப்பம்', 'மதிப்பெண்கள்'],
    bn: ['ল্যাব শিট প্রিন্ট করুন', 'প্রিন্ট করুন বা PDF হিসেবে সেভ করুন', 'বন্ধ করুন', 'উত্তরগুলোও প্রিন্ট করুন (শিক্ষকদের জন্য)', 'আগে নিজের উত্তর মুখে বলুন। তারপর মিলিয়ে দেখতে প্রশ্নে ট্যাপ করুন।', 'নাম', 'শ্রেণি', 'রোল নম্বর', 'তারিখ', 'উদ্দেশ্য', 'যন্ত্রপাতি ও উপকরণ', 'পর্যবেক্ষণ', 'লেখচিত্র', 'গণনা', 'ফলাফল', 'সাবধানতা', 'মৌখিক প্রশ্ন (ভাইভা)', 'শিক্ষকের স্বাক্ষর', 'নম্বর'],
    ar: ['طباعة ورقة المختبر', 'طباعة أو حفظ بصيغة PDF', 'إغلاق', 'طباعة الإجابات أيضًا (للمعلمين)', 'قل إجابتك بصوت مسموع أولًا، ثم اضغط على السؤال للتحقق منها.', 'الاسم', 'الصف', 'رقم الطالب', 'التاريخ', 'الهدف', 'الأدوات والمواد', 'المشاهدات', 'الرسم البياني', 'الحساب', 'النتيجة', 'الاحتياطات', 'أسئلة شفوية', 'توقيع المعلم', 'الدرجة'],
    es: ['Imprimir la hoja de laboratorio', 'Imprimir o guardar como PDF', 'Cerrar', 'Imprimir también las respuestas (para docentes)', 'Primero di tu respuesta en voz alta. Luego toca la pregunta para comprobarla.', 'Nombre', 'Curso', 'Número de lista', 'Fecha', 'Objetivo', 'Materiales', 'Observaciones', 'Gráfica', 'Cálculo', 'Resultado', 'Precauciones', 'Preguntas orales', 'Firma del docente', 'Nota'],
    fr: ['Imprimer la fiche de labo', 'Imprimer ou enregistrer en PDF', 'Fermer', 'Imprimer aussi les réponses (pour les enseignants)', 'Dites d’abord votre réponse à voix haute. Touchez ensuite la question pour la vérifier.', 'Nom', 'Classe', 'Numéro', 'Date', 'But', 'Matériel', 'Observations', 'Graphique', 'Calcul', 'Résultat', 'Précautions', 'Questions orales', 'Signature de l’enseignant', 'Note'],
    pt: ['Imprimir a folha de laboratório', 'Imprimir ou salvar em PDF', 'Fechar', 'Imprimir também as respostas (para professores)', 'Primeiro diga sua resposta em voz alta. Depois toque na pergunta para conferir.', 'Nome', 'Turma', 'Número', 'Data', 'Objetivo', 'Materiais', 'Observações', 'Gráfico', 'Cálculo', 'Resultado', 'Cuidados', 'Perguntas orais', 'Assinatura do professor', 'Nota'],
    sw: ['Chapisha karatasi ya maabara', 'Chapisha au hifadhi kama PDF', 'Funga', 'Chapisha majibu pia (kwa walimu)', 'Sema jibu lako kwa sauti kwanza. Kisha gusa swali ili ulikague.', 'Jina', 'Darasa', 'Nambari ya mwanafunzi', 'Tarehe', 'Lengo', 'Vifaa', 'Uchunguzi', 'Grafu', 'Ukokotoaji', 'Matokeo', 'Tahadhari', 'Maswali ya mdomo', 'Sahihi ya mwalimu', 'Alama']
  };
  const QUESTIONS = 5;
  const PAGE = 965;        // the height in px that fits on both A4 and Letter paper, with the margins set in sheet.css
  const SIZES = [15.5, 15, 14.5, 14, 13.5, 13, 12.5, 12, 11.5, 11, 10.5, 10, 9.5];   // letter sizes in px, tried until the sheet fits on one page

  const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k != null && k !== '')); return e; };
  const word = key => (TEXT[document.documentElement.lang] || TEXT.en)[WORDS.indexOf(key)];

  /* lab.t(key)    the lab's own text function. It is asked for app.<id>, care.<id> (parts split by "|"), and
                   viva.<id>.<n>.q and .a, with n from 0 to 4
     lab.data()    the finished practical, as text in the student's language:
                   { id, title, aim, notes, tables, graphs, calc, results }
       notes       lines above the tables, such as a diameter that was read once
       tables      [{ name, heads, rows }]
       graphs      pictures of the student's graphs (canvas.toDataURL()), in the order of the tables; may be empty
       calc        lines with the formulas;  results  one line for each answer: [[name, value], [name, value], ...]
       apparatus, care   only when they do not come from app.<id> and care.<id>
     Returns show(id): call it whenever the page is drawn, with the id of a practical that has been submitted, or null. */
  function start(lab) {
    const after = document.getElementById('afterSubmit'), open = el('button', 'btn'), viva = el('section', 'viva hidden');
    let shown = null;
    open.id = 'btnSheet'; viva.id = 'viva'; open.type = 'button';
    after.append(open); after.after(viva);
    const ask = id => Array.from({ length: QUESTIONS }, (_, n) => ['q', 'a'].map(x => lab.t(`viva.${id}.${n}.${x}`)));

    function show(id) {
      const what = id && id + ' ' + document.documentElement.lang;
      if (what === shown) return;   // drawn again without a change: leave open answers open
      shown = what; viva.textContent = '';
      viva.classList.toggle('hidden', !id);
      if (!id) return;
      open.textContent = word('open');
      viva.append(el('h3', '', word('viva')), el('p', 'note', word('hint')), ...ask(id).map(([q, a]) => el('details', '', el('summary', '', q), el('p', '', a))));
    }

    function paper(d, answers) {
      const part = (key, ...kids) => el('section', 'part-' + key, el('h2', '', word(key)), ...kids);
      const lines = list => (list || []).filter(Boolean).map(s => el('p', '', s));
      const blank = key => el('span', 'blank', word(key) + ':');
      const table = T => el('table', '', ...(T.name ? [el('caption', '', T.name)] : []),
        el('thead', '', el('tr', '', ...T.heads.map(h => el('th', '', h)))),
        el('tbody', '', ...T.rows.map(r => el('tr', '', ...r.map(c => el('td', /^[\d.+−–-]/.test(c) ? 'num' : '', String(c)))))));
      const obs = part('readings', ...lines(d.notes), el('div', 'tables', ...d.tables.map(table)));
      const picture = (src, n) => {
        const img = el('img'); img.alt = ''; img.src = src;
        return el('figure', '', d.graphs.length > 1 && d.tables[n].name ? el('figcaption', '', d.tables[n].name) : null, img);
      };
      const graph = d.graphs.length ? part('graph', ...d.graphs.map(picture)) : null;
      return el('article', 'lab-sheet',
        el('header', '', el('h1', '', d.title), el('span', 'from', 'offlinelabs.org')),
        el('div', 'who', ...['name', 'class', 'roll', 'date'].map(blank)),
        part('aim', el('p', '', d.aim)),
        part('apparatus', el('p', '', d.apparatus || lab.t('app.' + d.id))),
        graph && d.graphs.length < 2 ? el('div', 'pair', obs, graph) : obs,
        d.graphs.length > 1 ? graph : null,
        d.calc.length ? part('calc', ...lines(d.calc)) : null,   // tests on foods and flames have nothing to work out
        part('result', ...d.results.map(line => el('dl', '', ...line.map(([k, v]) => el('div', '', el('dt', '', k), el('dd', '', v)))))),
        part('care', el('ol', '', ...(d.care || lab.t('care.' + d.id)).split('|').map(s => el('li', '', s.trim())))),
        part('viva', el('ol', 'ask', ...ask(d.id).map(([q, a]) => el('li', '', q, answers ? el('p', 'answer', a) : null)))),
        el('div', 'who end', blank('marks'), blank('sign')));
    }
    function openSheet() {
      const d = lab.data(), page = window.scrollY, title = document.title;
      const box = el('div'), bar = el('div', 'sheet-bar'), hold = el('div', 'sheet-hold'), print = el('button', 'btn btn-primary', word('print')), shut = el('button', 'btn', word('close')), tick = el('input');
      tick.type = 'checkbox'; box.id = 'sheet';
      // The largest letters with which everything fits on one page
      const shrink = () => {
        const p = hold.firstChild;
        p.style.zoom = 1;
        const edge = 2 * parseFloat(getComputedStyle(p).paddingTop);   // white space around the page, on the screen only
        for (const size of SIZES) { p.style.fontSize = size + 'px'; if (p.offsetHeight - edge <= PAGE) break; }
        fit();
      };
      const draw = () => {
        hold.replaceChildren(paper(d, tick.checked)); shrink();
        hold.querySelectorAll('img').forEach(i => { i.onload = shrink; });   // only now is the height of the graph known
      };
      const fit = () => { const p = hold.firstChild; p.style.zoom = 1; p.style.zoom = Math.min(1, hold.clientWidth / p.offsetWidth); };   // on a phone the whole page is shown, smaller
      const close = () => {
        box.remove(); document.body.classList.remove('sheet-open'); document.title = title;
        window.removeEventListener('resize', fit); document.removeEventListener('keydown', key);
        window.scrollTo(0, page); open.focus({ preventScroll: true });
      };
      const key = e => { if (e.key === 'Escape') close(); };
      print.onclick = () => window.print(); shut.onclick = close; tick.onchange = draw;
      bar.append(print, shut, el('label', 'toggle-item', tick, word('answers')));
      box.append(bar, hold);
      document.body.append(box); document.body.classList.add('sheet-open');
      document.title = d.title.replace(/[\u2066\u2069]/g, '');   // the name of the PDF
      window.addEventListener('resize', fit); document.addEventListener('keydown', key);
      draw(); window.scrollTo(0, 0); print.focus({ preventScroll: true });
    }
    open.addEventListener('click', openSheet);
    return show;
  }

  // The text a practical needs in the lab's strings.json, for the tests of the labs.
  const keys = id => ['app.' + id, 'care.' + id].concat(...Array.from({ length: QUESTIONS }, (_, i) => ['viva.' + id + '.' + i + '.q', 'viva.' + id + '.' + i + '.a']));

  const api = { TEXT, WORDS, QUESTIONS, keys, start };
  root.OfflineSheet = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
