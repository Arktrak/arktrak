// Shared by the tests: runs the real app hidden (nothing appears on screen) against a temporary folder.
// ARKTRAK_APP=path/to/resources/app.asar tests a built package, with its own Arktrak.exe and unpacked server for the AI side.
// A folder as the first argument collects screenshots.
import { spawn, execFile } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { createRequire } from 'node:module';
const here = import.meta.dirname, shots = process.argv[2], exe = createRequire(import.meta.url)('electron');
export const root = path.join(here, '..');
const pack = process.env.ARKTRAK_APP, own = pack && path.join(pack, '..', '..', 'Arktrak.exe');
export const SERVER = pack ? path.join(pack + '.unpacked', 'mcp', 'server.js') : path.join(root, 'mcp', 'server.js');
export const NODE = own && fs.existsSync(own) ? own : exe;
export const D = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
// Puts files into a data folder: { 'board.json': {...}, 'memory.json': 'raw text' }
export const put = (dir, files) => { for (const [f, x] of Object.entries(files)) { const p = path.join(dir, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, typeof x === 'string' ? x : JSON.stringify(x)); } };
export const todo = (id, x, o = {}) => ({ id, t: 'todo', x, d: '', done: false, by: 'Claude', at: Date.now(), ...o });
export const boardOf = (o) => ({ rev: 1, theme: 'framework', level: 'auto', simple: true, done: false, side: true, icons: true, view: 'tree', page: null, log: [], sugg: [], rem: {}, cal: null, pages: [], ...o });
export const READY = { toured: true, setup: true };
// Approves the code of a design that is already in the data folder, as "Trust and use" does.
export const trust = (home, id) => { const was = process.env.ARKTRAK_HOME; process.env.ARKTRAK_HOME = home; try { createRequire(import.meta.url)('../mcp/board.js').trust(id); } finally { if (was === undefined) delete process.env.ARKTRAK_HOME; else process.env.ARKTRAK_HOME = was; } };
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const until = async (f, what, ms = 15000) => { const s = Date.now(); let e; while (Date.now() - s < ms) { try { const r = await f(); if (r) return r; } catch (x) { e = x; } await wait(40); } throw Error('timeout: ' + what + ' ' + (e || '')); };
const item = todo;
// A board with pages, sub-branches and branches that grow out of single items.
export const SAMPLE = { pages: [
  { id: 'school', title: 'School', cat: 'Education', sub: 'By course', br: [{ id: 'mat', title: 'Math', items: [item('m1', 'Problem set', { d: D(1) }), item('m2', 'Old homework', { done: true })] }, { id: 'his', title: 'History', items: [item('f1', 'Exam', { t: 'note', d: D(5) })] }] },
  { id: 'site', title: 'Website', cat: 'Work', sub: '', br: [
    { id: 'des', title: 'Design', app: 'Figma', items: [item('t1', 'Draw the home page', { d: D(0), app: 'Figma' }), item('t2', 'Pick colours'), item('t3', 'Logo')], kids: [
      { id: 'k1', title: 'Drawing steps', from: 't1', items: [item('k11', 'Draft')] }, { id: 'k2', title: 'Colour trials', from: 't3', items: [item('k21', 'Blue'), item('k22', 'Grey')], kids: [{ id: 'k3', title: 'Tones', from: 'k21', items: [item('k31', 'Light')] }] }] },
    { id: 'inf', title: 'Infrastructure', items: [item('a1', 'Buy a domain')], kids: [{ id: 'k4', title: 'Server', items: [item('k41', 'Install')] }] },
    { id: 'rel', title: 'Release', items: [item('y1', 'Write the announcement')] }] }] };
let fail = 0;
export const check = (n, c, x = '') => { if (!c) fail++; console.log((c ? 'OK   ' : 'FAIL ') + n, c ? '' : x); };

// An AI connected over MCP, also without a window.
export async function connect(env, name, kids, onErr = () => {}) {
  const m = spawn(NODE, [SERVER], { env: { ...env, ELECTRON_RUN_AS_NODE: '1' } }); kids.push(m); m.stderr.on('data', onErr);
  let b = '', id = 0; const q = new Map(), other = []; m.stdout.setEncoding('utf8');
  m.stdout.on('data', (d) => { b += d; let i; while ((i = b.indexOf('\n')) >= 0) { const x = JSON.parse(b.slice(0, i)); b = b.slice(i + 1); if (q.has(x.id)) { q.get(x.id)(x); q.delete(x.id); } else other.push(x); } });
  const rpc = (method, params) => new Promise((r) => { const k = ++id; q.set(k, r); m.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: k, method, params }) + '\n'); });
  const raw = async (tool, a = {}) => (await rpc('tools/call', { name: tool, arguments: { agent: name, ...a } })).result;
  await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name, version: '1' } });
  return { m, rpc, raw, other, call: async (tool, a) => { const r = await raw(tool, a); if (r.isError) throw Error(tool + ': ' + r.content[0].text); return r.content[0].text; },
    bad: async (tool, a) => !!(await raw(tool, a)).isError, why: async (tool, a) => { const r = await raw(tool, a); return r.isError ? r.content[0].text : ''; } };
}
export const stop = async (kids) => { for (const k of kids) { const done = new Promise((r) => { if (k.exitCode !== null || k.signalCode) r(); else k.once('exit', r); }); k.kill(); await done; } };
export const drop = (dir) => { try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); } catch (e) {} };

