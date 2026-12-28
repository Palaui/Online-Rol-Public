# Progress: S 12 · The painted maps

Entries of season 12, by area, newest first in each. Each area's GDD is linked from [GDD_Index](../../GDD/GDD_Index.md).

## General

- **2026-10-29 · General · Completed** · #432
  - Completed: S 0.12.0, the painted world map: relief, mountain ranges and water worked out by the server and kept on each device, pins for places, farmsteads, towers and fields across the land, roads that follow the land in a network, smooth shores, and a sun that follows the game clock with mountain shadows, morning mist and window lights at night; routes to far places with a stop at every place on the way; places found by sight, quests and people, never walked to blind; scenes at places without a map played as group dialogues (votes, everyone rolls, coins, shops, healing), with four first scenes and the master's scene editor; the credits in the options
  - Reason: Marc asked for a world map as beautiful as the zone maps, then for travel, discovery and small places to visit without a map (answers 336 A–360 A)

- **2026-10-29 · General · Completed** · #412
  - Completed: S 0.11.34, maps only for exploring (the party roams together with no turns and finds secrets by going close), hidden exits, floors above others with the floors below showing dark and blurred; the tavern's upper floor and cellar, the hermitage's crypt, the Molí de l'Estany's three floors, and the Mina Vella split at the shaft with the lake on its own map
  - Reason: Marc asked for maps with more than one height and for exploration maps without turns (answers 317 B–329 A)

- **2026-10-29 · General · Completed** · #400
  - Completed: S 0.11.25 (S 0.11.24 shipped the code but the server kept its old maps until the world base was refreshed), every map is painted in the 2-Minute Tabletop style (CC BY-NC): painted floors, walls, water with banks and currents, bridges, roofs, trees and window light; free decor from about 3,400 pieces placed anywhere, turned and scaled, with sets and a scatter brush; floor zones; the Ermita, the market with its new tavern, the caves, the mine and the outdoor maps all redesigned; people and vendors as painted tokens by trade, players and foes as portraits with a much larger customizer; secrets, chests and traps in the same art; checks that everyone starts on a square they can stand on and big furniture blocks
  - Reason: Marc asked for maps like the D&D painted ones and then for every map in the new style («això volem»)

- **2026-10-28 · General · Completed** · #379
  - Completed: S 0.11.4, *Opcions* is a tab of the bottom bar with the master's *Màster / Jugador* switch, and each campaign has its play mode, which the master changes at any moment; in *Videojoc* the server plays master and the master plays as *Jugador*, moving any of the party
  - Reason: Marc asked to see the modes in the options, the switch only there, and to play *Videojoc* as the master carrying a player (answers 304 A, 305 A)

- **2026-10-28 · General · Completed** · #375
  - Completed: S 0.11.1, the master can restart a campaign from its page, keeping its players with new characters and a copy of the old one on the server
  - Reason: Marc asked for a restart button above the delete one

## Mechanics

