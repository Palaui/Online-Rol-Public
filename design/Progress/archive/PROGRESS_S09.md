# Progress: S 9 · Merging weapons

Entries of season 9, by area, newest first in each. Each area's GDD is linked from [GDD_Index](../../GDD/GDD_Index.md).

## General

- **2026-10-28 · General · Completed** · #333
  - Completed: S 0.9.0, merging and names: merge costs come from the rarity for everything; weapons merge (the basic ones climb to blue, with a better tier on a lucky d20); merges take equipped copies and work while taking rewards; pieces filter by name, type, family, stat and rarity; pieces drag between slots and onto identical ones to merge; the party's artefacts show on the sheet; the music no longer hums; and anything with rarities keeps one name, told apart by colour
  - Reason: answers 275 to 290 and Marc's requests

## Mechanics

- **2026-10-28 · Mechanics 4.3, Screens 2.5 · Changed** · #327
  - Changes: the *Fusionar* panel also offers the equipped passives, weapons and removable weapon gems; the result stays in the first equipped slot it fits. Dragging a piece onto an identical equipped one offers the merge too
  - Reason: answer 283 A
  - Observations: checked with Playwright: two equipped *Cor valent* make a *Cor ferm* that stays equipped

- **2026-10-28 · Mechanics 4.10 · Changed** · #326
  - Changes: merging while taking a reward joins weapons too, and counts the copies received, in the bank and equipped (passives, weapons, removable weapon gems). The result returns to the equipped slot it came from when it fits; split evolutions roll the d20 and log it, and the panel lists each merge done
  - Reason: Marc: «que funcioni amb tot, banc, equipades… Si en tens les suficients, pots»
  - Observations: copies are taken from what is received first, then the bank, then equipped, so equipped pieces are only used when needed

- **2026-10-27 · Mechanics 4.3, Screens 2.4, 2.5 · Added** · #319
  - Changes: weapons merge like gems: each has an evolution (with d20 rows) and the gems it comes with, set in its editor. The merge panel takes weapons, the new weapon comes with its own gems and the old ones are lost; the book and the piece card say what a weapon merges into and what it comes with
  - Reason: answers 280 A and 281 C
  - Observations: the editors share the d20 rows; deleting a weapon or a gem tidies the evolutions and gems that pointed to it. Merging while taking a reward still only joins gems

- **2026-10-27 · Mechanics 4.3, 4.4 · Changed** · #318
  - Changes: what a merge costs comes from the rarity, the same for every piece: 2 whites → green, 2 greens → blue, 3 blues → purple, 3 purples → orange, 4 oranges → gold; gold and teal do not merge yet. The gem editor shows the cost instead of choosing it, and coins are worth 1, 2, 4, 12, 36, 144 and 576
  - Reason: answer 280 A, Marc's rule for everything that merges
  - Observations: lucky d20 evolutions stay. Prices of vendors' stock are kept; only what coins are worth changes

## Content

- **2026-10-28 · Content 3.2 · Changed** · #331
  - Changes: monsters whose name only said how strong they were share their kind's name: *Llop gris* → *Llop*, *Cabra salvatge* → *Cabra*, *Boc salvatge* and *Mascle vell* → *Boc*, and *Ànima del mascle vell* → *Ànima de boc*. Foes with the same name are numbered together in a fight
  - Reason: answer 288 A
  - Observations: foes used to be numbered by kind, so a green and a blue *Boc* in one fight would both have been plain «Boc»; a test keeps them *Boc 1* and *Boc 2*

- **2026-10-28 · Content 2.1 · Changed** · #330
  - Changes: each basic weapon line keeps one specific name at every rarity: *Espasa curta*, *Arc curt*, *Llança curta*, *Maça i escut* and *Bastó de pelegrí*; their lucky blues are the next tier (*Espasa curta mestra*, *Arc curt reforçat*, *Llança curta reforçada*, *Maça i escut de tro*, *Bastó de pelegrí beneït*). *Maça i escut* gets its own green and blue, and *Martell de guerra* becomes a separate green-to-blue line
  - Reason: answers 287 A (specific names, not generic ones) and 289 A (tiers, with more to come)
  - Observations: a content test checks that a normal merge keeps the name and a lucky one adds a word to it

