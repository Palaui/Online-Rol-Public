# Tests

Vitest tests, run in Node. `npm test` runs them all; `npm run test:watch` reruns on changes.

## Folders

| Folder | What it tests |
|---|---|
| `app/` | Wiring shared by the game, such as the version label and the autosave |
| `core/` | Pure game logic, one file per system |
| `content/` | Game data and texts |
| `server/` | The room server, talking to it over real WebSockets |
| `ui/` | HTML/CSS pieces that need no browser to test, such as the gem icons |
| `docs/` | The design docs keep their format, such as the progress logs |

New folders follow the layers in [ARCHITECTURE.md](../ARCHITECTURE.md) (`core/`, `content/`, `game/`…) and are added to this table when they appear.

## Rules

- One file per module or scenario: `tests/<area>/<name>.test.ts`.
- Write a test for every bug found and every new scenario worth guarding.
