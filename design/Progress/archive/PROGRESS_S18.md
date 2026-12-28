# Progress: S 18 · Weapon families and the road

Entries of season 18, by area, newest first in each. Each area's GDD is linked from [GDD_Index](../../GDD/GDD_Index.md).

## General

- **2026-11-01 · General · Completed** · #666
  - Completed: S 0.18.0, the S 18 release named as such: everything of S 0.17.53 (road and night content, twelve weapon families, the family weapon at F+) plus the drawings checked in a real fight, ground marks redrawn in the map's style and the throw polished
  - Reason: Marc: «Aquesta era la S 18 ^^ potser pots revisar els dibuixos i fer algun petit repàs per a canviar després a la S 18!»

- **2026-11-01 · General · Completed** · #663
  - Completed: S 0.17.53 to main, the S 18 content: the map scene split; softer pins for places that are only stops; the meetings on the roads (wolves, a trail, night bats, the moon wolf, the travelling merchant, the bandits of the pass and their hideout, the fog light) and the wandering soul of the graveyard; new face parts (wolf hood, wolf eyes, merchant's hat, eyes from the other side); weapons from green with one slot to fill; twelve weapon families from blue (returning spears, shadow blades, hunting axes, duel swords, piercing bows, stunning maces, siege crossbows, chains, quake hammers and fire, ice and storm staffs) with bound gems, ground marks and a family weapon for each at guild rank F+; the bandit's knife and the moon fang
  - Reason: Marc: «Si creus que ho tenim, merge a dev i main»

- **2026-11-01 · General · Changed** · #640
  - Changed: the map scene, at 1,100 lines, is split into parts in `game/map/`: the camera, the joystick, the baked terrain, the floors below, the art loading, the secrets and the editor's marks; the scene keeps only what to draw and the touches, at 600 lines. Nothing changes on screen
  - Reason: Marc, S 18 plan: «511 A», split it before adding more to it

- **2026-11-01 · General · Completed** · #638
  - Completed: S 0.17.29 to main: no combat options on quiet or won maps; the UI review (phone map controls out of the way, dark scrollbars, tidier master cards, faces in the exploration strip, searching monsters and maps, one-line map toolbar on phones, filters two to a row, world names on screen); and the general review (tests three times faster, code and content shipped apart, map art loaded when needed, lint on every layer, stricter type checks, dead code gone, and five bugs fixed: plate gates spotted open, undoing a revealing step, unsafe swaps, hold-to-walk not stopping, a cut-short walk springing the wrong secret)
  - Reason: Marc: «Pugem tot»

- **2026-11-01 · General · Changed** · #632
  - Changed: the 70 painted map pieces (floors, walls, roofs, furniture; about 2 MB) load the first time a battle map is shown instead of at start, so a player who opens the game on the world map doesn't download them
  - Reason: Marc: «assegurar que no enviem imatges extra»

- **2026-11-01 · General · Refactored** · #631
  - Refactored: TypeScript now checks every read from a list or a record (`noUncheckedIndexedAccess`), so code can't use a missing entry as if it were there; only three places needed a guard
  - Reason: Marc: «revisió general, bugs, codi»

- **2026-11-01 · General · Refactored** · #630
  - Refactored: lint now also keeps `game` out of the HTML `ui` and `platform` out of both, dead code is gone (an old river drawing nobody used, and four unused helpers), and a content test checks every boss's rules with the validation that existed but nothing called
  - Reason: Marc: «revisió general, bugs, codi, arquitectura»

- **2026-11-01 · General · Changed** · #629
  - Changed: the game's code and its content (the world and the decor catalogue) ship as separate files, so a release that only changes code makes players download about 0.8 MB instead of 2.2 MB, and one that only changes the world about 1.4 MB
  - Reason: Marc: «assegurar que no enviem imatges extra etc»; the images were already fine (decor loads only what a map uses, the editor's thumbnails load lazily, every base art piece is used, and the deploy reuses unchanged files), but every release re-sent the whole world inside the code

- **2026-11-01 · General · Changed** · #628
  - Changed: the test suite runs in about 3.6 s instead of 11.4 s: test files share their loaded modules instead of reloading the whole world each, and the four quick difficulty checks (bat cave, party size, Vena Blava hall, meadow) play 16–20 simulated fights instead of 40–60, since `npm run balance` measures the same things in depth
  - Reason: Marc: «revisió general… i sobretot, optimització de tests»

- **2026-11-01 · General · Completed** · #615
  - Completed: S 0.17.7 to main: ways back to the road on every open edge of a map and swapping past mates (nobody gets stuck), cave ways out in the wall, the joystick on the left half of a phone and the camera on the right, no purple frame on things found or done, the master's helper cards clickable over the map, and the Casa dels gremis open in the market with a board inside
  - Reason: Marc: «Val», after his playtest of S 0.17.0

## Mechanics

- **2026-11-01 · Mechanics · Fixed** · #665
  - Fixed: the ground marks looked like flat coloured squares; they are now drawn in the map's style (scattered stones for rubble, tongues of flame, pale cracked ice). A thrown weapon can no longer be aimed at a mate's tile, and a throw that hits nobody no longer shows a die in the log
  - Reason: Marc asked to check the drawings before S 18: «potser pots revisar els dibuixos i fer algun petit repàs»

- **2026-11-01 · Mechanics · Added** · #661
  - Added: reaching rank F+ with the guilds gives every character, once, the choice of one blue family weapon, to claim on their sheet (the rank-up card says so); from rank E the Mestra dels gremis sells each of them, dear, for 90
  - Reason: Marc, answer 531 B: «conseguir una per jugador hauria de ser accessible, però no hauria de ser fàcil tenir-ne vàries»; «F+ a E ja obra que les puguis comprar encara que siguin cares»

- **2026-11-01 · Mechanics 4.7 · Added** · #650
  - Added: weapon gems can be bound to their weapon for good (not even the jeweller takes them out; the master can) and can fit only some kinds of weapon (a throw for spears and daggers, never bows or war hammers); the gem editor sets both and the gem card shows them. It is the ground for the weapon families from blue
  - Reason: Marc's weapons redesign, answer 522 B

- **2026-11-01 · Mechanics · Fixed** · #637
  - Fixed: a walk cut short by a foe coming into view before it reached a hidden trap sprang whatever stood where it stopped (a held plate, say) instead of nothing
  - Reason: found by the general review Marc asked for («revisió general, bugs»)

- **2026-11-01 · Mechanics · Fixed** · #635
  - Fixed: swapping places with a mate could move another player's character, put a walker into water it can't stand in, and skipped what a step does (seeing a hidden foe beside, finding a lever by its thread); now it only swaps with a mate the player moves too, where both can stand, and does what a step does
  - Reason: found by the general review Marc asked for («revisió general, bugs»)

- **2026-11-01 · Mechanics · Fixed** · #634
  - Fixed: *Desfer pas* could take back a step that had shown something new (unexplored ground in the dark, a lever found by its thread, a gate raised by a plate), so a player could peek and step back for free; such steps now stay, and reading a mark or revealing a foe closes the steps like an action
  - Reason: found by the general review Marc asked for («revisió general, bugs»)

- **2026-11-01 · Mechanics · Fixed** · #633
  - Fixed: a gate held by plates could be "found" with Perception like a secret door, and then whoever found it walked straight through it without anyone on the plates; gates now open only through their plates or lever, for everyone, and never shut on a fallen fighter lying in them
  - Reason: found by the general review Marc asked for («revisió general, bugs»)

- **2026-11-01 · Mechanics · Fixed** · #609
  - Fixed: nobody gets stuck where the party arrives: walking into a mate while exploring swaps the two, the ways back to the road stand on every open edge of a place's map instead of a signpost in the middle of the street (caves keep theirs by the entrance), and the party arrives next to the road
  - Reason: Marc: «Em quedo atrapat molt sovint degut a les sortides de la zona d'exploració, apareixo en un lloc que no em deixa moure'm, haurien de ser com les escales… els extrems del mapa que no tenen connexió abans ho poden ser»

## Content

- **2026-11-01 · Content 7 · Added** · #662
  - Added: the two weapon rewards of the roads that waited for the redesign: on a 20, the bandit of the pass drops the *Ganivet del bandoler*, a unique green dagger with *Punyalada per l'esquena* (strikes unseen or from behind far harder) and a free slot; and the moon wolf always leaves the *Ullal de la lluna*, a unique blue weapon passive with Damage +2 and Initiative +2
  - Reason: Marc, answers 426, 431 and 513 A

- **2026-11-01 · Content 2.2 · Added** · #660
  - Added: three mage staffs, each shooting an arcane missile from afar as its plain blow and holding one great spell for twice a long rest, with +5 precision and big damage: the fire mage's *Bola de foc* (a blast that leaves fire), the ice mage's *Raig de gel* (freezes the ground and slows), and the storm mage's *Llamp encadenat* (jumps on to two more foes nearby). A skill's trait now counts only when that skill is used
  - Reason: Marc's weapon families, answers 528 A and 529 A, and «posem un 3r bastó de mag també!!»

- **2026-11-01 · Content 2.2 · Added** · #659
  - Added: blows can leave marks on the ground for two rounds, rubble, fire or ice, shown on the map (rubble and ice are difficult ground, fire burns 3 from whoever ends a turn on it, and ice also takes 2 movement from whoever it hurts on their next turn); and the quake hammers, whose every blow leaves rubble, blue with *Terratrèmol* and *Cop de terratrèmol* bound, purple with one more free slot
  - Reason: Marc's weapon families, answer 523 A, and the ground the fire and ice staffs need (528 A, 529 A)

- **2026-11-01 · Content 2.2 · Added** · #658
  - Added: the chains, which drag a foe from 4 tiles away up to the wielder, like the Engolidor's tongue, and whose next blow at it does 2 more; blue with *Estirada de cadena* and *Encadenada* bound, purple with one more free slot. Also fixed: a mark, a taunt or a daze given by a blow that also moved its target put the target back where it was
  - Reason: Marc's weapon families, answer 530 A

- **2026-11-01 · Content 2.2 · Added** · #657
  - Added: the siege crossbows, much harder and surer than a bow (attack 7, precision 3) but they spend the turn after a shot reloading, and a shot taken without moving that turn does +3 damage; blue with *Recàrrega lenta*, *Tret repenjat* and *Virot pesant* bound, purple with one more free slot
  - Reason: Marc's weapon families, answer 532 A: «juntant això amb la habilitat de que si no et mous… pot ser poderosa»

- **2026-11-01 · Content 2.2 · Added** · #656
  - Added: the stunning maces, whose every hurting blow leaves the foe unable to move on its next turn (it can still strike); blue with *Cop sord* and *Maçada* bound, purple with one more free slot
  - Reason: Marc's weapon families, answer 527 B

- **2026-11-01 · Content 2.2 · Added** · #655
  - Added: the piercing bows, whose arrow goes through everyone on the straight line past the target as far as the bow reaches (on a slant, only the tile nearest the line at each step); blue with *Fletxa travessera* and *Corda tensa* bound, purple with one more free slot. Skills can now have the area *Travessa la línia*
  - Reason: Marc's weapon families, answer 523 A

- **2026-11-01 · Content 2.2 · Added** · #654
  - Added: the duel swords, whose wielder strikes back at once, with no roll, whenever a foe beside them attacks and misses; blue with *Rèplica* and *Estocada de duel* bound, purple with one more free slot
  - Reason: Marc's weapon families, answer 523 A

- **2026-11-01 · Content 2.2 · Added** · #653
  - Added: the hunting axes, whose mark makes prey of a foe: every blow of the whole party then hurts it 3 more instead of a mark's 1; blue with *Caçadora* and *Marcar la presa* bound, purple with one more free slot
  - Reason: Marc's weapon families, answer 523 A

- **2026-11-01 · Content 2.2 · Added** · #652
  - Added: the shadow blades, daggers whose every blow is far deadlier (+4 precision, +3 damage) against a foe that has not noticed the party yet or that is struck from behind; blue with *Ombra* and *Punyalada* bound, purple with one more free slot
  - Reason: Marc's weapon families, answers 523 A and 525 A

- **2026-11-01 · Content 2.2 · Added** · #651
  - Added: the first weapon family, the *Llances de tornada* (blue and purple): throw the spear at a tile in sight, wounding whoever is there, and while it is stuck there either call it back through every foe in between or appear where it is; its three gems are bound to it and the purple has one more free slot
  - Reason: Marc's weapons redesign, answers 518 A, 519 A, 522 B and 523 A

- **2026-11-01 · Content 2.1 · Changed** · #649
  - Changed: from green, every weapon that is not unique comes with one slot empty for the player to fill (the weapon passive, or the last skill when it has none), whether found, bought from the Ferrer, given or out of a merge; unique weapons still come full
  - Reason: Marc's weapons redesign, answer 517 A: «que tinguin per exemple dues plenes i una buida»

- **2026-11-01 · Content 7 · Fixed** · #648
  - Fixed: the two trails met on the roads had the same name, so the master could not tell them apart in the list of road maps; the rare one is now *Prat de les mates · un rastre*
  - Reason: seen forcing a road meeting in the browser

- **2026-11-01 · Content 7 · Added** · #647
  - Added: the wandering soul of the graveyard of Santa Bruma, a scene only at night: Elisenda, the miller's daughter the fog took, asks for the Font Negra; speaking to her calmly enough frees her, and she leaves everyone the *Mirada de l'altre món* (pale eyes from the other side) and the party a blue dust, once. Scenes can now be set to show up by day or by night, give everyone a look, and give dust from the scene editor
  - Reason: Marc, answers 430 and 516 A

- **2026-11-01 · Content 7 · Added** · #646
  - Added: the fog light, a pale light met by night on the riverbank that keeps its distance and vanishes at the end of its second turn; caught in time, it always leaves the *Gemma de boira*, a unique blue passive with Movement +2 that walks over difficult ground as if it were not there
  - Reason: Marc, answers 432 and 515 A

- **2026-11-01 · Content 7 · Added** · #645
  - Added: bandits on the mountain pass by day, one of them carrying the bandit's map; beating him shows the Amagatall dels Bandolers on the world map, which now has a map of its own: a camp in a forest clearing with tents, the bandits' cart and a fire, where the cap de colla waits with a bandit and a slinger, beside a chest with what they stole
  - Reason: Marc, answers 426 and 512 A (the bandit's knife waits for the weapons' redesign, 513 A)

- **2026-11-01 · Content 7 · Added** · #644
  - Added: the travelling merchant met by day on the roads, in a meadow. He always sells the *Barret de mercader*, a new face part nobody else sells, and each meeting brings two other green pieces at a good price (3, where Riudarenes asks 4 or 5) and a rumour of a place the party does not know yet; the next meeting brings different ones
  - Reason: Marc, answers 427 and 514 A

- **2026-11-01 · Content 7 · Added** · #643
  - Added: the first meetings on the roads, each on a painted stretch of road with a way back to the road at each end: two grey wolves by day in the forest (the *Caputxa de llop* the first time), a trail by day in a meadow to a hidden chest (two green dusts and a coin, or one time in four a blue dust), four night bats in the forest (on a 20 the unique green *Oïda de ratpenat*, Perception +2 and Initiative +1) and, rarely at night by the river, the purple moon wolf alone (the *Ulls de llop*)
  - Reason: Marc's road and night content, answers 421 to 431, with the moon wolf purple (510 B), first of S 18 (507 A)

- **2026-11-01 · Content 4 · Added** · #642
  - Added: two new face parts to earn, the *Caputxa de llop* (a grey wolf pelt with its ears and snout over the head) for beating the grey wolves of the roads, and the *Ulls de llop* (amber eyes) for beating the moon wolf; neither wolf is on any map yet, they come with the road meetings
  - Reason: Marc's road and night rewards, answers 425 and 431 (S 18 plan, 507 A)

- **2026-11-01 · Content · Changed** · #614
  - Changed: the Casa dels gremis stands open in the market like the tavern instead of behind a door: the east street opens onto a plaza with a statue, benches and bunting, and an L-shaped hall holds a long table under a chandelier, a hearth, a second guild board, a corner for each guild (smiths' anvil, hunters' trophies, carters' crates, merchants' scales), an archive of books, and the Mestra behind her counter
  - Reason: Marc: «hauria de ser com la taberna, obert en el mapa i l'edifici hauria de tenir més detall… sembla molt quadrat i que existeix només per als jugadors, hauria de tenir el butlletí de missions a dins també»

- **2026-11-01 · Content · Fixed** · #612
  - Fixed: in the caves, dungeons and the Teler the way back to the road is in the edge wall by the entrance instead of on the floor where the party arrives, so the first step no longer asks to leave
  - Reason: checking #609 in the browser, Nil's first step in the Cova dels Ratpenats walked into the signpost; Marc: «Em quedo atrapat molt sovint degut a les sortides de la zona d'exploració»

## Screens

- **2026-11-01 · Screens · Fixed** · #636
  - Fixed: holding a key or the joystick kept walking past a foe coming into view, after a trap and under a window that opened by itself; it now stops there. Online, a step no longer sends an extra turn after it
  - Reason: found by the general review Marc asked for («revisió general, bugs»)

- **2026-11-01 · Screens · Changed** · #627
  - Changed: the *Partida nova* field says what to write (*Nom de la partida*)
  - Reason: UI review asked by Marc: the field was an empty box with only a greyed *Crear* beside it

- **2026-11-01 · Screens · Fixed** · #626
  - Fixed: a place's name on the world map prefers a spot that stays wholly on screen, so names by the edge of a phone are no longer cut
  - Reason: UI review asked by Marc: on a phone *Ermita de Santa Bruma* and *Amagatell dels Bandolers* were cut at the screen's edge

- **2026-11-01 · Screens · Changed** · #625
  - Changed: the *Mapes* list has a search box (a map's or a place's name) and says where each map belongs (📍 Riudarenes) and whether it is won
  - Reason: UI review asked by Marc: thirty maps in one long list with only their size

- **2026-11-01 · Screens · Changed** · #624
  - Changed: on phones the filter lists (kind, family, stat) sit two to a row, so the book's gems and weapons and the master's slot list show their items sooner
  - Reason: UI review asked by Marc: the three lists took a whole row each before the list started

- **2026-11-01 · Screens · Changed** · #623
  - Changed: on phones the map screen's top row stays on one line: *←* alone, the map's name cut short with an ellipsis, the camera and *✎ Editar*
  - Reason: UI review asked by Marc: *Editar* fell alone onto a second row and long names pushed the buttons off screen

- **2026-11-01 · Screens · Changed** · #622
  - Changed: *Començar combat* has a search box over the monsters, groups them by family with each one's face, rings the chosen ones and lists them (*Triats: Llop ×2*)
  - Reason: UI review asked by Marc: the monsters were one long flat list of forty names

- **2026-11-01 · Screens · Changed** · #621
  - Changed: while exploring, the strip shows the party as small faces instead of initials, the one being walked ringed in gold, and touching a face walks that character
  - Reason: UI review asked by Marc («cohesió general»): faces are how the party shows everywhere else, and choosing whom to walk needed a touch on their token on the map

- **2026-11-01 · Screens · Changed** · #620
  - Changed: the master's party cards are tidier: *📜 Fitxa* beside the name, the life bar on its own line with *−1*, *+1* and *❤ Curar* under it, *🎲 Tirar* and *🎁 Donar* in one row, and four cards in a row on a computer
  - Reason: UI review asked by Marc: *Fitxa* sat alone on a last row and the fourth card alone on a second line

- **2026-11-01 · Screens · Changed** · #619
  - Changed: every scrollbar is thin and dark, a pale thumb on a clear track, instead of the browser's white bar in the computer's panels
  - Reason: UI review asked by Marc («fer una review molt profunda de totes les UI»): the sheet and the master screen showed a white scrollbar beside dark panels

- **2026-11-01 · Screens · Fixed** · #618
  - Fixed: on phones the *Món / Exploració* switch and the camera sit in a row under the strip instead of in the middle of the left edge, where they hid the party; the strip's walking hint speaks of the finger on touch screens and of WASD with a keyboard
  - Reason: UI review asked by Marc («fer una review molt profunda de totes les UI»): the switch covered Nil on arrival and in a fight

- **2026-11-01 · Screens · Removed** · #617
  - Removed: combat options on maps only for exploring and on maps already won: no *⚔ Començar combat* on the map screen, no *⚔ Començar el combat* in the exploration menu, no weapon to strike first; a place's card lists its maps as *🗺 Mapes* and no longer offers *Explorar* twice
  - Reason: Marc: «crec que hem d'eliminar les opcions de combat en mapes que són d'exploració només o finalitzats, no les farem servir»

- **2026-11-01 · Screens · Fixed** · #613
  - Fixed: the master's helper cards (a quest step to tick, *Mostrar als jugadors*, *D'acord*) can be touched again over the exploration map; the map under them took the taps
  - Reason: found while checking Marc's playtest fixes: *D'acord* on Rosa's card could not be pressed

- **2026-11-01 · Screens · Fixed** · #611
  - Fixed: the master's purple frame only marks secrets and hidden exits nobody in the party has found yet and that are not spent, so opened chests, read plaques and pulled levers no longer look as if something were left to find
  - Reason: Marc: «Els tresors i coses ja complertes no haurien de tenir el halo lila, sembla que encara les puguis descobrir o fer alguna cosa més»

- **2026-11-01 · Screens · Changed** · #610
  - Changed: on phones the joystick only shows on the left half of the map; sliding a finger on the right half moves the camera again
  - Reason: Marc: «Tenies raó, el joystick de mòbil només a la meitat esquerra, la dreta mou la càmera com abans»

## ArtAndAudio

- **2026-11-01 · ArtAndAudio · Added** · #641
  - Added: places that are only a stop on the way (no map of their own: the Torre de Guaita, the Mas Abandonat, the Cleda d'en Bernat, the Font del Camí, the Amagatall dels Bandolers and the Pas del Sud-est) wear a thinner leather-brown ring and a warmer disc on the world map, so the places to explore stand out; a place that gets a map turns into an ordinary pin by itself
  - Reason: Marc, answer 509: «haurien de ser diferents, potser només el contorn/color, res massa gran»
