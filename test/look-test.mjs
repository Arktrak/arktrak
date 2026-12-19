// How it looks: every design in every view, ready-made motion, every language in the smallest window, midnight, no internet.
import fs from 'node:fs'; import net from 'node:net'; import path from 'node:path'; import { createRequire } from 'node:module';
import { withApp, check, finish, until, wait, put, todo, boardOf, READY, D, SAMPLE, root } from './app.mjs';
const DESIGNS = createRequire(import.meta.url)('../mcp/designs.js'), VIEWS = ['tree', 'dash', 'table', 'cal'];
const still = (ev) => until(() => ev("document.getAnimations().filter(a=>a.playState==='running'&&a.effect.getTiming().iterations!==Infinity).length===0"), 'motion to end');
const board = (o = {}) => boardOf({ ...SAMPLE, page: 'site', done: true, simple: false, ...o });

const designs = withApp((h) => put(h, { 'settings.json': READY, 'board.json': board({ level: 'sug' }) }), async ({ ev, ai, shot, disk, has }) => {
  const { call } = await ai('Codex'); await until(() => has('#cv'), 'tree');
  const seen = new Set();
  for (const d of DESIGNS) {
    await call('set_view', { design: d.id }); await until(() => ev(`document.body.dataset.design===${JSON.stringify(d.id)}`), d.id); const bad = [];
    for (const v of VIEWS) {
      await ev(`Arktrak.show('${v}')`); await wait(60);
      if (await ev('document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>innerHeight')) bad.push(v + ' spills');
      if (await ev("document.querySelector('#main').innerText.length<40")) bad.push(v + ' empty');
      if (v === 'tree' && await ev("document.querySelectorAll('#main svg path').length<5")) bad.push('no lines');
      await shot(`look-${d.id}-${v}`);
    }
    // WCAG contrast of every text colour on the background and on panels
    const low = await ev(`(()=>{const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),rgb=v=>{c.fillStyle='#000';c.fillRect(0,0,1,1);c.fillStyle=getComputedStyle(document.documentElement).getPropertyValue(v).trim();c.fillRect(0,0,1,1);return [...c.getImageData(0,0,1,1).data]},l=v=>{const [r,g,b]=rgb(v).map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b},k=(a,b)=>{a=l(a);b=l(b);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)};return ['--ink','--i2','--i3'].flatMap(t=>['--bg','--p'].map(b=>[t+' on '+b,k(t,b)])).filter(x=>!(x[1]>=4.5)).map(x=>x[0]+' '+x[1].toFixed(1))})()`);
    seen.add(await ev("['--bg','--ink','--acc','--ln'].map(v=>getComputedStyle(document.documentElement).getPropertyValue(v)).join()+getComputedStyle(document.querySelector('#top')).fontFamily"));
    check('design ' + d.id + ': four views, readable text', !bad.length && !low.length, [...bad, ...low].join(', '));
  }
  check('ten designs, all different', DESIGNS.length === 10 && seen.size === 10, String(seen.size)); check('the board remembers the last one', disk().theme === DESIGNS[9].id);
}, { errors: /ERR_/ });

// Capitals of a Turkish i depend on the word, and only the writer knows which one a name needs.
const capitals = withApp((h) => put(h, { 'settings.json': { ...READY, lang: 'tr' }, 'board.json': boardOf({ page: 'p', pages: [{ id: 'p', title: 'YouTube', cat: 'A', sub: '', br: ['Cinema', 'Instagram', 'İstanbul'].map((x, i) => ({ id: 'b' + i, title: x, tag: '', items: [todo('m' + i, 'x')] })) }] }) }), async ({ ev, ai, has, shot }) => {
  const { call } = await ai('Codex'), names = () => ev("[...document.querySelectorAll('.bh h3')].map(e=>e.innerText.trim().replace(/^\\//,'')).join()"); await until(() => has('.bh h3'), 'tree'); const bad = [];
  for (const d of DESIGNS) { await call('set_view', { design: d.id }); await until(() => ev(`document.body.dataset.design===${JSON.stringify(d.id)}`), d.id); const x = await names(); if (x !== 'Cinema,Instagram,İstanbul') bad.push(d.id + ': ' + x); }
  await call('set_view', { design: 'framework' }); await until(() => ev("document.body.dataset.design==='framework'"), 'framework'); await shot('turkish-names'); check('Turkish: names stand as written in every design', !bad.length, bad.join(' | '));
  await call('set_view', { language: 'en' }); await until(() => ev("document.documentElement.lang==='en'"), 'english'); check('English keeps its capitals', (await names()).startsWith('CINEMA,INSTAGRAM'), await names());
}, { errors: /ERR_/ });