- **2026-10-29 · Mechanics 6.5 · Added** · #429
  - Changes: scenes at places, played as a group dialogue (text with Següent for all, voted answers, everyone rolls and the best counts, effects: pieces, quests, places, reputation, healing, shop); four first scenes at four new places (Mas Abandonat, Cleda d'en Bernat, Font del Camí, Santuari del Roure); paths to quest places hidden; the party finds what it sees when the world changes
  - Reason: Marc: «alguns punts del mapamundi poden tenir icona… no hi ha un sub-mapa… Tot el que ocorre, ocorre com a diàleg, el grup ha de fer les coses com a grup» (answers 345 A, 346 A, 348 A, 349 A, 350 A, 351 A, 354 A)

- **2026-10-29 · Mechanics 6.5 · Added** · #428
  - Changes: four place kinds for small places with scenes: Masia, Santuari, Font and Cleda, each with its pin icon and a little painted scene on the world map
  - Reason: answer 355 A

- **2026-10-29 · Mechanics 6.5 · Changed** · #427
  - Changes: the party never travels to a place not found; paths are seen on arrival or hidden; arriving finds the places along seen paths; people can reveal places when talked to; quests keep revealing places on accept; older saves find the places seen from the party
  - Reason: Marc: «no han de poder mai anar a llocs no descoberts… Els llocs poden tenir més d'una manera de ser descoberts» (answer 352 A)

- **2026-10-29 · Mechanics 6.5 · Added** · #425
  - Changes: routes: the party heads for any reachable place over known paths (plus paths leaving where it is), *Anar-hi* on the place card with the total time and the places on the way; it stops at every place on the way and asks to stop or go on (vote in the videogame, master at the table); no travel times on the map; the pin's head can be touched
  - Reason: Marc: «estic pensant en no posar temps al mapa… el sistema calcula la manera més ràpida d'anar… si creuem alguna zona… el grup para i apareix la pregunta de si volem parar o continuar» (answers 341 A, 342 A, 343 A, 344 B)

- **2026-10-29 · Mechanics 5.16 · Changed** · #422
  - Changes: on maps with turns each character moves on their own while exploring; the party no longer follows its leader there, and *Separar-se* / *Anar junts* are gone; it still walks together on maps only for exploring
  - Reason: Marc: «335, quan hi ha possibilitat de combat, mai van junts!»

- **2026-10-29 · Mechanics 4.10 · Fixed** · #421
  - Changes: small things from the solo playtest: the help of a term opens above the character creator; reward lists colour each piece's name by rarity and the master's pickers add its colour (*Moneda · verda*); buying a rumour says in the log what the party now knows; the world map marks where a quest in progress leads and tells main quests (gold !) from side ones (silver !); *Separar-se* is not offered with one character
  - Reason: Marc: «Petits defectes que deixo per més endavant, corregim-los tots si us plau»

- **2026-10-29 · Mechanics 5.16b · Changed** · #420
  - Changes: in the videogame every player of the campaign plays it too, running the whole party (before, only the master's login could, and players saw nothing to do)
  - Reason: Marc: «334 A, tot i que jo ho faré desde màster, està bé que un grup de jugadors pugui jugar sense que siguin màsters»

- **2026-10-29 · Mechanics 5.16b · Fixed** · #419
  - Changes: online, the machine rolls the initiative of an exploration (it never did, so the party could not move on maps with turns); travelling ends an exploration instead of doing nothing; touching a person with nothing to offer shows their card; a test plays the whole chapter 1 main thread as a lone videogame player, running the machine like the server, and fails at once naming the quest and step where it would get stuck
  - Reason: Marc: «necessitem detectar quasi immediatament si ens quedem encallats en els tests», after a solo playtest stalled at the Pont Vell

- **2026-10-29 · Mechanics 6.2 · Fixed** · #418
  - Changes: a floor above starts at a column and row of the floor below of 0 or more; the server refused negative ones, so the editor no longer offers them
  - Reason: found while checking the new actions against the server's rules

- **2026-10-29 · Mechanics 4.12 · Added** · #417
  - Changes: decisions open at their moment (seen, beaten, talked to, arrived), by themselves in the videogame and closing once everyone votes, or with a card for the master; options can send foes away or change where exits lead; Ferran's deal is a decision
  - Reason: Marc: «333 A, de nou, en altres modes, el màster rep un popup sobre si vol obrir la decisió… El màster en tots els modes te moltes ajudes automatitzades»

- **2026-10-29 · Mechanics 6.2 · Added** · #416
  - Changes: people say lines to the players and vendors greet, and quests end with their giver's thanks; in the videogame the players read them, with a master the master gets them as a card when a player talks to someone
  - Reason: Marc: «332 A, en els altres modes això surt com a popup només al màster per tenir una idea de que dir»

- **2026-10-29 · Mechanics 4.10 · Added** · #415
  - Changes: quest steps that tick on talking to a person or arriving at a place, in order; the master gets a card to mark them in games with a master; the eight steps that only the master could tick now tick themselves
  - Reason: Marc: «331 A, també es pot fer en els altres modes, que… aparegui un popup només al màster que informi de que un pas s'ha completat i si vol marcar-lo com a fet»

- **2026-10-29 · Mechanics 4.10 · Added** · #414
  - Changes: in the videogame the player hands in a finished quest beside its giver; a finished quest shows a green ✔ on its giver, on its place in the world map and on the main quest's button, in every mode
  - Reason: Marc wants to play the videogame alone and the quests stalled without a master (answer 330 A: «hem de marcar amb una icona que hi ha missió completada… també val pels altres modes»)

- **2026-10-29 · Mechanics 6.2 · Changed** · #411
  - Changes: under a floor above, every floor further down shows too, each darker, up to three, still baked once into one picture
  - Reason: from the mill's attic only the library's balcony showed, not the ground two floors down; Marc: «Creus que això és millorable?… Si, si us plau»

- **2026-10-29 · Mechanics 6.7 · Changed** · #409
  - Changes: a place counts as completed only when the maps its maps lead to through exits, and that belong to no other place, are won too
  - Reason: with the mine split, beating the rooms above must not complete the mine before the Engolidor falls

- **2026-10-29 · Mechanics 6.2 · Added** · #406
  - Changes: a map can be the floor above another; the floor below shows through its empty parts, dark and blurred, baked once
  - Reason: Marc: «el segon pis podem fer que el mercat del primer pis es vegi però enfosquit, difuminat… Que es noti que és una planta diferent… que sigui ben optimitzat» (answer 321 A)

- **2026-10-29 · Mechanics 6.6 · Added** · #405
  - Changes: an exit can be hidden with a difficulty, found with Perception like a secret and shown to everyone once taken
  - Reason: Marc: «a la mateixa taverna hi ha una porta al terra de fusta que porta a un soterrani, aquesta necessita percepció»

- **2026-10-29 · Mechanics 5.16 · Added** · #404
  - Changes: maps marked *Només exploració* are explored without initiative, turns or rolls: the party walks anywhere together, uses chests, exits and people freely, and finds secrets with a fixed 10 + Perception as it goes close; the master can still begin a fight there
  - Reason: Marc: «En els que son únicament d'exploració, la party sempre va junta i te moviment infinit… la percepció i coses amagades segueixen funcionant» (answers 318 A, 319 A, 320 A, 323 A)

- **2026-10-29 · Mechanics 6.2 · Added** · #396
  - Changes: floor zones painted per square (eleven materials, natural ones with soft edges), sets of decor placed in one touch, a scatter brush, and checks that every foe, person, vendor and exit stands where it can and every big piece of furniture blocks its squares
  - Reason: Marc: «les millores per a un altre dia semblen molt importants… assegurar que els enemics no comencen en caselles on no toca, que les colisions estiguin bé»

- **2026-10-29 · Mechanics 6.2 · Added** · #395
  - Changes: maps carry free decor: about 3,400 painted pieces placed anywhere, turned, scaled, mirrored and layered, with the *Decoració* tool in the map editor; a new invisible *Obstacle* prop blocks squares under big pieces
  - Reason: Marc: «els nostres mapes segueixen tenint el bloqueig de la grid on tot mesura una sola casella i ens treu molta llibertat artística»; a study of the downloaded example maps

- **2026-10-28 · Mechanics 6.2 · Added** · #381
  - Changes: new props *Altar*, *Banc* and *Braser* (standing), *Espelmes* (flat) and *Finestra* (hangs on a wall)
  - Reason: the Ermita as a chapel and light through windows (answers 307 A, 314 A)

## Content

- **2026-10-29 · Content · Added** · #410
  - Changes: the Molí de l'Estany gets its maps: the ground floor with the lake and the water wheel, the library with Remei, and the attic with the old records, each floor over the one below
  - Reason: Marc chose the mill's tower for the floors (answer 324 A)

- **2026-10-29 · Content · Changed** · #409
  - Changes: the Mina Vella is split at the shaft into the four rooms above and the lake below, the rooms unchanged, joined by exits; the master's notes say how to send the party to the Order's lake
  - Reason: Marc asked whether splitting dungeons into floors could help, keeping the tested rooms intact; a pilot on the biggest map (answer 329 A)

- **2026-10-29 · Content · Added** · #408
  - Changes: a crypt under the hermitage, reached by a hidden slab beside the altar, with Santa Bruma's tomb, the Weavers' sign and an offering box
  - Reason: Marc chose the crypt for the hermitage (answer 325 A)

- **2026-10-29 · Content · Added** · #407
  - Changes: the tavern gets an upper floor (rooms for rent, Oriol's bedroom, a linen store) reached by its stairs and a cellar reached by a hidden trapdoor, with two potions in chests; the market, the tavern's floors and the hermitage are maps only for exploring
  - Reason: Marc: «A la taberna podem pujar al segon pis… hi ha una porta al terra de fusta que porta a un soterrani… una saleta petita amb un parell de cofres i en aquests un consumible (poció) senzill cadascun» (answers 317 B, 318 A, 322 A)

- **2026-10-29 · Content · Changed** · #399
  - Changes: the Ermita grows to 19×22: still a cross, now with a round apse and a saint under a window, a raised altar, three long pews a side and a narrow runner, the saint's niche with the candle-maker, Fra Simó's cell with cot and desk, light shafts, and a churchyard with graves and a herb garden; the market square gets ragged houses with chimneys, a church with steps and candles, a 3×3 hero fountain, cobbles fading into earth, bunting, tents and stalls with their goods, Pere's wagon and a smithy, with everyone by their trade (the tavern is untouched); the Clariana del bosc grows to 18×13 with a mossy fallen log, a fairy ring, a pond and light shafts
  - Reason: Marc: «anar passant mapes al nou estil (tots)»

- **2026-10-29 · Content · Changed** · #398
  - Changes: the four outdoor maps are rebuilt in the painted style with tree and reed bands two to four deep, earth paths, floor zones and free decor: the Clariana del caçador (24×16, a camp with a fire ring and log seats, a thatched hut, a store tent, skinning and tanning racks, a pond), the Prat de les cabres (26×16, a curved pen with a broken fence and hoof tracks, a thatched shelter, a shepherd's spot under an oak, a spring and stream), the Pont Vell (26×16, a meandering river with stony banks and foam under the bridge, a roadside shrine, the wolves' ambush by a broken wagon, a ruined watchpost) and the Canyar de Ponent (26×16, murky pools with lily pads, a broken boardwalk, a sunken wagon, bones, dead trees); the goats, wolves and the hunter keep their places, the swamp's foes and chest move one square with the map
  - Reason: Marc: «anar passant mapes al nou estil (tots)»

- **2026-10-29 · Content · Changed** · #397
  - Changes: the five underground maps are dressed in the painted style with floor zones and free decor: the Cova dels Ratpenats (guano, webs, the miners' abandoned store, Jaume's camp with a candle, the nest), the Vena Blava (the Weavers' hall with a loom, brass tubes and crystals, a workshop, an armillary sphere, the heart chamber in cold light), the Font Negra (goat dens on straw, a spring shrine with candles, hints of the Vena), the Order's lake camp (tent, campfire, desk with maps, banners, a crossbow post) and the Mina Vella (the deserters' watch, timbered galleries, rails and ore carts, a winch, the foreman's office, the lake shore); every foe, person, secret and exit stays where it was
  - Reason: Marc: «anar passant mapes al nou estil (tots)»

- **2026-10-29 · Content · Changed** · #395
  - Changes: the market's tavern is rebuilt as an 18×13 inn with a yard, a porch, a stone taproom, a bar with kegs and a cellar, a kitchen and a wooden dining room with a hearth, dressed with about 90 free decor pieces; the square grows to 28×33
  - Reason: Marc: «mira exemples de taberna del que ens hem baixat i la nostra taberna... No s'assemblen en res»

- **2026-10-29 · Content · Changed** · #394
  - Changes: the Plaça del mercat grows six rows south: the south street goes on and a tavern opens on it (wooden floor, bar, barrels, tables, hearth, windows), so the map is no longer a rectangle; its people move next to what they do (stalls, cart, haystack, anvil, the north street, a tavern table)
  - Reason: Marc: «afegir una taberna al mercat (que trenqui la forma rectangular) i que els personatges no estiguin simplement enmig»

- **2026-10-28 · Content · Changed** · #385
  - Changes: the Ermita de Santa Bruma is a cross-shaped chapel with an altar, candles, braziers, benches and windows that let daylight in; the Plaça del mercat uses the new town style
  - Reason: answer 314 A; Marc: «l'ermita estaria bé que fos en forma de creu»

## Screens

- **2026-10-29 · Screens 6b · Added** · #430
  - Changes: the master edits a place's scene from the place editor: steps of text, answers or a roll, where each leads, and coins, quests, places found and healing; one scene per place, deletable
  - Reason: answer 347 A

- **2026-10-28 · Screens 4.0, 4.6 · Changed** · #378
  - Changes: on the server the master sees *Mode d'aquesta partida* in *Opcions*, with what each mode means online; in *Màster sol* and *Videojoc* the master's creator only shows the characters no player has
  - Reason: answer 304 A; Marc: «No veig el mode videojoc ni els altres a les opcions»

- **2026-10-28 · Screens 1.4, 4.6 · Changed** · #377
  - Changes: the options are a *⚙ Opcions* tab at the end of the bottom navigation, a page like *Partides*, instead of a ⚙ button on some screens; the *Jugador / Màster* switch moved from the top of the screens into it, as *👁 Màster o jugador*, which only the master sees
  - Reason: answer 305 A; Marc: «canviem el accés de jugador/màster a les opcions només, així és accessible en totes les pantalles»

- **2026-10-28 · Screens 4.5 · Added** · #374
  - Changes: a campaign's page has *Reiniciar la partida* (touched twice) above *Esborrar la partida*, also on the first campaign: it starts again from the world as it is now, its players stay with new characters to create, and the server keeps a copy of the old one
  - Reason: Marc: «necessitem un botó de reiniciar partida damunt del de esborrar»

## ArtAndAudio

- **2026-10-29 · Art 2 · Added** · #431
  - Changes: the painted world map has a sun that follows the game clock (east, south, west), coloured by the hour with a fixed north-west fill; short shadows of trees and houses; mountains cast shadows over the valleys; small uneven window lights, campfires and candles at night instead of round lamps; morning mist over water and the valley floor; the light is baked per hour and moves with the party while it travels
  - Reason: Marc: «hora i il·luminació al mapamundi, la única font d'il·luminació dinàmica és la del sol, la resta són capes estàtiques… hem de bakejar per optimitzar» (answers 356 A to 360 A)

- **2026-10-29 · Art 2 · Changed** · #426
  - Changes: the device keeps the painted world's relief pictures and asks the server only when the world changes
  - Reason: answer 353 A

- **2026-10-29 · Art 2 · Changed** · #424
  - Changes: the painted world map draws paths as painted roads that follow the land and share a network (no more dotted lines); main roads slightly exaggerated; travel times at the middle of each road; the party banner rides along the road; lakes, rivers and sea get a smooth traced shore line with a foam edge
  - Reason: Marc: «Comencem amb la costa… millores de camins… Preferiria que no existís la línia de punts discontinus entre llocs i que els camins es calculessin diferent»

- **2026-10-29 · Art 2 · Changed** · #424
  - Changes: mountains rebuilt as real ranges: peaks towards the heart, valleys between ridges, lit and shaded slopes, woods up the valleys, snow on the crests; watchtowers on the edge of each quarter of the ranges; pins of places players do not know yet are smaller; noise turned per scale so no shape follows the grid
  - Reason: Marc: «podem millorar les muntanyes una mica més»

- **2026-10-29 · Art 2 · Changed** · #424
  - Changes: the painted world map marks places with painted pins; farmsteads with fields, watchtowers on the mountains, rock outcrops and slope conifers fill the land; the meadow varies (lush by water, dry patches, flowers); a green treeline climbs the foot of the ranges
  - Reason: Marc: «és difícil escollir a quin lloc anar, potser falten icones… una torre a les muntanyes, una zona de conreus, una casa en un racó… el terra verd… és igual en tota la vall»

- **2026-10-29 · Art 2 · Changed** · #424
  - Changes: the painted world map's relief, water and clouds are worked out by the server and sent as three pictures, so opening the world no longer freezes the game (3.9 s before, two 0.2 s pauses now); rivers are part of the same water as the lakes and open into them
  - Reason: Marc: «els rius encara no encaixen amb els llacs… està optimitzat? Crec que poden ser imatges més o menys fixes» (answer 340 A)

- **2026-10-29 · Art 2 · Added** · #424
  - Changes: a painted world map (prototype look *Pintat*, the default): terrain painted with the zones' textures, canopy forests, rock and snow mountains, banked lakes and ribbon rivers, small painted scenes for places, earth paths; baked once
  - Reason: Marc: «podem usar el que hem après i descarregat per refer el mapamundi en aquell estil… crec que tenim la possibilitat de fer un mapamundi infinitament millor» (answers 336 A, 337, 338 B, 339 A)

- **2026-10-29 · Art 2 · Changed** · #423
  - Changes: the art credits move from the corner of every map to a *Crèdits* card in *Opcions* that opens the list
  - Reason: Marc: «Afegim un botó de Crèdits al menú d'opcions que obre un popup amb els crèdits, ja no cal posar-los enlloc més»

- **2026-10-29 · ArtAndAudio 1.4h · Changed** · #395
  - Changes: walls in castles, dungeons and towns are thin stone bands on the room side instead of whole dark squares; free decor is baked in three layers
  - Reason: Marc: «la taberna és petita, rectangular, sense ànima»; the example maps' walls are a thin band

- **2026-10-29 · ArtAndAudio 1.5, Screens 2.6 · Changed** · #393
  - Changes: characters and monsters are tokens with an ink rim, their look's colour band and a portrait on parchment; characters' portraits are busts chosen part by part in *Aparença* (skin, hair, hair colour, beard, ears, headwear, marks, clothes), monsters' are one of twelve creatures or a person; until chosen, everyone gets a face from their name; initials and foe numbers move to a small badge
  - Reason: Marc: «que els enemics i jugadors passin a tenir estil semblant als PNJ actuals… ampliem fort el customitzador!»

- **2026-10-29 · ArtAndAudio 1.4h · Changed** · #392
  - Changes: chests, traps and secret doors are painted pieces (open, sprung or swung open once used), and the purple marks for hidden things are a dashed ring with a small diamond instead of a square
  - Reason: Marc: «que els cofres, secrets, trampes... interactuables (marcats en lila) segueixin el nou estil estètic»

- **2026-10-29 · ArtAndAudio 1.4h · Added** · #391
  - Changes: rocks, desert and snow are painted too, so every map style has art; countryside houses have thatched roofs; planks away from water are a wooden floor instead of a bridge
  - Reason: Marc: «passar tots els mapes a aquest estil»

- **2026-10-28 · ArtAndAudio 1.4h · Changed** · #390
  - Changes: water follows 2-Minute Tabletop's own way of painting it: flat two-tone water without a dark middle, a wobbly hand-drawn outline, a light shallow band, a bank per style with the ink on the land side, lily pads, sunken rocks and foam at bridges; the motion is the artist's current shapes drifting slowly with the flow, no glints or shore lines, and only a few drop rings underground
  - Reason: Marc: «l'aigua que has escollit en general és o massa realista o no encaixa bé encara»; a critical review of the water against the artist's river demo

- **2026-10-28 · ArtAndAudio 1.4h · Added** · #389
  - Changes: plains, forests and swamps are painted: grass, moss and dirt paths, mossy boulders and overlapping trees for walls, foliage and ferns, a wooden bridge stretched over each run of planks, stone posts for pillars and clay roofs outdoors
  - Reason: answer 313 A; Marc, on the bridge of the River & Water pack: «és PERFECTE pel nostre pont»

- **2026-10-28 · ArtAndAudio 1.4h · Changed** · #388
  - Changes: each body of water has one flow: rivers stream along their length, ponds drift with the wind; streaks slide and fade instead of popping up, drops ring only on ponds, and shore waves travel as a front
  - Reason: Marc: «cossos d'aigua que es mouen de forma il·lògica per la zona on son»

- **2026-10-28 · ArtAndAudio 1.4h · Changed** · #387
  - Changes: cave floors are broken rock and mine floors packed earth; painted floors carry dirt stains and loose pebbles, and difficult ground heaps of rubble
  - Reason: Marc: «encara veig terres plans en masmorres que no acaben d'encaixar»

- **2026-10-28 · ArtAndAudio 1.4h · Changed** · #386
  - Changes: water on painted maps is painted water with rounded outer corners, an ink edge, a wet bank and a darker middle, tinted by style, and it moves: spreading rings, glints and small waves lapping on the shore
  - Reason: Marc: «necessitem una millora en l'aigua MOLT MOLT evident»

- **2026-10-28 · ArtAndAudio 1.4 · Changed** · #384
  - Changes: people and vendors on maps are round tokens with an ink rim, a coloured ring (warm grey for people, gold for vendors) and their portrait inside, still dressed by trade; characters and foes are unchanged
  - Reason: answer 315 A; Marc: «mantenim els jugadors com estan i els enemics per ara, canviem els pnj, venedors»

- **2026-10-28 · ArtAndAudio 1.4h, Mechanics 6.2 · Added** · #383
  - Changes: a new map style *vila* for village squares and streets, painted with packed earth, cobbled paths, tiled clay roofs stretched over each house, market stalls, fountains and trees seen from above; props without a painted piece are drawn as before
  - Reason: answer 316 B; the market shared the castle style with the Ermita, but one is outdoors and the other indoors

- **2026-10-28 · ArtAndAudio 1.4h · Added** · #382
  - Changes: dungeons, caves and mines are painted too: their own floors, cave and mine walls as heaps of rounded rocks, round pools; glowing fungi light caves; the light is now baked into the map's picture (no extra layer, nothing spills outside the map)
  - Reason: answers 313 A and 316 A; Marc: «les masmorres comencen a funcionar», «Fem que estigui optimitzat»

- **2026-10-28 · ArtAndAudio 1.4h · Added** · #381
  - Changes: castle maps are drawn with hand-drawn pieces by 2-Minute Tabletop (floor texture, dark walls with a pencil edge, props with shadows, one rug for a run of rugs, long benches and altars, banners and windows facing the room); walls far from any floor are not drawn, so a map can have any shape; indoor maps with art lie in a soft darkness with warm light around torches, fires, braziers and candles and daylight beams from windows; a credit line sits in the map's corner
  - Reason: answers 306–313 A; Marc: «els mapes se senten molt "mecànics" i quadrats, necessitem un estil artístic més cohesionat», «que els mapes no es vegin tant quadrats», «altres fonts de llum com llum que entra per la finestra»

## Platforms

- **2026-10-28 · Platforms 2.1b · Added** · #378
  - Changes: each campaign on the server has its play mode, which the master changes at any moment in *Opcions*; in *Videojoc* the server does the master's work (admitting characters, starting fights when the foes see the party, initiative, the foes' turns, closing fights with their loot), and the master plays as *Jugador*, moving any of the party, while players move their own character; the master can switch between *Màster* and *Jugador* in any mode
  - Reason: answer 304 A; Marc: «vull fer servir el de videojoc per connectar-me com a màster i portar un jugador»
