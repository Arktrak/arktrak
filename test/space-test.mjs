// The Space design (designs/space): alive behind every view, interactive in its own tab.
import fs from 'node:fs'; import path from 'node:path'; import { withApp, check, finish, until, wait, root, SAMPLE, READY, trust } from './app.mjs';
await withApp((home) => {
  fs.cpSync(path.join(root, 'designs', 'space'), path.join(home, 'themes', 'space'), { recursive: true });
  fs.writeFileSync(path.join(home, 'board.json'), JSON.stringify({ rev: 1, theme: 'space', level: 'auto', simple: true, page: 'site', view: 'tree', log: [], sugg: [], rem: {}, ...SAMPLE }));
  fs.writeFileSync(path.join(home, 'settings.json'), JSON.stringify(READY)); trust(home, 'space');
}, async ({ ev, click, has, text, shot, cdp, disk }) => {
  const key = (type, code, k) => cdp('Input.dispatchKeyEvent', { type, code, key: k });
  const fps = () => ev("new Promise(r=>{let n=0,t=performance.now();const f=()=>{n++;performance.now()-t>1500?r(Math.round(n/(performance.now()-t)*1000)):requestAnimationFrame(f)};f()})");
  await until(() => has('#amb .uz.back canvas'), 'scene behind the tree');
  check('the open view is kept', await ev("document.body.dataset.view==='tree'")); await wait(700);
  for (const v of ['tree', 'dash', 'table', 'cal']) { await click(`[data-view=${v}]`); await wait(500); check('scene behind ' + v, await has('#amb .uz.back canvas') && !await ev("[...document.querySelectorAll('.uz .lb,.uz .hud')].some(e=>e.getClientRects().length)")); await shot('space-' + v); }
  await click('[data-view=dash]'); await click('.tri'); await wait(300); await shot('space-dash-open'); await click('[data-view=tree]'); await wait(400); console.log('fps, tree', await fps());
  await click('[data-view=space]'); await wait(2000); check('its own tab', await has('#main .uz canvas') && !await has('.uz.back') && /Website/.test(await text('#main'))); await shot('space-tab'); console.log('fps, space', await fps());
  await ev("[...document.querySelectorAll('#side [data-focus]')].find(b=>b.textContent==='Design').click()"); await wait(2500); await shot('space-planet'); check('a planet explains itself', (await text('#drawer')).includes('Design'));
  await click('#drawer [data-close]'); await key('keyDown', 'KeyW', 'w'); await wait(700); await key('keyDown', 'KeyD', 'd'); await wait(400); await shot('space-ship');
  check('the ship flies', await has('.uz.fly') && parseInt(await text('.spd')) > 20, await text('.spd')); await key('keyUp', 'KeyD', 'd'); await key('keyUp', 'KeyW', 'w');
  await until(() => disk().view === 'space', 'saved'); await cdp('Page.reload'); await wait(500); await until(() => has('#main .uz canvas'), 'space tab after restart'); check('the Space tab is still open after a restart', true);
  await click('[data-view=table]'); await wait(300); check('back behind the table', await has('#amb .uz.back')); await click('[data-page=school]'); await wait(900); await shot('space-school');
});
finish();
