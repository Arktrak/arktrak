// Every tool of the MCP server, without a window: rules, bad input, several AIs at once, damaged files, the shell route.
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { connect, stop, drop, put, todo, boardOf, READY, NODE, SERVER, D, check, finish, until, wait } from './app.mjs';
const { LANGS } = createRequire(import.meta.url)('../mcp/i18n');

// Each part has its own folder, so they run side by side.
async function part(name, files, body, ask = 1500) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'arktrak-srv-')), kids = [], env = { ...process.env, ARKTRAK_HOME: home, ARKTRAK_ASK_MS: String(ask) }; delete env.ARKTRAK_BOARD;
  put(home, files);
  const J = (f = 'board.json') => JSON.parse(fs.readFileSync(path.join(home, f), 'utf8'));
  const run = (args, input) => new Promise((r) => { const p = spawn(NODE, [SERVER, ...args], { env: { ...env, ELECTRON_RUN_AS_NODE: '1' } }); let o = '', e = ''; p.stdout.setEncoding('utf8').on('data', (d) => { o += d; }); p.stderr.setEncoding('utf8').on('data', (d) => { e += d; }); p.on('close', (code) => r({ o, e, code })); p.stdin.end(input); });
  const ck = (n, c, x) => check(name + ': ' + n, c, x);
  try { await body({ home, J, env, kids, run, ck, ai: (n) => connect(env, n, kids), level: (l) => { const b = J(); b.level = l; put(home, { 'board.json': b }); } }); } catch (e) { ck('ran to the end', false, e.stack); }
  await stop(kids); drop(home);
}
const id = (t) => t.match(/\[(.+?)\]/)[1], branch = (i, title, items = [], o = {}) => ({ id: i, title, tag: '', items, ...o });
const TWO = () => boardOf({ page: 'p1', pages: [
  { id: 'p1', title: 'School', cat: 'Education', sub: '', br: [branch('b1', 'Math', [todo('m1', 'Problem set', { d: D(1) }), todo('m2', 'Note', { t: 'note' }), todo('m3', 'Old', { done: true })], { kids: [branch('b2', 'Algebra', [todo('m4', 'Read')], { from: 'm1', kids: [branch('b3', 'Groups')] })] }), branch('b4', 'History'), branch('b5', 'Mathematics club')] },
  { id: 'p2', title: 'Work', cat: 'Jobs', sub: '', br: [branch('b6', 'Website', [todo('m5', 'Ship')]), branch('b7', 'Research'), branch('b8', 'Office', [], { kids: [branch('b9', 'Research')] })] }] });
const find = (b, i) => { let r = null; const w = (l) => l.forEach((x) => { if (x.id === i) r = x; x.items.forEach((y) => { if (y.id === i) r = y; }); w(x.kids || []); }); b.pages.forEach((p) => { if (p.id === i) r = p; w(p.br); }); return r; };
const idsOf = (pages) => { const ids = []; JSON.stringify(pages, (k, v) => { if (k === 'id') ids.push(v); return v; }); return ids; };

const items = () => part('items', { 'board.json': TWO(), 'settings.json': READY }, async ({ J, ck, ai }) => {
  const { call, why } = await ai('Claude');
  await call('update_item', { id: 'm1', text: 'New text', date: D(3), app: 'GitHub', app_domain: 'https://www.GitHub.com/x' });
  const m = find(J(), 'm1'); ck('update_item', m.x === 'New text' && m.d === D(3) && m.app === 'gh' && m.dom === 'github.com', JSON.stringify(m));
  await call('update_item', { id: 'm1', date: '' }); ck('a date can be cleared', find(J(), 'm1').d === '');
  await call('complete_item', { id: 'm1' }); await call('update_item', { id: 'm1', type: 'note' }); ck('a finished to-do that becomes a note is not finished', find(J(), 'm1').done === false);
  ck('a note cannot be finished', /note/i.test(await why('complete_item', { id: 'm2' })) && !find(J(), 'm2').done);
  await call('complete_item', { id: 'm3', done: false }); ck('reopen', find(J(), 'm3').done === false);
  await call('link_items', { from: 'm4', to: 'm5' }); ck('link_items, across pages', find(J(), 'm4').link === 'm5');
  ck('an item cannot link to itself', !!await why('link_items', { from: 'm4', to: 'm4' }));
  ck('a reminder needs a date', /no date/.test(await why('set_reminder', { id: 'm5' })));
  await call('update_item', { id: 'm5', date: D(2) }); await call('set_reminder', { id: 'm5' }); ck('set_reminder on', J().rem.m5 === true);
  await call('set_reminder', { id: 'm5', on: false }); ck('set_reminder off', J().rem.m5 === false);
  for (const d of ['2026-02-31', '2026-13-01', '2025-02-29', '20 Dec', '2026-1-5']) ck('refuses the date ' + d, /date/.test(await why('add_item', { page: 'School', branch: 'History', text: 'x', date: d })));
  ck('takes 29 February of a leap year', !await why('add_item', { page: 'School', branch: 'History', text: 'leap', date: '2028-02-29' }));
  ck('refuses a domain that is none', !!await why('add_item', { page: 'School', branch: 'History', text: 'x', app_domain: 'not a site' }));
  await call('add_item', { page: 'School', branch: 'Math', text: 'Open' }); await call('complete_item', { id: 'm3' }); await call('add_item', { page: 'School', branch: 'Math', text: 'Second open' });
  const order = find(J(), 'b1').items.filter((i) => i.t === 'todo' && !i.done).map((i) => i.x); ck('the newest to-do stands last', order.join() === 'Open,Second open', order.join());
  ck('list_items by status', /Old/.test(await call('list_items', { page: 'School', status: 'done' })) && !/Old/.test(await call('list_items', { page: 'School', status: 'open' })) && /Note/.test(await call('list_items', { status: 'notes' })));
  const due = await call('list_items', { due_within_days: 2 }); ck('list_items by date', /Ship/.test(due) && !/leap/.test(due), due);
  ck('list_items finds a branch on any page', /Ship/.test(await call('list_items', { branch: 'Website' }).catch((e) => e.message)));
  ck('list_items: an unknown branch is an error', !!await why('list_items', { branch: 'Nope' }));
});

