# Progress: S 16 · Smarter foes

Entries of season 16, by area, newest first in each. Each area's GDD is linked from [GDD_Index](../../GDD/GDD_Index.md).

## General

- **2026-10-31 · General · Completed** · #544
  - Completed: S 0.16.0. Smarter foes: they plan their route across the map, join a fight only when they see the party or share its room, remember where they last saw it, fight by their family's behaviours, and the camera stays still on their turns while the unseen ones leave no trace; the valley rebalanced for them. Also chapter 1-4 after 1-3, faces for scene speakers and on cards and quests, sleeping at the tavern, paths between close places, and dragging pieces to the cart and the chest
  - Reason: Marc: «Si, primer dev i després main»

- **2026-10-31 · General · Decided** · #533
  - Decision: chapter 1-4 waits for 1-3; any piece can be dragged to a chosen slot of the cart or the chest and back; scene speakers have faces, linked to a person of the world or made from their name; faces also on tile info, the master's «says» card, the book's people and quest givers; the innkeeper sells a long rest for 1 coin a character, waking at 6; direct paths between close places of the valley; foes plan the whole route, keep to who they can reach and make way in narrow passages; each monster family picks its behaviours from a shared dictionary by its skills, its health and its foes' state; only foes that see the party or share its room join a fight, counted in real steps, and a foe that sees no one goes where it last saw the party; the camera stays still on foes' turns, and foes out of sight leave no messages, moves or names
  - Reason: Marc's playtest of the Font Negra and the valley, and answers 447–456 (all A; «cada família pot tenir el seu codi de comportament que ve de un diccionari de mètodes de comportament general… basant-se en el seu armament, vida restant, estat dels oponents»; «compte que els tests no s'encallin… fem-ho amb cura»)

## Mechanics

- **2026-10-31 · Mechanics · Added** · #542
  - Added: monster behaviours: each family picks from *Van a pel més ferit*, *Guarden la distància*, *Empenyen i estiren*, *Curen els seus* and *Fugen molt ferits* in its editor, or takes them from its monsters' arms; the valley's families get their own
  - Reason: Marc: «cada família pot tenir el seu codi de comportament que ve d'un diccionari de mètodes de comportament general, cada família escull els seus basant-se en el seu armament (habilitats), vida restant, estat dels oponents» (answer 454 A)

- **2026-10-31 · Mechanics · Changed** · #540
  - Changes: a combat begun from an exploration brings in the foes that see the party and those in the same room within 6 real steps, so doorways stop the chain; foes remember where they last saw the party and go there when they see nobody, instead of always knowing where everyone is
  - Reason: Marc: «es veu moviment d'enemics que no estan a la vista… els enemics han creuat sales en la Font Negra i el combat s'ha desequilibrat» (answer 455 A)

- **2026-10-31 · Mechanics · Changed** · #539
  - Changes: the monster bot counts the way to the party in steps along the map, round water and walls and over fords, bridges and open doors, and walks as far along it as it can; it does not walk towards foes it cannot reach; its packmates cost 3 steps instead of blocking, and in a narrow passage with a packmate behind it strikes from or steps into a nook
  - Reason: Marc: «el pathfinding dels enemics fa que no siguin capaços de creuar zones bé, és molt fàcil amb un arc anar disparant ja que no saben com anar per un pont… aquests poden encallar-se» (answer 453 A, «compte que els tests no s'encallin»)

- **2026-10-31 · Mechanics · Added** · #536
  - Added: sleeping at the tavern: beside the innkeeper, a long rest for 1 coin a character, paid by whoever asks, waking at 6:00
  - Reason: Marc: «a la taverna hauríem de poder dormir (descans llarg)» (answer 451 A)

- **2026-10-31 · Mechanics · Added** · #534
  - Added: scene speakers have faces: the master links a speaker to a person of the world or a vendor of the scene, or gives them a face of their own; otherwise one is made from their name. Quima at the Font del Camí wears her vendor's face. The shop shows its seller's face too
  - Reason: Marc: «personatges amb només diàleg haurien de tenir retrat també (inclòs quan només el màster ho veu perquè és rol i no videojoc)… jo parlava d'algú que en un mapa d'exploració ja té retrat, simplement aquest no apareixia en el diàleg» (answer 449 A)

## Content

- **2026-10-31 · Content · Changed** · #543
  - Changes: rebalanced for the smarter foes: the spider mother +5 health (was +8) and the screeching bat +4 (was +6); arena challenges 7 (two purple alpha wolves and two purple veterans), 9 (four veterans and two fighters) and 10 (the champion, four veterans and a fighter); the Teixidors' machines only go for the hurt and heal theirs. The cave's starting run is 45%, the purple party's arena 7–10 is 85/60/40/10%, the valley's party clears the Vena Blava 37% of the times
  - Reason: Marc: «això potser requerirà reequilibri i optimització de tests de combat, fem-ho amb cura» (answers 453–456 A)

- **2026-10-31 · Content · Changed** · #537
  - Changes: eight paths join close places directly (Cabana–Cleda, Torre–Canyar, Pont Vell–Font del Camí, Molí–Pont Vell, Molí–Mas Abandonat, Cleda–Santuari, Font del Camí–Amagatall, Mina Vella–Santuari); the road from Riudarenes straight to the Font Negra is gone, as going through the Pont Vell takes as long
  - Reason: Marc: «molts camins no tenen sentit, com haver de passar per Riudarenes quan dos llocs són molt a prop i es comuniquen» (answer 452 A)

- **2026-10-31 · Content · Changed** · #533
  - Changes: *En Jaume no ha tornat* (1-4) waits for *Les cabres de la Font Negra* (1-3) instead of the bridge, and so do the two side quests that follow Jaume
  - Reason: Marc: «el capítol 1-4 pot ser acceptat abans de completar el 1-3» (answer 447 A)

## Screens

- **2026-10-31 · Screens · Changed** · #541
  - Changes: the camera stays still on foes' turns; foes the party does not see show as *?* in the turn order, leave no *s'acosta* or *espera* line, and their moves pass without the pause; the master sees everything
  - Reason: Marc: «la càmera no s'hauria de moure quan mouen els enemics; es veu moviment d'enemics que no estan a la vista» (answer 456 A)

- **2026-10-31 · Screens · Added** · #538
  - Added: dragging pieces of the sheet (bank, soul, weapons, gems) onto a chosen empty slot of the cart or the chest, and from them onto a chosen slot of the character; touching still works
  - Reason: Marc: «vull poder arrossegar els ítems del banc o qualsevol lloc al carro grupal enlloc d'apretar i seleccionar (quan és permès usar-lo, òbviament)» (answer 448 A)

- **2026-10-31 · Screens · Added** · #535
  - Added: faces of people and vendors on their tile card, on the master's *Parlen amb …* prompt, in a place's *Persones*, and for whoever gives a quest: on the quest's page, beside *Ho encarrega* and in the place's *Missions*
  - Reason: answer 450 A, after Marc asked for portraits for every character who speaks
