# Start here

The quickest way into **Online-Rol** for a new person or AI agent. Read this page first; it says what the game is, where it stands, how the work is done and where everything lives.

## What it is

A cooperative role-playing game for 2 to 6 friends, played online and in turns, like a tabletop session on screen, with rules of our own ([Vision](design/GDD/GDD_Vision.md)). One big campaign: chapter 1 is the *Vall de Bruma*, with its village of Estanyol, three dungeons and three endings at the *Engolidor*.

- It runs in the browser (phone first), made with Phaser 4 and TypeScript, and is played on our own server, where a small Node server keeps the group's campaigns ([Platforms](design/GDD/GDD_Platforms.md)).
- A campaign is played in one of two modes: **Rol**, a table where a person is the master and each player moves their character from their own device, and **Videojoc**, where the server does the master's work.
- The game's texts are in Catalan only; everything else in the repo (code, docs, commits, PRs) is in English.

## Where it stands

- The work goes in **seasons**: each one is a theme, released as a minor version (S 0.24.0 is season 24); every PR inside it bumps the patch version. What each season brought, from the first to the current one: [VERSIONS.md](VERSIONS.md).
- What the game is today, in detail: the GDD, from [GDD_Index](design/GDD/GDD_Index.md).
- What was done and decided this season: the Progress files in [design/Progress](design/Progress/); older seasons are in [design/Progress/archive](design/Progress/archive/).
- Ideas not decided yet: [CONCEPTS_Index](design/Concepts/CONCEPTS_Index.md).

## Read in this order

| # | Document | Why |
|---|---|---|
| 1 | This page | The map |
| 2 | [VERSIONS.md](VERSIONS.md) | How the game got here, season by season |
| 3 | [GDD Vision](design/GDD/GDD_Vision.md) and [GDD_Index](design/GDD/GDD_Index.md) | What the game should be, and the glossary |
| 4 | [README.md](README.md) | Tools, how to run it, the commands, the folders |
| 5 | [ARCHITECTURE.md](ARCHITECTURE.md) | The layers, the state and actions, the server, the content |
| 6 | [CODE_GUIDELINES.md](CODE_GUIDELINES.md) | Branches, versions, commits, PRs, code style — before any branch, commit or PR |
| 7 | [DESIGN_GUIDELINES.md](design/DESIGN_GUIDELINES.md) | How Concepts, the GDD and Progress are written |
| 8 | [tests/README.md](tests/README.md) | How the tests are laid out |

AI agents also read [CLAUDE.md](CLAUDE.md).

## How the work flows

1. **Design first.** An idea starts as a Concept, or as numbered design questions for the owner (each with at least three options and a recommended one), whose answers are quoted in the GDD as *answer 812 B*. The GDD always says what the game is now.
2. **One PR, one thing.** Each change is a `<type>/<kebab-description>` branch from `dev`, with its tests, a patch version bump, and, when it touches design, the GDD and a Progress entry. Several small PRs per task are stacked on each other and squash-merged into `dev`.
3. **Releases.** A season ends with a minor version bump, the world pulled from the server (`npm run world:pull`), and a PR from `dev` into `main`. In the original repository every push to `main` deploys the site; that part is left out here.
4. **The world is shared.** The master edits the world (maps, monsters, people) in the game on the server; the code's `src/content/world.json` is pulled from there before content changes, so neither side loses work.

## Tools worth knowing

| Command | What it gives |
|---|---|
| `npm run dev` | The game at localhost with the campaign server; `?as=master` or `?as=<login>` picks who you are |
| `npm test` | Every Vitest test (half the cores) |
| `npm run lab` | The balance lab: every dungeon, weapon, arena challenge, guild boss and fight scenario played by bots, as Markdown tables in `.local/lab/` |
| `npm run balance` | The balance targets as tests (under two minutes, up to five cores) |
| `npm run world:pull` | The world from the server into `src/content/world.json` |
| `npm run reports:pull` | The players' problem reports, with the campaign as it was |
| `npm run simulations:pull` | The master's fight simulations, to compare with the lab |

The pulls need `ROL_PASSWORD`, the master's password on the site, and `ROL_URL`, the address of the campaign server.

## Where things live

```
START_HERE.md        This page
VERSIONS.md          Every season, what it brought
README.md            Tools, commands, folders, git hooks
ARCHITECTURE.md      How the code is built
CODE_GUIDELINES.md   How changes are made
CLAUDE.md            Rules for AI agents
src/core/            Pure rules, shared with the server and tested in Node
src/content/         Game data: the world, texts, fight scenarios, reference parties
src/game/            Phaser scenes and painters
src/ui/              The HTML interface on top
server/              The campaign server
tests/               Vitest tests; tests/lab holds the balance lab
design/GDD/          What the game is
design/Progress/     What was done and decided (this season; archive/ for older ones)
design/Concepts/     Ideas (done/ holds the accepted ones)
design/Playtests/    Playtest plans and notes
```