// What points to something else follows it, or goes with it.
const pointers = () => part('pointers', { 'board.json': TWO(), 'settings.json': READY }, async ({ home, J, ck, ai, level }) => {
  const { call, why, raw } = await ai('Claude');
  level('sug'); await call('add_item', { page: 'School', branch: 'b4', text: 'Idea' }); await call('complete_item', { id: 'm4' });
  await call('update_item', { id: 'm4', text: 'Read twice', confirmed: true }); ck('a suggestion shows the new text', J().sugg[1].x === 'Read twice');
  ck('finishing is suggested once', /Already suggested/.test(await call('complete_item', { id: 'm4' })) && J().sugg.length === 2);
  await call('update_branch', { page: 'School', branch: 'b4', to_page: 'Work', confirmed: true }); await call('move_item', { id: 'm4', page: 'Work', branch: 'Website', confirmed: true });
  ck('suggestions move along', J().sugg.length === 2 && J().sugg.every((s) => s.pg === 'p2') && J().sugg[1].b === 'b6', JSON.stringify(J().sugg));
  level('auto'); await call('complete_item', { id: 'm4' }); ck('a finished to-do has no suggestion to finish it', J().sugg.length === 1); ck('finishing twice says so', /Already done/.test(await call('complete_item', { id: 'm4' })));
  level('sug'); await call('complete_item', { id: 'm5' }); await call('update_item', { id: 'm5', type: 'note', confirmed: true }); ck('nor has a note', J().sugg.length === 1); level('auto');
  await call('update_item', { id: 'm5', type: 'todo', date: D(2) }); await call('set_reminder', { id: 'm5' }); await call('update_item', { id: 'm5', date: '' }); ck('no date, no reminder', !('m5' in J().rem));
  await call('update_item', { id: 'm5', date: D(2) }); await call('set_reminder', { id: 'm5' }); await call('link_items', { from: 'm1', to: 'm5' }); ck('list_items tells of a link', /Problem set.*linked to m5/.test(await call('list_items')));
  await call('delete_item', { id: 'm5', confirmed: true }); ck('a deleted item takes links and reminders along', !find(J(), 'm1').link && !Object.keys(J().rem).length);
  await call('link_items', { from: 'm1', to: 'm3' }); await call('link_items', { from: 'm3', to: 'm1', on: false }); ck('a link can be taken away, from either end', !find(J(), 'm1').link); ck('only where there is one', /not linked/.test(await why('link_items', { from: 'm1', to: 'm3', on: false })));
  // logos
  await call('update_item', { id: 'm1', app: 'Figma', app_domain: 'figma.com' }); await call('update_item', { id: 'm1', app: 'Notion' }); ck('another app does not keep the old logo', find(J(), 'm1').app === 'Notion' && !find(J(), 'm1').dom);
  await call('update_item', { id: 'm1', app: 'Notion', app_domain: 'notion.so' }); await call('update_item', { id: 'm1', app: 'Notion' }); ck('the same app keeps its logo', find(J(), 'm1').dom === 'notion.so');
  await call('update_item', { id: 'm1', app: '' }); await call('update_item', { id: 'm3', app: '' }); ck('"" takes the logo away, also the one of the branch', ['m1', 'm3'].every((i) => find(J(), i).app === 'none' && !find(J(), i).dom) && !/none/.test(await call('list_items', { branch: 'b1', page: 'School', status: 'todo' }).catch(() => call('list_items', { branch: 'b1', page: 'School' }))));
  await call('update_branch', { page: 'School', branch: 'b1', app: 'Figma', app_domain: 'figma.com' }); await call('update_branch', { page: 'School', branch: 'b1', app: '' }); ck('a branch too', !('app' in find(J(), 'b1')) && !('dom' in find(J(), 'b1')));
  // small slips
  await call('add_item', { page: ' School ', branch: 'Math', text: '  Padded \n' }); ck('spaces around a text are dropped', find(J(), 'b1').items.some((i) => i.x === 'Padded'));
  await raw('update_item', { id: 'm1', text: '   ' }); await raw('update_page', { page: 'p1', title: '  ' }); ck('an empty text or title changes nothing', find(J(), 'm1').x === 'Problem set' && find(J(), 'p1').title === 'School');
  ck('an unknown view is refused', /No such view/.test(await why('set_view', { view: 'kanban' })) && /No such view/.test(await why('set_view', { tabs: ['tree', 'kanban'] })) && !J().goto && !J().tabs);
  await call('remember', { key: '__proto__', value: 'kept' }); await call('remember', { key: 'stil önerisi', value: 'sade' }); await call('remember', { key: '颜色', value: 'blue' }); const b = await call('get_board'); ck('any name works for a preference', /- proto: kept/.test(b) && /- stil_önerisi: sade/.test(b) && /- 颜色: blue/.test(b), b); ck('but not an empty one', !!await why('remember', { key: '__', value: 'x' }));
  await call('save_design', { id: 'mine', theme: { name: 'Mine' }, css: ' a{color:red}\n' }); ck('a style sheet is kept as written', fs.readFileSync(path.join(home, 'themes/mine/theme.css'), 'utf8') === ' a{color:red}\n'); ck('an edit without a replacement is refused', /replace/.test(await why('save_design', { id: 'mine', edits: [{ file: 'css', find: 'red' }] })));
  for (let i = 0; i < 70; i++) await call('add_item', { page: 'Work', branch: 'Office', text: 'n' + i }); ck('a busy day stays in the log', J().log.filter((l) => /“n\d+”/.test(l.x)).length === 70, J().log.length);
  // damaged boards are neither hidden nor in the way
  put(home, { 'boards/broken.json': '{"pages":[' }); const l = await call('list_boards'); ck('a damaged board is listed as such', /broken.*DAMAGED/.test(l), l); ck('and cannot be opened', /could not be read/.test(await why('open_board', { board: 'broken' })));
  put(home, { 'board.json': '{"pages":[' }); ck('a new board can be made while the open one is damaged', !await why('create_board', { name: 'Fresh' }) && J('boards/fresh.json').pages.length === 0 && fs.readFileSync(path.join(home, 'board.json'), 'utf8') === '{"pages":[');
});

