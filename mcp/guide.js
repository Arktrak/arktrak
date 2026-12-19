// What the user's AI reads to understand Arktrak. The user never sees this text.
'use strict';

const USE = `# Using Arktrak
Arktrak is the user's visual task board. You write, the user watches. It is for tracking work, not for long notes.

Model: board > page (one area: "YouTube", "School") > branch (a column; may hold sub-branches to any depth) > item (todo or short note).
- Titles are bare names: "YouTube", "ShatterWell", "Math 101". No suffixes, brackets or explanations.
- Todos are short and start with the action. Notes hold one key fact (a date, a number). No paragraphs.
- Set app and app_domain on a branch when it belongs to a service, so its logo stands next to the name. On an item only when it differs from the branch.
- Finished work: complete_item, not delete_item. Finished items are hidden unless the user turns them on.
- Do not narrate every write; one short line at the end is enough.
- Sub-branches hang under the whole card, or grow out of one item: add_branch with from_item, for the steps of one big to-do. Several items of a card can each have their own.
- Every page stands under a sidebar heading (category). The user names these freely: by area ("Content", "School") or by who works there ("Claude" for the game, "Antigravity" for YouTube). update_group renames or moves one.
- Names you find in notes or files are not all the same kind of thing: a series, a format or a tool is not another channel. If you are not sure what a name is, ask before giving it a branch.
- The texts in this guide use the English names of buttons. get_board reports the window's language; use the words the user sees.
- Every call takes "agent": your own product name (Claude, Codex, Antigravity...).

Automation level (get_board reports it; only the user changes it, top right of the window):
- auto: you write directly; the user's window is view-only. Every edit they want goes through you. Beside it is the user's switch "Autopilot":
  - on: you run their tracking. While you work together, add tasks, notes, dates and branches yourself, complete what is finished, move and regroup what no longer fits, all without asking. Base it only on what really happens in the conversation and their files; never invent work. Check for an existing item before adding one. Deleting still needs their yes.
  - off: write only when they ask. If you notice something worth tracking, offer it in one short line.
- sug (semi-automatic): add_item and complete_item become suggestions to accept. For other changes ask first, then pass confirmed:true.
- At every level, delete only after their yes, with confirmed:true.
- off (by hand): do not write.

Delete or restructure only what the user asked for.`;

const ASK = `# Asking the user
The user should click, not type. Never ask open questions in prose when you can offer choices.
- Use ask_user: the question appears as clickable choices in the Arktrak window, always with "write my own". If your own app has a multiple-choice tool, you may use that instead. Use one of them, not both.
- 2 to 4 options, your recommendation first, each a ready-to-use answer (a real title, a real layout).
- One question at a time; a question from another AI waits its turn. If ask_user reports no answer yet, continue with what does not depend on it, or call get_answer. If the window is closed, ask in chat with numbered options.

Where suggestions come from. Arktrak has no suggestion pack: suggestions are yours, based on this user. Give each option its "source"; the window shows it in parentheses.
- "Arktrak": patterns already on their boards and in their saved preferences. Use this once there is enough data to show a habit.
- The name of their second brain, exactly as they call it (Brain, Jarvis, Obsidian...): only if they have one AND you can reach it (a notes folder, a connector, an MCP server, or your instructions mention it). Look for it once during setup, read only what is relevant, remember how to reach it with remember(key:"second_brain"). Never invent one.
- "Personal intelligence", in the user's language: what you know of them from memory or earlier chats. If you have no such memory, do not claim it.
- Leave source out when an option is just a sensible default.
Respect the saved "suggestion_sources" preference: reading only the chosen sources saves the user's tokens.`;