// At most four windows at once on this computer; all.mjs shares them out between the suites. The others wait their turn.
let free = +process.env.ARKTRAK_WINDOWS || 4; const queue = [];
const turn = async () => { if (free > 0) free--; else await new Promise((r) => queue.push(r)); };
const leave = () => { const n = queue.shift(); if (n) n(); else free++; };
// keep: use this folder and leave it there, to start the app again on the same data. errors: expected ones, as a pattern.
export async function withApp(prepare, body, { keep, errors, args = [] } = {}) {
  await turn();
  const dir = keep || fs.mkdtempSync(path.join(os.tmpdir(), 'arktrak-ui-')), home = path.join(dir, 'Arktrak'), desktop = path.join(dir, 'Desktop'), kids = [], logs = [];
  fs.mkdirSync(desktop, { recursive: true }); fs.mkdirSync(home, { recursive: true });
  const env = { ...process.env, ARKTRAK_HOME: home, ARKTRAK_DESKTOP: desktop, ARKTRAK_ASK_MS: '8000' }; delete env.ELECTRON_RUN_AS_NODE; delete env.ARKTRAK_BOARD;
  const node = { env: { ...env, ELECTRON_RUN_AS_NODE: '1' } };
  try {
    if (prepare) prepare(home);
    const g = spawn(exe, ['-r', path.join(here, 'hidden.cjs'), process.env.ARKTRAK_APP || root, '--remote-debugging-port=0', '--user-data-dir=' + path.join(dir, 'ud'), ...args], { env }); kids.push(g);
    let err = ''; g.stderr.setEncoding('utf8'); g.stderr.on('data', (d) => { err += d; });
    const port = await until(() => (err.match(/ws:\/\/127\.0\.0\.1:(\d+)/) || [])[1], 'devtools');
    const targets = async () => (await fetch(`http://127.0.0.1:${port}/json`)).json();
    const pg = await until(async () => (await targets()).find((x) => x.type === 'page' && x.url.startsWith('file:')), 'page');
    const ws = new WebSocket(pg.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
    let n = 0; const p = new Map();
    ws.onmessage = (m) => { m = JSON.parse(m.data); if (m.id) { p.get(m.id)(m); p.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') logs.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') logs.push(m.params.args.map((a) => a.value || a.description).join(' ')); else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') logs.push(m.params.entry.text + ' ' + (m.params.entry.url || '')); };
    const cdp = (method, params = {}) => new Promise((r) => { p.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); });
    const ev = async (e) => { const r = (await cdp('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true, userGesture: true })).result; if (r.exceptionDetails) throw Error(e.slice(0, 80) + ' → ' + r.exceptionDetails.exception?.description); return r.result.value; };
    const J = (f) => JSON.parse(fs.readFileSync(path.join(home, f), 'utf8'));
    const t = {
      dir, home, desktop, logs, cdp, ev, J, targets, disk: () => J('board.json'),
      shot: async (f) => { if (!shots) return; await wait(350); const r = await cdp('Page.captureScreenshot'); fs.writeFileSync(path.join(shots, f + '.png'), Buffer.from(r.result.data, 'base64')); },
      click: (s) => ev(`(()=>{const e=document.querySelector(${JSON.stringify(s)});if(!e)throw Error('missing: '+${JSON.stringify(s)});e.click()})()`),
      has: (s) => ev(`!!document.querySelector(${JSON.stringify(s)})`), text: (s = 'body') => ev(`document.querySelector(${JSON.stringify(s)}).innerText`),
      mouse: (type, x, y, o = {}) => cdp('Input.dispatchMouseEvent', { type, x, y, ...o }),
      sh: (...a) => new Promise((r) => execFile(NODE, [SERVER, ...a], node, (e, o, s) => r({ o: o || '', s: s || '', code: e ? e.code : 0 }))),
      ai: (name) => connect(env, name, kids, (d) => logs.push('mcp: ' + d)),
      // what would have reached the user's screen: told('OPEN') lists the links, 'TRASH', 'FOLDER', 'SHOW', 'MAIN-ERROR'
      told: (k) => [...err.matchAll(new RegExp('TEST ' + k + ' (.*)', 'g'))].map((m) => JSON.parse(m[1])),
      pick: (f) => fs.writeFileSync(path.join(dir, 'pick.txt'), f), env, win: g,
      again: () => { const x = spawn(exe, ['-r', path.join(here, 'hidden.cjs'), pack || root, '--user-data-dir=' + path.join(dir, 'ud')], { env }); kids.push(x); return new Promise((r) => x.once('exit', r)); }
    };
    await cdp('Runtime.enable'); await cdp('Log.enable');
    await body(t);
    const left = logs.filter((l) => !errors || !errors.test(l)); check('no console errors', left.length === 0, '\n' + left.join('\n'));
    check('no errors in the main process', !/MAIN-ERROR/.test(err), err.slice(-600));
    if (g.exitCode === null) await until(() => /HIDDEN/.test(err), 'visibility report'); if (/HIDDEN/.test(err)) check('the window stayed hidden', /visible=false focused=false/.test(err), err.slice(-300));
  } catch (e) { fail++; console.log('FAIL', e.stack, '\n' + logs.join('\n')); } finally {
    await stop(kids); leave();
    if (!keep) drop(dir);
  }
}
export const finish = () => { console.log(fail ? `\n${fail} failed` : '\nAll passed'); process.exit(fail ? 1 : 0); };
