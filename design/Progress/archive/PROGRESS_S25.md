# Progress: S 25 · The fight simulator

Entries of season 25, by area, newest first in each. Each area's GDD is linked from [GDD_Index](../../GDD/GDD_Index.md).

## Mechanics

- **2026-11-08 · Mechanics 5 · Changed** · #964
  - Changes: the bots keep a fighter at the back by its main weapon, not by all its weapons, so Lluc with his bow and a spare spear stays behind the front fighters
  - Reason: the scenario lab found the starting party winning the Cova's spider nest 32% of the times with its spare weapons and 92% without; removing only Lluc's spear gave 97%

## Content

- **2026-11-08 · Content 8 · Changed** · #965
  - Changes: expected gear of arena 5 *blue*, the moon wolf and the fog light *start*; content retuned for the fixed bots (stone spider, the *Engolidor*, the Order, the bat mother, the gorge eagle, purple arena fighters, arena 3 with one slinger, arena 7 with five veterans); a seasoned party may win a Mina Vella ending up to 70%; the arena's purple order allows 3 points of noise; `LAB_ONLY` in the scenario lab
  - Reason: answer 819 A; the scenario lab's first run found fights off their expected gear, and the hardest two were a bot fault fixed in #964

- **2026-11-08 · Content 8 · Added** · #957
  - Changes: a scenario for every fight in the world (45: whole maps, the areas of the big dungeon maps and each arena challenge) with the gear expected there; six gear levels (worn to purple) built from the reference parties, which moved from the tests into `content`; a `scenarios` table in the balance lab
  - Reason: Season 25, the master's simulator (answers 790 and 812 B); first step, the data

## Screens

- **2026-11-08 · Screens 6.1b · Added** · #959
  - Changes: ⚔ beside each map with fights in *Mapes* opens *Simular un combat* (fight and gear choice); the simulation opens on the map with a *🧪 Simulació* bar to leave it, and its result comes back as a card
  - Reason: Season 25, the master's simulator; Marc moved it from *Partides* to the maps tab, each map offering its own fights

- **2026-11-08 · Screens 4.0 · Removed** · #956
  - Changes: the *Màster sol* play mode is gone; only *Rol* and *Videojoc* stay, and saves in *Màster sol* load as *Rol*
  - Reason: Marc (Season 25 plan): «Eliminar la variant màster sol, només quedarà rol i videojoc (ja que rol ja ho pot fer màster sol)»

## Platforms

- **2026-11-08 · Platforms 2.5 · Added** · #958
  - Changes: the server runs fight simulations apart from the campaigns: it starts one from a scenario and a gear choice, plays its initiative and foes, keeps the result when a side is down and takes the master back; `npm run simulations:pull` brings the results
  - Reason: Season 25, the master's simulator (answers 790–793, 813 A, 814 A); step 2, the server