- **2026-10-28 · Content 3.1, 3.2 · Changed** · #329
  - Changes: basic gems keep one name at every rarity, named after what they raise: *Vitalitat*, *Protecció*, *Rapidesa* (and *Rapidesa alada*, the lucky merge), *Percepció*, *Reflexos*, *Força*, *Precisió*, *Tall* and *Perforació*; every coin is *Moneda*. Their families take the same names, and the hunter's and the mine's notes follow
  - Reason: answers 284 A (colour only), 285 B (small extras stay), 286 A
  - Observations: pulled the live world first; it matched `dev`. The small extras of *Vitalitat* blue, *Percepció* blue and *Reflexos* green stay

- **2026-10-28 · Content 2.1 · Added** · #320
  - Changes: the basic weapons climb by merging. Each white merges into its green: *Bastó de pelegrí* into the new *Bastó ferrat*, *Maça i escut* into *Martell de guerra*. Each green merges into a blue, with a better blue on 17–20 of the d20; ten new blue weapons. Every white, green and blue comes with its gems
  - Reason: answer 282
  - Observations: the blues only use existing gems. Pulled the live world first (`world:pull --diff`: same world)

## Screens

- **2026-10-28 · Screens 1.5 · Changed** · #332
  - Changes: the names of gems, weapons and monsters in the book's lists and the sheet's weapons and skills take the colour of their rarity, as the slot list and the piece card already did
  - Reason: answer 284 A: pieces with the same name are told apart only by colour
  - Observations: checked with Playwright: the three *Vitalitat* show white, green and blue

- **2026-10-28 · Screens 2.4 · Added** · #328
  - Changes: *＋ Raresa següent* in the gem, weapon and monster editors makes a copy one rarity up with the same name (linked as the evolution when there was none) and opens it; the name field warns when another kind of piece uses that name
  - Reason: answer 290 A, to keep one name per piece across rarities
  - Observations: online, the copy comes back from the server, so the editor waits for it before opening (the first try opened an empty editor). Checked with Playwright on *Arc de teix*

- **2026-10-28 · Screens 2.2, 2.5 · Added** · #324
  - Changes: *Artefactes del grup* under the bank shows the party's merging devices as anvils, each opening its card (which rarities it merges, with *Fusionar*); the *Fusionar* button moved there from the bank, and the text line about devices is gone
  - Reason: answer 279 A
  - Observations: checked with Playwright as palaui on a phone width

- **2026-10-28 · Screens 2.5 · Added** · #323
  - Changes: dragging a bank gem or weapon onto an identical one opens the merge panel with both chosen, ready to confirm for merges of 2 and waiting for the other copies for 3 or 4
  - Reason: answer 278 A
  - Observations: checked with Playwright: two *Espasa vella* dragged together offer *Espasa curta*, and merging gives it

- **2026-10-28 · Screens 2.2 · Added** · #322
  - Changes: pieces can be dragged between slots on the sheet: with the mouse after moving 6 px, on phones after holding 0.3 s, so swiping still scrolls. Slots that take the piece glow; dropping swaps or moves it in one `moveSlot` action, and touching still opens the card or panel
  - Reason: answer 277 A
  - Observations: checked with Playwright with a mouse and with emulated touch (a swipe scrolls, a hold and drag moves the piece, a quick tap opens the panel). Holding and letting go without moving acts as a tap

- **2026-10-28 · Screens 2.2, 2.4 · Added** · #321
  - Changes: filters for pieces: name, type, family, the stat it raises and the rarities, combined. They are in the master's slot list, and in the book's gems and weapons chapters, where filtering shows a flat list of results
  - Reason: answers 275 A and 276 A
  - Observations: checked with Playwright as master (greens that raise health) and as palaui (only known pieces). The family list first showed players families they had not found; it now only lists known ones

## ArtAndAudio

- **2026-10-28 · Audio 2.1 · Changed** · #325
  - Changes: the music no longer holds a chord all the time. Chords swell in, fade and leave a rest, two per moment; plain sine voices, quieter, and the fight chord lost the two notes a semitone apart. The wind is a little softer
  - Reason: Marc heard a steady, painful hum under the pleasant notes
  - Observations: the hum came from eight held voices, detuned in pairs so they beat, and a semitone cluster in fights. A test keeps chords free of semitones. Played 12 s in the browser without errors; judging it needs ears
