'use strict';
const { app, BrowserWindow, ipcMain, shell, Menu, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const board = require('./mcp/board');
const guide = require('./mcp/guide');
const i18n = require('./mcp/i18n');

// The language of the window, kept in settings.json. English until the user picks another.
const lang = () => { const l = board.get('settings.json').lang; return i18n.LANGS[l] ? l : 'en'; };
const dict = () => (lang() === 'en' ? {} : board.readJson(path.join(__dirname, 'locales', lang() + '.json')) || {});
const _ = (s, v) => i18n.make(dict())(s, v);

let win = null;

// Real app logos: fetched once from the app's own site and kept in ~/Arktrak/icons.
// Nothing is bundled, so the repo ships no third-party logos.
const ICON_DIR = () => board.inRoot('icons');
const pending = new Map();
const okDomain = (d) => typeof d === 'string' && /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(d) && !/(^|\.)(local|localhost|internal|lan)$/.test(d);
const OK_TYPE = /^image\/[\w.+-]+$/, OK_ICON = /^data:image\/[\w.+-]+;base64,[A-Za-z0-9+/=]+$/;
// null: the site could not be reached. No buf: it answered, but with nothing to use.
async function get(url, max, ms) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(url, { signal: ac.signal, redirect: 'follow', headers: { 'User-Agent': 'Arktrak/0.1' } });
    if (!r.ok || !/^https:/.test(r.url)) return {};
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > max) return {};
    return { buf, type: (r.headers.get('content-type') || '').split(';')[0].trim(), url: r.url };
  } catch (e) { return null; } finally { clearTimeout(t); }
}
async function fetchIcon(domain) {
  const cache = path.join(ICON_DIR(), domain + '.txt');
  try {
    const x = fs.readFileSync(cache, 'utf8');
    if (OK_ICON.test(x)) return x;
    if (!x && Date.now() - fs.statSync(cache).mtimeMs < 7 * 864e5) return null; // had none: look again after a week
  } catch (e) {}
  let found = null;
  const home = await get('https://' + domain + '/', 1500000, 7000);
  const cands = [];
  let reached = !!home;
  if (home && home.buf && /html/.test(home.type)) {
    const html = home.buf.toString('utf8');
    for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
      const tag = m[0];
      const rel = (tag.match(/rel=["']?([^"'>]+)/i) || [])[1] || '';
      const href = (tag.match(/href=["']?([^"' >]+)/i) || [])[1];
      if (!href || !/icon/i.test(rel) || /mask-icon/i.test(rel)) continue;
      const size = +((tag.match(/sizes=["']?(\d+)/i) || [])[1] || (/apple-touch/i.test(rel) ? 180 : 32));
      try { cands.push({ url: new URL(href.replace(/&amp;/g, '&'), home.url).href, size }); } catch (e) {}
    }
  }
  cands.sort((a, b) => Math.abs(a.size - 64) - Math.abs(b.size - 64));
  cands.push({ url: 'https://' + domain + '/favicon.ico' });
  for (const c of cands.slice(0, 4)) {
    if (!/^https:/.test(c.url)) continue;
    const r = await get(c.url, 300000, 6000);
    reached = reached || !!r;
    if (r && r.buf && OK_TYPE.test(r.type)) { found = 'data:' + r.type + ';base64,' + r.buf.toString('base64'); break; }
  }
  if (!reached) { pending.delete(domain); return null; } // offline: not the site's fault, so nothing is remembered
  fs.mkdirSync(ICON_DIR(), { recursive: true });
  fs.writeFileSync(cache, found || ''); // empty = tried, no icon
  return found;
}
handle('icon:get', (domain) => {
  domain = String(domain || '').toLowerCase();
  if (!okDomain(domain)) return null;
  if (!pending.has(domain)) pending.set(domain, fetchIcon(domain).catch(() => null));
  return pending.get(domain);
});

// What the window last saw: board file + rev, from our own saves and from pushed AI writes.
let seen = '';
const keyOf = (b) => board.active() + '@' + ((b && b.rev) || 0);
// _f tells the window which board this is, so a late save can never land in another board.
function current() {
  const b = board.read();
  if (b) b._f = board.active();
  return b;
}
const send = (name, data) => { if (win && !win.isDestroyed()) win.webContents.send(name, data); };
function push() {
  const b = current();
  if (!b) return;
  seen = keyOf(b);
  send('board:changed', b);
}

const serverPath = () => path.join(__dirname, 'mcp', 'server.js').replace('app.asar' + path.sep, 'app.asar.unpacked' + path.sep);
const connectFile = () => board.inRoot('CONNECT.md');
function writeConnect() {
  const text = guide.connect(process.execPath, serverPath(), board.root());
  let old = null;
  try { old = fs.readFileSync(connectFile(), 'utf8'); } catch (e) {}
  if (old !== text) { fs.mkdirSync(board.root(), { recursive: true }); fs.writeFileSync(connectFile(), text); }
}

function createWindow() {
  win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 900, minHeight: 600,
    backgroundColor: '#000000', title: 'Arktrak', icon: path.join(__dirname, 'assets', 'icon.ico'), autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false }
  });
  win.on('closed', () => { win = null; });
  win.loadFile(path.join(__dirname, 'src', 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  // Way out of a broken custom design, handled here so the design cannot block it.
  win.webContents.on('before-input-event', (e, i) => {
    if (i.type !== 'keyDown' || !i.control || !i.shift || i.code !== 'Digit0') return;
    e.preventDefault();
    board.lock(() => { const b = board.read(); if (b) { b.theme = 'framework'; b.rev++; board.write(b); seen = keyOf(b); } });
    win.webContents.reloadIgnoringCache();
  });
}

// Only the app's own page may call these, never a frame inside it (the design preview runs in one).
function handle(name, fn) {
  ipcMain.handle(name, (e, ...args) => {
    if (!win || e.senderFrame !== win.webContents.mainFrame) throw new Error('Not allowed');
    return fn(...args);
  });
}

// The renderer saves the whole board. If an AI wrote in between (higher rev) or
// switched boards, the save is refused and the renderer gets the newer board instead.
// A board file that is there but cannot be read is reported as such: an empty board would look like lost work.
handle('board:load', () => current() || (fs.existsSync(board.file()) ? { _bad: board.file() } : null));
const save = (data) => board.lock(() => {
  const f = data._f;
  delete data._f;
  if (f && f !== board.active()) { // an edit from just before another board was opened: it belongs to the one before
    const old = board.readJson(board.abs(f));
    if (old && (old.rev || 0) === data.rev) board.writeJson(board.abs(f), { ...data, rev: data.rev + 1 });
    push();
    return { stale: true };
  }
  const cur = board.load(), curRev = cur.rev || 0; // refuses to continue on an unreadable board
  if ((data.rev || 0) < curRev) {
    push();
    return { rev: curRev, stale: true };
  }
  data.rev = curRev + 1;
  seen = keyOf(data);
  board.write(data);
  return { rev: data.rev, file: board.active() };
});
handle('board:save', save);
// The window is closing or reloading and still has an edit to save: it waits for this one.
ipcMain.on('board:saveNow', (e, data) => {
  try { e.returnValue = win && e.senderFrame === win.webContents.mainFrame ? save(data) : null; } catch (x) { e.returnValue = null; }
});

handle('app:info', () => ({
  connect: connectFile(), root: board.root(),
  toured: !!board.get('settings.json').toured, agents: board.get('agents.json'),
  lang: lang(), dict: dict(), shortcut: process.platform === 'win32' ? fs.existsSync(linkFile()) : null
}));
handle('app:lang', (l) => { if (i18n.LANGS[l]) board.patch('settings.json', { lang: l }); });
// Desktop shortcut, only when the user clicks for it. ARKTRAK_DESKTOP: another folder, for tests.
const linkFile = () => path.join(process.env.ARKTRAK_DESKTOP || app.getPath('desktop'), 'Arktrak.lnk');
handle('app:shortcut', () => {
  const ok = shell.writeShortcutLink(linkFile(), fs.existsSync(linkFile()) ? 'replace' : 'create', {
    target: process.execPath, args: app.isPackaged ? '' : '"' + __dirname + '"', cwd: path.dirname(process.execPath),
    icon: app.isPackaged ? process.execPath : path.join(__dirname, 'assets', 'icon.ico'), iconIndex: 0, appUserModelId: 'Arktrak', description: 'Arktrak'
  });
  if (!ok) throw new Error(i18n.K('Could not create the shortcut.'));
  return true;
});
handle('app:toured', () => { board.patch('settings.json', { toured: true }); });
handle('app:folder', (sub) => {
  const dir = sub === 'themes' ? board.inRoot('themes') : board.root();
  fs.mkdirSync(dir, { recursive: true });
  return shell.openPath(dir);
});
// The preview frame is sealed off and cannot load files, so it gets the page in one piece.
handle('app:preview', () => {
  const rd = (...p) => fs.readFileSync(path.join(__dirname, ...p), 'utf8');
  const L = JSON.stringify({ lang: lang(), dict: dict() }).replace(/</g, '\\u003c');
  return rd('src', 'index.html').replace('<html ', '<html data-pv ').replace('</head>', () => `<script>window.ARK_LANG=${L}</script></head>`)
    .replace(/<link rel="stylesheet" href="([\w.]+)">/g, (m, n) => `<style>${rd('src', n)}</style>`)
    .replace(/<script src="([\w./]+)"><\/script>/g, (m, n) => `<script>${rd('src', n)}</script>`);
});
handle('app:reload', () => win.webContents.reloadIgnoringCache());

const pick = async (title, name, extensions) => {
  const r = await dialog.showOpenDialog(win, { title, properties: ['openFile'], filters: [{ name, extensions }] });
  return r.canceled ? null : r.filePaths[0];
};
handle('boards:list', () => board.list());
handle('boards:open', (rel) => { board.open(rel); push(); });
handle('boards:create', (name) => { const rel = board.add(name || 'New board'); push(); return rel; });
handle('boards:add', async () => {
  const f = await pick(_('Choose a board file'), _('Arktrak board'), ['json']);
  if (!f) return null;
  const data = board.readJson(f);
  if (!data) throw new Error(i18n.K('The file could not be read.'));
  const rel = board.add(path.basename(f, path.extname(f)), data);
  push();
  return rel;
});
handle('boards:meta', (rel, m) => {
  const meta = {};
  if (typeof m.name === 'string' && m.name.trim()) meta.name = m.name.trim().slice(0, 40);
  if (typeof m.icon === 'string') meta.icon = m.icon.replace(/[^a-z]/g, '');
  if (m.color !== undefined) meta.color = +m.color || 0;
  if (m.img !== undefined) meta.img = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(m.img) ? m.img : '';
  board.setMeta(rel, meta);
  if (rel === board.active()) push();
});
handle('boards:remove', async (rel) => {
  const l = board.list().filter((b) => !b.bad);
  if (!l.some((b) => b.file === rel)) throw new Error(i18n.K('Board not found.'));
  if (l.length < 2) throw new Error(i18n.K('This is your only board, so it cannot be deleted.'));
  if (rel === board.active()) board.open(l.find((b) => b.file !== rel).file);
  await shell.trashItem(board.abs(rel)); // recycle bin, so it can be restored
  push();
});

const url = (f) => (f ? pathToFileURL(f.path).href + '?v=' + Math.round(f.v) : null);
handle('themes:list', () => board.themes().map((t) => ({ ...t, css: url(t.css), js: url(t.js) })));
// For the preview frame, which is sealed off and cannot read files itself.
handle('themes:source', (id) => {
  const read = (n) => { try { const p = board.inRoot('themes', id, n); return fs.statSync(p).size < 5e6 ? fs.readFileSync(p, 'utf8') : ''; } catch (e) { return ''; } };
  return board.okTheme(id) ? { cssText: read('theme.css'), jsText: read('theme.js') } : {};
});
handle('themes:trust', (id) => { if (board.okTheme(id)) board.trust(id); });
handle('themes:remove', async (id) => {
  if (!board.okTheme(id)) return;
  await shell.trashItem(board.inRoot('themes', id)); // recycle bin, so it can be restored
  board.untrust(id);
});
// A theme.json lying in Downloads must not bring all of Downloads along, nor a folder that holds the board folder itself.
function crowded(dir) {
  const up = path.relative(dir, board.root());
  if (!path.isAbsolute(up) && !up.startsWith('..')) return true;
  const todo = [dir];
  let n = 0, size = 0;
  while (todo.length) {
    const d = todo.pop();
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (++n > 2000) return true;
      if (e.isDirectory()) todo.push(path.join(d, e.name)); else if (e.isFile() && (size += fs.statSync(path.join(d, e.name)).size) > 100e6) return true;
    }
  }
  return false;
}
// A design is a folder with theme.json, or a single .css file.
handle('themes:add', async () => {
  const f = await pick(_('Choose a design: theme.json or a .css file'), _('Arktrak design'), ['json', 'css']);
  if (!f) return null;
  const css = /\.css$/i.test(f), src = path.dirname(f);
  const t = css ? { name: path.basename(f, path.extname(f)) } : board.readJson(f);
  if (!t || (!css && path.basename(f).toLowerCase() !== 'theme.json')) throw new Error(i18n.K('Choose a theme.json or a .css file.'));
  if (!css && crowded(src)) throw new Error(i18n.K('This folder holds more than a design. Put the design in a folder of its own and try again.'));
  const base = board.slug(t.name || path.basename(src)) || 'design';
  let id = base;
  for (let i = 2; fs.existsSync(board.inRoot('themes', id)) || guide.DESIGNS.some((d) => d.id === id); i++) id = base + '-' + i;
  const dst = board.inRoot('themes', id);
  if (css) {
    fs.mkdirSync(dst, { recursive: true });
    await fs.promises.copyFile(f, path.join(dst, 'theme.css'));
    board.writeJson(path.join(dst, 'theme.json'), t);
  } else await fs.promises.cp(src, dst, { recursive: true });
  return id;
});

handle('ask:current', () => board.waiting()[0] || null);
handle('ask:answer', (a) => board.answer(a.id, a.closed ? { closed: true } : { picked: a.picked.slice(0, 7).map((x) => ({ label: String(x.label).slice(0, 400), own: !!x.own })) }));

function watch() {
  const first = board.read();
  seen = first ? keyOf(first) : '';
  // A folder may be deleted or replaced while the app runs: make it again and keep watching.
  const on = (dir, opt, fn) => {
    let t = null;
    const soon = () => { clearTimeout(t); t = setTimeout(fn, 120); };
    const go = () => {
      try {
        fs.mkdirSync(dir, { recursive: true });
        let gone = false;
        const again = () => { if (gone) return; gone = true; w.close(); setTimeout(() => { go(); soon(); }, 500); };
        // Windows reports a deleted folder not as an error but as endless events with the folder's own path.
        const w = fs.watch(dir, opt, (ev, name) => { if (path.isAbsolute(name || '') || !fs.existsSync(dir)) again(); else if (name !== '.lock') soon(); });
        w.on('error', again);
      } catch (e) { setTimeout(go, 2000); }
    };
    go();
  };
  const check = () => { const b = board.read(); if (b && keyOf(b) !== seen) push(); };
  on(board.root(), {}, () => { check(); send('app:changed'); });
  on(board.inRoot('boards'), {}, check);
  on(board.inRoot('themes'), { recursive: true }, () => send('themes:changed'));
}

if (process.platform === 'win32') app.setAppUserModelId('Arktrak'); // own taskbar button and icon
// One window for one set of boards: starting Arktrak again brings the open one to the front.
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); } });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    try { writeConnect(); } catch (e) { console.error(e); } // a write-protected folder must not keep the window from opening
    createWindow();
    watch();
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });
}
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
