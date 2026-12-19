#!/usr/bin/env node
// Arktrak MCP server: lets the user's own AI read and write the board.
// Speaks MCP over stdio (newline-delimited JSON-RPC). No dependencies.
'use strict';
const fs = require('fs');
const path = require('path');
const board = require('./board');
const guide = require('./guide');
const { K, LANGS, make, fold } = require('./i18n');

const VERSION = '0.1.0';
const APP_HINT = 'App the item is about, as its name (e.g. YouTube, GitHub, Figma). Shown as a small logo next to it so the user sees where each thing happens.';
const DOM_HINT = 'That app\'s website domain (e.g. youtube.com, figma.com). Arktrak shows the app\'s real logo from this site.';

const VIEWS = ['tree', 'dash', 'table', 'cal'];
const newId = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const norm = fold;
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };

function load() {
  return board.load();
}
function commit(b) {
  b.rev = (b.rev || 0) + 1;
  board.tidy(b);
  board.write(b);
}
function walk(brs, f, par) {
  for (const b of brs) { f(b, par); if (b.kids) walk(b.kids, f, b); }
}
function findPage(b, ref) {
  if (!ref) return b.pages.find((p) => p.id === b.page) || b.pages[0];
  return match(b.pages, ref);
}
// By id, then by exact name, then by a part of the name (never for deleting). Several that fit are never a guess.
function match(all, ref, exact) {
  const n = norm(ref), id = all.find((x) => x.id === ref);
  if (id) return id;
  for (const fits of [(t) => t === n, ...(exact ? [] : [(t) => t.includes(n)])]) {
    const l = all.filter((x) => fits(norm(x.title)));
    if (l.length > 1) throw new Error(`"${ref}" fits ${l.length} of them, use the id: ` + l.slice(0, 8).map((x) => `${x.title} [${x.id}]`).join(', '));
    if (l.length) return l[0];
  }
  return null;
}
function findBranch(p, ref, exact) {
  const all = [];
  walk(p.br, (x) => all.push(x));
  return match(all, ref, exact);
}
function findItem(b, id) {
  for (const p of b.pages) {
    let r = null;
    walk(p.br, (x) => { const it = x.items.find((i) => i.id === id); if (it) r = { p, b: x, it }; });
    if (r) return r;
  }
  return null;
}
// k is the English text, v its names: the window shows the line in the user's language.
function log(b, by, k, v, pg, id) {
  b.log = b.log || [];
  b.log.unshift({ by, k, v, x: make()(k, v), at: Date.now(), pg, ...(id ? { id } : {}) });
  b.log = b.log.slice(0, 200);
  b.lastAI = { id: id || null, at: Date.now() };
}
function need(b) {
  if (b.level === 'off') throw new Error('Automation is set to Manual: the user has turned off AI writing. Tell them the change so they can make it themselves.');
}
// Semi-automatic: changes other than adding or finishing need the user's yes first.
function ok(b, a) {
  need(b);
  if (b.level === 'sug' && a.confirmed !== true) throw new Error('Semi-automatic mode: ask the user first (ask_user); if they agree, call again with confirmed:true.');
}
const CONF = { type: 'boolean', description: 'True only after the user agreed. Needed for deletions, and for structure changes in semi-automatic mode.' };
// Deleting always needs the user's yes, at every level.
function sure(b, a) {
  need(b);
  if (a.confirmed !== true) throw new Error('Ask the user first; if they agree, pass confirmed:true.');
}
function detach(p, id) {
  const cut = (arr) => { const i = arr.findIndex((x) => x.id === id); if (i >= 0) return arr.splice(i, 1)[0]; for (const x of arr) if (x.kids) { const r = cut(x.kids); if (r) { if (!x.kids.length) delete x.kids; return r; } } return null; };
  return cut(p.br);
}
const place = (arr, x, pos) => arr.splice(pos == null ? arr.length : Math.max(0, Math.min(arr.length, pos - 1)), 0, x);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function answerOf(id, ms) {
  const end = Date.now() + ms;
  for (;;) {
    const a = board.get('answer.json')[id];
    if (a) {
      if (a.closed) return 'The user closed the question without answering. Do not insist; go on with a sensible choice or ask in chat.';
      return 'The user answered: ' + (a.picked || []).map((x) => x.label + (x.own ? ' (their own words)' : '')).join(' | ');
    }
    if (Date.now() >= end) return `No answer yet [${id}]. Go on with what does not depend on it, then check with get_answer. If the Arktrak window is closed, ask in chat with numbered options.`;
    await sleep(250);
  }
}
// After the last open to-do, so the newest stands last and finished ones stay behind.
function placeTodo(br, it) {
  const last = br.items.findLastIndex((i) => i.t === 'todo' && !i.done), fi = last >= 0 ? last + 1 : br.items.findIndex((i) => i.t === 'todo' && i.done);
  if (it.t === 'todo' && !it.done && fi >= 0) br.items.splice(fi, 0, it); else br.items.push(it);
}
function checkDate(d) {
  if (!d) return '';
  if (!board.isDate(d)) throw new Error('date must look like YYYY-MM-DD and be a real day, for example ' + today());
  return d;
}
const KNOWN = { youtube: 'yt', github: 'gh', claude: 'claude', codex: 'codex', obsidian: 'obs', calendar: 'cal' };
function checkApp(a) {
  if (!a) return undefined;
  a = String(a).trim().slice(0, 40);
  return KNOWN[norm(a)] || a;
}
// Gives an item or branch its app. Another app does not keep the logo of the one before; "" takes it away.
function setApp(o, a, none) {
  const app = checkApp(a.app), dom = checkDom(a.app_domain);
  const to = app || none;
  if (a.app !== undefined && to !== o.app) { delete o.dom; if (to) o.app = to; else delete o.app; }
  if (dom) o.dom = dom; else if (a.app_domain === '') delete o.dom;
}
function checkDom(d) {
  if (!d) return undefined;
  d = String(d).trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, '');
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(d)) throw new Error('app_domain must be a domain, for example youtube.com');
  return d;
}
function pageOrThrow(b, ref, exact) {
  const p = exact ? match(b.pages, ref, true) : findPage(b, ref);
  if (!p) throw new Error(b.pages.length ? 'Page not found: ' + ref + '. See the pages with get_board.' : 'The board has no pages yet. Use add_page first.');
  return p;
}
function branchOrThrow(p, ref, exact) {
  const br = findBranch(p, ref, exact);
  if (!br) throw new Error('No such branch on the page "' + p.title + '": ' + ref + '. Use add_branch first.');
  return br;
}
function sourceOrThrow(b, p, id) {
  const f = findItem(b, id);
  if (!f || f.p !== p) throw new Error('Item not found on this page: ' + id + '. See list_items.');
  return f;
}
function line(it) {
  const st = it.t === 'note' ? 'note' : it.done ? 'done' : 'todo';
  return `- [${it.id}] (${st}) ${it.x}${it.d ? ' · ' + it.d : ''}${it.app && it.app !== 'none' ? ' · ' + it.app : ''}${it.dom ? ' (' + it.dom + ')' : ''}${it.link ? ' · linked to ' + it.link : ''}`;
}

