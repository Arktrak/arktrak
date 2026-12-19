// npm test: every suite. Suites run side by side where they can, with never more than four hidden windows at once.
import { spawn } from 'node:child_process'; import path from 'node:path';
// Of the four, ui-test has one and the suite beside it three.
const run = (f, i, group) => new Promise((done) => {
  const t = Date.now(), p = spawn(process.execPath, [path.join(import.meta.dirname, f)], { env: { ...process.env, ARKTRAK_WINDOWS: group.length > 1 ? 3 : 4 } }); let out = ''; for (const s of [p.stdout, p.stderr]) s.setEncoding('utf8').on('data', (d) => { out += d; });
  p.on('close', (code) => {
    const ok = (out.match(/^OK /gm) || []).length, bad = code || /^FAIL/m.test(out);
    console.log(`${bad ? 'FAIL' : 'OK  '} ${f.padEnd(16)} ${String(ok).padStart(3)} checks, ${Math.round((Date.now() - t) / 1000)} s`); if (bad) console.log(out.split('\n').filter((l) => l.trim() && !l.startsWith('OK ')).join('\n'));
    done({ ok, bad });
  });
});
const all = [];
for (const group of [['i18n-test.js', 'mcp-test.js', 'server-test.mjs', 'ui-test.mjs', 'safety-test.mjs'], ['edit-test.mjs'], ['look-test.mjs'], ['space-test.mjs']]) all.push(...await Promise.all(group.map(run)));
const bad = all.filter((r) => r.bad).length; console.log(bad ? `\n${bad} of ${all.length} failed` : `\nAll passed: ${all.reduce((n, r) => n + r.ok, 0)} checks`); process.exit(bad ? 1 : 0);
