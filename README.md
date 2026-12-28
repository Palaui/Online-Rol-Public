# Online-Rol

A cooperative role-playing game for 2 to 6 friends, played online and in turns like a tabletop session on screen. It runs in the browser, phone first, on a small Node server of our own. It is written in TypeScript with Phaser, and built with [Claude Code](https://claude.com/claude-code).

![The world map of the first region, with its places, paths and river](docs/images/world-map.webp)

![A fight in the arena: initiative order, party panel and the actions of the character in turn](docs/images/fight.webp)

*Map art in both pictures by [2-Minute Tabletop](https://2minutetabletop.com/), [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/), adapted. See [CREDITS.md](CREDITS.md).*

The game's own texts are in Catalan; the code and the documents are in English.

> **About this copy.** This is a public copy of a private repository, without its commit history. The deploy files and the server's address are left out, and the players' names are changed. Pull request numbers such as `#964` in the documents point to the private repository.

## How I build this with agents

I decide what the game should be; Claude Code writes most of the code inside rules that the repository itself enforces.

**1. The agent starts from written context.** [CLAUDE.md](CLAUDE.md) is a short list of rules that points to the documents behind it: [START_HERE.md](START_HERE.md), [ARCHITECTURE.md](ARCHITECTURE.md), [CODE_GUIDELINES.md](CODE_GUIDELINES.md) and [DESIGN_GUIDELINES.md](design/DESIGN_GUIDELINES.md). A [skill](.claude/skills/project-guidelines/SKILL.md) makes it read the guidelines before any branch, commit or pull request. [.mcp.json](.mcp.json) gives it Playwright, to check visible changes in a real browser, and Context7, for current library documentation.

**2. I make the design decisions.** When a design is open, the agent asks numbered questions, each with at least three options and a recommended one, so that I can answer them in one go. The answers are recorded in the design documents (*answer 819 A*), often with my own words, so later sessions can see why something is the way it is.

**3. Rules are checked by tools, not only written down.**

| Rule | What enforces it |
|---|---|
| `dev` and `main` change only through pull requests | [check-protected-branch.ts](scripts/check-protected-branch.ts), in the git hooks |
| Commit messages follow one format | [check-commit-msg.ts](scripts/check-commit-msg.ts), in the git hooks |
| TypeScript only, and no code comments | [reject-js-files.ts](scripts/reject-js-files.ts) and [check-no-comments.ts](scripts/check-no-comments.ts) |
| The game rules never import the screen, the browser or Phaser | Layer rules in [biome.json](biome.json) |
| Modules never import each other in a circle | [importCycles.test.ts](tests/docs/importCycles.test.ts) |
| Lint, types, tests and build pass | [checks.yml](.github/workflows/checks.yml), on every pull request |

**4. Bots measure what a unit test can't.** Besides the Vitest tests, `npm run lab` makes bots play the dungeons, arenas and weapons many times, and `npm run balance` turns the balance targets into tests.

**5. Every change leaves a trace.** One pull request does one thing, and a change to the design updates the [GDD](design/GDD/GDD_Index.md) (what the game is) and adds a [Progress](design/Progress/) entry (what changed and why).

### One change from start to end

- **The signal.** The scenario lab found that the starting party won the spider nest 32% of the time carrying its spare weapons, and 92% without them. Removing one archer's spare spear alone gave 97%.
- **The cause.** The bots chose where to stand by looking at all of a fighter's weapons, so an archer with a spare spear walked to the front.
- **The fix.** The bots now go by the main weapon ([the entry for #964](design/Progress/archive/PROGRESS_S25.md)).
- **The test.** [backline.test.ts](tests/core/fight/backline.test.ts) keeps the archer with a spare spear at the back.
- **The decision.** With better bots, the party became stronger, so the foes were retuned to a target that I chose (*answer 819 A*, in [Families](design/GDD/GDD_Content_Families.md)).

**New here?** [START_HERE.md](START_HERE.md) says what the game is, where it stands and the order to read the docs in. What each season brought: [VERSIONS.md](VERSIONS.md).

## Tech stack

| Tool | Version | What it's for |
|---|---|---|
| [Node.js](https://nodejs.org) | 24 (LTS) | Runs the development tools; ships with `npm` |
| [Phaser](https://phaser.io) | 4.2.1 | Game engine (scenes, sprites, tweens, camera, input) |
| [TypeScript](https://www.typescriptlang.org) | 7.0.2 | JavaScript with types |
| [Vite](https://vite.dev) | 8.3.4 | Dev server and production build |
| [Biome](https://biomejs.dev) | 2.5.15 | Linter and formatter |
| [Vitest](https://vitest.dev) | 5.0.3 | Test runner for the game logic |
| [ws](https://github.com/websockets/ws) | 8.22.0 | WebSockets for the campaign server |
| [oxc-parser](https://oxc.rs) | 0.153.0 | Parses TypeScript to detect code comments (not allowed) |
| [lint-staged](https://github.com/lint-staged/lint-staged) + [simple-git-hooks](https://github.com/toplenboren/simple-git-hooks) | 17.6.0 / 2.14.0 | Run checks automatically before each commit and push, and keep `dev` and `main` PR-only |

The project is **TypeScript only** (no JavaScript files) and code has **no comments**.

Exact dependency versions are pinned in `package-lock.json`.

## Getting started

Requirements: Node.js 24 LTS or newer and a code editor (VS Code recommended).

```bash
npm install        # install dependencies and git hooks (first time, or when they change)
npm run dev        # open the game at http://localhost:5173 with live reload
```

On Windows you can also double-click `Game.cmd`; on Linux or macOS run `./game.sh`. Both install the dependencies the first time.

To test on a phone on the same Wi-Fi network, double-click `Mobile.cmd` (or run `./mobile.sh` / `npm run mobile`) and open the "Network" address it shows on the phone. The first time, Windows may ask to let Node.js through the firewall on private networks.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with instant reload; it also runs the campaign server at `/ws` (`?as=master` or `?as=<login>` picks who you are) |
| `npm run mobile` | Dev server open to the home network, to play on a phone (also `Mobile.cmd` / `./mobile.sh`) |
| `npm run server` | Runs only the campaign server, as on the VPS, at `ws://127.0.0.1:8787/ws` (`PORT` changes the port) |
| `npm run build` | Type-checks and builds the game into `dist/` and the campaign server into `dist-server/main.js` |
| `npm run preview` | Serves `dist/` locally to test the build |
| `npm test` | Runs all tests once |
| `npm run test:watch` | Reruns tests on every change |
| `npm run lab` | Balance lab: plays every dungeon with each reference party and every weapon of a tier in that tier's dungeons (one fighter carrying it, and the whole party), and writes Markdown reports to `.local/lab/`. It uses a quarter of the cores and 12 runs per case (a d20 is four d5 underneath, so little chance is left) so the computer stays usable; `LAB_WORKERS` and `LAB_RUNS` raise them, and `LAB_SEED` changes the dice so repeated runs show how much the results vary |
| `npm run balance` | The balance targets as tests: dungeons, arena, the valley played through, guilds, families and play styles, in up to five worker threads (under two minutes) |
| `npm run world:pull` | Brings the world from the server into `src/content/world.json` (`--base-only` only its digest); needs `ROL_URL` and `ROL_PASSWORD` |
| `npm run reports:pull` | Brings the players' problem reports into `.local/reports/`; needs `ROL_URL` and `ROL_PASSWORD` |
| `npm run simulations:pull` | Brings the master's fight simulations into `.local/simulations/`; needs `ROL_URL` and `ROL_PASSWORD` |
| `npm run typecheck` | Type-checks the game, the tests and the scripts |
| `npm run lint` | Checks lint and formatting with Biome, and that there are no code comments |
| `npm run lint:fix` | Fixes Biome lint and formatting problems automatically |

## Project structure

```
index.html        Page that hosts the game
Game.cmd          Windows launcher for the game
game.sh           Linux and macOS launcher for the game
Mobile.cmd        Windows launcher to test on a phone on the same Wi-Fi
mobile.sh         Linux and macOS launcher to test on a phone on the same Wi-Fi
src/main.ts       Entry point: starts the Phaser game and the HTML UI
src/app/          Wiring shared by the whole game (version, autosave, preferences)
src/platform/     Browser services: storage, the campaign socket, audio, photos
src/game/         Phaser: the map and world scenes and their painters
src/ui/           HTML/CSS on top of the game: sheet, book, master screen, maps, fights, options
src/core/         Pure game logic: state, actions, rules (no Phaser, tested in Node), shared with the server
src/content/      Game data: the world, texts, fight scenarios, reference parties
server/           Campaign server for online play (Node and WebSockets), and its build config
tests/            Vitest tests (see tests/README.md); tests/lab holds the balance lab
docs/images/      Pictures for this README
design/           Game design: Concepts (ideas), GDD (what the game is), Progress (what's done and decided, this season; older ones in archive/) and Playtests
scripts/          Development scripts (git hook checks, the dev server plugin that runs the room server), run directly by Node
.claude/skills/   Skills for Claude Code (e.g. read the guidelines before committing)
.local/           Personal files that are never committed (ignored by git)
vite.config.ts    Vite config (relative paths so the build works on every platform)
.github/workflows/ GitHub Actions: checks.yml runs lint, types, tests and build on every PR
vitest.config.ts  Vitest config
tsconfig.json     TypeScript config for the game and the tests
biome.json        Lint and formatting config, including the layer rules from ARCHITECTURE.md
```

More layers are added as the code needs them; see [ARCHITECTURE.md](ARCHITECTURE.md).

## Git hooks

**Required on every clone, for people and agents alike:** the hooks must be installed before the first commit, so every computer enforces the same rules.

```bash
npm install            # installs dependencies and the hooks (also after pulling a change to package.json)
npx simple-git-hooks   # reinstalls only the hooks
```

Check that `.git/hooks/` contains `pre-commit`, `commit-msg`, `pre-merge-commit` and `pre-push`. If any is missing, run the commands above before doing anything else.

What each hook enforces: [CODE_GUIDELINES.md](CODE_GUIDELINES.md#lint-and-git-hooks). Never skip them (`--no-verify`); when one fails, fix the cause and try again.

## Git setup (accounts)

This repo uses personal GitHub accounts. If your computer also has a work account, set your identity **for this repo only**, without touching the global config:

```bash
git config --local user.name "Your Name"
git config --local user.email "your-id+username@users.noreply.github.com"
```

## Claude Code

The repo includes shared configuration for [Claude Code](https://claude.com/claude-code):

- `CLAUDE.md` — how Claude works in this repo
- `.claude/skills/` — project skills (e.g. read `CODE_GUIDELINES.md` before committing)
- `.mcp.json` — MCP servers, approved the first time Claude Code starts in the repo:

| Server | What Claude uses it for |
|---|---|
| [Playwright](https://github.com/microsoft/playwright-mcp) | Opens the game in a browser to click, take screenshots and read console errors |
| [Context7](https://github.com/upstash/context7) | Up-to-date documentation for Phaser, Vite, TypeScript and other libraries |

The Playwright server uses Playwright's own Chromium, not your installed browser. Download it once per computer:

```bash
npx -y -p @playwright/mcp@0.0.83 playwright install chromium
```

Personal Claude Code settings go in `.claude/settings.local.json` and personal instructions in `CLAUDE.local.md`; both are ignored by git.

## Contributing

- `dev` is the development branch: every change goes into it through a PR (the [git hooks](#git-hooks) don't let you commit or push to it directly).
- `main` only holds released versions.

Before making any branch, commit or PR, read [CODE_GUIDELINES.md](CODE_GUIDELINES.md).

How the code is organized: [ARCHITECTURE.md](ARCHITECTURE.md).

## License

The code is under the [Apache License 2.0](LICENSE): you can use and change it if you keep the license and the [NOTICE](NOTICE), and say what you changed. The game's world, texts and design are all rights reserved, and the third-party art and sounds keep their own licenses: see [NOTICE](NOTICE) and [CREDITS.md](CREDITS.md).