const MOTION = { enter: ['rise', 'drop', 'fade', 'zoom', 'flip'], wires: ['flow', 'dots', 'pulse', 'draw'], hover: ['lift', 'glow', 'grow', 'tilt'], ambient: ['stars', 'aurora', 'gradient'] };
const motion = withApp((h) => put(h, { 'settings.json': READY, 'board.json': board() }), async ({ ev, ai, cdp, has, click }) => {
  const { call, why } = await ai('Codex'); await until(() => has('#cv'), 'tree'); await call('save_design', { id: 'move', theme: { name: 'Move' } }); await call('set_view', { design: 'move' }); await until(() => ev("document.body.dataset.design==='move'"), 'design');
  for (const [k, l] of Object.entries(MOTION)) for (const x of l) {
    await call('save_design', { id: 'move', theme: { motion: { [k]: x, speed: 5 } } }); await until(() => ev(`document.body.dataset.${k}===${JSON.stringify(x)}`), k + ' ' + x);
    if (k !== 'hover') { await ev("Arktrak.show('dash')"); await ev("Arktrak.show('tree')"); } const runs = await ev('document.getAnimations().length>0||document.querySelectorAll("#main svg animate,#main svg animateMotion").length>0'); await still(ev);
    const gone = await ev("[...document.querySelectorAll('[data-item]')].some(e=>+getComputedStyle(e).opacity<.3||!e.getClientRects().length)"); check(`motion ${k}: ${x}`, !gone && (k === 'hover' || runs), JSON.stringify({ gone, runs }));
  }
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }); for (const v of ['dash', 'tree']) await click(`[data-view=${v}]`); await wait(200);
  check('reduced motion: everything stands still', await ev("document.getAnimations().filter(a=>a.playState==='running').length===0&&document.querySelectorAll('#main svg animate,#main svg animateMotion').length===0"));
  await call('save_design', { id: 'move', theme: { motion: { speed: -3, enter: 'nonsense' } } }).catch(() => {}); await wait(300); check('odd motion values do no harm', await has('[data-item="t1"]') && typeof await why('get_design', { id: 'move' }) === 'string');
}, { errors: /ERR_/ });

// The longest texts in the narrowest window: buttons, settings, introduction.
const languages = withApp((h) => put(h, { 'settings.json': READY, 'board.json': board({ level: 'sug' }) }), async ({ ev, ai, cdp, click, has, shot }) => {
  const { call } = await ai('Codex'); await until(() => has('#cv'), 'tree'); await cdp('Emulation.setDeviceMetricsOverride', { width: 900, height: 600, deviceScaleFactor: 1, mobile: false });
  const spill = (sel) => ev(`[...document.querySelectorAll(${JSON.stringify(sel)})].filter(e=>e.getClientRects().length&&getComputedStyle(e).overflowX==='visible'&&e.scrollWidth>e.clientWidth+2).map(e=>(e.id||e.className)+': '+e.innerText.slice(0,40)).slice(0,4).join(' | ')`);
  const outside = (sel) => ev(`[...document.querySelectorAll(${JSON.stringify(sel)})].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.left<-1||r.right>innerWidth+1)}).map(e=>(e.id||e.className)+': '+e.innerText.slice(0,40)).slice(0,4).join(' | ')`);
  for (const f of ['en.json', ...fs.readdirSync(path.join(root, 'locales'))]) {
    const l = f.slice(0, 2), bad = []; await call('set_view', { language: l }); await until(() => ev(`document.documentElement.lang===${JSON.stringify(l)}`), l);
    const look = async (n, sel) => { const x = [await spill(sel), await outside(sel)].filter(Boolean).join(' | '); if (x) bad.push(n + ' → ' + x); };
    for (const v of VIEWS) { await ev(`Arktrak.show('${v}')`); await wait(40); await look(v, v === 'tree' ? '#top button,#side button' : '#top button,#main button:not(.ck),#side button'); if (await ev('document.documentElement.scrollWidth>innerWidth')) bad.push(v + ' scrolls sideways'); }
    await click('#gear'); for (const m of ['look', 'tabs', 'boards', 'lang', 'help']) { await click(`[data-mt=${m}]`); await wait(50); await look('settings ' + m, '#scrim .modal,#scrim button'); if (['de', 'ru', 'ar', 'hi'].includes(l)) await shot(`narrow-${l}-${m}`); } await click('[data-mclose]');
    check('everything fits at 900 × 600: ' + l, !bad.length, '\n       ' + bad.join('\n       '));
  }
}, { errors: /ERR_/ });

// The clock moves on while the window stays open.
const midnight = withApp((h) => put(h, { 'settings.json': READY, 'board.json': boardOf({ page: 'p', view: 'cal', pages: [{ id: 'p', title: 'P', cat: 'A', sub: '', br: [{ id: 'b', title: 'B', tag: '', items: [todo('a', 'Due today', { d: D(0) }), todo('c', 'Due tomorrow', { d: D(1) })] }] }] }) }), async ({ ev, cdp, text }) => {
  await cdp('Page.enable'); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: "(()=>{const R=Date;window.off=0;window.Date=class extends R{constructor(...a){a.length?super(...a):super(R.now()+window.off)}static now(){return R.now()+window.off}};const si=window.setInterval;window.setInterval=(f,ms,...a)=>si(f,ms>=1e4?100:ms,...a)})()" });
  await cdp('Page.reload'); await until(() => ev("window.off===0&&!!document.querySelector('#main')&&!!window.Arktrak"), 'reload'); await ev("Arktrak.show('cal')"); const next = () => text('#main .sec'), cell = () => text('#main .d.t .num'); await until(async () => /today\s+Due today/i.test(await next()) && /tomorrow\s+Due tomorrow/i.test(await next()), 'today');
  await ev('window.off=864e5'); await until(async () => /today\s+Due tomorrow/i.test(await next()), 'a new day'); check('after midnight the dates move on by themselves', +await cell() === +D(1).slice(-2));
}, { errors: /ERR_/ });

// A network that accepts connections and never answers, like a hotel Wi-Fi before signing in.
const silent = (async () => {
  const s = net.createServer((c) => c.on('error', () => {})); await new Promise((r) => s.listen(0, '127.0.0.1', r)); const t0 = Date.now();
  await withApp((h) => put(h, { 'settings.json': READY, 'board.json': board() }), async ({ has }) => { await until(() => has('[data-item="t1"]'), 'board', 20000).then(() => check('opens at once without internet', Date.now() - t0 < 8000, Date.now() - t0 + ' ms')); }, { args: ['--proxy-server=127.0.0.1:' + s.address().port], errors: /ERR_/ }); s.close();
})();
await Promise.all([designs, capitals, motion, languages, midnight, silent]);
finish();
