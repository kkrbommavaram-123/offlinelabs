// Old phones: the labs must also work in a browser from 2019 (Chrome 79). See the script at the end of shared/noscript.html.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..', '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const labs = fs.readdirSync(root).filter(d => /-lab$|^teacher-page$/.test(d));
const files = (dir, end) => fs.readdirSync(path.join(root, dir)).filter(f => f.endsWith(end)).map(f => dir + '/' + f);
const scripts = [...labs.flatMap(d => files(d + '/src', '.js')), ...files('shared', '.js').filter(f => f !== 'shared/build.js'), ...files('offlinelabs-site/src', '.js')];
const styles = [...files('shared', '.css'), ...labs.map(d => d + '/src/shell.html')];

test('no lab uses a spelling that a browser from 2019 cannot read', () => {
  // One of these in a script, and an old phone shows an empty lab: it skips the whole script.
  const NEW = { 'a?.b': /\?\.[A-Za-z_$[(]/, 'a ?? b': /\?\?/, 'a ||= b': /(\|\||&&)=/, 'looking back in a pattern, (?<=x)': /\(\?<[=!]/, 'replaceAll': /\.replaceAll\(/, 'list.at(-1)': /[\w)\]]\.at\(-/, 'hasOwn': /Object\.hasOwn\b/, 'findLast': /\.findLast/, 'toSorted and the like': /\.to(Sorted|Reversed|Spliced)\(/, 'structuredClone': /\bstructuredClone\(/, '1_000': /\b\d+_\d{3}\b/, ':is() in a style': /:(is|where)\(/ };
  const found = [];
  for (const f of scripts) read(f).split('\n').forEach((line, i) => { const code = line.replace(/(^|\s)\/\/ .*$/, ''); for (const name in NEW) if (NEW[name].test(code)) found.push(`${f}:${i + 1} uses ${name}`); });
  assert.deepStrictEqual(found, [], 'Old phones cannot read this. Write it in the older way: ' + found.join('; '));
});

test('every script stands in a function, not in a bare block', () => {
  // { const dom = {}; function bind() { return dom; } bind(); }   An iPhone from before 2024 says "Can't find variable: dom" and shows an empty lab.
  const found = scripts.filter(f => /^\{/m.test(read(f)));
  assert.deepStrictEqual(found, [], 'Begin the script with (function () { and end it with })();  ' + found.join('; '));
});

test('no style hides or places something with words that a browser from 2019 skips', () => {
  const found = [];
  for (const f of styles) read(f).split('\n').forEach((line, i) => {
    if (/:(is|where)\(/.test(line)) found.push(`${f}:${i + 1} uses :is(), write the list out`);
    if (/:not\([^()]*,/.test(line)) found.push(`${f}:${i + 1} has a list in :not(), write :not(a):not(b)`);
    if (/[{;]\s*inset:/.test(line)) found.push(`${f}:${i + 1} uses inset, write top, right, bottom and left`);
  });
  // An iPhone from 2020 takes 0 for these
  for (const f of [...styles, 'offlinelabs-site/src/site.css']) read(f).split('\n').forEach((line, i) => { if (/(padding|margin|border)-(inline|block): [^;}]*(var|env)\(/.test(line)) found.push(`${f}:${i + 1} has var() or env() in ${RegExp.$1}-${RegExp.$2}, write -start and -end`); });
  assert.deepStrictEqual(found, [], found.join('; '));
});

test('every lab takes the script for old phones, and before its own scripts', () => {
  for (const d of labs) { const b = read(d + '/build.js'); assert.ok(b.includes("'<body>\\n' + r('../shared/noscript.html')"), d + '/build.js does not add shared/noscript.html right after <body>'); }
});

test('the older marks do the work of the new ones', () => {
  const { older } = require('../i18n.js');
  assert.strictEqual(older('كأس \u20662 mL\u2069 ماء', true), 'كأس \u200F\u202A2 mL\u202C\u200F ماء');
  assert.strictEqual(older('\u20661\u2069 : \u20662\u2069', false), '\u200E\u202A1\u202C\u200E : \u200E\u202A2\u202C\u200E');
});

// The script itself, on objects that lack all of it
const code = /<script>([\s\S]*)<\/script>/.exec(read('shared/noscript.html'))[1];
function old() {
  const box = vm.createContext({});
  vm.runInContext(`delete Object.fromEntries; delete Array.prototype.flat; delete Array.prototype.flatMap; class Element {} class CanvasRenderingContext2D {}; this.Element = Element; this.CanvasRenderingContext2D = CanvasRenderingContext2D;`, box);
  vm.runInContext(code, box); return s => vm.runInContext(s, box);
}
test('the script gives an old browser what it lacks', () => {
  const run = old(), same = (s, v) => assert.strictEqual(run(`JSON.stringify(${s})`), JSON.stringify(v));
  same(`Object.fromEntries([['a', 1], ['b', [2]]])`, { a: 1, b: [2] }); same(`Object.fromEntries(new Map([['a', 1]]))`, { a: 1 });
  same(`[1, [2, [3]], []].flat()`, [1, 2, [3]]); same(`[1, 2].flatMap((x, i) => x > 1 ? [x, i] : [])`, [2, 1]); same(`['ab'].flatMap(x => x)`, ['ab']);
  same(`(() => { const k = []; for (const i in [7]) k.push(i); return k; })()`, ['0']);   // nothing new shows up in a loop
  same(`(() => { const e = new Element(), kids = ['x', 'y']; Object.defineProperty(e, 'firstChild', { get: () => kids[0] }); e.removeChild = c => kids.splice(kids.indexOf(c), 1); e.append = (...a) => kids.push(...a); e.replaceChildren('n', 'm'); const one = kids.slice(); e.replaceChildren(); return [one, kids]; })()`, [['n', 'm'], []]);
});
test('a round box has the right corners', () => {
  const run = old(), box = (...a) => JSON.parse(run(`(() => { const c = new CanvasRenderingContext2D(), out = []; for (const n of ['moveTo', 'lineTo', 'arcTo', 'closePath']) c[n] = (...a) => out.push([n, ...a]); c.roundRect(...${JSON.stringify(a)}); return JSON.stringify(out); })()`));
  const radii = o => o.filter(x => x[0] === 'arcTo').map(x => x[5]);   // top right, bottom right, bottom left, top left
  assert.deepStrictEqual(radii(box(0, 0, 100, 50, 8)), [8, 8, 8, 8]);
  assert.deepStrictEqual(radii(box(0, 0, 100, 50, [8])), [8, 8, 8, 8]);
  assert.deepStrictEqual(radii(box(0, 0, 100, 50, [1, 2])), [2, 1, 2, 1]);
  assert.deepStrictEqual(radii(box(0, 0, 100, 50, [1, 2, 3])), [2, 3, 2, 1]);
  assert.deepStrictEqual(radii(box(0, 0, 100, 50, [0, 0, 5, 6])), [0, 5, 6, 0]);
  assert.deepStrictEqual(radii(box(0, 0, 100, 50)), [0, 0, 0, 0]);
  assert.deepStrictEqual(radii(box(0, 0, 100, 40, 40)), [20, 20, 20, 20]);   // too round for the box: all corners shrink together
  assert.deepStrictEqual(radii(box(100, 40, -100, -40, [1, 2, 3, 4])), [4, 1, 2, 3]);   // drawn from the other corner
  assert.deepStrictEqual(box(10, 20, 100, 50, 8)[0], ['moveTo', 18, 20]); assert.deepStrictEqual(box(10, 20, 100, 50, 8).pop(), ['moveTo', 10, 20]);
});
