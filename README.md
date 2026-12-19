<div align="center">

<img src="docs/media/icon.svg" width="72" alt="">

# Arktrak

### Your AI keeps the board. You just look.

A visual task board that Claude, Codex or any other MCP client keeps up to date for you.

**[Download for Windows](../../releases/latest/download/Arktrak-Setup.exe)** · [Website](https://arktrak.github.io/arktrak/) · [How it is built](#how-it-is-built)

<img src="docs/media/live.gif" width="860" alt="A sentence is typed, then an AI fills an empty board with branches, tasks and dates.">

</div>

You already tell your AI what you are working on. Arktrak gives it a place to write that down: it adds what is next, ticks off what is done, and you see it live.

1. **Install it.** No administrator rights, no account.
2. **Paste one line** into your AI. It connects itself.
3. **Click its questions.** It builds the board with you.

## Four views of the same work

| Tree | Dashboard |
| --- | --- |
| ![Tree](docs/media/tree.webp) | ![Dashboard](docs/media/dash.webp) |
| **Table** | **Calendar** |
| ![Table](docs/media/table.webp) | ![Calendar](docs/media/cal.webp) |

## Any look you like

Ten designs are built in. Or describe your own and your AI builds it, down to the code. This is `designs/space`: pages are stars, branches are planets, and you can fly between them.

![The same board as a solar system](docs/media/space.webp)

| Plan | Book | Electric |
| --- | --- | --- |
| ![Plan](docs/media/design-plan.webp) | ![Book](docs/media/design-book.webp) | ![Electric](docs/media/design-electric.webp) |

## Yours, and under your control

- **On your computer.** Boards are plain JSON files in your own folder. Arktrak has no account and no server.
- **You set the limits.** Automatic, suggestions only, or manual.
- **No AI built in.** You keep using the one you have.
- **16 languages**: English, Español, Português, Français, Deutsch, Italiano, Polski, Türkçe, Русский, العربية, हिन्दी, Bahasa Indonesia, Tiếng Việt, 中文, 日本語, 한국어.

## Install (Windows)

**Yourself:** download `Arktrak-Setup.exe` from the [latest release](../../releases/latest) and run it. Arktrak opens and appears in the Start menu. The build is not signed, so Windows may warn you: "More info", then "Run anyway". Prefer no installer? Unpack `Arktrak-windows-x64.zip` anywhere and run `Arktrak.exe`.

**With your AI:** give it the link to this page and say "install this and connect to it". The steps for it are below.

On first launch, a short introduction ends with a text to paste into your AI. It connects itself and sets up your board.

### Steps for AI agents

1. Download `Arktrak-Setup.exe` from the latest release of this repository (`<repository URL>/releases/latest/download/Arktrak-Setup.exe`). If there is no release, build it: see "Run from source".
2. Run it with `/S` for a silent install. It installs for the current user, without administrator rights, into `%LOCALAPPDATA%\Programs\Arktrak`. If Windows or your own rules block an unsigned program, do not work around it: ask the user to run the file.
3. Start `%LOCALAPPDATA%\Programs\Arktrak\Arktrak.exe` once. It writes `%USERPROFILE%\Arktrak\CONNECT.md`.
4. Read `CONNECT.md` and follow it to connect yourself over MCP and set up the board with the user.

Your data lives in `%USERPROFILE%\Arktrak`: boards, your own designs, preferences and cached app logos. Online, the app loads its fonts from Google Fonts, and fetches the icons of the apps on your board from their own sites (Settings › Design turns logos off).

## Run from source

```
npm install
npm start          # run the app
npm test           # translations, MCP server and interface; hidden, in a temporary folder
npm run pack:win   # build the installer and the zip into dist/
```

## How it is built

| Path | What it is |
| --- | --- |
| `main.js`, `preload.js` | The Electron window. Saves the board, watches the file and pushes AI changes to the screen. A save that would overwrite a newer AI write is refused (`rev`); the window then makes the user's edit again on the newer board. |
| `src/` | The interface: `app.js`, `app.css`, and the introduction in `tour.js`. |
| `mcp/server.js` | The MCP server over stdio, without dependencies. Also works from a shell: `server.js tools`, `server.js call <tool> [json \| @file]`. |
| `mcp/guide.js` | What the user's AI reads to set up and use Arktrak. The app writes `CONNECT.md` from it. |
| `mcp/designs.js` | The built-in designs, as data. |
| `mcp/i18n.js`, `locales/` | Languages. The English text is the key; `npm test` checks that every language is complete. |
| `designs/` | Example designs that are not built in. |
| `mcp/board.js` | The files in the data folder, used by the window and the server. Every change happens under one lock, so several AIs and the user can write at once. |
| `docs/` | The website and its pictures (a sample board, never a real one). |
| `test/` | Tests. `node test/load-test.mjs` measures speed with up to 5,000 items; run it alone. |

## Designs

A design is a folder with `theme.json` and, if you like, `theme.css` and `theme.js`. Add one under Settings › Design › Add from file, or ask your AI to make it: it can read any design and build on it. Code runs only after you approve it, and you are asked again whenever it changes. Ctrl+Shift+0 always returns to the standard design.

`designs/space` turns the whole app into living space: pages are stars, branches are planets, and an extra tab lets you fly between them.

## Add a language

Add its code and name to `LANGS` in `mcp/i18n.js`, copy a file in `locales/` and translate the values. `node test/i18n-test.js` lists what is missing.

## License

MIT
