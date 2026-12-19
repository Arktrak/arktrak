// Random use: clicks, keys and typing in the hidden window while two AIs call random tools, for one or more minutes.
// Not part of npm test. ARKTRAK_MINUTES (1) and ARKTRAK_SEED: the seed is printed, so a run that fails can be repeated roughly.
import path from 'node:path'; import fs from 'node:fs';
import { withApp, check, finish, until, wait, put, boardOf, READY, D, SAMPLE } from './app.mjs';
const min = +process.env.ARKTRAK_MINUTES || 1, from = +process.env.ARKTRAK_SEED || Date.now() % 1e6;
const VIEWS = ['tree', 'dash', 'table', 'cal'], WORDS = ['Alpha', 'istanbul', 'İzmir', '<b>x</b>', '"q"', 'ğüş 🚀', 'x'.repeat(300), 'a b', '…', '0', 'constructor', 'العربية'];
const idsOf = (pages) => { const l = []; JSON.stringify(pages, (k, v) => { if (k === 'id') l.push(v); return v; }); return l; };

// One click, key or text by the user, chosen inside the page among what can really be reached on screen.
const ACT = `(()=>{const R=window.__r,pick=l=>l[Math.floor(R()*l.length)],W=${JSON.stringify(WORDS)};
 const box=document.querySelector('#ask')||document.querySelector('#scrim.on .modal'),a=document.activeElement;
 if(a&&a.matches('input:not([type=date]),[contenteditable]')&&R()<.5){const w=pick(W);document.execCommand('selectAll');document.execCommand('insertText',false,w);
  if(R()<.6){const f=a.closest('form');if(f)f.requestSubmit();else a.blur()}return 'type '+w.slice(0,12)}
 const l=[...(box||document).querySelectorAll('button,[data-open],[data-info],input,select,[contenteditable]')].filter(e=>{if(e.disabled)return false;const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;if(!r.width||x<0||y<0||x>innerWidth||y>innerHeight)return false;const t=document.elementFromPoint(x,y);return t&&(t===e||e.contains(t))})
  .filter(e=>!e.matches('[data-lang],[data-pv],[data-bdel],[data-folder],[data-dir],[data-thadd],[data-badd],[data-bimg],[data-lnk],[data-tour],#pvok,#pvdel,[data-bnew],[data-lv=auto]')||R()<.15);
 const e=pick(l);if(!e)return 'nothing';
 if(e.matches('input,select,[contenteditable]')){e.focus();if(e.type==='date')e.value=pick(['','2026-12-31','2028-02-29']);else if(e.tagName==='SELECT')e.selectedIndex=Math.floor(R()*e.options.length);return 'focus '+(e.id||e.tagName)}
 e.click();return 'click '+(e.id||JSON.stringify({...e.dataset}).slice(0,60))})()`;