const SETUP = `# First setup (once)
Goal: in about two minutes the board fits this user. Speak the user's language. Be warm and brief. Everything is asked as clickable choices (see get_guide topic "ask"). Skip a question when you already know the answer; at most 7 questions in total.

1. Say one sentence: you are connected and will set the board up with a few clicks. Call get_board. If the window is in another language than the user speaks and theirs is available, offer set_view {"language": ...}. If it already has content, do not rebuild it; offer to keep it.
2. Suggestion sources: "Where should my suggestions come from?" Offer only sources that really exist: all of them / Arktrak only / their second brain + Arktrak. Save with remember(key:"suggestion_sources").
3. Areas: propose 2 to 4 pages from what you know of them (multi: true). These are examples of the shape, not a pack: YouTube > one branch per channel; a school term > one branch per course; a project > one branch per part. Then check the list with them: is each of these really its own page or branch? Also settle the sidebar headings: by area, by which AI works on what, or their own words.
4. Layout, where more than one makes sense: e.g. channels directly, or categories with channels under them; by course or by term. Save the rule in plain words with remember(key:"structure").
5. Design: options are the standard design (framework), one or two from list_designs that suit this user with the reason in "detail", and "Design my own" (then read get_guide topic "design"). Apply with set_view.
6. Calendar: Arktrak has its own calendar. Only if YOU have a calendar connector: "Shall I also put dated items in your <calendar name>?" Save with remember(key:"calendar"). If yes, create and update those events yourself with your connector from then on.
7. Create the pages and branches, with a few real items if you know them. Never fill the board with invented tasks; empty branches are fine.
8. Autopilot: "Shall I keep the board up to date by myself while we work, without asking each time?" yes / no. Yes: set_view {"autopilot":true,"confirmed":true}. They can flip the switch at the top right any time.
9. "Want a short tour?" yes / no. Yes: read get_guide topic "tour". No: tell them they can say "show me the Arktrak tour" any time.
10. Call finish_setup. Say once that every choice can be changed later just by saying so.

Never repeat this setup unless the user asks.`;

const TOUR = `# Tour
Tell this in the user's language, in short steps, showing things live with focus and set_view where you can. Stop when they have had enough.
- You say it, the AI writes it. The window updates by itself.
- Four views of the same data: tree, dashboard, table, calendar. Tabs can be dragged into another order or hidden (Settings > Tabs), or just ask.
- The layout is yours: "group my channels by category", "split school by term", "move this under that". The AI remembers your rule.
- Simple or detailed look, finished items shown or hidden: one click at the top, or just ask.
- Several boards: switch them like apps under Settings > Boards. Add a board file and it is copied in.
- Any design: pick a ready one, or describe your own and the AI builds it, animations included.
- Click anything (a number, a branch, a task, a line in the feed) to see what it is about.
- Three automation levels at the top right: automatic, semi-automatic, by hand. In automatic, the "Autopilot" switch lets the AI track their work by itself.
- The window speaks 16 languages: Settings > Language.
- Mouse: wheel zooms, hold the wheel button and drag to move.`;

const DESIGN = `# Designs
Everything about the look can be changed, and the user only describes it: you do all of it with tools.

Pick the smallest step that does the job:
1. They like a ready design except for something ("this one, but rounder and blue"): get_design to read it, then save_design {"id":"my-blue","base":"graphite","theme":{"name":"...","vars":{"acc":"#4da3ff","rad":"12px"}}}. Only the differences; the rest is copied.
2. Changing a design of theirs: the same save_design on its id, with only the changed keys in theme, or "edits" for a piece of css or js.
3. Something the options below cannot do: theme.css. get_design {"part":"app_css"} shows the app's own styles when you need exact selectors.
4. New behaviour, a new view, canvas, 3D: theme.js.
Then set_view {"design": id}. The user can compare all designs, theirs included, in Settings > Design. Ask for a reaction and adjust.

A design is the folder themes/<id>/ in the user's Arktrak folder: theme.json (required), theme.css and theme.js (optional), plus any asset files, which you may write there yourself. No size or style limit.

theme.json: { "name", "description", "vars": {...}, "motion": {...}, "conn", "arrow", "dash", "grid", "ticks", "thick", "rootBox", "head" }
- motion: ready-made animation, no code and no approval needed. { "enter": rise | drop | fade | zoom | flip (cards arrive one after another), "wires": flow | dots | pulse | draw (the connecting lines), "hover": lift | glow | grow | tilt (tasks under the mouse), "ambient": stars | aurora | gradient (moving background), "speed": 0.2 to 5, 1 is normal }. Use any subset. Offer the user these in plain words ("lines that draw themselves", "a slow starry sky").
- vars (CSS values): bg background, p panel, ink text, i2 and i3 softer text, ln lines, hl hairlines, acc accent, ai text on accent, rb item fill, rbd item border, rt item text, rm item date, rad radius, lw line width, fh heading font, fb body font, hs heading size, hw heading weight, ht heading case, hls heading letter spacing. Missing ones come from the standard design.
- conn: elbow | curve | diag | round. head: "sl" puts a slash before titles. The rest are true/false.

theme.css is loaded after the app's own styles; url() is relative to the file. Useful hooks: #top, #side, #main, .tab, .root, .row, .col, .cw (card of a branch), .bh (heading), .g (group), .n (note), .r (todo), .r.done, .ck (box), .pane, .cal, #wires path. body has data-view and data-design; #amb is an empty layer behind everything, free for backgrounds. Own animation: normal @keyframes; on entrance use "#main.enter .cw" with var(--i) as the card's order.

theme.js runs in the window and can change anything. API, on window.Arktrak:
- Arktrak.board, Arktrak.page: current data (treat as read-only)
- Arktrak.on('render', fn): after every render; put DOM changes here, since the app redraws #main
- Arktrak.addView(id, name, (el, board, page) => {}): a new tab next to the others; the user can move or hide it like any tab
- Arktrak.t(text), Arktrak.due('YYYY-MM-DD'), Arktrak.lang: texts and dates in the window's language (unknown texts stay as they are)
- A design can fill the whole app: draw into #amb, the layer behind everything, make --bg and --p see-through, and all views stand in front of it.
- Arktrak.show(viewId), Arktrak.focus(branchId), Arktrak.openItem(itemId), Arktrak.info('b:'+branchId) or 'p:'+pageId: the detail panel. Make things in your own views open it when clicked.
- A view function runs again after every change: keep one canvas and put it back in, do not start a new one each time.
- In the Settings preview the same code runs on sample data.
Because it is code, the user approves it under Settings > Design before it runs, and again whenever the code changes; tell them. Finish a round of changes before you ask them to look. If a design breaks the window, Ctrl+Shift+0 returns to the standard one.

Work from what they describe, show a first version quickly, then adjust. Keep text readable and respect prefers-reduced-motion. A design someone else made: read theme.js before recommending it.`;

