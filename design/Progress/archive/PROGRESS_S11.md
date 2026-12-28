# Progress: S 11 · Steady online play

Entries of season 11, by area, newest first in each. Each area's GDD is linked from [GDD_Index](../../GDD/GDD_Index.md).

## General

- **2026-10-28 · General · Completed** · #372
  - Completed: S 0.11.0, a sturdier and smoother game: the server refuses malformed actions instead of crashing, survives disk errors and a broken index, gives held pieces back and rolls every die online; a dice tray animates each roll; maps zoom without repainting, read better and show marks under people; phone layouts, the tab bar and the master's editor are fixed; the deploy retries on a flaky network, Phaser ships as its own cached file, lint fails on warnings, and the biggest files are split
  - Reason: Marc asked for a full review and for the server to roll the dice, with an animation

- **2026-10-28 · General · Completed** · #351
  - Completed: S 0.10.1, the server gets S 0.10.0's world: the quests' main thread, the people's trades and the redrawn places
  - Reason: the S 0.10.0 deploy kept the server's old world because the world file's base was out of date (#350)

## Mechanics

- **2026-10-28 · Mechanics 2.3 · Changed** · #367
  - Changes: online, the server rolls every die a device asks for (free rolls, attacks, initiative, spotting, merges, merges while taking rewards); the dice panel and the attack summary show the server's roll
  - Reason: Marc: «Daus, llança el servidor, bona idea», after the code audit found players chose their own faces

## Screens

- **2026-10-28 · Screens 7.2f · Added** · #368
  - Changes: a dice tray on the left of the screen shows every new roll with flat dice in their shape that tumble and land on the server's faces, with the total, who and why
  - Reason: Marc: «fem una animació en un costadet de la pantalla de joc pel llançament (2D)»

- **2026-10-28 · Screens 1.4 · Fixed** · #364
  - Changes: the tab bar is solid, so pages no longer show through it; headers no longer shift when a page gets a scrollbar; the version label sits at the bottom left; the connection banner sits above the tab bar instead of over the title; list rows show a hover and focus outline, and map rows a ›
  - Reason: UI audit

- **2026-10-28 · Screens 7.2, 8.1 · Fixed** · #363
  - Changes: on a phone the book's ribbons show only their marks, the fight dock wraps instead of cutting its buttons, the sound choices stack their icon over the word, the book's filter lists are wider; round buttons and rarity choices are 40 px for fingers
  - Reason: UI audit

- **2026-10-28 · Screens 6.2, 7.2 · Fixed** · #362
  - Changes: a map's *Explorar* and *Començar combat*, which did nothing while an exploration or fight was on, now give way to a note and *Anar-hi*; ending an exploration from the ⋯ menu asks for a second tap
  - Reason: UI audit
