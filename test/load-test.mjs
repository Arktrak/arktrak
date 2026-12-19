// How fast it stays with a lot on the board. Not part of npm test: run it alone, with nothing else busy. node test/load-test.mjs
import fs from 'node:fs'; import path from 'node:path';
import { withApp, check, finish, until, wait, put, todo, boardOf, READY, D } from './app.mjs';
const ms = (l) => { const s = [...l].sort((a, b) => a - b); return { mid: Math.round(s[s.length >> 1]), max: Math.round(s.at(-1)) }; };
// Ten items in a branch, ten branches on a page (or all on one page); some with dates, some notes.
const big = (n, one) => one ? (({ pages, ...b }) => ({ ...b, pages: [{ ...pages[0], br: pages.flatMap((p) => p.br) }] }))(big(n)) : boardOf({ page: 'p0', done: true, pages: [...Array(Math.ceil(n / 100))].map((_, p) => ({ id: 'p' + p, title: 'Page ' + p, cat: 'Group ' + (p % 5), sub: '', br: [...Array(10)].map((_, b) => ({ id: `b${p}x${b}`, title: 'Branch ' + b, tag: '', items: [...Array(10)].map((_, i) => todo(`i${p}x${b}x${i}`, `Item ${p}.${b}.${i} with a text of ordinary length`, { d: i % 3 ? '' : D((p + b + i) % 40 - 5), t: i % 4 ? 'todo' : 'note', done: i % 7 === 0 && i % 4 !== 0 })) })) })) });

for (const [n, one] of [[100], [1000], [5000], [1000, true]]) {
  const t0 = Date.now();
  await withApp((h) => put(h, { 'settings.json': READY, 'board.json': big(n, one) }), async ({ ev, ai, cdp, has, home, disk }) => {
    await until(() => has('[data-item="i0x9x9"]'), 'board', 60000); const start = Date.now() - t0, size = Math.round(fs.statSync(path.join(home, 'board.json')).size / 1024);
    const draw = {}; for (const v of ['dash', 'table', 'cal', 'tree']) { const l = []; for (let i = 0; i < 5; i++) l.push(await ev(`(()=>{Arktrak.show('${v === 'tree' ? 'table' : 'tree'}');const t=performance.now();Arktrak.show('${v}');document.body.offsetHeight;return performance.now()-t})()`)); draw[v] = ms(l); }
    const heap = async () => { await cdp('HeapProfiler.collectGarbage'); const m = (await cdp('Performance.getMetrics')).result.metrics; return { mb: m.find((x) => x.name === 'JSHeapUsedSize').value / 1048576, nodes: m.find((x) => x.name === 'Nodes').value }; }; await cdp('Performance.enable');
    await ev("Arktrak.show('tree')"); const { call } = await ai('Codex'), seen = [], answered = [];
    for (let i = 0; i < 20; i++) { const s = performance.now(); const r = call('add_item', { page: 'p0', branch: 'b0x0', text: 'Fresh ' + i + '.' }).then(() => answered.push(performance.now() - s)); await until(() => ev(`document.querySelector('#main').innerText.includes('Fresh ${i}.')`), 'on screen'); seen.push(performance.now() - s); await r; }
    const before = await heap();
    // an hour of an eager AI: 360 writes, one every ten seconds, without the pauses
    const hour = n === 1000 && !one ? 360 : 40; for (let i = 0; i < hour; i++) await call('update_item', { id: 'i0x1x1', text: 'Change ' + i + '.' }); await until(() => ev(`document.querySelector('#main').innerText.includes('Change ${hour - 1}.')`), 'the last change'); await wait(300);
    const after = await heap(), s = ms(seen), a = ms(answered);
    console.log(`${n} items${one ? ' on one page' : ''} (${size} KB): start ${start} ms | write on screen ${s.mid} ms, at most ${s.max} | answer to the AI ${a.mid} ms | redraw tree ${draw.tree.mid}, dashboard ${draw.dash.mid}, table ${draw.table.mid}, calendar ${draw.cal.mid} ms | memory ${before.mb.toFixed(1)} → ${after.mb.toFixed(1)} MB after ${hour} writes, ${before.nodes} → ${after.nodes} nodes`);
    check(`${n}: a write is on screen within ${n > 1000 ? 1.5 : 0.5} s`, s.max < (n > 1000 ? 1500 : 500), JSON.stringify(s)); check(`${n}: the window opens within ${n > 1000 ? 10 : 5} s`, start < (n > 1000 ? 10000 : 5000), start + ' ms');
    check(`${n}: memory does not pile up`, after.mb < before.mb * 1.3 + 5 && after.nodes < before.nodes * 1.5 + 500, JSON.stringify({ before, after })); check(`${n}: every write is there`, disk().pages[0].br[0].items.length === 30 && disk().pages.flatMap((p) => p.br.flatMap((b) => b.items)).length === n + 20);
  }, { errors: /ERR_/ });
}
finish();
