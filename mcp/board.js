// Shared file helpers, used by the desktop app and the MCP server.
// Everything lives in one folder (~/Arktrak):
//   board.json, boards/*.json   boards
//   settings.json               active board, language, finished setup, trusted designs (with a fingerprint of their code)
//   memory.json                 what the AI learned about how this user likes the board
//   themes/<id>/                the user's own designs (theme.json, theme.css, theme.js)
//   agents.json, ask.json, answer.json, CONNECT.md, icons/
//   .lock                       held for a moment by whoever is writing
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const { K, fold } = require('./i18n');

const MAIN = 'board.json';
// Display preferences follow the user when they switch boards.
const UI = ['theme', 'level', 'simple', 'done', 'side', 'icons', 'pilot', 'tabs', 'tabsOff'];

function root() {
  if (process.env.ARKTRAK_HOME) return process.env.ARKTRAK_HOME;
  if (process.env.ARKTRAK_BOARD) return path.dirname(process.env.ARKTRAK_BOARD);
  return path.join(os.homedir(), 'Arktrak');
}
const inRoot = (...p) => path.join(root(), ...p);

const BUSY = ['EPERM', 'EACCES', 'EBUSY'];
const pause = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
// On Windows a file another process is touching can refuse a read or rename for a moment: try again.
function retry(fn) {
  for (let i = 0; ; i++) {
    try { return fn(); } catch (e) {
      if (i >= 40 || !BUSY.includes(e.code)) throw e;
      pause(5 + i);
    }
  }
}
// The window and every AI write to the same files. Reading, changing and writing happen under this lock, so nobody
// writes over what another one has just added. On Windows the open file itself is the lock: it goes away with its
// process, even after a crash. Elsewhere the file is created and removed, and one left behind counts for 10 seconds.
const WIN = process.platform === 'win32', EXLOCK = 0x10000000;
let held = false;
function lock(fn) {
  if (held) return fn();
  const f = inRoot('.lock'), end = Date.now() + 15000;
  fs.mkdirSync(root(), { recursive: true });
  let fd;
  for (;;) {
    try { fd = fs.openSync(f, WIN ? fs.constants.O_RDWR | fs.constants.O_CREAT | EXLOCK : 'wx'); break; } catch (e) {
      if (![...BUSY, 'EEXIST'].includes(e.code)) throw e;
      if (Date.now() > end) throw new Error('The board is busy. Try again in a moment.');
      if (!WIN) try { if (Date.now() - fs.statSync(f).mtimeMs > 10000) fs.unlinkSync(f); } catch (x) {}
      pause(2 + Math.random() * 8);
    }
  }
  held = true;
  try { return fn(); } finally {
    held = false; fs.closeSync(fd);
    if (!WIN) try { fs.unlinkSync(f); } catch (e) {}
  }
}
function readJson(f) {
  try { return JSON.parse(retry(() => fs.readFileSync(f, 'utf8')).replace(/^\uFEFF/, '')); } catch (e) { return null; }
}
// Write atomically so a reader never sees half a file.
function writeJson(f, data) {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const tmp = f + '.' + process.pid + '.tmp';
  try { fs.writeFileSync(tmp, JSON.stringify(data, null, 1)); retry(() => fs.renameSync(tmp, f)); } catch (e) {
    try { fs.unlinkSync(tmp); } catch (x) {}
    throw e;
  }
}
// The open board to write to. Never mistake an unreadable board for an empty one, that would erase it.
function load() {
  const b = read();
  if (b) return b;
  if (fs.existsSync(file())) throw new Error('The board file could not be read, so it was not overwritten: ' + file());
  return empty();
}
const plain = (d) => !!d && typeof d === 'object' && !Array.isArray(d);
const get = (name) => { const d = readJson(inRoot(name)); return plain(d) ? d : {}; };
// There is something in the file, but nothing that can be read.
const damaged = (name) => { try { return fs.statSync(inRoot(name)).size > 0 && !plain(readJson(inRoot(name))); } catch (e) { return false; } };
// Change a small file. One that cannot be read is put aside first, never written over.
function update(name, fn) {
  return lock(() => {
    if (damaged(name)) retry(() => fs.renameSync(inRoot(name), inRoot(name.replace('.json', '.damaged-' + Date.now() + '.json'))));
    const d = get(name), out = fn(d) || d;
    writeJson(inRoot(name), out);
    return out;
  });
}
const patch = (name, p) => update(name, (d) => { Object.assign(d, p); });