function source(ref) {
  const c = board.themes().find((t) => t.id === ref || norm(t.name) === norm(ref));
  if (c) {
    const dir = board.inRoot('themes', c.id), rd = (n) => { try { return fs.readFileSync(path.join(dir, n), 'utf8'); } catch (e) { return ''; } };
    return { theme: board.readJson(path.join(dir, 'theme.json')) || {}, css: rd('theme.css'), js: rd('theme.js'), dir };
  }
  const t = guide.DESIGNS.find((x) => x.id === ref || norm(x.name) === norm(ref));
  if (!t) throw new Error('Design not found: ' + ref + '. See list_designs.');
  return { theme: t, css: '', js: '' };
}
function merge(a, b) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) {
    if (v === null) delete out[k];
    else out[k] = v && typeof v === 'object' && !Array.isArray(v) ? merge(out[k] && typeof out[k] === 'object' ? out[k] : {}, v) : v;
  }
  return out;
}

const TOOLS = [
  {
    name: 'get_board',
    description: 'Read the whole Arktrak board as an outline: pages, their branches (with sub-branches), open/done counts and the automation level. Also returns the board name, the user\'s saved preferences and whether first setup is done. Call this first.',
    inputSchema: { type: 'object', properties: {} },
    annotations: { readOnlyHint: true },
    run(a, b) {
      const out = [], boards = board.list(), mem = board.get('memory.json'), keys = Object.keys(mem);
      if (!board.get('settings.json').setup) out.push('SETUP NOT DONE: call get_guide {"topic":"setup"} and follow it.', '');
      out.push(`Board: ${board.nameOf(board.active(), b)}${boards.length > 1 ? ` (${boards.length} in total, list_boards)` : ''}`,
        `Automation level: ${b.level} (auto = write directly, sug = leave suggestions, off = do not write)`,
        ...(b.level === 'auto' ? [b.pilot
          ? 'Autopilot: ON. As the user works, add, update and finish their tasks, dates and layout yourself, without asking. Ask only before deleting.'
          : 'Autopilot: off. Write only when the user asks.'] : []),
        `Look: design ${b.theme}, ${b.simple === false ? 'detailed' : 'simple'}, finished items ${b.done ? 'shown' : 'hidden'}`,
        `Window language: ${LANGS[board.get('settings.json').lang] || LANGS.en}`, `Today: ${today()}`);
      if (board.damaged('memory.json')) out.push('', 'memory.json, the file with the saved preferences, could not be read. Tell the user; it is kept as it is.');
      if (keys.length) { out.push('', 'The user\'s saved preferences (follow them):'); keys.forEach((k) => out.push(`- ${k}: ${mem[k]}`)); }
      out.push('');
      if (!b.pages.length) out.push('The board is empty. Start with add_page.');
      for (const p of b.pages) {
        out.push(`# ${p.title} [${p.id}] · under "${p.cat || ''}"${p.sub ? ' · ' + p.sub : ''}`);
        const rec = (brs, d) => brs.forEach((x) => {
          const open = x.items.filter((i) => i.t === 'todo' && !i.done).length;
          const src = x.from && findItem(b, x.from);
          const done = x.items.filter((i) => i.done).length;
          const notes = x.items.filter((i) => i.t === 'note').length;
          out.push(`${'  '.repeat(d)}- ${x.title} [${x.id}] · ${open} open, ${done} done, ${notes} notes${src ? ` · grows from "${src.it.x}"` : ''}`);
          if (x.kids) rec(x.kids, d + 1);
        });
        rec(p.br, 0);
      }
      if ((b.sugg || []).length) out.push('', `${b.sugg.length} suggestions are waiting for the user.`);
      return out.join('\n');
    }
  },
  {
    name: 'list_items',
    description: 'List items with their ids. Filter by page, branch and status (open, done, notes, all). Use the ids with update_item, complete_item, delete_item and link_items.',
    inputSchema: {
      type: 'object',
      properties: {
        page: { type: 'string', description: 'Page id or title. Omit for all pages.' },
        branch: { type: 'string', description: 'Branch id or title within the page.' },
        status: { type: 'string', enum: ['open', 'done', 'notes', 'all'], default: 'all' },
        due_within_days: { type: 'number', description: 'Only dated items due within this many days.' }
      }
    },
    annotations: { readOnlyHint: true },
    run(a, b) {
      const pages = a.page ? [pageOrThrow(b, a.page)] : b.pages;
      const st = a.status || 'all', out = [], on = a.branch && !a.page ? pages.filter((p) => findBranch(p, a.branch)) : pages;
      if (!on.length && a.branch) throw new Error('No such branch on any page: ' + a.branch);
      for (const p of on) {
        let brs = p.br;
        if (a.branch) brs = [branchOrThrow(p, a.branch)];
        walk(brs, (x) => {
          const its = x.items.filter((i) => st === 'all' || (st === 'open' && i.t === 'todo' && !i.done) || (st === 'done' && i.done) || (st === 'notes' && i.t === 'note'))
            .filter((i) => a.due_within_days == null || (i.d && (new Date(i.d) - new Date(today())) / 864e5 <= a.due_within_days));
          if (its.length) { out.push(`## ${p.title} › ${x.title} [${x.id}]`); its.forEach((i) => out.push(line(i))); }
        });
      }
      return out.join('\n') || 'No matching items.';
    }
  },
  {
    name: 'add_page',
    description: 'Add a page (one area of the user\'s life or work, e.g. "YouTube"). Pages are grouped in the sidebar by category.',
    inputSchema: {
      type: 'object', required: ['title'],
      properties: {
        title: { type: 'string' },
        category: { type: 'string', description: 'Sidebar heading the page stands under. Any word the user likes: an area (Content, School) or who works on it (Claude, Antigravity).' },
        subtitle: { type: 'string', description: 'One short line under the title.' },
        agent: { type: 'string', description: 'Your name as shown to the user, e.g. Claude, Codex.' }, confirmed: CONF
      }
    },
    run(a, b) {
      ok(b, a);
      const p = { id: newId('p'), title: a.title, cat: a.category || 'General', sub: a.subtitle || '', br: [] };
      b.pages.push(p);
      b.focus = { page: p.id, b: null, at: Date.now() };
      log(b, a.agent || 'AI', K('opened the page “{x}”'), { x: a.title }, p.id);
      commit(b);
      return `Page added: ${p.title} [${p.id}]`;
    }
  },
  {
    name: 'add_branch',
    description: 'Add a branch (a column in the top-down tree) to a page, or a sub-branch under another branch. Example: one branch per YouTube channel.',
    inputSchema: {
      type: 'object', required: ['page', 'title'],
      properties: {
        page: { type: 'string' }, title: { type: 'string' },
        tag: { type: 'string', description: 'Optional extra label, seen only in the detailed look. Usually leave it out.' },
        parent: { type: 'string', description: 'Parent branch id or title, to make a sub-branch.' },
        from_item: { type: 'string', description: 'Item id. The sub-branch then grows out of that very item (its line starts there), e.g. the steps of one big to-do. The parent is found for you.' },
        app: { type: 'string', description: APP_HINT }, app_domain: { type: 'string', description: DOM_HINT },
        agent: { type: 'string' }, confirmed: CONF
      }
    },
    run(a, b) {
      ok(b, a);
      const p = pageOrThrow(b, a.page);
      const br = { id: newId('b'), title: a.title, tag: a.tag || '', items: [] };
      if (a.app) br.app = checkApp(a.app);
      if (a.app_domain) br.dom = checkDom(a.app_domain);
      const src = a.from_item ? sourceOrThrow(b, p, a.from_item) : null;
      if (src) { br.from = src.it.id; (src.b.kids = src.b.kids || []).push(br); } else if (a.parent) { const par = branchOrThrow(p, a.parent); (par.kids = par.kids || []).push(br); } else p.br.push(br);
      log(b, a.agent || 'AI', K('added the branch “{x}” to {y}'), { x: a.title, y: p.title }, p.id);
      commit(b);
      return `Branch added: ${br.title} [${br.id}]`;
    }
  },
  {
    name: 'add_item',
    description: 'Add a to-do (sharp rectangle) or a short note (bullet line) to a branch. Keep text short; put only key facts like dates in notes. Always set app and app_domain when the item belongs to an app or service. If the automation level is "sug", this becomes a suggestion the user accepts or rejects.',
    inputSchema: {
      type: 'object', required: ['page', 'branch', 'text'],
      properties: {
        page: { type: 'string' }, branch: { type: 'string' },
        text: { type: 'string' },
        type: { type: 'string', enum: ['todo', 'note'], default: 'todo' },
        date: { type: 'string', description: 'YYYY-MM-DD, optional due date or key date.' },
        app: { type: 'string', description: APP_HINT }, app_domain: { type: 'string', description: DOM_HINT },
        agent: { type: 'string' }
      }
    },
    run(a, b) {
      need(b);
      const p = pageOrThrow(b, a.page), br = branchOrThrow(p, a.branch);
      const by = a.agent || 'AI', d = checkDate(a.date), t = a.type === 'note' ? 'note' : 'todo';
      if (b.level === 'sug') {
        const s = { id: newId('s'), pg: p.id, b: br.id, k: 'add', t, x: a.text, d, by, app: checkApp(a.app), dom: checkDom(a.app_domain) };
        (b.sugg = b.sugg || []).push(s);
        log(b, by, K('suggested “{x}” for {y}'), { x: a.text, y: br.title }, p.id);
        commit(b);
        return `Added as a suggestion (it joins the board when the user accepts): ${a.text}`;
      }
      const it = { id: newId('m'), t, x: a.text, d, done: false, by, at: Date.now() };
      if (a.app) it.app = checkApp(a.app);
      if (a.app_domain) it.dom = checkDom(a.app_domain);
      placeTodo(br, it);
      log(b, by, K('added “{x}” to {y}'), { x: a.text, y: br.title }, p.id, it.id);
      commit(b);
      return `Added: [${it.id}] ${a.text}`;
    }
  },
  {
    name: 'update_item',
    description: 'Change an item\'s text, date, type or app icon (app "" shows none). Use an id from list_items.',
    inputSchema: {
      type: 'object', required: ['id'],
      properties: {
        id: { type: 'string' }, text: { type: 'string' },
        date: { type: 'string', description: 'YYYY-MM-DD, or empty string to clear.' },
        type: { type: 'string', enum: ['todo', 'note'] },
        app: { type: 'string', description: APP_HINT }, app_domain: { type: 'string', description: DOM_HINT }, agent: { type: 'string' }, confirmed: CONF
      }
    },
    run(a, b) {
      ok(b, a);
      const f = findItem(b, a.id);
      if (!f) throw new Error('Item not found: ' + a.id);
      if (a.text) f.it.x = a.text;
      if (a.date !== undefined) f.it.d = checkDate(a.date);
      if (a.type) { f.it.t = a.type; if (a.type === 'note') f.it.done = false; }
      setApp(f.it, a, 'none'); // 'none': not the app of its branch either
      log(b, a.agent || 'AI', K('updated “{x}”'), { x: f.it.x }, f.p.id, f.it.id);
      commit(b);
      return 'Updated: ' + line(f.it);
    }
  },
  {
    name: 'complete_item',
    description: 'Mark a to-do as done (it moves to the struck-through Done group) or undo that with done=false.',
    inputSchema: { type: 'object', required: ['id'], properties: { id: { type: 'string' }, done: { type: 'boolean', default: true }, agent: { type: 'string' }, confirmed: CONF } },
    run(a, b) {
      const done = a.done !== false, by = a.agent || 'AI';
      if (done) need(b); else ok(b, a);
      const f = findItem(b, a.id);
      if (!f) throw new Error('Item not found: ' + a.id);
      if (done && f.it.t === 'note') throw new Error('This is a note, only a to-do can be finished. Use update_item or delete_item.');
      if (done && f.it.done) return 'Already done: ' + f.it.x;
      if (b.level === 'sug' && done) {
        if ((b.sugg || []).some((s) => s.k === 'done' && s.ref === f.it.id)) return 'Already suggested; it is finished once the user accepts.';
        (b.sugg = b.sugg || []).push({ id: newId('s'), pg: f.p.id, b: f.b.id, k: 'done', x: f.it.x, ref: f.it.id, by });
        log(b, by, K('suggested finishing “{x}”'), { x: f.it.x }, f.p.id);
        commit(b);
        return 'Left as a suggestion; it is finished once the user accepts.';
      }
      f.it.done = done;
      log(b, by, done ? K('finished “{x}”') : K('reopened “{x}”'), { x: f.it.x }, f.p.id, f.it.id);
      commit(b);
      return (done ? 'Done: ' : 'Reopened: ') + f.it.x;
    }
  },
  {
    name: 'delete_item',
    description: 'Remove an item. Prefer complete_item for finished work. Ask the user first, then pass confirmed:true.',
    inputSchema: { type: 'object', required: ['id', 'confirmed'], properties: { id: { type: 'string' }, agent: { type: 'string' }, confirmed: CONF } },
    annotations: { destructiveHint: true },
    run(a, b) {
      sure(b, a);
      const f = findItem(b, a.id);
      if (!f) throw new Error('Item not found: ' + a.id);
      f.b.items = f.b.items.filter((i) => i.id !== a.id);
      (f.b.kids || []).forEach((k) => { if (k.from === a.id) delete k.from; });
      board.tidy(b);
      log(b, a.agent || 'AI', K('deleted “{x}”'), { x: f.it.x }, f.p.id);
      commit(b);
      return 'Deleted: ' + f.it.x;
    }
  },
  {
    name: 'link_items',
    description: 'Draw a dashed link line between two items, e.g. a note about a deadline and the to-do it causes. on=false takes it away.',
    inputSchema: { type: 'object', required: ['from', 'to'], properties: { from: { type: 'string' }, to: { type: 'string' }, on: { type: 'boolean', default: true }, agent: { type: 'string' }, confirmed: CONF } },
    run(a, b) {
      ok(b, a);
      const f = findItem(b, a.from), t = findItem(b, a.to);
      if (!f || !t) throw new Error('One of the two items was not found.');
      if (f.it === t.it) throw new Error('An item cannot be linked to itself.');
      if (a.on === false) {
        const l = [[f.it, t.it], [t.it, f.it]].filter(([x, y]) => x.link === y.id);
        if (!l.length) throw new Error('These two items are not linked.');
        l.forEach(([x]) => { delete x.link; });
        log(b, a.agent || 'AI', K('updated “{x}”'), { x: f.it.x }, f.p.id, f.it.id);
        commit(b);
        return 'Link removed.';
      }
      f.it.link = t.it.id;
      log(b, a.agent || 'AI', K('linked “{x}” and “{y}”'), { x: f.it.x, y: t.it.x }, f.p.id, f.it.id);
      commit(b);
      return 'Linked.';
    }
  },
  {
    name: 'set_reminder',
    description: 'Turn the reminder flag on or off for a dated item. It shows in the calendar view.',
    inputSchema: { type: 'object', required: ['id'], properties: { id: { type: 'string' }, on: { type: 'boolean', default: true }, agent: { type: 'string' }, confirmed: CONF } },
    run(a, b) {
      ok(b, a);
      const f = findItem(b, a.id);
      if (!f) throw new Error('Item not found: ' + a.id);
      if (!f.it.d) throw new Error('This item has no date. Set one with update_item first.');
      b.rem = b.rem || {};
      b.rem[f.it.id] = a.on !== false;
      log(b, a.agent || 'AI', a.on !== false ? K('turned on the reminder for “{x}”') : K('turned off the reminder for “{x}”'), { x: f.it.x }, f.p.id, f.it.id);
      commit(b);
      return 'Reminder ' + (a.on !== false ? 'on.' : 'off.');
    }
  },
  {
    name: 'update_page',
    description: 'Rename a page, change its sidebar group or subtitle, or move it (position is 1-based).',
    inputSchema: { type: 'object', required: ['page'], properties: { page: { type: 'string' }, title: { type: 'string' }, category: { type: 'string' }, subtitle: { type: 'string' }, position: { type: 'number' }, agent: { type: 'string' }, confirmed: CONF } },
    run(a, b) {
      ok(b, a);
      const p = pageOrThrow(b, a.page);
      if (a.title) p.title = a.title;
      if (a.category) p.cat = a.category;
      if (a.subtitle !== undefined) p.sub = a.subtitle;
      if (a.position != null) { b.pages.splice(b.pages.indexOf(p), 1); place(b.pages, p, a.position); }
      log(b, a.agent || 'AI', K('changed the page “{x}”'), { x: p.title }, p.id);
      commit(b);
      return `Updated: ${p.title} [${p.id}]`;
    }
  },
  {
    name: 'update_group',
    description: 'Rename a sidebar heading (the group pages stand under) for all its pages at once, or move the whole group (position is 1-based). The user may name headings as they like, e.g. by area or by which AI works there.',
    inputSchema: { type: 'object', required: ['group'], properties: { group: { type: 'string', description: 'Heading as shown in get_board.' }, title: { type: 'string' }, position: { type: 'number' }, agent: { type: 'string' }, confirmed: CONF } },
    run(a, b) {
      ok(b, a);
      const cats = [...new Set(b.pages.map((p) => p.cat))], g = cats.find((c) => norm(c) === norm(a.group));
      if (g === undefined) throw new Error('No such heading: ' + a.group + '. Headings: ' + cats.join(', '));
      const t = a.title || g;
      b.pages.forEach((p) => { if (p.cat === g) p.cat = t; });
      if (a.position != null) { const o = [...new Set(b.pages.map((p) => p.cat))].filter((c) => c !== t); place(o, t, a.position); b.pages = o.flatMap((c) => b.pages.filter((p) => p.cat === c)); }
      log(b, a.agent || 'AI', K('changed the heading “{x}”'), { x: t }, null);
      commit(b);
      return 'Updated: ' + t;
    }
  },
  {
    name: 'update_branch',
    description: 'Rename a branch, change its logo, or restructure: give "parent" to move it (with everything in it) under another branch, or parent "" for the top level. "to_page" moves it to another page. Example: to group channels by category, add a branch per category, then move each channel under one.',
    inputSchema: { type: 'object', required: ['page', 'branch'], properties: { page: { type: 'string' }, branch: { type: 'string' }, title: { type: 'string' }, tag: { type: 'string' }, parent: { type: 'string' }, from_item: { type: 'string', description: 'Item id the branch should grow out of; "" to hang it under the whole card again.' }, to_page: { type: 'string' }, position: { type: 'number', description: '1-based place among its siblings.' }, app: { type: 'string', description: APP_HINT }, app_domain: { type: 'string', description: DOM_HINT }, agent: { type: 'string' }, confirmed: CONF } },
    run(a, b) {
      ok(b, a);
      const p = pageOrThrow(b, a.page), br = branchOrThrow(p, a.branch);
      const q = a.to_page ? pageOrThrow(b, a.to_page) : p, src = a.from_item ? sourceOrThrow(b, q, a.from_item) : null;
      if (src || a.parent !== undefined || a.to_page || a.position != null) {
        let par = null;
        if (src) par = src.b;
        else if (a.parent) par = branchOrThrow(q, a.parent);
        else if (a.parent === undefined && !a.to_page) walk(p.br, (x, up) => { if (x === br) par = up || null; });
        let inside = false;
        if (par) walk([br], (x) => { if (x === par) inside = true; });
        if (inside) throw new Error('A branch cannot move under itself.');
        if (a.parent !== undefined || a.to_page) delete br.from;
        detach(p, br.id);
        place(par ? (par.kids = par.kids || []) : q.br, br, a.position);
      }
      if (src) br.from = src.it.id; else if (a.from_item === '') delete br.from;
      if (a.title) br.title = a.title;
      if (a.tag !== undefined) br.tag = a.tag;
      setApp(br, a);
      log(b, a.agent || 'AI', K('changed the branch “{x}”'), { x: br.title }, p.id);
      commit(b);
      return `Updated: ${br.title} [${br.id}]`;
    }
  },
  {
    name: 'move_item',
    description: 'Move an item to another branch (and page).',
    inputSchema: { type: 'object', required: ['id', 'branch'], properties: { id: { type: 'string' }, page: { type: 'string', description: 'Target page. Omit for the same page.' }, branch: { type: 'string' }, agent: { type: 'string' }, confirmed: CONF } },
    run(a, b) {
      ok(b, a);
      const f = findItem(b, a.id);
      if (!f) throw new Error('Item not found: ' + a.id);
      const q = a.page ? pageOrThrow(b, a.page) : f.p, br = branchOrThrow(q, a.branch);
      // Branches growing out of this item move along with it.
      const along = (f.b.kids || []).filter((k) => k.from === a.id);
      let inside = false;
      walk(along, (x) => { if (x === br) inside = true; });
      if (inside) throw new Error('An item cannot move into a branch that grows from it.');
      if (br !== f.b) along.forEach((k) => { detach(f.p, k.id); (br.kids = br.kids || []).push(k); });
      f.b.items.splice(f.b.items.indexOf(f.it), 1);
      placeTodo(br, f.it);
      log(b, a.agent || 'AI', K('moved “{x}” to {y}'), { x: f.it.x, y: br.title }, q.id, f.it.id);
      commit(b);
      return `Moved: ${f.it.x} → ${q.title} › ${br.title}`;
    }
  },
  {
    name: 'delete_branch',
    description: 'Delete a branch with everything in it, by its id or its exact title. Ask the user first, then pass confirmed:true.',
    inputSchema: { type: 'object', required: ['page', 'branch', 'confirmed'], properties: { page: { type: 'string' }, branch: { type: 'string' }, confirmed: CONF, agent: { type: 'string' } } },
    annotations: { destructiveHint: true },
    run(a, b) {
      sure(b, a);
      const p = pageOrThrow(b, a.page), br = branchOrThrow(p, a.branch, true);
      detach(p, br.id); board.tidy(b);
      log(b, a.agent || 'AI', K('deleted the branch “{x}” from {y}'), { x: br.title, y: p.title }, p.id);
      commit(b);
      return 'Deleted: ' + br.title;
    }
  },
  {
    name: 'delete_page',
    description: 'Delete a page with everything in it, by its id or its exact title. Ask the user first, then pass confirmed:true.',
    inputSchema: { type: 'object', required: ['page', 'confirmed'], properties: { page: { type: 'string' }, confirmed: CONF, agent: { type: 'string' } } },
    annotations: { destructiveHint: true },
    run(a, b) {
      sure(b, a);
      const p = pageOrThrow(b, a.page, true);
      b.pages.splice(b.pages.indexOf(p), 1); board.tidy(b);
      log(b, a.agent || 'AI', K('deleted the page “{x}”'), { x: p.title }, null);
      commit(b);
      return 'Deleted: ' + p.title;
    }
  },
  {
    name: 'get_guide',
    description: 'How to work with Arktrak and this user. Read it once per session before your first write. Topics: use (default), ask (how to ask with clickable choices and where suggestions come from), setup (first run), tour (introducing the app), design (making any custom look or view).',
    inputSchema: { type: 'object', properties: { topic: { type: 'string', enum: Object.keys(guide.TOPICS), default: 'use' } } },
    annotations: { readOnlyHint: true },
    run(a) {
      const t = guide.TOPICS[a.topic || 'use'];
      if (!t) throw new Error('Topics: ' + Object.keys(guide.TOPICS).join(', '));
      return a.topic ? t : t + '\n\n' + guide.TOPICS.ask + '\n\nOther topics: setup, tour, design.';
    }
  },
  {
    name: 'remember', mayBeEmpty: ['value'],
    description: 'Save a lasting preference of this user in Arktrak\'s own memory (one or two sentences, no secrets). get_board returns all of them. Keys in use: suggestion_sources, second_brain, structure, calendar, style. Add others as needed. Empty value forgets the key.',
    inputSchema: { type: 'object', required: ['key', 'value'], properties: { key: { type: 'string' }, value: { type: 'string' } } },
    run(a) {
      const old = Object.hasOwn(board.get('memory.json'), a.key), k = old ? a.key : String(a.key || '').trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '_').replace(/^_+|_+$/g, '').slice(0, 40);
      if (!k) throw new Error('key needs letters or digits.');
      board.update('memory.json', (mem) => { if (a.value) mem[k] = a.value.slice(0, 600); else delete mem[k]; });
      return a.value ? 'Saved: ' + k : 'Forgotten: ' + k;
    }
  },
  {
    name: 'ask_user',
    description: 'Ask the user a question as clickable choices in the Arktrak window and wait up to 45 seconds for the answer. The window always adds "write my own"; it shows one question at a time. See get_guide topic "ask".',
    inputSchema: {
      type: 'object', required: ['question', 'options'],
      properties: {
        question: { type: 'string', description: 'One short question, in the user\'s language.' },
        options: { type: 'array', minItems: 2, maxItems: 6, items: { type: 'object', required: ['label'], properties: { label: { type: 'string' }, detail: { type: 'string', description: 'One short line.' }, source: { type: 'string', description: 'Where the suggestion comes from: Arktrak, the name of their second brain, or Personal intelligence (in the user\'s language).' } } } },
        multi: { type: 'boolean', description: 'Allow picking several.' }, agent: { type: 'string' }
      }
    },
    async run(a) {
      const opts = (a.options || []).slice(0, 6).map((o) => (typeof o === 'string' ? { label: o } : { label: String(o.label || ''), detail: String(o.detail || ''), source: String(o.source || '') })).filter((o) => o.label);
      if (!a.question || opts.length < 2) throw new Error('question and at least 2 options are required.');
      const id = newId('q');
      board.ask({ id, q: a.question, opts, multi: !!a.multi, by: a.agent || 'AI', at: Date.now() });
      return answerOf(id, +process.env.ARKTRAK_ASK_MS || 45000);
    }
  },
  {
    name: 'get_answer',
    description: 'Check again for the answer to an ask_user question that had none yet.',
    inputSchema: { type: 'object', required: ['id'], properties: { id: { type: 'string' } } },
    annotations: { readOnlyHint: true },
    async run(a) {
      if (!board.get('answer.json')[a.id] && !board.waiting().some((q) => q.id === a.id)) throw new Error('There is no open question with this id: ' + a.id);
      return answerOf(a.id, +process.env.ARKTRAK_ASK_MS || 20000);
    }
  },
  {
    name: 'set_view',
    description: 'Change how the window looks: design (id from list_designs), look (simple or detailed), finished items, sidebar, app logos, window language, which tabs are there and in what order, or the open view. "autopilot" is the user\'s Autopilot switch (you keep the board up to date by yourself); turning it on needs their yes and confirmed:true. The automation level can only be changed by the user.',
    inputSchema: { type: 'object', properties: { design: { type: 'string' }, look: { type: 'string', enum: ['simple', 'detailed'] }, show_done: { type: 'boolean' }, sidebar: { type: 'boolean' }, app_logos: { type: 'boolean' }, autopilot: { type: 'boolean' }, confirmed: CONF, view: { type: 'string', description: 'tree, dash, table, cal, or the id of a view the design adds.' },
      tabs: { type: 'array', items: { type: 'string' }, description: 'The tabs to show, in this order, by view id. Ones left out of tree, dash, table and cal are hidden; they can come back any time.' },
      language: { type: 'string', enum: Object.keys(LANGS), description: 'Language of the window itself.' } } },
    run(a, b) {
      if (a.design) {
        const t = [...guide.DESIGNS, ...board.themes()].find((x) => x.id === a.design || norm(x.name) === norm(a.design));
        if (!t) throw new Error('Design not found: ' + a.design + '. See list_designs.');
        b.theme = t.id;
      }
      // A design with code may bring views of its own; otherwise these four are all there is.
      const own = board.themes().some((t) => t.id === b.theme && t.js), odd = [a.view, ...(a.tabs || [])].filter((v) => v && !VIEWS.includes(v));
      if (odd.length && !own) throw new Error('No such view: ' + odd.join(', ') + '. Views: ' + VIEWS.join(', '));
      if (a.autopilot && a.confirmed !== true) throw new Error('Ask the user before turning on Autopilot; if they agree, pass confirmed:true.');
      if (a.autopilot !== undefined) b.pilot = !!a.autopilot;
      if (a.look) b.simple = a.look !== 'detailed';
      if (a.show_done !== undefined) b.done = !!a.show_done;
      if (a.sidebar !== undefined) b.side = !!a.sidebar;
      if (a.app_logos !== undefined) b.icons = !!a.app_logos;
      if (a.view) b.goto = { view: a.view, at: Date.now() };
      if (Array.isArray(a.tabs) && a.tabs.length) { b.tabs = a.tabs.map(String); b.tabsOff = VIEWS.filter((k) => !b.tabs.includes(k)); }
      if (a.language) { if (!LANGS[a.language]) throw new Error('Languages: ' + Object.keys(LANGS).join(', ')); board.patch('settings.json', { lang: a.language }); }
      commit(b);
      const t = board.themes().find((x) => x.id === b.theme);
      return 'View updated.' + (t && t.js && !t.trusted ? ' This design has code: until the user approves it once in Settings › Design, only its colours and styles apply.' : '');
    }
  },
  {
    name: 'list_designs',
    description: 'List the built-in designs and the user\'s own.',
    inputSchema: { type: 'object', properties: {} },
    annotations: { readOnlyHint: true },
    run(a, b) {
      return [...guide.DESIGNS, ...board.themes()].map((t) => `- ${t.id}: ${t.name}. ${t.description || ''}${t.custom ? ' (the user\'s own)' : ''}${t.id === b.theme ? ' ← in use' : ''}`).join('\n');
    }
  },
  {
    name: 'get_design',
    description: 'Read the full source of any design, built-in or the user\'s own: theme.json, theme.css, theme.js. Use it to see what a design does before changing one part of it. part "app_css" returns the app\'s own stylesheet (long), with every class you can restyle.',
    inputSchema: { type: 'object', required: ['id'], properties: { id: { type: 'string', description: 'Id or name from list_designs.' }, part: { type: 'string', enum: ['design', 'app_css'], default: 'design' } } },
    annotations: { readOnlyHint: true },
    run(a) {
      if (a.part === 'app_css') return fs.readFileSync(path.join(__dirname.replace('app.asar.unpacked', 'app.asar'), '..', 'src', 'app.css'), 'utf8');
      const d = source(a.id), out = ['theme.json', JSON.stringify(d.theme, null, 1)];
      for (const k of ['css', 'js']) out.push('', 'theme.' + k, d[k] || '(none)');
      return out.join('\n');
    }
  },
  {
    name: 'save_design',
    description: 'Create or change a custom design. To adjust a ready design, give base (its id) and only what differs: everything else is copied from it. On an existing design, "theme" is merged (null removes a key) and "edits" replaces single pieces of css or js, so small changes stay small. Read get_guide topic "design" first. It appears at once in the user\'s design list.',
    inputSchema: {
      type: 'object', required: ['id'],
      properties: {
        id: { type: 'string', description: 'Lowercase letters, digits and hyphens. Built-in ids are taken; pick a new one.' },
        base: { type: 'string', description: 'Design to start from, built-in or the user\'s own. Only for a new id.' },
        theme: { type: 'object', description: 'theme.json, or only the keys that change (vars and motion are merged key by key).' },
        css: { type: 'string', description: 'Whole theme.css.' }, js: { type: 'string', description: 'Whole theme.js.' },
        edits: { type: 'array', items: { type: 'object', required: ['file', 'find', 'replace'], properties: { file: { type: 'string', enum: ['css', 'js'] }, find: { type: 'string', description: 'Exact text that occurs once.' }, replace: { type: 'string' } } } }
      }
    },
    run(a) {
      if (!board.okTheme(a.id) || guide.DESIGNS.some((t) => t.id === a.id)) throw new Error('This id cannot be used, choose another: ' + a.id);
      const dir = board.inRoot('themes', a.id), old = fs.existsSync(path.join(dir, 'theme.json'));
      if (old && a.base) throw new Error('This id already exists. base is only for a new design.');
      if (!old && !a.base && !a.theme) throw new Error('A new design needs theme or base.');
      const d = old ? source(a.id) : a.base ? source(a.base) : { theme: {}, css: '', js: '' };
      const t = merge(d.theme, a.theme || {}), trusted = old && board.themes().some((x) => x.id === a.id && x.js && x.trusted);
      if (!old && a.base && !(a.theme && a.theme.name)) t.name = d.theme.name + ' 2';
      delete t.id;
      const now = { css: a.css !== undefined ? a.css : d.css, js: a.js !== undefined ? a.js : d.js };
      for (const e of a.edits || []) {
        const n = e.find ? (now[e.file] || '').split(e.find).length - 1 : 0;
        if (typeof e.replace !== 'string') throw new Error('Every edit needs file, find and replace.');
        if (n !== 1) throw new Error(`Found ${n} times in theme.${e.file}, must be exactly 1: ${String(e.find).slice(0, 80)}`);
        now[e.file] = now[e.file].replace(e.find, () => e.replace);
      }
      // Images, fonts and other files next to the base design come along.
      if (!old && d.dir) fs.cpSync(d.dir, dir, { recursive: true });
      fs.mkdirSync(dir, { recursive: true });
      for (const k of ['css', 'js']) if (now[k] || fs.existsSync(path.join(dir, 'theme.' + k))) fs.writeFileSync(path.join(dir, 'theme.' + k), now[k] || '');
      board.writeJson(path.join(dir, 'theme.json'), t);
      const ask = trusted && !board.themes().some((x) => x.id === a.id && x.trusted);
      return `Saved: ${dir}. To show it: set_view {"design":"${a.id}"}.` + (ask ? ' Its code changed, so it runs again only after the user approves it in Settings › Design. Tell them.' : '');
    }
  },
  {
    name: 'list_boards',
    description: 'List the user\'s boards. All other tools work on the open one.',
    inputSchema: { type: 'object', properties: {} },
    annotations: { readOnlyHint: true },
    run() { return board.list().map((x) => `- ${x.name} [${x.file}] · ${x.bad ? 'DAMAGED, could not be read; nothing in it was changed' : `${x.pages} pages, ${x.open} open tasks`}${x.active ? ' ← open' : ''}`).join('\n') || 'No board yet; the first write creates one.'; }
  },
  {
    name: 'open_board',
    description: 'Switch to another board, by name or file from list_boards.',
    inputSchema: { type: 'object', required: ['board'], properties: { board: { type: 'string' } } },
    run(a) {
      const l = board.list(), x = match(l.map((i) => ({ id: i.file, title: i.name })), a.board, true);
      if (!x) throw new Error('Board not found: ' + a.board + '. See list_boards.');
      board.open(x.id);
      return 'Opened: ' + x.title;
    }
  },
  {
    name: 'create_board',
    description: 'Create a new board and open it, or import a board file from a path (it is copied, the original stays). Use separate boards for separate worlds, e.g. work and private; otherwise use pages.',
    inputSchema: { type: 'object', required: ['name'], properties: { name: { type: 'string' }, from_file: { type: 'string', description: 'Full path of an existing board .json.' } } },
    run(a) {
      const b = board.read(); // a damaged board must not keep the user from starting another one
      if (b) need(b);
      const data = a.from_file ? board.readJson(a.from_file) : null;
      if (a.from_file && !data) throw new Error('The file could not be read: ' + a.from_file);
      return 'Board ready and open: ' + a.name + ' [' + board.add(a.name, data, { name: String(a.name).slice(0, 40) }) + ']';
    }
  },
  {
    name: 'finish_setup',
    description: 'Mark first setup as done, so it is never offered again.',
    inputSchema: { type: 'object', properties: {} },
    run() { board.patch('settings.json', { setup: true }); return 'Setup done.'; }
  },
  {
    name: 'focus',
    description: 'Show a page (and optionally zoom to one branch) on the user\'s screen, e.g. when they say "zoom in on YouTube". Does not change data.',
    inputSchema: { type: 'object', required: ['page'], properties: { page: { type: 'string' }, branch: { type: 'string' } } },
    run(a, b) {
      const p = pageOrThrow(b, a.page);
      const br = a.branch ? branchOrThrow(p, a.branch) : null;
      b.focus = { page: p.id, b: br ? br.id : null, at: Date.now() };
      commit(b);
      return 'Now on screen: ' + p.title + (br ? ' › ' + br.title : '');
    }
  }
];

