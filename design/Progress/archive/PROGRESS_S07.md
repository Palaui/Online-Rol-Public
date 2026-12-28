# Progress: S 7 · One world

Entries of season 7, by area, newest first in each. Each area's GDD is linked from [GDD_Index](../../GDD/GDD_Index.md).

## General

- **2026-10-27 · General · Completed** · #311
  - Completed: S 0.7.0, one world: the world lives in one data file, the server's world is pulled into the code with `npm run world:pull`, and a deploy gives the code's world to the server unless the master edited it since the last pull; a login with no character sees nobody else's sheet
  - Reason: answers 272 A to 274 A; Marc wants one single version of the world

## Platforms

- **2026-10-27 · Platforms 2.3 · Added** · #310
  - Changes: one world: `npm run world:pull` brings the server's world into `src/content/world.json` (`--diff` to look, `--base-only` to keep the code's), and on start the server takes the code's world only if its own was not edited since the last pull, warning otherwise; changes keep each item's place in the lists, so pulls show only what really changed
  - Reason: answers 272 A to 274 A; Marc wants what he edits on the server and what Claude changes in the code to be the same world
  - Observations: checked against the dev server: renaming Riudarenes there and pulling changes only that name and the base; an old dev campaign with stale balance was listed by `--diff` and took the code's world after `--base-only`

- **2026-10-27 · Platforms 2.2 · Fixed** · #308
  - Changes: a login with no character sees *👤 Encara no tens personatge* on the sheet instead of another character's sheet, and the character creator only opens for the player's own character
  - Reason: found live: `palaui`, with no character in *La Vall*, saw Nil's creator (the server refused every change)