const rand = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
async function one(seed, level) {
  const name = `seed ${seed}, ${level}`, R = rand(seed), pick = (l) => l[Math.floor(R() * l.length)];
  await withApp((h) => put(h, { 'settings.json': READY, 'board.json': boardOf({ ...structuredClone(SAMPLE), level, page: 'site' }), 'boards/second.json': boardOf({ ...structuredClone(SAMPLE), level, page: 'site', meta: { name: 'Second' } }) }), async ({ ev, cdp, home, J, ai, has, logs, shot, told }) => {
    await cdp('Emulation.setFocusEmulationEnabled', { enabled: true }); await until(() => has('#cv'), 'tree');
    await ev(`(()=>{let s=${seed};window.__r=()=>{s=s*16807%2147483647;return s/2147483647}})()`);
    const end = Date.now() + min * 6e4, acts = [], odd = []; let calls = 0, on = true;
    const file = () => J('settings.json').active || 'board.json', disk = () => J(file());
    const AI = async (n) => {
      const { raw } = await ai(n);
      while (on) {
        const b = disk(), P = b.pages, p = pick(P.length ? P : [{ id: 'none', br: [] }]), brs = [], its = []; const w = (l, q) => l.forEach((x) => { brs.push([q, x]); x.items.forEach((i) => its.push(i)); w(x.kids || [], q); }); P.forEach((q) => w(q.br, q));
        const [bp, br] = pick(brs.length ? brs : [[{ id: 'none' }, { id: 'none' }]]), i = pick(its.length ? its : [{ id: 'none' }]), j = pick(its.length ? its : [{ id: 'none' }]), [tp, tb] = pick(brs.length ? brs : [[{ id: 'none' }, { id: 'none' }]]), t = pick(WORDS), confirmed = true;
        const [tool, a] = pick([['add_item', { page: bp.id, branch: br.id, text: t, date: pick(['', D(0), D(3), '2027-01-01']), type: pick(['todo', 'note']) }], ['add_item', { page: bp.id, branch: br.id, text: t }], ['add_item', { page: bp.id, branch: br.id, text: t, app: pick(WORDS) }], ['complete_item', { id: i.id, done: R() < .7, confirmed }], ['update_item', { id: i.id, text: t, confirmed }], ['update_item', { id: i.id, date: pick(['', D(1)]), type: pick(['todo', 'note']), confirmed }],
          ['move_item', { id: i.id, page: tp.id, branch: tb.id, confirmed }], ['link_items', { from: i.id, to: j.id, on: R() < .7, confirmed }], ['set_reminder', { id: i.id, on: R() < .7, confirmed }], ['add_branch', { page: p.id, title: t, confirmed }], ['add_branch', { page: bp.id, title: t, from_item: i.id, confirmed }], ['update_branch', { page: bp.id, branch: br.id, to_page: tp.id, parent: pick([tb.id, '']), confirmed }], ['update_branch', { page: bp.id, branch: br.id, title: t, position: 1, confirmed }],
          ['add_page', { title: t, category: pick(WORDS), confirmed }], ['update_page', { page: p.id, title: t, position: 2, confirmed }], ['update_group', { group: p.cat || 'x', title: pick(WORDS), confirmed }], ['delete_item', { id: i.id, confirmed }], ['delete_branch', { page: bp.id, branch: br.id, confirmed }], ...(P.length > 2 ? [['delete_page', { page: p.id, confirmed }]] : []), ['focus', { page: bp.id, branch: br.id }], ['set_view', { view: pick(VIEWS), look: pick(['simple', 'detailed']), design: pick(['framework', 'mono', 'graphite']) }], ['get_board', {}], ['list_items', {}], ...(R() < .1 ? [['open_board', { board: pick(['board.json', 'boards/second.json']) }]] : [])]);
        const r = await raw(tool, a); calls++; const text = r.content[0].text;
        if (r.isError && /undefined|not a function|Cannot read|is not|NaN/.test(text) && !/is not a/.test(text)) odd.push(tool + ' ' + JSON.stringify(a) + ': ' + text);
        await wait(R() * 250);
      }
    };
    const ais = ['Codex', 'Claude'].map(AI);
    // Between bursts everything comes to rest; then window and file must agree.
    const rest = async () => {
      const same = () => ev('JSON.stringify([Arktrak.board.pages,Arktrak.board.sugg,Arktrak.board.rem])').then((x) => { const b = disk(); return x === JSON.stringify([b.pages, b.sugg, b.rem]); });
      if (!await until(same, 'same', 6000).catch(() => false)) odd.push('window and file differ');
      const b = disk(), ids = idsOf(b.pages), dup = ids.filter((x, i) => ids.indexOf(x) !== i); if (dup.length) odd.push('ids twice: ' + dup);
      const m = await ev("(()=>{const t=document.querySelector('#main').innerText;return{n:t.trim().length,bad:/undefined|NaN|\\[object/.test(document.body.innerText),top:document.documentElement.scrollTop+document.body.scrollTop}})()"); if (!m.n) odd.push('empty window'); if (m.bad) odd.push('undefined on screen: ' + (await ev("(document.body.innerText.match(/.{0,40}(undefined|NaN|\\\\[object).{0,40}/)||[])[0]"))); if (m.top) odd.push('page scrolled');
    };
    while (Date.now() < end && odd.length < 5) {
      for (let i = 0; i < 60 && Date.now() < end; i++) { acts.push(await ev(ACT)); if (R() < .05) await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); await wait(R() * 60); }
      const n = logs.length; if (n) { odd.push(...logs.splice(0)); odd.push('after: ' + acts.slice(-12).join(' | ')); }
    }
    on = false; await Promise.all(ais); await ev('document.activeElement&&document.activeElement.blur()'); await rest();
    if (odd.length) await shot('random-' + seed);
    check(`${name}: ${acts.length} actions, ${calls} calls`, !odd.length && acts.length > 50, '\n' + [...new Set(odd)].join('\n').slice(0, 4000));
    const gone = told('TRASH').map((p) => path.relative(home, p).replaceAll('\\', '/')); // the user may delete one, then it is in the recycle bin
    check(`${name}: both boards can be read${gone.length ? ', deleted by hand: ' + gone.join() : ''}`, ['board.json', 'boards/second.json'].every((f) => (gone.includes(f) && !fs.existsSync(path.join(home, f))) || Array.isArray(J(f).pages)) && !fs.readdirSync(home).some((f) => /damaged|\.tmp$/.test(f)), fs.readdirSync(path.join(home)).join());
  }, { errors: /ERR_/ });
}
await Promise.all(['sug', 'off', 'sug', 'auto'].map((l, i) => one(+from + i * 101 + 1, l)));
finish();