const structure = () => part('structure', { 'board.json': TWO(), 'settings.json': READY }, async ({ J, ck, ai }) => {
  const { call, why } = await ai('Claude'), kids = (i) => (find(J(), i).kids || []).map((k) => k.id).join(), top = (p) => find(J(), p).br.map((k) => k.id).join();
  await call('update_branch', { page: 'School', branch: 'b4', position: 1 }); ck('position among siblings', top('p1') === 'b4,b1,b5', top('p1'));
  for (const [p, r] of [[-5, 'b4,b1,b5'], [99, 'b1,b5,b4'], [2, 'b1,b4,b5']]) { await call('update_branch', { page: 'School', branch: 'b4', position: p }); ck('position ' + p, top('p1') === r, top('p1')); }
  await call('update_branch', { page: 'School', branch: 'b2', from_item: '' }); ck('a branch lets go of its item', !find(J(), 'b2').from && kids('b1') === 'b2');
  await call('update_branch', { page: 'School', branch: 'b2', from_item: 'm1' }); ck('and grows from it again', find(J(), 'b2').from === 'm1');
  for (const x of ['b2', 'b3']) ck('b2 cannot move under ' + x, /itself/.test(await why('update_branch', { page: 'School', branch: 'b2', parent: x })));
  ck('nor out of its own item', /itself/.test(await why('update_branch', { page: 'School', branch: 'b2', from_item: 'm4' })));
  await call('update_branch', { page: 'School', branch: 'b2', to_page: 'Work' }); ck('to another page, with everything in it', top('p2').endsWith('b2') && kids('b2') === 'b3' && !find(J(), 'b2').from && !find(J(), 'b1').kids);
  await call('update_branch', { page: 'Work', branch: 'b2', to_page: 'School', parent: 'b4' }); ck('and back, under a parent', kids('b4') === 'b2');
  await call('update_branch', { page: 'School', branch: 'b2', parent: '' }); ck('parent "" is the top level', top('p1').includes('b2'));
  await call('update_branch', { page: 'School', branch: 'b4', title: 'Past', tag: 'T', app: 'Notion', app_domain: 'notion.so' }); const b = find(J(), 'b4'); ck('title, label and logo', b.title === 'Past' && b.tag === 'T' && b.app === 'Notion' && b.dom === 'notion.so');
  await call('add_branch', { page: 'School', title: 'Steps', from_item: 'm1' }); await call('move_item', { id: 'm1', page: 'Work', branch: 'Website' });
  ck('an item takes its branch to another page', find(J(), 'b6').items.some((i) => i.id === 'm1') && find(J(), 'b6').kids[0].title === 'Steps');
  ck('an item cannot move into its own branch', !!await why('move_item', { id: 'm1', branch: 'Steps' }));
  await call('move_item', { id: 'm1', branch: 'Website' }); ck('moving to the same branch keeps one copy', find(J(), 'b6').items.filter((i) => i.id === 'm1').length === 1);
  await call('update_page', { page: 'Work', title: 'Firm', category: 'Own', subtitle: 'S', position: 1 }); const p = J().pages[0]; ck('update_page', p.title === 'Firm' && p.cat === 'Own' && p.sub === 'S');
  await call('update_page', { page: 'Firm', subtitle: '' }); ck('a subtitle can be cleared', J().pages[0].sub === '');
  await call('add_page', { title: 'Third', category: 'Education' }); await call('update_group', { group: 'education', title: 'Learn', position: 1 });
  ck('a group keeps its pages together', J().pages.map((x) => x.title).join() === 'School,Third,Firm', J().pages.map((x) => x.title).join());
  ck('an unknown group is an error', /Headings:/.test(await why('update_group', { group: 'Nope', title: 'x' })));
  await call('focus', { page: 'Firm', branch: 'Office' }); ck('focus', J().focus.b === 'b8');
  // names that fit more than one
  const w = await why('add_item', { page: 'Firm', branch: 'Research', text: 'x' }); ck('two branches with one name: asks which, with ids', /b7/.test(w) && /b9/.test(w), w);
  ck('the id decides', !await why('add_item', { page: 'Firm', branch: 'b9', text: 'x' }));
  ck('an exact name beats a part of another', !await why('add_item', { page: 'School', branch: 'math', text: 'x' }) && find(J(), 'b1').items.some((i) => i.x === 'x'));
  ck('part of two names: asks which', !!await why('add_item', { page: 'School', branch: 'mat', text: 'x' }));
});

