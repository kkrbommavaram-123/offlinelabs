// Test mode from end to end in a real browser. For every practical of every exam-level lab: the teacher's page makes a code,
// a student opens it in the lab file, reloads, hands in and saves the results file, and the teacher's page reads that file.
// Run: node offlinelabs-site/build.js && node shared/test/testmode.browser.js [lab] [folder for pictures]      (needs Playwright with Chromium)
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const site = path.join(__dirname, '../../offlinelabs-site');
const labs = JSON.parse(fs.readFileSync(path.join(site, 'src/catalog.json'), 'utf8')).labs;
const { LANGS } = require('../i18n.js');
const { LABS } = require('../unknowns.js');
const C = require('../testcode.js');
const DONE = require('./done.js');
const file = f => pathToFileURL(path.join(site, 'public/download', f)).href;
const only = process.argv[2] === 'all' ? null : process.argv[2], shots = process.argv[3], temp = fs.mkdtempSync(path.join(os.tmpdir(), 'tests-'));
const exam = p => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam; });
const at = (h, where) => where.split('.').reduce((o, k) => o[k], h);

(async () => {
  const browser = await chromium.launch(), errors = [], phone = { viewport: { width: 390, height: 800 } };
  const watch = p => { p.on('pageerror', e => errors.push(e.message)); return p; };
  const desk = await browser.newContext({ viewport: { width: 1200, height: 900 } }); desk.setDefaultTimeout(5000);
  const teacher = watch(await desk.newPage()), saved = [];
  await teacher.goto(file('offlinelabs-teachers.html'));

  for (const id in LABS) {
    if (only && only !== id) continue;
    const { fill, real, last: end = 4 } = DONE[id](), url = pathToFileURL(path.join(site, 'public', labs[id].file)).href;
    for (const name in LABS[id].practicals) {
      const what = `${id} ${name}`, { set, differ } = LABS[id].practicals[name];
      const top = i => C.count(set[i]) - 1 - (differ ? i : 0);   // no two samples may be the same
      // The teacher chooses the practical, then the highest value of everything that can be set (the highest ones that differ, for samples that must).
      await teacher.selectOption('#selLab', id); await teacher.selectOption('#selPractical', name);
      for (let i = 0; i < set.length; i++) {
        const last = top(i);
        if (await teacher.locator('select#value' + i).count()) await teacher.selectOption('#value' + i, { value: String(last) });   // by its value: a list of numbers has a name such as 2 as well
        else await teacher.locator('#value' + i).evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input')); }, last);
      }
      const code = (await teacher.innerText('#code')).trim();
      const said = await teacher.innerText('#message');
      assert.ok(said.includes(code) && said.includes(labs[id].url + '#test-' + C.tidy(code)), what + ': the message to the class');

      const context = await browser.newContext(Object.assign({ acceptDownloads: true }, phone)); context.setDefaultTimeout(5000);
      let p = watch(await context.newPage());
      await p.goto(url + '#test-' + code);
      assert.strictEqual(await p.getAttribute('body', 'data-mode'), 'exam', what + ': the link opens Practical Mode');
      assert.strictEqual(await p.inputValue('#testCode'), code);
      await p.click('#testGo');
      assert.ok(await p.isVisible('#testBox .check-bad'), what + ': a test without a name');
      await p.fill('#testName', 'Asha =1+1'); await p.fill('#testRoll', '12');
      await p.reload();   // half-filled, as when the phone runs out of memory
      assert.deepStrictEqual([await p.inputValue('#testCode'), await p.inputValue('#testName'), await p.inputValue('#testRoll')], [code, 'Asha =1+1', '12'], what + ': the form after a reload');
      await p.click('#testGo');
      let e = await exam(p);
      assert.strictEqual(e.id, name); assert.strictEqual(e.test.code, C.tidy(code));
      const hidden = id === 'titration' ? e : id === 'salt' ? e.set : e.h;
      set.forEach((f, i) => assert.strictEqual(at(hidden, f.at), C.valueAt(f, top(i)), `${what}: ${f.at} is not what the teacher chose`));
      if (id === 'microscope' && name === 'mitosis') assert.ok(Math.abs(1 - e.h.mix[0] - 0.17) < 1e-9 && Math.abs(e.h.mix.reduce((a, b) => a + b, 0) - 1) < 1e-9, 'the share of dividing cells');
      assert.ok(!await p.isVisible('#btnNew, #btnNewUnknown'), what + ': "new experiment" in a test');
      const own = JSON.stringify(e.h || hidden);
      await p.reload(); e = await exam(p);
      assert.strictEqual(e.test.name, 'Asha =1+1', what + ': the test after a reload'); assert.strictEqual(await p.locator('#kept').count(), 0);

      // The same code gives another phone the same experiment.
      const other = await browser.newContext(phone), q = watch(await other.newPage()); other.setDefaultTimeout(5000);
      await q.goto(url); await q.click('#tabExam'); await q.click('#testHave');
      await q.fill('#testCode', code.toLowerCase().replace('-', ' ')); await q.fill('#testRoll', '7'); await q.press('#testRoll', 'Enter');
      const twin = await exam(q);
      assert.strictEqual(JSON.stringify(twin.h || (id === 'salt' ? twin.set : twin)).replace(/"run":[\d.e-]+/g, '').slice(0, id === 'pendulum' ? undefined : 60), own.replace(/"run":[\d.e-]+/g, '').slice(0, id === 'pendulum' ? undefined : 60), what + ': another phone got another experiment');
      await other.close();

      // The readings are filled in on paper, as in sheet.browser.js. Then the student hands in with the real button.
      await p.locator('#st0 input[type=radio]').first().check();
      for (const i of await p.locator('#st0 input[type=number]').all()) if (await i.isVisible()) await i.fill('2');
      await p.click('#btnLock'); await p.waitForTimeout(100); await exam(p);
      const kept = await p.evaluate(() => JSON.parse(history.state)), full = kept.work.exam;
      fill(full); full.answers = Object.assign(full.answers || {}, full.result === true ? {} : full.result); full.step = full.maxStep = end;
      const result = full.result; full.result = full.result === true ? false : null;
      const fields = id === 'titration' ? full.form : {};
      await p.evaluate(([k, v]) => { localStorage.setItem(k, v); Storage.prototype.setItem = history.replaceState = () => {}; }, ['offlinelabs.' + id, JSON.stringify(Object.assign(kept, { begun: true, mode: 'exam', at: Date.now() + 1e6, fields }))]);
      await p.close(); p = watch(await context.newPage());
      await p.goto(url + '#practical-' + Object.keys(LABS[id].practicals).find(x => x !== name));   // a link to another practical must not put the test aside
      assert.strictEqual(await p.getAttribute('body', 'data-step'), String(end), what + ': the test did not open again');
      if (await p.isVisible('#kept')) await p.click('#kept .btn >> nth=0');
      await p.click('#btnSubmit, #btnSubmitExam');
      assert.deepStrictEqual(errors, [], what);
      assert.ok(await p.isVisible('#testSave'), what + ': nothing after handing in');
      const seen = await p.evaluate(() => [...document.querySelectorAll('main > *, .side-col > *, #panelExam > .card-body > *')].filter(x => x.offsetWidth && x.offsetHeight).map(x => x.id || x.className));
      assert.deepStrictEqual(seen, ['column side-col', 'panelExam', 'testBox'], what + ': something besides the results panel is still shown');
      assert.strictEqual(await p.locator('#testNext').count(), 0, what + ': the next student before the file is saved');
      await p.reload();
      assert.ok(await p.isVisible('#testSave'), what + ': handed in, then reloaded');
      if (shots) await p.screenshot({ path: path.join(shots, `handed-in-${id}.png`), fullPage: true });
      const [download] = await Promise.all([p.waitForEvent('download'), p.click('#testSave')]);
      assert.match(download.suggestedFilename(), /^test-[2-9A-Z]{8}-12-Asha-=1\+1\.txt$/);
      const to = path.join(temp, saved.length + download.suggestedFilename()); await download.saveAs(to);
      const text = fs.readFileSync(to, 'utf8'), work = C.unseal(text)[0];
      assert.ok(work && work.tables[0].rows.length && work.score.length && work.said.length, what + ': the results file');
      assert.ok(!text.split('OLR1')[0].match(/undefined|null|NaN(?!O₂)/), what);
      assert.ok(!real || !work.said.some(s => s.includes('check your arithmetic')), `${what}: the readings do not give the teacher’s value: ${work.said[0]}`);
      if (result !== true) for (const r of work.score) assert.ok(r[0] && r[1] && r[2], what + ': ' + r);
      saved.push({ to, what, text });

      // The message has the same work without the graph. Where the browser will not copy, the text is shown to copy by hand.
      await p.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('blocked')); });
      await p.click('#testCopy'); await p.waitForSelector('#testText');
      assert.deepStrictEqual(C.unseal(await p.inputValue('#testText')), [Object.assign({}, work, { graphs: [] })], what + ': the message');

      // The phone goes to the next student: nothing of the first one may stay.
      await p.click('#testNext'); await p.click('#testNo'); await p.click('#testNext'); await p.click('#testYes');
      assert.strictEqual((await exam(p)).test, undefined); assert.strictEqual(await p.inputValue('#testName'), '');
      await p.waitForTimeout(1200);
      assert.ok(!(await p.evaluate(() => JSON.stringify(localStorage) + history.state)).includes('Asha'), what + ': the name is still on the phone');
      assert.deepStrictEqual(errors, [], what);
      await context.close();
      console.log('ok', what, code, Math.round(text.length / 1000) + ' KB');
    }
    // Every language fits on a small phone, in the form and after handing in.
    const small = await browser.newContext({ viewport: { width: 360, height: 700 } }), p = watch(await small.newPage()); small.setDefaultTimeout(5000);
    await p.goto(url); await p.click('#tabExam'); await p.click('#testHave');
    for (const { code } of LANGS) {
      await p.selectOption('#langSelect', code);
      const text = await p.innerText('#testBox');
      assert.ok(!/tst\.|sheet\./.test(text), `${id} ${code}: ${text}`);
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${id} ${code}: too wide`);
    }
    await small.close();
  }

  // ---------- the teacher reads them ----------
  const rows = () => teacher.locator('#table tbody tr').count(), told = () => teacher.innerText('#told');
  await teacher.setInputFiles('#files', saved.map(s => s.to)); await teacher.waitForSelector('#table table');
  assert.strictEqual(await rows(), saved.length, await told());
  await teacher.setInputFiles('#files', saved.map(s => s.to)); await teacher.waitForTimeout(300);
  assert.strictEqual(await rows(), saved.length, 'the same files twice');
  await teacher.waitForTimeout(200); await teacher.reload(); await teacher.waitForSelector('#table table');
  assert.strictEqual(await rows(), saved.length, 'the results after a reload');
  const spoilt = saved[0].text.replace(/(OLR1\.\w+\.\w+\..{40})(.)/, (_, a, b) => a + (b === 'A' ? 'B' : 'A'));
  for (const bad of [spoilt, saved[0].text.slice(0, -300)]) { await teacher.fill('#pasted', bad); await teacher.click('#btnPaste'); assert.match(await told(), /Could not be read: 1/); }
  await teacher.fill('#pasted', 'Good morning'); await teacher.click('#btnPaste'); assert.match(await told(), /no test result/);
  // A results file made to do harm: nothing in it may run or load.
  const data = C.unseal(saved[0].text)[0], evil = '<img src=x onerror="window.bad=1">';
  await teacher.fill('#pasted', C.seal(Object.assign({}, data, { name: evil, roll: '=HYPERLINK("http://x")', run: 5, said: [evil], score: [[evil, evil, '-3', evil]], tables: [null, { name: evil, heads: [evil], rows: [[evil], 'x'] }], graphs: ['http://example.org/x.png', 'data:image/svg+xml;base64,AAAA'] }))); await teacher.click('#btnPaste');
  await teacher.locator('#table .open', { hasText: 'onerror' }).click();
  assert.strictEqual(await teacher.locator('#one img').count(), 0); assert.strictEqual(await teacher.evaluate(() => window.bad), undefined);
  const [sheet] = await Promise.all([teacher.waitForEvent('download'), teacher.click('#btnSheet')]), csv = fs.readFileSync(await sheet.path(), 'utf8');
  assert.strictEqual(csv.split('\r\n').length, saved.length + 2); assert.ok(csv.includes('"\'=HYPERLINK(""http://x"")"') && csv.includes('"-3"'));
  await teacher.click('#btnDelete'); await teacher.click('#one #btnYes'); assert.strictEqual(await rows(), saved.length);
  for (const { code, dir } of LANGS) {
    await teacher.selectOption('#langSelect', code);
    await teacher.locator('#table .open').first().click();
    assert.strictEqual(await teacher.evaluate(() => document.documentElement.dir), dir);
    const text = await teacher.innerText('main');
    assert.ok(!/\btch\.|sheet\.|ans\.|undefined|NaN(?!O₂)|\{\w\}/.test(text), code + ': ' + (text.match(/.*(\btch\.|sheet\.|ans\.|undefined|NaN(?!O₂)|\{\w\}).*/) || [])[0]);
    for (const width of [360, 1200]) {
      await teacher.setViewportSize({ width, height: 900 });
      assert.ok(await teacher.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `teacher's page ${code}: too wide at ${width}`);
      if (shots) await teacher.screenshot({ path: path.join(shots, `teacher-${code}-${width}.png`), fullPage: true });
    }
  }
  await teacher.selectOption('#langSelect', 'en'); await teacher.click('#btnWipe'); await teacher.click('#actions #btnYes'); await teacher.waitForTimeout(200); await teacher.reload(); await teacher.waitForTimeout(300);
  assert.strictEqual(await rows(), 0, 'deleted results came back');
  assert.deepStrictEqual(errors, []);
  await browser.close(); fs.rmSync(temp, { recursive: true });
  console.log(saved.length + ' tests set, taken and read');
})().catch(e => { console.error(e); process.exit(1); });
