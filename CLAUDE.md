# Arktrak, notes for AI coding agents

A task board written by the user's own AI over MCP and watched by the user. Read `README.md` for the layout and `ROADMAP.md` for the principles.

## Rules

- Everything in the repository is in English. User-facing text goes through `_('…')` or `K('…')` (`data-t` in HTML) and needs a translation in every file in `locales/`; `npm test` checks it.
- No personal data, no sample board in the app, no third-party logos in the repository.
- Tests must never show a window or take focus: `test/hidden.cjs` takes care of that.
- The packaged app unpacks only `mcp/`, so the server may only require files from that folder, and no dependencies.

## Good to know

- `S` in `src/app.js` is the open board. `save()` writes it; `rev` protects newer AI writes. When an AI was faster, `redo()` makes the user's edit again on the AI's board.
- Read, change and write files in the data folder only inside `board.lock()` (or `board.update()`), never across a wait. A damaged file is put aside or reported, never overwritten.
- Server tools are checked against their own `inputSchema` before they run. Deleting needs an exact name or id and `confirmed`.
- Trust in a design's code is a fingerprint of its files (`board.codeOf`), not its name.
- What points to something else (suggestions, links, reminders, `from`) is put right by `board.tidy()` on every server write.
- Never redraw while the mouse button is down, the click would be lost: `later()`. A form writes only the fields the user changed (`mod()`).
- A redraw never moves what the user is looking at: `hold()` and `putBack()` for the tree, `still()` for the other views.
- Everything clickable explains itself in the right panel (`INFO`).
- Automatic is view-only; semi-automatic and manual can be edited (`RO()`).
- Use logical CSS (`margin-inline-start`), so right-to-left languages mirror. The tree itself stays left to right.
- A branch can grow from the card above it or from one item (`from`).
- Tests: `test/app.mjs` starts the hidden app and connects AIs (`withApp`, `connect`); `test/all.mjs` runs every suite, at most four windows at once (`withApp` waits its turn). `test/random-test.mjs` clicks and writes at random for a minute (`ARKTRAK_MINUTES`, `ARKTRAK_SEED`) and compares window and file; run it after larger changes. `ARKTRAK_APP=<path>/resources/app.asar npm test` tests a built package with its own server.
- Environment for tests: `ARKTRAK_HOME` (data folder), `ARKTRAK_BOARD`, `ARKTRAK_DESKTOP`, `ARKTRAK_ASK_MS`.
- Releases: make a draft release `v<version>`, run the `Package` workflow (`.github/workflows/package.yml`), test the files it attaches, then publish.