const deleting = () => part('deleting', { 'board.json': TWO(), 'settings.json': READY }, async ({ J, ck, ai }) => {
  const { call, why } = await ai('Claude'), n = () => J().pages.length;
  ck('delete_item needs a yes', !!await why('delete_item', { id: 'm4' }) && !!find(J(), 'm4'));
  ck('delete_branch needs a yes', !!await why('delete_branch', { page: 'School', branch: 'b4', confirmed: false }));
  ck('delete_page needs a yes', !!await why('delete_page', { page: 'School' }) && n() === 2);
  for (const x of ['oo', '', 'Schoo', ' ']) ck(`"${x}" deletes no page`, !!await why('delete_page', { page: x, confirmed: true }) && n() === 2);
  for (const x of ['', 'Alg', 'istory']) ck(`"${x}" deletes no branch`, !!await why('delete_branch', { page: 'p1', branch: x, confirmed: true }) && !!find(J(), 'b2') && !!find(J(), 'b4'));
  ck('two branches with one name: deletes neither', !!await why('delete_branch', { page: 'p2', branch: 'Research', confirmed: true }) && !!find(J(), 'b7') && !!find(J(), 'b9'));
  await call('delete_item', { id: 'm1', confirmed: true }); ck('an item goes, the branch that grew from it stays', !find(J(), 'm1') && !!find(J(), 'b2') && !find(J(), 'b2').from);
  await call('delete_branch', { page: 'School', branch: 'algebra', confirmed: true }); ck('a branch goes with what is in it', !find(J(), 'b2') && !find(J(), 'b3'));
  await call('delete_page', { page: 'school', confirmed: true }); ck('a page goes', J().pages.map((p) => p.id).join() === 'p2');
});

// What each level lets an AI do: yes = written, sug = left as a suggestion, ask = needs confirmed:true, no = refused.
const levels = () => part('levels', { 'board.json': TWO(), 'settings.json': READY }, async ({ home, J, ck, ai, level }) => {
  const { raw } = await ai('Claude'), S = { page: 'School' };
  const T = [
    ['add_page', { title: 'X' }, 'yes ask no'], ['add_branch', { ...S, title: 'X' }, 'yes ask no'], ['add_item', { ...S, branch: 'b4', text: 'X' }, 'yes sug no'],
    ['update_item', { id: 'm1', text: 'X' }, 'yes ask no'], ['complete_item', { id: 'm1' }, 'yes sug no'], ['complete_item', { id: 'm3', done: false }, 'yes ask no'],
    ['link_items', { from: 'm1', to: 'm4' }, 'yes ask no'], ['set_reminder', { id: 'm1' }, 'yes ask no'], ['update_page', { ...S, title: 'X' }, 'yes ask no'],
    ['update_group', { group: 'Jobs', title: 'X' }, 'yes ask no'], ['update_branch', { ...S, branch: 'b4', title: 'X' }, 'yes ask no'], ['move_item', { id: 'm1', branch: 'b4' }, 'yes ask no'],
    ['delete_item', { id: 'm1' }, 'ask ask no'], ['delete_branch', { ...S, branch: 'b4' }, 'ask ask no'], ['delete_page', { ...S }, 'ask ask no']];
  for (const [tool, a, want] of T) {
    const got = [];
    for (const l of ['auto', 'sug', 'off']) {
      put(home, { 'board.json': TWO() }); level(l);
      const state = () => JSON.stringify([J().pages, J().rem]), was = state(), r = await raw(tool, a);
      if (!r.isError) got.push(J().sugg.length ? (state() === was ? 'sug' : 'both') : 'yes');
      else got.push(state() !== was ? 'wrote' : (await raw(tool, { ...a, confirmed: true })).isError ? 'no' : 'ask');
    }
    ck(tool + (a.done === false ? ' (reopen)' : ''), got.join(' ') === want, got.join(' ') + ', wanted ' + want);
  }
  put(home, { 'board.json': TWO() }); level('off'); ck('create_board refused in manual', (await raw('create_board', { name: 'X' })).isError);
  level('sug'); await raw('add_item', { ...S, branch: 'b4', text: 'Idea' }); await raw('complete_item', { id: 'm4' }); ck('suggestions wait', J().sugg.length === 2);
  await raw('delete_branch', { ...S, branch: 'b4', confirmed: true }); ck('a suggestion goes with its branch', J().sugg.length === 1);
  await raw('delete_item', { id: 'm4', confirmed: true }); ck('and with its item', J().sugg.length === 0, JSON.stringify(J().sugg));
});