const INSTRUCTIONS = 'Arktrak is the user\'s visual task board: you write, they watch. If get_board says Autopilot is on, keep it up to date by yourself while you work with them, without asking: add what they are doing and what is next, complete what is finished. If it is off, write when they ask. At the start of a session call get_board (it returns their saved preferences) and, if you have not read it yet, get_guide. If get_board says setup is not done, or the user asks you to connect to Arktrak, run get_guide topic "setup". Ask with clickable choices (ask_user). Respect the automation level. Write in the user\'s language.';

process.stdout.on('error', () => process.exit(0)); // the client is gone
function send(msg) { process.stdout.write(JSON.stringify(msg) + '\n'); }

// The schema an AI sees is also what its call is checked against. Small slips ("3" for 3) are put right.
function checked(t, args) {
  if (!args || typeof args !== 'object' || Array.isArray(args)) throw new Error('arguments must be an object.');
  const s = t.inputSchema, a = {};
  for (let [k, v] of Object.entries(args)) {
    const p = s.properties[k], want = p && p.type;
    if (!want || v === null || v === undefined) continue;
    if (want === 'string' && typeof v === 'number') v = String(v);
    if (want === 'number' && typeof v === 'string' && v.trim()) v = +v;
    if (want === 'boolean' && /^(true|false)$/.test(v)) v = String(v) === 'true';
    if (want === 'array' ? !Array.isArray(v) : want === 'object' ? typeof v !== 'object' || Array.isArray(v) : typeof v !== want || v !== v) throw new Error(`${k} must be ${/^[ao]/.test(want) ? 'an' : 'a'} ${want}.`);
    if (want === 'string' && k !== 'css' && k !== 'js') v = v.trim();
    if (p.enum && !p.enum.includes(v)) throw new Error(`${k} must be one of: ${p.enum.join(', ')}`);
    a[k] = v;
  }
  for (const k of s.required || []) if (a[k] === undefined || (typeof a[k] === 'string' && !a[k].trim() && !(t.mayBeEmpty || []).includes(k))) throw new Error(`${t.name} needs ${k}.`);
  return a;
}
// Everything that writes runs alone, also across the window and other AIs. Waiting for an answer holds nobody up.
const run = (t, args) => { const a = checked(t, args), go = () => t.run(a, t.run.length > 1 ? load() : null); return t.run.constructor.name === 'AsyncFunction' || (t.annotations || {}).readOnlyHint ? go() : board.lock(go); };

