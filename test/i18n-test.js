// Every interface text must exist in every language, with the same {names} and nothing that could break the page.
// node test/i18n-test.js keys   prints the English texts.
'use strict';
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const { LANGS } = require('../mcp/i18n'), read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const keys = new Set();
for (const f of ['src/app.js', 'src/tour.js', 'main.js', 'mcp/server.js', 'mcp/board.js']) for (const m of read(f).matchAll(/(?<![\w$])(?:_|K|i18n\.K)\('((?:[^'\\]|\\.)+)'/g)) keys.add(m[1]);
for (const m of read('src/index.html').matchAll(/data-t="([^"]+)"/g)) keys.add(m[1]);
for (const d of require('../mcp/designs')) keys.add(d.description);
if (process.argv[2] === 'keys') { console.log([...keys].join('\n')); process.exit(); }
let bad = 0; const fail = (...a) => { bad++; console.log('FAIL', ...a); };
const names = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
for (const l of Object.keys(LANGS)) {
  if (l === 'en') continue;
  let d = {}; try { d = JSON.parse(read('locales/' + l + '.json')); } catch (e) { fail(l, e.message); continue; }
  for (const k of keys) if (!d[k]) fail(l, 'missing:', k); else if (names(k) !== names(d[k])) fail(l, 'names differ:', k); else if (/["<>&\\]/.test(d[k])) fail(l, 'unsafe character:', d[k]);
  for (const k of Object.keys(d)) if (!keys.has(k)) fail(l, 'unused:', k);
}
for (const f of fs.readdirSync(path.join(root, 'locales'))) if (!LANGS[f.replace('.json', '')]) fail('unknown file', f);
console.log(bad ? bad + ' problems' : `OK   ${Object.keys(LANGS).length} languages, ${keys.size} texts`); process.exit(bad ? 1 : 0);