const input = () => part('input', { 'board.json': TWO(), 'settings.json': READY }, async ({ J, ck, ai }) => {
  const { raw, rpc, call, why, m, other } = await ai('Claude'), was = JSON.stringify(J().pages), S = { page: 'School' };
  const bad = [
    ['add_page', {}], ['add_page', { title: '  ' }], ['add_page', { title: null }], ['add_page', { title: { a: 1 } }], ['add_branch', S],
    ['add_item', { ...S, branch: 'b4' }], ['add_item', { ...S, branch: 'b4', text: ['x'] }], ['add_item', { ...S, branch: 'b4', text: 'x', type: 'task' }],
    ['update_item', {}], ['update_item', { id: 'nope', text: 'x' }], ['complete_item', { id: 'nope' }], ['delete_item', { id: 'nope', confirmed: true }],
    ['link_items', { from: 'm1', to: 'nope' }], ['set_reminder', { id: 'nope' }], ['move_item', { id: 'nope', branch: 'b4' }],
    ['update_branch', { ...S, branch: 'b4', position: 'first' }], ['update_branch', { ...S, branch: 'b4', to_page: 'Nope' }],
    ['add_branch', { ...S, title: 'x', from_item: 'm5' }], ['add_branch', { ...S, title: 'x', parent: 'Nope' }], ['focus', { page: 'Nope' }], ['get_guide', { topic: 'nope' }],
    ['set_view', { language: 'xx' }], ['set_view', { look: 'fancy' }], ['set_view', { design: 'nope' }], ['set_view', { show_done: 'maybe' }],
    ['open_board', { board: 'nope' }], ['create_board', { name: 'x', from_file: 'C:/nope.json' }], ['ask_user', { question: 'x', options: [{ label: 'one' }] }], ['get_answer', { id: 'nope' }],
    ['get_design', { id: 'nope' }], ['save_design', { id: 'framework', theme: {} }], ['save_design', { id: '../x', theme: {} }], ['save_design', { id: 'Big One', theme: {} }], ['save_design', { id: 'new-one' }],
    ['remember', { key: '  ', value: 'x' }]];
  for (const [t, a] of bad) { const r = await raw(t, a), x = r.content[0].text; ck(`${t} refuses ${JSON.stringify(a)}`, r.isError && x.length > 5 && !/undefined|Cannot read|is not a function/.test(x), x.slice(0, 120)); }
  ck('nothing of it reached the board', JSON.stringify(J().pages) === was);
  await call('add_page', { title: 2026 }); ck('a number as a title is fine', J().pages.at(-1).title === '2026');
  await call('set_view', { show_done: 'true', sidebar: false }); ck('"true" counts as true', J().done === true && J().side === false);
  await call('update_page', { page: '2026', position: '1' }); ck('"1" counts as a number', J().pages[0].title === '2026');
  ck('null counts as left out', !await why('update_page', { page: '2026', category: null, title: null }));
  const odd = 'Ğüşiöç İı 🚀 العربية 中文 <b>"x"</b> & \\ \u2028 {x}'; await call('add_item', { ...S, branch: 'b4', text: odd });
  ck('any script is kept as it is', find(J(), 'b4').items[0].x === odd && (await call('list_items', { ...S, branch: 'b4' })).includes(odd));
  const big = 'x'.repeat(300000); await call('add_item', { ...S, branch: 'b4', text: big }); ck('a very long text survives the pipe', find(J(), 'b4').items.at(-1).x.length === big.length);
  // the protocol itself
  ck('29 tools, each with a schema', (await rpc('tools/list')).result.tools.filter((t) => t.description && t.inputSchema.type === 'object').length === 29);
  ck('ping', !!(await rpc('ping')).result); ck('unknown method', (await rpc('resources/list')).error.code === -32601); ck('unknown tool', (await rpc('tools/call', { name: 'nope' })).error.code === -32602);
  ck('arguments that are no object', (await rpc('tools/call', { name: 'get_board', arguments: 'x' })).result.isError === true);
  m.stdin.write('not json\n\n  \r\n[]\n7\nnull\n'); await until(() => other.length >= 4, 'protocol errors', 3000).catch(() => {});
  ck('broken lines get an error and do not stop it', other.length === 4 && other.every((x) => x.id === null && x.error.code <= -32600) && /School/.test(await call('get_board')), JSON.stringify(other));
  const buf = Buffer.from(JSON.stringify({ jsonrpc: '2.0', id: 0, method: 'tools/call', params: { name: 'add_page', arguments: { title: 'Çok parçalı 🚀' } } }) + '\r\n');
  for (let i = 0; i < buf.length; i += 7) { m.stdin.write(buf.subarray(i, i + 7)); if (i % 49 === 0) await wait(1); }
  await until(() => other.some((x) => x.id === 0), 'split message'); ck('a message in small pieces, id 0', J().pages.at(-1).title === 'Çok parçalı 🚀');
});