async function handle(m) {
  if (!m || typeof m !== 'object' || Array.isArray(m)) return send({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid request: one JSON-RPC object per line' } });
  if (m.id === undefined || m.id === null) return; // notification
  const done = (result) => send({ jsonrpc: '2.0', id: m.id, result });
  const err = (code, message) => send({ jsonrpc: '2.0', id: m.id, error: { code, message } });
  switch (m.method) {
    case 'initialize': {
      // Lets the window show "connected: Codex".
      const ci = (m.params && m.params.clientInfo) || {};
      try { board.patch('agents.json', { [String(ci.title || ci.name || 'AI').slice(0, 40)]: Date.now() }); } catch (e) {}
      return done({
        protocolVersion: (m.params && m.params.protocolVersion) || '2025-06-18',
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'arktrak', title: 'Arktrak', version: VERSION },
        instructions: INSTRUCTIONS
      });
    }
    case 'ping':
      return done({});
    case 'tools/list':
      return done({ tools: TOOLS.map(({ name, description, inputSchema, annotations }) => ({ name, description, inputSchema, ...(annotations ? { annotations } : {}) })) });
    case 'tools/call': {
      const t = TOOLS.find((x) => x.name === (m.params && m.params.name));
      if (!t) return err(-32602, 'Unknown tool: ' + (m.params && m.params.name));
      try {
        const text = await run(t, m.params.arguments === undefined || m.params.arguments === null ? {} : m.params.arguments);
        return done({ content: [{ type: 'text', text }] });
      } catch (e) {
        return done({ content: [{ type: 'text', text: e.message }], isError: true });
      }
    }
    default:
      return err(-32601, 'Method not found: ' + m.method);
  }
}

// Shell use, for agents that have not loaded the MCP server yet: server.js tools | server.js call <tool> [json | @file | -]
async function cli([cmd, name, arg]) {
  if (cmd === 'tools') {
    return TOOLS.map((t) => `${t.name}(${Object.keys(t.inputSchema.properties).map((k) => k + ((t.inputSchema.required || []).includes(k) ? '' : '?')).join(', ')})\n  ${t.description}`).join('\n');
  }
  const t = TOOLS.find((x) => x.name === name);
  if (cmd !== 'call' || !t) throw new Error('Usage: server.js tools | server.js call <tool> [json | @file | -]');
  const raw = !arg ? '{}' : arg === '-' ? fs.readFileSync(0, 'utf8') : arg[0] === '@' ? fs.readFileSync(arg.slice(1), 'utf8') : arg;
  return run(t, JSON.parse(raw.replace(/^\uFEFF/, '')));
}

if (process.argv.length > 2) {
  cli(process.argv.slice(2)).then((x) => console.log(x), (e) => { console.error(e.message); process.exitCode = 1; });
} else {
  let buf = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => {
    buf += chunk;
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const raw = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!raw) continue;
      let m;
      try { m = JSON.parse(raw); } catch (e) { send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }); continue; }
      handle(m).catch((e) => { if (m && m.id != null) send({ jsonrpc: '2.0', id: m.id, error: { code: -32603, message: String(e.message || e) } }); });
    }
  });
  // Not process.exit(): what is still being written to the pipe would be cut off.
  process.stdin.on('end', () => { process.exitCode = 0; });
}