const okRel = (r) => r === MAIN || /^boards\/[a-z0-9-]+\.json$/.test(r || '');
function abs(rel) {
  if (!okRel(rel)) throw new Error('Invalid board: ' + rel);
  if (rel === MAIN && process.env.ARKTRAK_BOARD) return process.env.ARKTRAK_BOARD;
  return inRoot(...rel.split('/'));
}
function active() {
  const a = get('settings.json').active;
  if (okRel(a) && fs.existsSync(abs(a))) return a;
  if (process.env.ARKTRAK_BOARD || fs.existsSync(abs(MAIN))) return MAIN;
  return extra().find((r) => isBoard(readJson(abs(r)))) || MAIN; // the settings are gone, the boards are not
}
const extra = () => { try { return fs.readdirSync(inRoot('boards')).sort().map((f) => 'boards/' + f).filter(okRel); } catch (e) { return []; } };
const file = () => abs(active());
const read = () => fix(readJson(file()));
const write = (data) => writeJson(file(), data);

function empty() {
  return {
    rev: 0, meta: {}, pages: [], page: null, view: 'tree', theme: 'framework', level: 'auto', pilot: false,
    simple: true, done: false, side: true, icons: true, log: [], sugg: [], rem: {}, cal: null
  };
}

const isBoard = (b) => plain(b) && Array.isArray(b.pages);
const isDate = (s) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return false; const d = new Date(s + 'T00:00:00Z'); return !isNaN(d) && d.toISOString().slice(0, 10) === s; };
// Boards are plain files that people may edit: fill in what is missing, so nothing after this has to check.
// The same file always gives the same result, whoever reads it. Null when it is no board at all.
function fix(b) {
  if (!isBoard(b)) return null;
  const list = (l) => (Array.isArray(l) ? l.filter(plain) : []), str = (v) => (v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v)), seen = new Set();
  const id = (o, at) => { const base = str(o.id) || at; let k = base; for (let i = 2; seen.has(k); i++) k = base + '_' + i; seen.add(k); o.id = k; };
  const branch = (x, at) => {
    id(x, at); x.title = str(x.title); x.tag = str(x.tag); x.items = list(x.items);
    x.items.forEach((i, n) => { id(i, at + 'i' + n); i.t = i.t === 'note' ? 'note' : 'todo'; i.x = str(i.x); i.d = /^\d{4}-\d{2}-\d{2}$/.test(i.d || '') ? i.d : ''; i.done = !!i.done; i.by = str(i.by) || 'You'; i.at = Math.abs(+i.at) < 8e15 ? +i.at : 0; });
    if (x.kids !== undefined) { x.kids = list(x.kids); x.kids.forEach((k, n) => branch(k, at + 'b' + n)); if (!x.kids.length) delete x.kids; }
  };
  for (const [k, v] of Object.entries(empty())) if (b[k] === undefined || (Array.isArray(v) && !Array.isArray(b[k])) || (plain(v) && !plain(b[k]))) b[k] = v;
  if (!['auto', 'sug', 'off'].includes(b.level)) b.level = 'auto';
  for (const k of ['tabs', 'tabsOff']) if (b[k] !== undefined && !Array.isArray(b[k])) delete b[k];
  b.rev = +b.rev || 0; b.log = list(b.log).filter((l) => Math.abs(l.at) < 8e15); b.sugg = list(b.sugg); b.pages = list(b.pages);
  if (b.cal && !isDate(b.cal)) b.cal = null;
  b.pages.forEach((p, n) => { id(p, 'p' + n); p.title = str(p.title); p.cat = str(p.cat) || 'General'; p.sub = str(p.sub); p.br = list(p.br); p.br.forEach((x, m) => branch(x, 'p' + n + 'b' + m)); });
  return b;
}
// What points to something that is gone goes too: suggestions, links, reminders. Suggestions follow what has moved.
function tidy(b) {
  const br = new Map(), it = new Map(), asked = new Set();
  const walk = (l, pg) => l.forEach((x) => { br.set(x.id, { pg, x }); x.items.forEach((i) => it.set(i.id, { pg, b: x.id, i })); walk(x.kids || [], pg); });
  b.pages.forEach((p) => walk(p.br, p.id));
  b.sugg = (b.sugg || []).filter((s) => {
    const t = s.k === 'done' ? it.get(s.ref) : br.get(s.b);
    if (!t) return false;
    s.pg = t.pg;
    if (s.k !== 'done') return true;
    if (t.i.done || t.i.t === 'note' || asked.has(s.ref)) return false; // nothing left to finish
    asked.add(s.ref); s.b = t.b; s.x = t.i.x;
    return true;
  });
  it.forEach(({ i }) => { if (i.link && !it.has(i.link)) delete i.link; });
  br.forEach(({ x }) => { if (x.from && !it.has(x.from)) delete x.from; });
  for (const k of Object.keys(b.rem || {})) if (!it.has(k) || !it.get(k).i.d) delete b.rem[k];
}
function nameOf(rel, b) {
  return (b && b.meta && b.meta.name) || (rel === MAIN ? K('My board') : path.basename(rel, '.json'));
}
function list() {
  const rels = [...(fs.existsSync(abs(MAIN)) ? [MAIN] : []), ...extra()], act = active(), out = [];
  for (const rel of rels) {
    const b = fix(readJson(abs(rel)));
    if (!b) { out.push({ file: rel, name: nameOf(rel), meta: {}, pages: 0, open: 0, active: rel === act, bad: true }); continue; } // damaged: shown, so nobody thinks it is gone
    let open = 0;
    const count = (brs) => (brs || []).forEach((x) => { (x.items || []).forEach((i) => { if (i.t === 'todo' && !i.done) open++; }); count(x.kids); });
    b.pages.forEach((p) => count(p.br));
    out.push({ file: rel, name: nameOf(rel, b), meta: b.meta || {}, pages: b.pages.length, open, active: rel === act });
  }
  return out;
}
function slug(s) {
  return fold(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
}
function freeRel(name) {
  let base = slug(name) || 'board';
  if (/^(con|prn|aux|nul|com\d|lpt\d)$/.test(base)) base += '-board'; // names Windows keeps for itself
  for (let i = 1; ; i++) { const rel = `boards/${base}${i > 1 ? '-' + i : ''}.json`; if (!fs.existsSync(abs(rel))) return rel; }
}
// A board file from somewhere else: keep only the shape we know, and ids that are safe to put in markup.
function clean(b) {
  if (!isBoard(b)) throw new Error(K('This file is not an Arktrak board.'));
  const id = (v, p) => { const s = String(v == null ? '' : v).replace(/[^\w-]/g, ''); return s || p + Math.random().toString(36).slice(2, 9); };
  const str = (v) => (v == null ? '' : String(v));
  const date = (v) => (isDate(v) ? v : ''), list = (l) => (Array.isArray(l) ? l.filter(plain) : []);
  const item = (i) => Object.assign({ id: id(i.id, 'm'), t: i.t === 'note' ? 'note' : 'todo', x: str(i.x), d: date(i.d), done: !!i.done, by: str(i.by) || 'You', at: +i.at || Date.now() },
    i.app ? { app: str(i.app) } : {}, i.dom ? { dom: str(i.dom) } : {}, i.link ? { link: id(i.link, 'm') } : {});
  const branch = (x) => Object.assign({ id: id(x.id, 'b'), title: str(x.title), tag: str(x.tag), items: list(x.items).map(item) },
    x.app ? { app: str(x.app) } : {}, x.dom ? { dom: str(x.dom) } : {}, x.from ? { from: id(x.from, 'm') } : {}, list(x.kids).length ? { kids: list(x.kids).map(branch) } : {});
  const m = plain(b.meta) ? b.meta : {}, out = empty();
  out.meta = { name: str(m.name).slice(0, 40), icon: /^[a-z]+$/.test(m.icon || '') ? m.icon : '', color: +m.color || 0 };
  if (/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(m.img || '')) out.meta.img = m.img;
  out.pages = list(b.pages).map((p) => ({ id: id(p.id, 'p'), title: str(p.title), cat: str(p.cat) || 'General', sub: str(p.sub), br: list(p.br).map(branch) }));
  for (const [k, on] of Object.entries(plain(b.rem) ? b.rem : {})) if (on) out.rem[id(k, 'm')] = true;
  return fix(out);
}
function carry(to) { const cur = read(); if (cur) for (const k of UI) if (cur[k] !== undefined) to[k] = cur[k]; return to; }
const open = (rel) => lock(() => {
  const b = fix(readJson(abs(rel)));
  if (!b) throw new Error('The board could not be read: ' + rel);
  if (rel === active()) return rel;
  carry(b); b.rev++;
  writeJson(abs(rel), b);
  patch('settings.json', { active: rel });
  return rel;
});
// Add a board (new, or a cleaned copy of someone's file) and show it.
const add = (name, data, meta) => lock(() => {
  const b = data ? clean(data) : empty(), rel = freeRel(name);
  b.meta = Object.assign(b.meta, { name: (b.meta.name || String(name || 'New board')).slice(0, 40) }, meta || {});
  writeJson(abs(rel), carry(b));
  return open(rel);
});
const setMeta = (rel, meta) => lock(() => {
  const b = fix(readJson(abs(rel)));
  if (!b) throw new Error('The board could not be read: ' + rel);
  b.meta = Object.assign({}, b.meta, meta); b.rev++;
  writeJson(abs(rel), b);
});

// Designs. Only theme.json is needed; css and js are optional and may pull in any asset beside them.
const okTheme = (id) => /^[a-z0-9][a-z0-9-]{0,40}$/.test(id || '');
// A fingerprint of all code in a design. The user trusts this code, not the name: when it changes, they are asked again.
function codeOf(id) {
  const h = crypto.createHash('sha256'), dir = inRoot('themes', id);
  let files = [];
  try { files = fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => /\.(js|mjs|cjs|html?|wasm)$/i.test(f)).sort(); } catch (e) {}
  for (const f of files) try { h.update(f.replace(/\\/g, '/') + '\0').update(retry(() => fs.readFileSync(path.join(dir, f)))); } catch (e) { h.update('?'); }
  return h.digest('hex').slice(0, 32);
}
const trust = (id) => update('settings.json', (d) => { d.trusted = Object.assign(plain(d.trusted) ? d.trusted : {}, { [id]: codeOf(id) }); });
const untrust = (id) => update('settings.json', (d) => { if (plain(d.trusted)) delete d.trusted[id]; });
function themes() {
  const out = [];
  let dirs = [];
  try { dirs = fs.readdirSync(inRoot('themes')); } catch (e) {}
  const trusted = get('settings.json').trusted || {};
  for (const id of dirs) {
    if (!okTheme(id)) continue;
    const t = readJson(inRoot('themes', id, 'theme.json'));
    if (!plain(t)) continue;
    const f = (n) => { const p = inRoot('themes', id, n); try { return { path: p, v: fs.statSync(p).mtimeMs }; } catch (e) { return null; } };
    out.push(Object.assign({}, t, { id, name: String(t.name || id), d: String(t.description || ''), v: plain(t.vars) ? t.vars : {}, css: f('theme.css'), js: f('theme.js'), custom: true, trusted: typeof trusted[id] === 'string' && trusted[id] === codeOf(id) }));
  }
  return out;
}

// Questions to the user, in order: ask.json holds them, answer.json the answers by id. The window shows the first open one.
const HOUR = 36e5;
const waiting = () => { const a = get('answer.json'), l = get('ask.json').list; return (Array.isArray(l) ? l : []).filter((q) => plain(q) && !a[q.id] && Date.now() - q.at < HOUR); };
const ask = (q) => lock(() => { const l = waiting(); update('ask.json', () => ({ list: [...l, q].slice(-10) })); });
const answer = (id, x) => lock(() => {
  if (!waiting().some((q) => q.id === id)) return;
  update('answer.json', (d) => Object.fromEntries([...Object.entries(d).filter(([, v]) => plain(v) && Date.now() - v.at < 24 * HOUR), [id, { ...x, at: Date.now() }]]));
});

module.exports = { file, read, load, write, empty, root, inRoot, lock, get, patch, update, damaged, writeJson, readJson, list, open, add, setMeta, clean, tidy, isDate, themes, trust, untrust, okTheme, slug, active, abs, nameOf, waiting, ask, answer, MAIN };
