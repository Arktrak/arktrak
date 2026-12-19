// Drives the real app like a user and an AI. Usage: node test/ui-test.mjs [folder for screenshots]
import fs from 'node:fs'; import path from 'node:path'; import { withApp, check, finish, until, wait, SAMPLE } from './app.mjs';
await withApp(null, async ({ dir, home, desktop, ev, click, has, text, shot, mouse, sh, ai, J, disk, targets }) => {
  await until(() => has('#tour'), 'tour');

  // first launch
  check('introduction on first launch, in English', (await text('#tour')).includes('Getting started'));
  for (let i = 1; i <= 7; i++) { await shot('tour' + i); if (i === 6) { await click('#tlk'); await until(() => fs.existsSync(path.join(desktop, 'Arktrak.lnk')), 'shortcut'); check('desktop shortcut when asked', await until(() => ev("document.querySelector('#tlk').disabled"), 'shortcut button')); } if (i < 7) await click('#tour [data-t=next]'); }
  check('last step shows the connection text', (await text('#tour')).includes('CONNECT.md') && (await text('#tst')).includes('Waiting'));
  check('CONNECT.md written', fs.readFileSync(path.join(home, 'CONNECT.md'), 'utf8').includes('server.js'));

  const emptyFirst = /Nothing here yet/.test(await text('#main')) && await text('.hello .btn.pri') === 'Connect' && await has('.con') && /CONNECT\.md/.test(await text('.hello .say')); await ev("document.querySelector('#tour').style.display='none'"); await shot('empty-first'); await ev("document.querySelector('#tour').style.display=''");

  // AI side: the shell route from CONNECT.md, then MCP
  const [t1, t2, t3] = await Promise.all([sh('tools'), sh('call', 'get_board'), sh('call', 'nope')]);
  check('tool list from a shell', t1.o.includes('ask_user(')); check('warns that setup is not done', t2.o.includes('SETUP NOT DONE')); check('a wrong tool gives an error code', t3.code === 1);
  const { call, bad } = await ai('Codex');
  await until(async () => (await text('#tst')).includes('Connected: Codex'), 'connected'); check('the introduction shows who connected', true); await shot('tour7-connected');
  await click('#tour [data-t=next]');
  check('introduction closes and is remembered', !await has('#tour') && await until(() => J('settings.json').toured, 'toured'));
  check('connect steps on the empty board', emptyFirst && /Connected: Codex/.test(await text('#main')) && !/Getting started/.test(await text('#main'))); await shot('empty');

  // guide, memory, clickable question
  check('guide topics', (await Promise.all(['use', 'ask', 'setup', 'tour', 'design'].map((t) => call('get_guide', { topic: t })))).every((x) => x.length > 300));
  await call('remember', { key: 'structure', value: 'Channels under topics' });
  check('preferences are in get_board', (await call('get_board')).includes('Channels under topics'));
  const opts = [{ label: 'By course', source: 'Arktrak', detail: 'Math, History' }, { label: '<b>Term</b>', source: 'Personal intelligence' }];
  let a1 = call('ask_user', { question: 'How should we split school?', options: opts });
  await until(() => has('#ask'), 'question'); check('a question shows its sources, HTML stays text', (await text('#ask')).includes('(Personal intelligence)') && (await text('#ask')).includes('<b>Term</b>')); await shot('question');
  await click('#ask .ao[data-i="0"]'); check('the clicked answer comes back', (await a1).includes('By course') && !await has('#ask'));
  a1 = call('ask_user', { question: 'Which ones?', options: opts, multi: true }); await until(() => has('#ask'), 'multi');
  await click('#ask .ao[data-i="0"]'); await ev("document.querySelector('#ask input').value='Mine'"); await click('#ask .go');
  const a2 = await a1; check('several answers and their own words', a2.includes('By course') && a2.includes('Mine (their own words)'), a2);
  a1 = call('ask_user', { question: 'Close?', options: opts }); await until(() => has('#ask'), 'close'); await click('#ask .no'); check('a question can be closed', (await a1).includes('closed'));

  // board writing and restructuring
  await call('add_page', { title: 'YouTube', category: 'Content', subtitle: 'Small line' });
  for (const t of ['Documentary', 'ShatterWell', 'Second']) await call('add_branch', { page: 'YouTube', title: t, tag: 'LABEL' });
  const it = (await call('add_item', { page: 'YouTube', branch: 'ShatterWell', text: 'Write a script' })).match(/\[(.+?)\]/)[1];
  const it2 = (await call('add_item', { page: 'YouTube', branch: 'ShatterWell', text: 'Finished job' })).match(/\[(.+?)\]/)[1];
  await call('complete_item', { id: it2 });
  for (const t of ['ShatterWell', 'Second']) await call('update_branch', { page: 'YouTube', branch: t, parent: 'Documentary' });
  check('branches move under another', disk().pages[0].br.length === 1 && disk().pages[0].br[0].kids.length === 2);
  check('a branch cannot move under itself', await bad('update_branch', { page: 'YouTube', branch: 'Documentary', parent: 'ShatterWell' }) && disk().pages[0].br[0].kids.length === 2);
  await call('move_item', { id: it, branch: 'Second' });
  check('no branch is deleted without a yes', await bad('delete_branch', { page: 'YouTube', branch: 'Second' }));
  await until(async () => (await text('#main')).includes('Write a script'), 'reached the screen');

  // automatic = view only, simple look, finished hidden
  const main = await text('#main');
  check('nothing to edit in automatic', !/Add item|Add branch/.test(main) && !await has('[contenteditable]') && !await has('[data-ck]'));
  check('simple: no labels or small lines, finished hidden', !/LABEL|Small line|Finished job/.test(main), main);
  await click('[data-simple="0"]'); check('detailed: labels and small lines', /LABEL/.test(await text('#main')) && /Small line/.test(await text('#main')));
  await click('#doneB'); check('finished items can be shown', /Finished job/.test(await text('#main'))); await shot('detailed');
  await click('[data-simple="1"]'); await click('#doneB');
  await click('[data-open]'); check('details are read-only in automatic', await has('#drawer.on') && !await has('#drawer input'));
  await click('#drawer [data-info^="b:"]'); check('from an item to its branch', /Progress/.test(await text('#drawer'))); await click('[data-dback]'); check('and back', /Status/.test(await text('#drawer'))); await click('[data-close]');

  // autopilot switch
  check('autopilot starts off', (await call('get_board')).includes('Autopilot: off') && await ev("document.querySelector('#pilot').getAttribute('aria-checked')") === 'false');
  await click('#pilot'); await until(() => disk().pilot === true, 'pilot'); check('the AI sees autopilot turned on', (await call('get_board')).includes('Autopilot: ON')); await shot('autopilot');
  check('the AI cannot turn it on without a yes', await bad('set_view', { autopilot: true }));

  // semi-automatic
  await click('#lvl'); await shot('level'); await click('[data-lv=sug]'); await until(() => disk().level === 'sug', 'sug saved'); check('the switch is only there in automatic', await ev("document.querySelector('#pilot').hidden"));
  check('semi-automatic can be edited', await has('#addBr') && await has('[data-ck]') && await has('[contenteditable]'));
  check('changing the structure needs a yes in semi-automatic', await bad('update_page', { page: 'YouTube', title: 'X' }));
  await call('add_item', { page: 'YouTube', branch: 'Second', text: 'Suggested item' }); await until(() => has('[data-acc]'), 'suggestion'); await click('[data-acc]');
  check('accepting a suggestion', await until(() => JSON.stringify(disk().pages).includes('Suggested item'), 'accepted'));
  await click('#lvl'); await click('[data-lv=off]'); await until(() => disk().level === 'off', 'off'); check('the AI cannot write in manual', await bad('add_page', { title: 'X' }));
  await click('#lvl'); await click('[data-lv=auto]'); await until(() => disk().level === 'auto', 'auto');

  // boards
  await click('#gear'); await click('[data-mt=boards]'); await until(() => has('[data-bnew]'), 'boards'); check('no sample board in the app', !/Sample/.test(await text('#mbody'))); await click('[data-mclose]');
  fs.writeFileSync(path.join(dir, 'sample.json'), JSON.stringify(SAMPLE)); await call('create_board', { name: 'Sample', from_file: path.join(dir, 'sample.json') });
  await until(async () => (await text('#side')).includes('Website'), 'sample board');
  check('the sample is its own board, the first one stays', J('settings.json').active === 'boards/sample.json' && disk().pages[0].title === 'YouTube'); await shot('tree');
  check('MCP follows the open board', (await call('get_board')).includes('Website'));
  const over = () => ev(`(()=>{const c=[...document.querySelectorAll('.cw')].map(e=>e.getBoundingClientRect());let n=0;c.forEach((a,i)=>c.slice(i+1).forEach(b=>{if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)n++}));return n})()`);
  await click('[data-page=site]'); await until(() => has('.sub .cw'), 'sub-branches'); check('sub-branches never overlap', await ev("document.querySelectorAll('.sub .cw').length") === 4 && await over() === 0, await over()); await shot('tree-branches');
  const from = (id) => ev(`(()=>{const c=document.querySelector('#cv').getBoundingClientRect(),s=c.width/document.querySelector('#cv').offsetWidth,r=document.querySelector('[data-item="${id}"]').getBoundingClientRect(),x=(r.right-c.left)/s,y=(r.top+r.height/2-c.top)/s;return [...document.querySelectorAll('#wires path.w')].some(p=>{const q=p.getPointAtLength(0);return Math.abs(q.x-x)<2&&Math.abs(q.y-y)<2})})()`);
  check('the top and the bottom item branch on their own', await from('t1') && await from('t3') && await from('k21') && !await from('t2'));
  check('the AI grows a branch from an item', (await call('add_branch', { page: 'Website', title: 'Announcement text', from_item: 'y1' }), await until(() => from('y1'), 'new branch')));
  await call('move_item', { id: 'y1', branch: 'Server' }); check('an item moves with its branch', J('boards/sample.json').pages[1].br[1].kids[0].kids[0].title === 'Announcement text');

  // redrawing must not move what the user is looking at
  const spot = (q) => ev(`(()=>{const r=document.querySelector(${JSON.stringify(q)}).getBoundingClientRect();return [r.left+r.width/2,r.top,document.querySelector('#zl').innerText]})()`), near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 2 && a[2] === b[2];
  for (let i = 0; i < 3; i++) await mouse('mouseWheel', 420, 420, { deltaX: 0, deltaY: -100 });
  const middle = () => { const m = document.querySelector('#vp').getBoundingClientRect(), X = m.left + m.width / 2, Y = m.top + m.height / 2; return [...document.querySelectorAll('#rootN,.bh,[data-item]')].map((e) => { const r = e.getBoundingClientRect(); return [e.id ? '#rootN' : e.dataset.item ? '[data-item="' + e.dataset.item + '"]' : '[data-col="' + e.closest('.col').dataset.col + '"]>.cw>.bh', Math.hypot(r.left + r.width / 2 - X, r.top - Y)]; }).sort((a, b) => a[1] - b[1])[0][0]; };
  const q0 = await ev('(' + middle + ')()'), p0 = await spot(q0);
  await click('[data-simple="0"]'); const p1 = await spot(q0); await click('#doneB'); const p2 = await spot(q0); await click('#doneB'); await click('[data-simple="1"]'); const p3 = await spot(q0);
  await click('#menu'); const p4 = await spot(q0); await click('#menu');
  check('changing the look does not move the screen', [p1, p2, p3, p4].every((x) => near(x, p0)), JSON.stringify([p0, p1, p2, p3, p4])); await click('[data-z="0"]');

  // mouse: wheel zooms, only the wheel button drags
  const tr = () => until(() => ev("document.querySelector('#cv').style.transform"), 'fit'), // empty for a moment, until the first frame after a redraw
    zl = () => text('#zl');
  await click('[data-z="0"]'); const t0 = await tr();
  await mouse('mousePressed', 700, 800, { button: 'left', buttons: 1, clickCount: 1 }); await mouse('mouseMoved', 760, 830, { button: 'left', buttons: 1 }); await mouse('mouseReleased', 760, 830, { button: 'left' });
  const t9 = await tr(), sel = await ev('getSelection().toString()'); check('the left button neither drags nor selects', t9 === t0 && sel === '', JSON.stringify([t0, t9, sel]));
  await mouse('mousePressed', 700, 400, { button: 'middle', buttons: 4, clickCount: 1 }); const aw = call('add_item', { page: 'Website', branch: 'Release', text: 'Came while dragging' }); await aw; await wait(300); await mouse('mouseMoved', 760, 430, { button: 'middle', buttons: 4 }); await mouse('mouseReleased', 760, 430, { button: 'middle' });
  check('the wheel button drags, also while the AI writes', await tr() !== t0); await until(async () => (await text('#main')).includes('Came while dragging'), 'waiting text');
  const wheel = async (d, k) => { for (let i = 0; i < k; i++) await mouse('mouseWheel', 700, 400, { deltaX: 0, deltaY: d }); };
  await wheel(100, 4); check('the wheel zooms out', parseInt(await zl()) < 90, await zl());
  const seen = []; for (let i = 0; i < 12; i++) { await wheel(-100, 1); seen.push(await zl()); } check('zooming in stops at exactly 100%', seen.includes('100%'), seen.join());
  await wheel(-100, 12); check('200% at most', await zl() === '200%', await zl()); await wheel(100, 50); check('1% at least', await zl() === '1%', await zl());
  const st = []; for (let i = 0; i < 22; i++) { await click('[data-z="1"]'); st.push(await zl()); } check('the buttons reach 100% and 200%', st.includes('100%') && st.at(-1) === '200%', st.join()); await click('[data-z="0"]');

  // sidebar
  await Promise.all([call('set_view', { app_logos: false }), click('#doneB')]); await until(() => { const b = J('boards/sample.json'); return b.done === true && b.icons === false; }, 'both'); check('a click and the AI at the same moment: both stay', true); await click('#doneB'); await until(() => J('boards/sample.json').done === false, 'undone'); await call('set_view', { app_logos: true });
  await click('#menu'); check('the sidebar closes', await ev("getComputedStyle(document.querySelector('#side')).display") === 'none'); await shot('no-sidebar'); check('its button stays in place', await ev("(()=>{const r=document.querySelector('#menu').getBoundingClientRect(),l=document.querySelector('.logo').getBoundingClientRect();return r.width>20&&r.top>l.bottom&&l.left<30})()")); await click('#menu');
  check('the sidebar opens', await ev("getComputedStyle(document.querySelector('#side')).display") !== 'none');

  // board icon and name, add file, delete
  await click('#gear'); await click('[data-mt=boards]'); await until(() => has('[data-bedit="board.json"]'), 'grid'); await shot('boards'); await click('[data-bedit="board.json"]');
  await ev("document.querySelector('#bn').value='Jobs'"); await click('[data-bi=school]'); await click('[data-bc="1"]'); await shot('board-icon'); await click('[data-bsave]');
  await until(() => disk().meta?.name === 'Jobs', 'meta'); check('board name and icon', disk().meta.icon === 'school' && disk().meta.color === 1);
  const ext = path.join(dir, 'outside.json'); fs.writeFileSync(ext, JSON.stringify({ rev: 3, level: 'off', pages: [{ id: '"><img src=x onerror=alert(1)>', title: 'Outside', br: [{ id: 'b1', title: 'D', items: [{ id: '"x', x: 'Item' }] }] }] }));
  await call('create_board', { name: 'From outside', from_file: ext }); await until(async () => (await text('#side')).includes('Outside'), 'outside board');
  const imp = J('boards/from-outside.json'); check('an added board is a clean copy', fs.existsSync(ext) && /^[\w-]+$/.test(imp.pages[0].id) && /^[\w-]+$/.test(imp.pages[0].br[0].items[0].id) && imp.level === 'auto');
  check('a file that is no board is refused', (fs.writeFileSync(ext, '{"a":1}'), await bad('create_board', { name: 'Y', from_file: ext })));
  await call('open_board', { board: 'Jobs' }); await until(async () => (await text('#side')).includes('YouTube'), 'back'); check('opening a board by name', true); await click('[data-mclose]');

  // designs
  await click('#gear'); await wait(1200); await shot('design1');
  // The sealed preview frame is its own target.
  const pvText = async () => {
    const t = (await targets()).filter((x) => x.type === 'iframe').at(-1); if (!t) return '';
    const w = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r, k) => { w.onopen = r; w.onerror = k; });
    const r = await new Promise((r) => { w.onmessage = (m) => r(JSON.parse(m.data)); w.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { returnByValue: true, expression: "JSON.stringify({t:document.body.innerText,bg:getComputedStyle(document.body).backgroundColor,ic:[...document.querySelectorAll('.bh .aic')].filter(e=>e.getClientRects().length).length,d:document.body.dataset.design})" } })); }); w.close();
    return r.result?.result?.value || '';
  };
  const pv = await until(async () => { const x = JSON.parse(await pvText() || '{}'); return x.t && /shatterwell/i.test(x.t) && x; }, 'preview'); check('the preview uses sample content', pv.bg === 'rgb(0, 0, 0)' && pv.ic === 3 && !/Finished job|Website/i.test(pv.t), JSON.stringify(pv));
  const cnt0 = (await text('#pvn')).match(/1 \/ (\d+)/)[1]; await click('[data-icons]'); await wait(400); await shot('design-no-logos'); check('a setting shows in the preview at once', await until(async () => JSON.parse(await pvText() || '{"ic":1}').ic === 0, 'no logos')); await click('[data-icons]');
  await call('save_design', { id: 'blue', base: 'graphite', theme: { name: 'Blue', vars: { acc: '#4da3ff' }, motion: { enter: 'rise', wires: 'draw', hover: 'lift', ambient: 'aurora' } } });
  await until(async () => (await text('#pvn')).includes('Blue'), 'new design listed'); check('a saved design joins the list', (await text('#pvn')).includes(`${+cnt0 + 1} / ${+cnt0 + 1}`), await text('#pvn')); await wait(900); await shot('design-blue');
  const mv = J('themes/blue/theme.json'); check('only what was asked differs from the base', mv.vars.acc === '#4da3ff' && mv.conn === 'curve' && !!mv.vars.bg);
  await call('save_design', { id: 'blue', theme: { motion: { enter: null } }, css: '.r{color:red}' }); await call('save_design', { id: 'blue', edits: [{ file: 'css', find: 'red', replace: 'lime' }] });
  const gd = await call('get_design', { id: 'blue' }); check('a small edit reaches the source', gd.includes('color:lime') && !gd.includes('"rise"') && gd.includes('"aurora"')); check('the app styles can be read', (await call('get_design', { id: 'graphite', part: 'app_css' })).includes('.bh h3'));
  check('an edit that matches nothing is refused', await bad('save_design', { id: 'blue', edits: [{ file: 'css', find: 'nope', replace: 'x' }] }));
  await click('[data-pv="1"]'); await wait(300);
  const before = disk().theme; for (let i = 0; i < 4; i++) await click('[data-pv="1"]'); await wait(500); await shot('design5');
  check('looking does not change the design', disk().theme === before && (await text('#pvn')).includes('Swiss'));
  await click('#pvok'); check('confirming does', await until(() => disk().theme === 'swiss', 'design')); await click('[data-mclose]');
  await call('save_design', { id: 'trial', theme: { name: 'Trial', description: 'Test', vars: { bg: '#101820', acc: '#ff8800' }, conn: 'curve' }, css: '.bh h3{font-style:italic}', js: "document.body.dataset.code='1';Arktrak.addView('count','Numbers',(el,b)=>{el.textContent='Pages: '+b.pages.length});" });
  check('a design with code warns', (await call('set_view', { design: 'trial' })).includes('approves'));
  await until(() => ev("document.body.dataset.design==='trial'&&getComputedStyle(document.querySelector('.bh h3')).fontStyle==='italic'"), 'css'); check('its styles apply', await ev("getComputedStyle(document.body).backgroundColor") === 'rgb(16, 24, 32)');
  check('its code waits for a yes', await ev("document.body.dataset.code===undefined"));
  await click('#gear'); await wait(1000); await shot('design-own'); check('trust button', (await text('#pvok')) === 'Trust and use'); await click('#pvok');
  await until(() => ev("document.body.dataset.code==='1'"), 'js'); await click('[data-mclose]'); await click('[data-view=count]'); check('a design can add a view', (await text('#main')).includes('Pages: 1'));
  await call('set_view', { design: 'framework' }); await until(() => ev("document.body.dataset.design==='framework'&&document.body.dataset.code===undefined"), 'clean return'); check('its code is gone afterwards', !await has('[data-view=count]'));
  await call('set_view', { design: 'trial' }); await until(() => ev("document.body.dataset.code==='1'"), 'again');
  await ev("console.log('TEST-RESCUE')"); await until(() => ev("document.body.dataset.design==='framework'"), 'rescue'); check('Ctrl+Shift+0 returns to the standard design', disk().theme === 'framework');

  // a damaged board file is reported, never replaced by an empty one
  const good = fs.readFileSync(path.join(home, 'board.json'), 'utf8'); fs.writeFileSync(path.join(home, 'board.json'), good.slice(0, 50));
  check('a damaged board is never overwritten', await bad('add_page', { title: 'X' }) && fs.readFileSync(path.join(home, 'board.json'), 'utf8') === good.slice(0, 50)); fs.writeFileSync(path.join(home, 'board.json'), good);

  // other views, narrow window, finish
  await call('open_board', { board: 'Sample' }); await until(async () => (await text('#side')).includes('Website'), 'sample'); for (const v of ['dash', 'table', 'cal']) { await call('set_view', { view: v }); await until(() => ev(`document.body.dataset.view==='${v}'`), v); await shot(v); }
  check('the AI opens views', true);
  await call('set_view', { view: 'dash' }); await until(() => has('.fig'), 'dashboard'); for (const [q0, w] of [['[data-info="f:open"]', 'Unfinished'], ['[data-info^="l:"]', 'Time'], ['[data-info^="p:"]', 'Branches']]) { await click(q0); check('the dashboard explains what is clicked: ' + q0, (await text('#drawer')).toLowerCase().includes(w.toLowerCase()), await text('#drawer')); await click('[data-close]'); } await call('set_view', { view: 'tree' });
  // sidebar headings
  await call('update_group', { group: 'work', title: 'Claude', position: 1 }); await until(async () => /^\s*Claude/.test((await ev("document.querySelector('#side .sh').textContent"))), 'heading'); check('a sidebar heading can be any name, in any order', J('boards/sample.json').pages[0].cat === 'Claude' && J('boards/sample.json').pages[0].title === 'Website');

  // nothing stays open from the last view
  await click('[data-view=cal]'); await click('.cal .ev'); check('the calendar opens details', await has('#drawer.on')); await click('[data-view=table]'); check('details close when the view changes', !await has('#drawer.on'));
  await click('[data-view=cal]'); await click('.cal .ev'); await call('set_view', { view: 'dash' }); await until(() => has('.brw'), 'dashboard'); check('also when the AI changes the view', !await has('#drawer.on'));

  // dashboard: branches open in place
  await click('[data-page=site]');   await ev("window.pane0=document.querySelector('.pane')"); await click('.brw .tri'); check('a branch shows its tasks beneath it', await has('.brw.on .brx:not([hidden])') && await ev("window.pane0===document.querySelector('.pane')") && !await has('#drawer.on') && /Draw the home page/.test(await text('.brx'))); await shot('dash-open'); await click('.brw .tri'); check('and closes again', !await has('.brx:not([hidden])')); await click('.brw .br'); check('its name opens the details', await has('#drawer.on') && !await has('.brx:not([hidden])') && /Progress/.test(await text('#drawer'))); await click('[data-close]');
  await call('set_view', { view: 'tree' }); await until(() => has('#cv'), 'tree');

  // logos in the simple look
  check('logos are there in the simple look', await ev("document.body.classList.contains('simple')||!!document.querySelector('.simple')") && await ev("[...document.querySelectorAll('.bh .aic,.r .aic')].filter(e=>e.getClientRects().length).length") >= 2);

  check('a logo without a picture keeps its size', await ev("[...document.querySelectorAll('.bh h3 .aic')].every(e=>e.offsetWidth<30)"));
  // settings start at the first tab; tabs can be hidden, ordered and dragged
  await click('#gear'); await click('[data-mt=help]'); await click('[data-mclose]'); await click('#gear'); check('settings open at the first tab', await ev("document.querySelector('#mnav .on').dataset.mt") === 'look');
  const tabs = () => ev("[...document.querySelectorAll('#tabs .tab')].map(e=>e.dataset.view).join()");
  await click('[data-mt=tabs]'); await shot('tabs'); await click('[data-ton=table]'); check('a tab can be hidden', await tabs() === 'tree,dash,cal'); for (const k of ['dash', 'cal', 'tree']) await click('[data-ton=' + k + ']'); check('one tab always stays', (await tabs()).split(',').length === 1, await tabs());
  await click('[data-mclose]'); await until(() => J('boards/sample.json').tabsOff?.length === 3, 'tabs saved'); await call('set_view', { tabs: ['cal', 'tree', 'dash', 'table'], view: 'tree' }); await until(async () => await tabs() === 'cal,tree,dash,table', 'order'); check('the AI orders tabs', true);
  await ev("(()=>{const t=k=>document.querySelector('.tab[data-view='+k+']'),d=new DataTransfer(),f=(e,n,x)=>e.dispatchEvent(new DragEvent(n,{bubbles:true,cancelable:true,dataTransfer:d,clientX:x}));const r=t('table').getBoundingClientRect();f(t('cal'),'dragstart',0);f(t('table'),'dragover',r.right-2);f(t('table'),'drop',r.right-2);const c=t('cal');c&&f(c,'dragend',0)})()");
  check('a tab can be dragged', await tabs() === 'tree,dash,table,cal', await tabs());

  // every language: all views draw, nothing spills out of the header
  for (const [l, word] of [['tr', 'Ağaç'], ['ar', 'الشجرة'], ['es', 'Árbol'], ['pt', 'Árvore'], ['fr', 'Arbre'], ['de', 'Baum'], ['it', 'Albero'], ['pl', 'Drzewo'], ['ru', 'Дерево'], ['hi', 'ट्री'], ['id', 'Pohon'], ['vi', 'Cây'], ['zh', '树状图'], ['ja', 'ツリー'], ['ko', '트리']]) {
    await click('#gear'); await click('[data-mt=lang]'); if (l === 'tr') await shot('languages'); await click(`[data-lang=${l}]`); await until(async () => (await text('#tabs')).includes(word), l); await click('[data-mclose]');
    const bad = []; for (const v of ['dash', 'table', 'cal', 'tree']) { await click(`[data-view=${v}]`); if (await ev("document.documentElement.scrollWidth>innerWidth||document.querySelector('#top').getBoundingClientRect().height>64||[...document.querySelectorAll('#top .btn,#top .tab,#top .seg button')].some(e=>e.scrollWidth>e.clientWidth+1)")) bad.push(v); if (['tr', 'ar', 'de', 'ja'].includes(l)) await shot('lang-' + l + '-' + v); }
    check('language ' + l, !bad.length && await ev('document.documentElement.lang') === l && await ev('document.documentElement.dir') === (l === 'ar' ? 'rtl' : 'ltr'), bad.join() + ' ' + await ev("document.querySelector('#top').getBoundingClientRect().height"));
    if (l === 'ar') { check('right to left: lines still meet their items', await from('t1') && await from('t3')); check('right to left: the sidebar is on the right', await ev("document.querySelector('#side').getBoundingClientRect().left>innerWidth/2")); await click('[data-open]'); await wait(350); await shot('lang-ar-details'); await click('[data-close]'); }
  }
  check('the language is remembered', J('settings.json').lang === 'ko'); await call('set_view', { language: 'en' }); await until(async () => (await text('#tabs')).includes('Tree'), 'english'); check('the AI can set the language', true);

  await click('#gear'); await click('[data-mt=help]'); await shot('help'); check('help shows who connected', (await text('#mbody')).includes('Codex'));
  await click('[data-tour]'); check('the introduction opens again', await until(() => has('#tour'), 'tour')); await click('#tour [data-t=end]');
  await call('finish_setup'); check('setup happens once', !(await call('get_board')).includes('SETUP'));
});
finish();
