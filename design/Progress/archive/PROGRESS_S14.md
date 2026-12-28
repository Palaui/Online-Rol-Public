# Progress: S 14 · Faces and photos

Entries of season 14, by area, newest first in each. Each area's GDD is linked from [GDD_Index](../../GDD/GDD_Index.md).

## General

- **2026-10-30 · General · Completed** · #518
  - Completed: S 0.14.0. The world map paints after a lost connection; phones play upright only; one face for each person of the world; characters start with few looks and see only theirs; every other look can be earned or bought, with Llucià, barber i sastre, in Riudarenes
  - Reason: Marc: «Merge doncs»

- **2026-10-30 · General · Completed** · #511
  - Completed: S 0.13.4. Faster deploys: only changed files travel to the server, and the tests run in seconds
  - Reason: Marc: «el deploy triga 7 minuts encara que no hi hagi canvis gràfics»

- **2026-10-30 · General · Completed** · #508
  - Completed: S 0.13.2. A photo mode: 📷 on the map and on the master's open maps hides the whole interface, and *Fer foto* saves the map as a picture (shared on phones, downloaded elsewhere)
  - Reason: Marc: «un sistema per a treure tota la UI… i fer fotos», also on the master's maps tab

## Mechanics

- **2026-10-30 · Mechanics 6.2 · Changed** · #515
  - Changes: every person and vendor of the world has one face, the same portrait on the map and in the dialogue window. By default it is a face of its own dressed by the trade (hood, cap, helmet, feathered hat…); the master can pick another under *Retrat* in the person or vendor editor, and *Tornar a la de l’ofici* undoes it
  - Reason: answer 434 A. Marc: «alguns personatges en el món tenen un retrat diferent quan parles amb ells»

## Content

- **2026-10-30 · Content 4 · Added** · #517
  - Added: 37 looks so every look that is not free can be earned or bought: 23 portrait parts (hairstyles, white and grey hair, beards, cap, marks, clothes), 8 icons and 6 plain colours. Llucià, barber i sastre, in Riudarenes' square sells the portrait parts; the *Marxant* sells the icons and colours
  - Reason: answer 436 A

## Screens

- **2026-10-30 · Screens 2.6 · Changed** · #516
  - Changes: characters start with few looks: four icons, four plain colours, and a few portrait parts (natural skins, four hairstyles, five natural hair colours, no beard or a short one, nothing or a hood, no marks, four clothes). Everything else must be owned, and a player only sees what the character owns, in the creator too. New characters get a face made of free parts; a character keeps what it already wore; a taken part goes back to the starting one. The master sees everything, the missing ones dimmed, and touching one gives it
  - Reason: answers 435 A, 437 A, 438 A. Marc: «Com a jugador hem de començar amb molts menys pentinats/barrets/colors varis/formes d'icona... Desbloquejats i si no els tens desbloquejats no els has de poder veure a la fitxa»

- **2026-10-30 · Screens 7.2d · Changed** · #514
  - Changes: phones play everything upright, fights and explorations too. A phone held sideways sees *📱↻ Posa el mòbil dret* over any screen; the sideways layout and the *Gira el mòbil* card are gone. On a narrow screen the map switch and 📷 stand on the left edge of a battle map, clear of the fight's buttons
  - Reason: Marc: «El mòbil passa a ser completament en vertical, ja no girem per posar en apaisat en cap cas i de fet, si el detectem en horitzontal, demanem que posin el mòbil en mode portrait»

- **2026-10-30 · Screens 1.4 · Added** · #507
  - Changes: a photo mode. 📷 beside the map switch, and beside an open map's name on *Mapes*, hides the whole interface and gives the map the screen; *📷 Fer foto* saves a PNG of the map (shared on phones, downloaded elsewhere), and *✕ Tornar* or Escape brings the interface back
  - Reason: Marc: «m'agradaria un sistema per a treure tota la UI (deixant potser un botó per tornar-la a activar) i fer fotos»

## Platforms

- **2026-10-30 · Platforms · Changed** · #510
  - Changes: the deploy no longer sends the whole game every time (56 MB, mostly map art): files equal to the live release are linked from it on the server, so only what changed travels. The tests run in 8 s instead of 60 s, because the skipped arena balance test no longer plays 2,000 fights while being listed
  - Reason: Marc: «el deploy triga 7 minuts encara que no hi hagi canvis gràfics de cap tipus, com és això?»
