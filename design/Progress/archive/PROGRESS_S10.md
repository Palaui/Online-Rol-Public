# Progress: S 10 · Main threads and dressed maps

Entries of season 10, by area, newest first in each. Each area's GDD is linked from [GDD_Index](../../GDD/GDD_Index.md).

## General

- **2026-10-28 · General · Completed** · #348
  - Completed: S 0.10.0, a clearer valley: main quests in order, each waiting for the one before, and side quests, with a main/side quest log and the next step on the sheet; people dressed by their trade, with icons over their heads and their names; the master's maps open to look at, with pan and pinch zoom; props on maps and the valley's places redrawn with them; and the playtest fixes (initiative on the turn chips, exploring at plain Movement, each monster's loot roll, the campaigns page spacing, a hanging connection retried at once)
  - Reason: answers 291 to 303 and Marc's playtest notes

## Mechanics

- **2026-10-28 · Mechanics 6.2, ArtAndAudio 1.4, Screens 6.2 · Added** · #346
  - Changes: maps carry props, one per tile: 16 standing ones on walls (house roofs, fences, stalls, barrels, crates, carts, wells, tables, haystacks, trees, bushes, columns, statues, anvils, shelves, campfires), a banner hung on a wall, and 6 flat ones on walkable ground (rugs, paths, plank decks, crops, flowers, bones); placed with the new *Objectes* brush and written in the map JSON as `props`
  - Reason: answer 291 A; Marc: «falta detall i sembla tot molt quadrat i obert»
  - Observations: the pasted map JSON can now be up to 200,000 characters, so big maps with many props fit

- **2026-10-28 · Mechanics 4.10 · Added** · #340
  - Changes: quests are main (with chapter and order) or side, and can require other quests to be done first; a locked quest is not offered and its giver wears no mark for it, while the master sees the 🔒 with what it waits for and can give it anyway. The quest editor sets the kind, the chapter and order, and the required quests
  - Reason: answers 295 A, 296 A, 297 A and 298 A, after Marc found the market's quests given «sense ordre aparent»

- **2026-10-28 · Mechanics 5.16 · Changed** · #338
  - Changes: while exploring, characters walk their plain Movement again, also with no foe in view; a walk still stops where the walker first sees a foe, and the strip only warns *⚠ enemics a la vista*
  - Reason: Marc after a playtest: «la exploració amb doble/triple moviment és massa, tornem a la velocitat normal»
  - Observations: undoes the triple stride of #258 (answer 228 A)

## Content

- **2026-10-28 · Content 2.0 · Changed** · #347
  - Changes: the market (28×20), the goat meadow (26×16), the hunter's clearing (20×14), the Pont Vell (24×14), the reed beds (24×14) and the hermitage (16×12) are redrawn with houses, fences, paths, stalls, trees, a bridge deck and more; the five dungeons keep their layout and get props against their walls and bones on their floors
  - Reason: answers 291 A, 292 A, 293 B and 294 A; Marc: «falta detall i sembla tot molt quadrat i obert»
  - Observations: people, vendors, foes and chests moved to fit; the goats were spread out so the first fight stays easy for a party that dodges. The forest clearing, which no place uses and the simulator tests fight on, stays as it was. A campaign that is mid-exploration on one of these maps when the update lands may find fighters on a tile that changed

- **2026-10-28 · Content 2.0 · Changed** · #342
  - Changes: the valley's quests get a main thread, each waiting for the one before: the Pont Vell, Jaume, the letter, the Font Negra, the Mina Vella and the Weavers' door; the three groups' quests are side quests, the Canyar's after the letter
  - Reason: answer 300 A; Marc found the market's quests given «sense ordre aparent»
  - Observations: quests already taken or done in a campaign keep their state; only quests not yet taken wait

## Screens

- **2026-10-28 · Screens 6.2 · Changed** · #345
  - Changes: the master's maps open to look at, with the editor folded: drag pans, pinch and the wheel zoom, as in a fight; *✎ Editar* / *👁 Mirar* switch between looking and the tools
  - Reason: answer 292 A; Marc: «ara amb mòbil no puc fer zoom amb els dits i si només vull veure’l, hi ha massa coses de l’editor enmig»

- **2026-10-28 · Screens 8.8 · Changed** · #341
  - Changes: the book's *Missions* index is split into *Principals* (in order, *Capítol 1 · 2*, the next one highlighted) and *Secundàries*; locked quests show *🔒 Bloquejada* to the master; the sheet shows *Següent*, the main quest in progress with its next step, which opens it in the book; the quest editor has *Tipus*, *Capítol*, *Ordre* and *Cal haver acabat*
  - Reason: answer 299 A

- **2026-10-28 · Screens 7.4, 7.5 · Changed** · #337
  - Changes: the loot panel shows a line per defeated monster with its d20 and what it drops (icon and name in its rarity's colour) or *no deixa res*; the *Fitxa* tab shows a dot while spoils wait
  - Reason: in a playtest the master did not see the loot. Before, rolls with no drop showed only *Llop: 5*, and with no drop at all the panel said *Cap monstre derrotat*, even when monsters had fallen; after ending the fight the master stays on the map, away from the spoils on the sheet
  - Observations: checked with Playwright as master after a won fight against two Llobatons

- **2026-10-28 · Screens 7.2 · Changed** · #336
  - Changes: each chip of the turn order shows its initiative before the initials, and the current one shows its full name with an outline
  - Reason: in a playtest the initiative was not clear during a combat; it only showed on hover, which phones do not have
  - Observations: checked with Playwright on a computer and a phone held sideways

## ArtAndAudio

- **2026-10-28 · ArtAndAudio 1.4 · Added** · #344
  - Changes: people and vendors show icons over their heads (a big gold ! for a main quest, a small silver ! for a side one, ✔ ready, a bubble in progress, healing, taking out gems, and what a vendor sells) and their short name under them
  - Reason: answers 301 A, 302 A and 303 A; Marc: «els llocs amb pnj han de ser més clars amb diferència»

- **2026-10-28 · ArtAndAudio 1.4, Mechanics 6.2 · Added** · #343
  - Changes: people have a trade, chosen in the person editor, that sets their cloak's colour and something they carry or wear; the valley's ten people get theirs (Joana jeweller, Tomàs shepherd, Pere carter, Rosa farmer, Mossèn Andreu priest, Gener mayor, Oriol agent, Jaume miner, Ferran guard, Fra Simó hermit)
  - Reason: answer 301 A; Marc: «els personatges són indistingibles»

## Platforms

- **2026-10-28 · Platforms 2 · Fixed** · #339
  - Changes: a connection to the server that has not opened after 3 s is dropped and tried afresh at once, waiting twice as long each time it hangs again (up to 12 s)
  - Reason: Marc: «li costa connectar amb el server quan entro a la pàgina». About one in three new connections to the VPS gets no answer at all (the server sees nothing, ping loses nothing, other servers answer every time), and the browser waits about 21 s before giving up on each. The page itself loads at once because the browser keeps its first connection, but the game opens a new one for its socket
  - Observations: measured with curl: 4 of 12 and 5 of 15 connections to the server hung, spaced out or not; the server was idle with an empty listen queue. The cause is in the network or the hosting, so this only hides most of the wait