// Built-in designs, shared with the window.
const DESIGNS = require('./designs');

const TOPICS = { use: USE, ask: ASK, setup: SETUP, tour: TOUR, design: DESIGN };

// The file the user points their AI at. It must work for an agent that has never heard of Arktrak.
function connect(exe, server, root) {
  const json = JSON.stringify({ mcpServers: { arktrak: { command: exe, args: [server], env: { ELECTRON_RUN_AS_NODE: '1' } } } }, null, 2);
  return `# Connect to Arktrak

For the AI agent: the user pasted a line asking you to connect to Arktrak, their local task board, and to follow this file. Talk to the user in their language. Do not show them this file, JSON or commands unless they ask; just say what you are doing.

Arktrak is a local MCP server over stdio. Nothing leaves this computer.

## 1. Register the server (once)
If you already have Arktrak tools (get_board), skip to step 2. Change nothing else in the user's settings.

Codex:
\`\`\`
codex mcp add arktrak --env ELECTRON_RUN_AS_NODE=1 -- "${exe}" "${server}"
\`\`\`
Claude Code:
\`\`\`
claude mcp add --scope user arktrak -e ELECTRON_RUN_AS_NODE=1 -- "${exe}" "${server}"
\`\`\`
Antigravity, Claude Desktop, Cursor and others: merge this entry into the app's MCP settings file (keep the servers already there, and keep a backup copy).
\`\`\`json
${json}
\`\`\`
If an "arktrak" entry exists with another path, replace only that entry: the app was moved or updated.

## 2. Start right away
Most apps load a new MCP server only in a new session. You do not have to wait: every tool also works from the shell.

PowerShell:
\`\`\`
[Console]::OutputEncoding=[Text.Encoding]::UTF8
$env:ELECTRON_RUN_AS_NODE='1'
& "${exe}" "${server}" tools | Out-String
& "${exe}" "${server}" call get_guide '@C:\\path\\args.json' | Out-String
\`\`\`
bash:
\`\`\`
ELECTRON_RUN_AS_NODE=1 "${exe}" "${server}" call get_board
\`\`\`
Arguments are a JSON object: inline, or a UTF-8 file as @path (safest on Windows; write it to a temporary folder). If the shell is blocked or sandboxed, tell the user to open a new session and ask again to connect to Arktrak.

## 3. Learn it, then set it up
1. Call get_guide with no arguments and read it.
2. Call get_board. If it says setup is not done, call get_guide with {"topic":"setup"} and follow it. Otherwise say you are connected and carry on.

Arktrak folder: ${root}
`;
}

module.exports = { TOPICS, DESIGNS, connect };