const views = () => part('look and boards', { 'board.json': TWO(), 'settings.json': READY }, async ({ home, J, ck, ai }) => {
  const { call, why } = await ai('Claude');
  await call('set_view', { look: 'detailed', show_done: true, app_logos: false, tabs: ['cal', 'tree'], view: 'cal', design: 'Mono' }); const b = J();
  ck('set_view', b.simple === false && b.done && b.icons === false && b.theme === 'mono' && b.tabs.join() === 'cal,tree' && b.tabsOff.join() === 'dash,table' && b.goto.view === 'cal');
  for (const l of Object.keys(LANGS)) await call('set_view', { language: l });
  ck('every language', J('settings.json').lang === Object.keys(LANGS).at(-1)); ck('settings keep the rest', J('settings.json').toured && J('settings.json').setup);
  ck('list_designs', (await call('list_designs')).split('\n').length === 10 && /mono:.*in use/.test(await call('list_designs')));
  for (const n of ['Con', 'nul', '中文', 'İş Panosu', 'İş Panosu', '../../x', 'a'.repeat(200), '🚀']) await call('create_board', { name: n });
  const files = fs.readdirSync(path.join(home, 'boards')).sort(); ck('odd names make ordinary files', files.length === 8 && files.every((f) => /^[a-z0-9-]+\.json$/.test(f) && !/^(con|nul)\.json$/.test(f)), files.join());
  ck('each is listed under its name', (await call('list_boards')).split('\n').length === 9 && /İş Panosu/.test(await call('list_boards')));
  ck('a new board is empty and looks the same', J(J('settings.json').active).pages.length === 0 && /design mono/.test(await call('get_board')));
  ck('two boards with one name: asks which', /is-panosu-2/.test(await why('open_board', { board: 'İş Panosu' }))); await call('open_board', { board: 'board.json' }); ck('back by file', /# School/.test(await call('get_board')));
  // a copy of someone's board keeps everything that belongs to it
  const x = TWO(), src = path.join(home, 'in.json'); x.rem = { m1: true }; x.pages[1].br[0].items[0].id = 'm1'; put(home, { 'in.json': x });
  await call('create_board', { name: 'In', from_file: src }); const c = J('boards/in.json'), ids = idsOf(c.pages);
  ck('an added board keeps its reminders', c.rem.m1 === true, JSON.stringify(c.rem)); ck('and every id is there once', new Set(ids).size === ids.length, ids.join());
  put(home, { 'in.json': { pages: [null, 5, { title: 'Only a title' }, { title: 'Odd', br: [null, { title: 'B', items: [null, { x: 'ok', d: '2026-02-31' }], kids: 'x' }] }] } });
  await call('create_board', { name: 'Odd', from_file: src }).catch((e) => ck('odd entries do not stop it', false, e.message));
  if (fs.existsSync(path.join(home, 'boards', 'odd.json'))) { const o = J('boards/odd.json').pages; ck('odd entries are skipped', o.length === 2 && o[1].br[0].items.length === 1 && o[1].br[0].items[0].d === ''); }
  for (const raw of ['', '[]', '7', '{"pages":{}}', 'x']) { put(home, { 'in.json': raw }); ck('not a board: ' + JSON.stringify(raw), !!await why('create_board', { name: 'X', from_file: src })); }
  // designs
  await call('save_design', { id: 'my', base: 'graphite', theme: { vars: { acc: 'red' } }, js: '1' });
  ck('save_design from a base', /"acc": "red"/.test(await call('get_design', { id: 'my' })) && /Graphite 2/.test(await call('list_designs'))); ck('its code is announced', /approve/.test(await call('set_view', { design: 'my' })));
  ck('base only for a new id', !!await why('save_design', { id: 'my', base: 'mono' })); await call('save_design', { id: 'mine', base: 'my' }); ck('a design from a design', /1/.test((await call('get_design', { id: 'mine' })).split('theme.js')[1]));
  ck('the style sheet of the app', /\.cw/.test(await call('get_design', { id: 'my', part: 'app_css' })));
  await call('remember', { key: 'Style Rule!', value: 'short' }); ck('remember', J('memory.json').style_rule === 'short'); await call('remember', { key: 'Style Rule!', value: '' }); ck('and forget', !('style_rule' in J('memory.json')));
  await call('finish_setup'); ck('finish_setup', J('settings.json').setup === true);
});

const together = () => part('several AIs', {}, async ({ J, ck, ai, env, kids }) => {
  const c = await Promise.all(['Claude', 'Codex', 'Antigravity'].map(ai)), N = 60; ck('all three are known', Object.keys(J('agents.json')).length === 3, JSON.stringify(J('agents.json')));
  await c[0].call('add_page', { title: 'P' }); await c[0].call('add_branch', { page: 'P', title: 'B' });
  await Promise.all(c.map(async (a, k) => { for (let i = 0; i < N; i++) { await a.call('add_item', { page: 'P', branch: 'B', text: k + '-' + i }); if (i % 10 === 0) await a.call('remember', { key: 'k' + k + i, value: 'v' }); } }));
  const its = J().pages[0].br[0].items, mem = Object.keys(J('memory.json')).length;
  ck('nothing written at the same time is lost', its.length === 3 * N && new Set(its.map((i) => i.id)).size === 3 * N, its.length + ' of ' + 3 * N); ck('nor any preference', mem === 18, mem + ' of 18'); ck('every write counted', J().rev === 3 * N + 2, String(J().rev));
  // killed in the middle of writing, again and again
  for (let i = 0; i < 6; i++) { const x = await connect(env, 'X', kids); let on = true; (async () => { while (on) await x.raw('add_item', { page: 'P', branch: 'B', text: 'k' }); })(); await wait(40 + i * 9); on = false; x.m.kill('SIGKILL'); await until(() => x.m.exitCode !== null || x.m.signalCode, 'killed'); }
  const n = J().pages[0].br[0].items.length; await c[1].call('add_item', { page: 'P', branch: 'B', text: 'after' }); ck('an AI that was killed while writing blocks nobody', J().pages[0].br[0].items.length === n + 1);
});

const asking = () => part('questions', {}, async ({ home, J, ck, ai }) => {
  const a = await ai('Claude'), b = await ai('Codex'), o = [{ label: 'One' }, 'Two'], answers = () => (fs.existsSync(path.join(home, 'answer.json')) ? J('answer.json') : {}), list = () => J('ask.json').list || [], now = () => list().find((x) => !answers()[x.id]);
  const reply = (x) => put(home, { 'answer.json': { ...answers(), [now().id]: { at: Date.now(), ...x } } });
  const p = a.call('ask_user', { question: 'First?', options: o }); await until(() => now()?.q === 'First?', 'first', 3000); const q = b.call('ask_user', { question: 'Second?', options: o }); await until(() => list().length === 2, 'second', 3000);
  ck('a second question waits behind the first', now().q === 'First?' && now().by === 'Claude'); reply({ picked: [{ label: 'One' }] }); ck('the first AI gets its answer', /answered: One/.test(await p));
  ck('then the second is next', now().q === 'Second?'); reply({ picked: [{ label: 'Mine', own: true }] }); ck('each AI gets its own', /Mine \(their own words\)/.test(await q));
  const late = await a.call('ask_user', { question: 'Slow?', options: o }); ck('no answer in time: says how to go on', /No answer yet/.test(late)); const k = id(late); reply({ picked: [{ label: 'Two' }] }); ck('get_answer finds it later', /Two/.test(await b.call('get_answer', { id: k })));
  const again = id(await a.call('ask_user', { question: 'Closed?', options: o })); reply({ closed: true }); ck('a closed question', /closed/.test(await a.call('get_answer', { id: again })));
  put(home, { 'ask.json': { list: [...list(), { ...list()[0], id: 'qold', at: Date.now() - 4e6 }] } }); await a.call('ask_user', { question: 'New?', options: o }); ck('old questions are cleared away', !list().some((x) => x.id === 'qold'));
}, 900);

const files = () => Promise.all([
  part('damaged files', { 'board.json': TWO(), 'settings.json': { ...READY, lang: 'tr' }, 'memory.json': { structure: 'old rule' } }, async ({ home, J, ck, ai }) => {
    const { call, why } = await ai('Claude'), raw = (f) => fs.readFileSync(path.join(home, f), 'utf8'), kept = (t) => fs.readdirSync(home).some((f) => /damaged/.test(f) && raw(f) === t);
    const m = raw('memory.json').slice(0, -2); put(home, { 'memory.json': m }); ck('unreadable preferences are reported', /memory\.json/.test(await call('get_board')));
    await call('remember', { key: 'new', value: 'v' }); ck('and kept aside, not erased', J('memory.json').new === 'v' && kept(m));
    const s = raw('settings.json').slice(0, -2); put(home, { 'settings.json': s }); await call('finish_setup'); ck('the same for settings', J('settings.json').setup === true && kept(s));
    for (const t of ['', '{', '[]', '{"a":1}', 'null', '\u0000\u0000']) { put(home, { 'board.json': t }); ck('a board file with ' + JSON.stringify(t) + ' is never overwritten', /could not be read/.test(await why('add_page', { title: 'X' })) && raw('board.json') === t); }
    put(home, { 'board.json': '\uFEFF' + JSON.stringify(TWO()) }); ck('a file with a byte order mark is fine', /School/.test(await call('get_board')));
    put(home, { 'board.json': TWO() }); fs.chmodSync(path.join(home, 'board.json'), 0o444); const ro = await why('add_page', { title: 'Read only' }); fs.chmodSync(path.join(home, 'board.json'), 0o666); ck('a write-protected board: written or refused, never half', J().pages.length === (ro ? 2 : 3) && !fs.readdirSync(home).some((f) => /tmp$/.test(f)), ro);
  }),
  part('a file edited by hand', { 'settings.json': READY, 'board.json': { pages: [{ title: 'Only a title' }, { id: 'a', title: 'A', br: [{ title: 'B' }, { id: 'c', title: 'C', items: [{ x: 'no id' }, { id: 'i1', x: 'one', d: 'soon' }, { id: 'i1', x: 'two' }] }, { id: 'c', title: 'Same id' }] }], level: 'wrong' } }, async ({ J, ck, ai }) => {
    const { call } = await ai('Claude'); const t = await call('get_board'); ck('is read', /Only a title/.test(t) && /Same id/.test(t), t); await call('add_item', { page: 'A', branch: 'B', text: 'new' });
    const b = J(), ids = idsOf(b.pages); ck('what is missing is filled in, ids are unique', ids.every(Boolean) && ids.length === 9 && new Set(ids).size === 9 && b.level === 'auto' && b.pages[1].br[1].items[1].d === '', ids.join());
  }),
  part('no main board', { 'boards/other.json': TWO(), 'settings.json': READY }, async ({ home, ck, ai }) => { const { call } = await ai('Claude'); ck('the board that is there opens, also when settings are lost', /School/.test(await call('get_board'))); await call('add_page', { title: 'New' }); ck('and is written to', !fs.existsSync(path.join(home, 'board.json'))); })
]);

const shell = () => part('shell', { 'board.json': TWO(), 'settings.json': READY }, async ({ home, J, ck, run }) => {
  const f = path.join(home, 'args.json'), call = (...a) => run(['call', ...a]);
  put(home, { 'args.json': '\uFEFF' + JSON.stringify({ title: 'Dosyadan ğüş 🚀' }) }); const r = await call('add_page', '@' + f); ck('arguments from a file with a byte order mark', r.code === 0 && /Dosyadan ğüş 🚀/.test(r.o), r.e);
  const i = await run(['call', 'add_page', '-'], JSON.stringify({ title: 'From stdin' })); ck('from stdin', i.code === 0 && J().pages.at(-1).title === 'From stdin'); ck('inline', (await call('add_page', '{"title":"Inline"}')).code === 0);
  for (const a of [['call', 'add_page', '{bad'], ['call', 'add_page', '@nope.json'], ['call', 'add_page', '{}'], ['call', 'nope'], ['nope']]) { const x = await run(a); ck('an error code for ' + a.join(' '), x.code === 1 && x.e.length > 5 && !/at .*server\.js/.test(x.e), x.e); }
  ck('tools lists all 29', (await run(['tools'])).o.split('\n').filter((l) => /^\w+\(/.test(l)).length === 29);
  put(home, { 'board.json': boardOf({ pages: [{ id: 'p', title: 'P', cat: 'x', sub: '', br: [branch('b', 'B', Array.from({ length: 4000 }, (_, n) => todo('m' + n, 'A task with some text ' + n)))] }] }) });
  const lines = [{ id: 1, method: 'initialize', params: {} }, { id: 2, method: 'tools/call', params: { name: 'list_items', arguments: {} } }].map((x) => JSON.stringify({ jsonrpc: '2.0', ...x })).join('\n') + '\n';
  const e = await run([], lines); ck('a client that closes its side still gets the whole answer', /text 3999/.test(e.o) && e.o.endsWith('\n'), e.o.length + ' characters');
  // the lines CONNECT.md gives for PowerShell
  put(home, { 'board.json': TWO() });
  const ps = await new Promise((r) => { const p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `[Console]::OutputEncoding=[Text.Encoding]::UTF8; $env:ELECTRON_RUN_AS_NODE='1'; $env:ARKTRAK_HOME='${home}'; & "${NODE}" "${SERVER}" call add_page '@${f}' | Out-String`]); let o = ''; p.stdout.setEncoding('utf8').on('data', (d) => { o += d; }); p.on('close', () => r(o)); p.stdin.end(); });
  ck('PowerShell as in CONNECT.md', /Dosyadan ğüş 🚀/.test(ps) && J().pages.at(-1).title === 'Dosyadan ğüş 🚀', ps);
});

await Promise.all([items(), pointers(), structure(), deleting(), levels(), input(), views(), asking(), files()]);
await Promise.all([together(), shell()]);
finish();
