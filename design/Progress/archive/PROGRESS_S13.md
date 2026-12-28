# Progress: S 13 · The master screen and the living valley

Entries of season 13, by area, newest first in each. Each area's GDD is linked from [GDD_Index](../../GDD/GDD_Index.md).

## General

- **2026-10-30 · General · Completed** · #505
  - Completed: S 0.13.0.
    - The master's screen with the party, rolls (secret or not), notes and roads, and a fuller log the master can filter.
    - Sounds, and badges on world places.
    - A dialogue window whose words the master shows or hides.
    - Dust, dismantling and tier 1 with the device of 3.
    - Goldsmiths that rent devices, and a cart for the whole party.
    - Waiting at Quim's tavern, and the night: closed shops, Martina at the tavern, a rumour each night and darker outdoor maps.
    - Road encounters picked by the master from road maps.
    - Then a full review:
      - layouts that stuck together;
      - player actions online no longer erase hidden notes;
      - gems, topics and drafts no longer lost;
      - easier master forms;
      - a friendlier shop;
      - code without import cycles, with shared helpers, a split log, master screen and reducer.
  - Reason: Marc's agreed designs (answers 387–424) and his review: «fem un repàs de tot… corregim el que trobem i pugem dev i main amb una nova S»

- **2026-10-30 · General · Completed** · #476
  - Completed: S 0.12.38. A won fight turns into an exploration and won maps keep their foes beaten. Gems and weapons have tiers up to purple. The camera glides and the master follows the party. The Riudarenes arena has ten challenges, prizes and portrait parts. The bot stops a moment after moving. `npm run balance` plays the valley through. Given weapons come with their gems, and purple bosses drop blue passives. Green maces and staves are for sale, the mine gives a blue weapon, and blue pieces are sold after it. The Vena Blava is much harder, and the arena retuned. The character sheet opens over the map, found pieces wait in it compared slot by slot with *Usar*, and one *Mapa* tab switches between the world and the place
  - Reason: Marc's ideas before closing the valley (1, 2, 4, 5 and 6) and his answers 367–386

- **2026-10-29 · General · Completed** · #451
  - Completed: S 0.12.16, a new campaign knows only Riudarenes and finds places by passing near them, by people and by quests; the quests open from the goats of the meadow to the mine; people with a locked quest say another line; quests no longer show reputation; the library's book teaches the goats; found pieces show in front until each is equipped, banked or thrown away (no party loot); unused finds glow; the map notes show only new log lines
  - Reason: Marc's playtest: the log notes repeated, too many places open at the start, quests too hard too soon, people offering quests they could not give, loot only on the sheet, the goats' book not found

- **2026-10-29 · General · Completed** · #441
  - Completed: S 0.12.7, the master builds every character in the videogame, the world map shows *Pintant el mapa…* instead of the old flat look while it is made, no trace of the older world looks is left, and the master starts in the campaign played last
  - Reason: Marc still could not rebuild his character, saw the old look for a while, wanted no trace of the old looks and to start in the last campaign

- **2026-10-29 · General · Completed** · #436
  - Completed: S 0.12.3, restarting a campaign keeps its play mode and opens the character creator again (for the master too), and the painted world map is the only look (*Atles* and *Pergamí* removed)
  - Reason: Marc could not get the character creator after a restart, and asked to keep only the new world look

## Mechanics

- **2026-10-30 · Mechanics 4.3 · Fixed** · #494
  - Changes: a weapon holding gems put in by hand is not dismantled (the card says to take them out first), and it is raised a tier only when they fit; the map JSON keeps people's topics, waits, reveals, challenges and hours; the master can take back what a person said (*↺ Torna a la frase de sempre*); removing a person or a map forgets its voice and road rest; saves check topics, voice lines and road values with the same rules as the editors
  - Reason: review (data lost in dismantling, tiers, map JSON and voices)

- **2026-10-30 · Mechanics 6.5 · Fixed** · #493
  - Changes: a road encounter card also shows at the top of the master screen, with a mark on the 👑 tab, and players see that something stops them on the road; the route goes on after *Cap, seguir el camí*; in the videogame a road encounter is no longer skipped by voting to go on; switching to the videogame settles a stop left from role play; waiting at the tavern only takes 6, 12, 18 or 0 and needs the innkeeper there at that hour, outside a combat
  - Reason: review (bugs found in road encounters and the tavern)

- **2026-10-30 · Mechanics 6.5 · Added** · #491
  - Changes: outdoor battle maps darken at night following the world's twilight (tokens, people and lights stay clear; underground and indoor maps do not change), and the exploration bar shows the hour with ☀ or 🌙
  - Reason: review: at 04:00 the mill looked like noon, so the night (answers 412 to 414) was invisible while exploring

- **2026-10-30 · Mechanics 6.5 · Added** · #489
  - Changes: the night (20:00 to 6:00). Vendors can close at night (the Marxant and the smith do), people can be there only by day or only at night (Martina, la forastera, at the tavern at night), and Quim tells one free rumour a night about a place or a family not yet known
  - Reason: Marc: «a la taverna poden esperar… De nou, necessitem coses especials i úniques per a que això valgui la pena» (answers 412 to 414, 422 A)

- **2026-10-30 · Mechanics 6.5 · Added** · #488
  - Changes: road encounters. Each leg of a journey has a 5% chance near towns and 15% on wild roads (+5% at night) to open a road map, a battle map marked as such in the editor, with when it comes, on which roads, a weight and days of rest. In role play only the master sees the card, with the recommended one, a list and *Cap*. The master's screen can turn encounters off or force one
  - Reason: Marc (answers 408 to 411, 421 to 424): «en camins segurs la possibilitat de combat sigui molt baixa… han de poder conseguir alguna cosa interessant»; «en mode rol, el màster pot escollir quina cosa surt… hi ha un de recomanat, però el màster pot escollir d'una llista»

- **2026-10-30 · Mechanics 3.6 · Added** · #487
  - Changes: beside Quim, the new innkeeper of Riudarenes' tavern, a character can wait for free until 6:00, 12:00, 18:00 or 0:00; the log says who waited and until when
  - Reason: Marc: «els jugadors han de poder passar el temps fàcilment en zones segures… fem 6am 12, 18 i 00 hores, a la taverna poden esperar parlant amb el taverner, per ara és gratuït» (answer 415)

- **2026-10-30 · Mechanics 4.8 · Added** · #486
  - Changes: the party can own a cart, a bank for everyone that the Marxant sells (6 slots for 4, 10 slots for 12, the bigger keeping what the small held). Pieces go in from a character's bank and back, one per slot, on the world map and maps only for exploring, never on maps with foes
  - Reason: Marc: «necessitarem un banc de grup… es considera un artefacte i pot ser una carreta, una muntura… no està disponible per als jugadors si estan explorant mapes amb combat» (answer 405: two carts, 6 slots for 4 and 10 for more)

- **2026-10-30 · Mechanics 4.7 · Added** · #485
  - Changes: beside a jeweller, a character can merge or raise a tier with a device the party lacks, paying 1, 2 or 4 for the device of 2, 3 or 4; the merge panel and the piece card say who rents it and for how much
  - Reason: Marc: «els orfebres als pobles… permeten usar juntadors per un preu mòdic (1 blanca el juntador de 2, una verda el de 3…)» (answer 401)

- **2026-10-30 · Mechanics 4.10 · Changed** · #483
  - Changes: talking to a person opens a conversation: portrait, name, a speech bubble and buttons for their quests, topics, services and *Adéu*; a quest is a short second step with its next goal, its rewards as coloured icons and *Accepto* / *Ara no*. People can have up to six topics, some waiting for a quest. With a master, what people say starts hidden from players; the master shows or hides it per person and can make them say a line now, which everyone sees and the log keeps
  - Reason: Marc: «millora de la interfície de diàlegs/missions (sempre que parles amb algú)», answers 416 A, 417 A, 418 A, 419 A

- **2026-10-30 · Mechanics 5.11 · Changed** · #472
  - Changes: found pieces wait in *Heu trobat* at the top of the character sheet, which opens by itself instead of a separate window. Each piece lists every slot it can go to, with the piece there and what would change (stats, and for a weapon its attack, precision, range, slots and skills won or lost), and *Posar-hi* puts it there with the old piece going to the bank. Potions and scrolls that heal or restore have *Usar*, on whoever uses it: at once out of a fight, on one's own turn spending its action in one
  - Reason: Marc: «quan rebem botí o qualsevol cosa així, el podem tornar a tenir dins la fitxa i el que fem és obrir la fitxa»; ideas 5 and 6 (answers 382 A, 383 «sobre un mateix», 384 A «dins la fitxa», 385 «amb tots els slots d'arma», 386 A)

- **2026-10-30 · Mechanics 4.8 · Added** · #468
  - Changes: a vendor's piece can wait for a quest (*Quan es ven* in the vendor editor); until the party hands it in, the shop hides it and it cannot be bought. Once the Mina Vella is closed, the Ferrer sells the six blue weapons (40) and the hunter five blue passives (20), one of each
  - Reason: the valley playthrough ended with more than 100 coins and nothing worth buying (answer 379 A)

- **2026-10-30 · Mechanics 4.7 · Changed** · #465
  - Changes: a weapon given with no gems set (a vendor's stock, a quest reward, a chest, loot) comes with the gems its weapon comes with, as one out of a merge does; the Ferrer's green weapons and the reed beds' reward now bring their skills
  - Reason: the valley playthrough found the shop's green weapons empty while merged ones came full (answer 376 A)

- **2026-10-30 · Mechanics 5.17 · Added** · #458
  - Changes: arenas: a person can hold a list of challenges; beside them while exploring, the party picks an open one and fights its monsters on the same map. It is practice: nobody dies, the party is healed and goes back to exploring, monsters drop no loot and count as beaten for nothing. The first win of each challenge gives its pieces and the looks whose reward is that challenge, and opens the next one
  - Reason: Marc: «vull afegir a riudarenes una arena, un mapa especial on podem fer combats cada cop més difícils i hi ha recompensa la primera vegada que et passes una dificultat» (answers 372 A, 373 A, 374, 375 A)

- **2026-10-29 · Mechanics 5.11 · Changed** · #453
  - Changes: a won fight no longer closes and takes the party off the map: it turns into an exploration of the same map, as an encounter did, so the chests can still be opened; only a lost fight closes. A won map brings back none of its placed foes when it is explored or fought on again
  - Reason: Marc: «Si acabes un combat, et treu del mapa immediatament i no et deixa explorar, per tant, no pots aconseguir els cofres de l'àrea… un cop un combat ha acabat, ja no es reseteja els enemics i el mapa es converteix en un mapa d'exploració (només si tots els enemics han caigut)»

- **2026-10-29 · Mechanics 6.6 · Added** · #450
  - Changes: found chests, levers, marks and books glow with a pulsing gold halo until they are opened, pulled or read; touching a found mark now remembers it as read
  - Reason: Marc: «les coses descobertes, cofres, info, etc, han de marcar-se més mentre no s'hagin fet servir»

- **2026-10-29 · Mechanics 5.11 · Changed** · #449
  - Changes: there is no party loot any more; what drops in a fight, comes out of a chest or a scene gives shows in front of everyone in *Heu trobat* until each piece is equipped, put in a bank (a device unlocked) or thrown away, with the full bank's pieces to throw for room; the sheet's spoils section and its tab mark are gone
  - Reason: Marc: «És estrany que el botí aparegui només a la fitxa del pj… hauria de sortir en un popup davant teu» and «No existeix el botí del grup, s'ha d'adjuntar, usar, posar al banc, llançar» (answers 363 A, 364)

- **2026-10-29 · Mechanics 6.6 · Added** · #448
  - Changes: a new map element, the **book**, always in sight; touching it from beside it reads its text and teaches the party the family of beasts the master chose, up to a rarity. The mill's library has the book of the goats (up to green), so the goats can be learnt without a master
  - Reason: Marc: «No he estat capaç de trobar la info sobre les cabres en la biblioteca» (answer 366: an interactive element in the library, not hidden)

- **2026-10-29 · Mechanics 4.10 · Added** · #446
  - Changes: people whose quests cannot be taken yet say another line, *Què diu mentre la seva missió és tancada*, editable in the person's form; the market's six givers have one, and Tomàs's usual line now fits the goats of the meadow
  - Reason: Marc: «Alguns personatges parlen com si et poguessin donar missions però no poden encara i queda molt estrany» (answer 362 A)

- **2026-10-29 · Mechanics 6.5 · Changed** · #444
  - Changes: a new campaign knows only Riudarenes; arriving no longer finds the places around, travelling a path finds the places within 3 cells of it that have a seen path; the market people tell of the fold, the well, the pass and the watchtower, and the quests reveal the Font Negra, the mine and the Vena Blava
  - Reason: Marc: «Al principi hi ha massa llocs oberts i no saps on anar, hauriem de començar només amb riudarenes» (answer 361 A)

## Content

- **2026-10-30 · Content 3.3 · Added** · #484
  - Changes: any gem or weapon can be dismantled from its card into one *Pols* of its colour (two for a tier 1). A tier 0 piece with two dust of its colour and the device of 3 becomes the tier 1 of that colour the player chooses, without the d20
  - Reason: Marc: answers 399 A, 400, 401, 403 A, 404 A, 406 B and 407 A («servirà per augmentar el tier, un augment de tier ha de ser car»)

- **2026-10-30 · Content 5 · Changed** · #470
  - Changes: the arena is retuned for reference parties that hold their weapons with their gems. Level 5 (*L'alfa i els lluitadors*) and 6 bring blue *Lluitadors* in, so they are closed without blue weapons like the Vena Blava and open to an all-blue party (98%, 80%). The wolves from beyond the fog move to level 7 (all blue 3%), and *Els lluitadors* to 8. The purple *Lluitador*, *Lluitador veterà*, *Campiona* and *Llop alfa* are stronger, so the purple party wins 88, 75, 48 and 30% from 7 to 10
  - Reason: Marc chose to retune the arena to his targets with the corrected parties (answer 380 A)

- **2026-10-30 · Content 3.2 · Changed** · #469
  - Changes: the Vena Blava's machines are much harder (*Llançadora* 24 health, armour class 15, 3 damage; *Fus* 48 health, armour class 16, damage reduction 2, 4 damage; *Espurna blava* 14 health, armour class 16; *Cor de la Vena* 60 health, damage reduction 3, 5 damage), so the party that plays the valley through, which arrives with two or three blue weapons, clears it about half the times (it was 75–94%); without blue weapons it is closed. The valley playthrough runs six times and fails if a stage drops under 60%, or the Vena Blava leaves 30–65%
  - Reason: Marc chose to harden the Vena Blava to 40–50% for the simulated party (answer 377 A)

- **2026-10-30 · Content 2.0 · Changed** · #467
  - Changes: the Ferrer also sells the green mace and buckler and the green pilgrim's staff (4, one each), so every starting weapon has a green to buy; closing the Mina Vella also lets the party choose a blue weapon (sword, bow, spear, war hammer, mace and buckler or staff), the only blue weapon in the valley
  - Reason: the valley playthrough found no blue weapon in the valley and the mace never getting better (answer 378 A)

- **2026-10-30 · Content 1.3 · Fixed** · #466
  - Changes: the purple bosses (the foreman, the Order's captain, the Engolidor, the Cor de la Vena) and the arena's purple monsters drew a random purple passive on 16–19, and the Engolidor an orange one on 20, from pools with nothing in them, so they dropped nothing; they now draw a random blue passive. A test keeps every random loot row pointing at a rarity random loot has
  - Reason: the valley playthrough found the empty rows; Marc: «Pensava que no hi havia liles a la vall excepte boss» (answer 381 A)

- **2026-10-30 · Content 3.2 · Added** · #464
  - Changes: `npm run balance` plays chapter 1 through with the starting party, keeping only what the valley gives (loot rolled, chests, scenes, quest rewards, arena prizes, merges and shop upgrades), and measures each stage before it with what the party then wears
  - Reason: Marc chose idea 1: «una partida de prova automàtica sencera, des de zero fins a l'Engolidor i l'arena, per trobar bloquejos i salts de dificultat»

- **2026-10-30 · Content 5 · Added** · #460
  - Changes: the *Arena de Riudarenes*, down the market's east street, with Elvira, la mestra d'armes, and ten challenges from the goats to *La campiona*; level 5 is about as hard as the Vena Blava and level 7 out of reach with the valley's best (every passive and weapon blue: 3%), measured by a new arena balance run with blue and purple reference parties. New monsters in tiers: *Lluitador* (green, blue, purple), *Lluitador veterà* (blue, purple), *Campiona de l'arena* and a purple *Llop alfa*. Each first win gives coins and a portrait part found nowhere else; seven more portrait parts are now earned in the valley (the reeds, the old bridge, the bat cave, the spider mother, the foreman, the bandit chief, the Cor de la Vena) and two are sold
  - Reason: answers 372 A, 373 A (Marc: «el nivell 5 ha de ser ja complicat com la vena blava, nivell 7 hauria de ser impossible amb només items de la vall»), 374 («Una recompensa única + una mica de diners… a l'inici hi hagi menys colors/pentinats etc disponibles i que es trobin com a recompenses en diferents llocs») and 375 A

- **2026-10-30 · Content 4 · Added** · #459
  - Changes: a look can be a portrait part (a hairstyle, a hair colour, a headwear…); while it is a look, the portrait editor shows that option locked with the look's name and only its owners (and the master) can pick it; looks of this kind are made, sold and given as rewards like the others
  - Reason: Marc: «podem fer que a l'inici hi hagi menys colors/pentinats etc disponibles i que es trobin com a recompenses en diferents llocs, a l'arena podem donar coses d'aquestes» (answer 374)

- **2026-10-29 · Content 2.1, 3.3 · Added** · #455
  - Changes: the nine basic gems (*Vitalitat*, *Protecció*, *Rapidesa*, *Percepció*, *Reflexos*, *Precisió*, *Força*, *Tall*, *Perforació*) and the six basic weapon lines now exist from white to purple, each with its tier 1 from green (two for *Rapidesa*, *Força*, *Espasa curta* and *Llança curta*): 48 new gems and 24 new weapons, all kept out of random loot. Tier 0 has one stat up to blue and may add a second at purple (*Rapidesa* stops at 3 speed; its purple is speed 3 and perception 2); a lucky 17–20 on the white and green merges gives tier 1; three blues give the purple. Some existing pieces changed to fit: *Vitalitat* blava loses its damage reduction, *Protecció* blava goes from 4 to 3 armour, *Percepció* blava loses its initiative, *Reflexos* verds becomes initiative 3, *Perforació* verda precision 2, *Rapidesa* blanca splits its lucky roll into *Rapidesa alada* and *Rapidesa atenta* verdes, and the weapons follow one attack per colour with slots 1, 2, 2, 3
  - Reason: Marc: «Necessitem afegir totes les gemmes bàsiques fins al color lila (No com a recompenses, només per a que existeixin i pugui fer proves amb elles incloent les armes bàsiques i els seus tier 1» (answers 367 A, 368 A with tier 2 not before purple, 369 A, 370 A, 371 A)

- **2026-10-29 · Content 1.3 · Added** · #454
  - Changes: gems and weapons have *Surt al botí a l'atzar* in their creators; turned off, a random loot reward never picks them, though they can still be given by name
  - Reason: the basic gems and weapons up to purple must exist to test with but not be rewards (Marc: «No com a recompenses, només per a que existeixin»), and random loot picks any piece of a type and rarity

- **2026-10-29 · Content · Changed** · #445
  - Changes: a new first quest, *Les cabres del prat* from Tomàs (three white goats in the meadow, and the mill shown); then the Pont Vell; the Font Negra and Jaume after the bridge; the letter after both; the mine after the letter; the Order's and Ferran's quests once Jaume is found
  - Reason: Marc: «Necessitem un millor pacing, ara les missions et porten massa aviat a llocs massa avançats» (answer 365 A)

## Screens

- **2026-10-30 · Screens · Fixed** · #504
  - Changes: the place editor keeps what was typed when it generates a map or brings the party there, and saving a place never changes its maps or tile from an older copy
  - Reason: review: a name or description typed but not saved was lost, and a stale editor could drop a map from its place

- **2026-10-30 · Screens · Changed** · #496
  - Changes: the shop shows each piece with its icon and colour, and touching it tells what it does; pieces worth nothing are no longer offered for sale; a player's place page lists only the vendors of maps the party has been in and only the stock already on sale; texts no longer wait for a master in the videogame (a tie says someone must change their vote); *gemmes* and *grup* everywhere
  - Reason: Marc: «jugadors, estil videojoc… corregim el que trobem» (review)

- **2026-10-30 · Screens 1.2 · Changed** · #495
  - Changes: the master's forms say what is missing instead of closing silently (no one picked, empty note, full bank), rolls go to the whole party by default with a clear *Amb dificultat* switch, deletes take two taps, the place card starts an exploration of each map directly, the *Parlen amb* prompt can show the voice or open the conversation, finished quests stay as ✔, and disabled buttons say why (cart full, six topics, exploration open)
  - Reason: Marc: «facilitat d'ús per al màster… corregim el que trobem» (review)

- **2026-10-30 · Screens · Fixed** · #490
  - Changes: sections on the master screen and the sheet no longer touch; button rows and section headers wrap on phones; floating route and encounter cards sit under panels and scroll; the map switch shows only its icons on phones so it no longer covers the sheet button; the version label moved to the bottom corner; the *Camins* list scrolls, sorts by chance and explains when nothing is marked; the maps list marks road and exploring maps; a shorter videogame mode text
  - Reason: Marc: «encara he vist pantalles de màster amb layouts enganxats i coses així… corregim el que trobem»

- **2026-10-30 · Screens 6b.1d · Added** · #481
  - Changes: world map pins show a silver ✓ for completed places, a gold chest while a found chest is unopened or a book unread, and a dashed ring while the party has never been there (visits are now remembered). A place's card shows chips: completed, to explore, chests to open, books to read, quests, people, shops and monster families seen
  - Reason: Marc chose idea 11: «donar més info als jugadors en el mapamundi de una forma més amable també (no parrafades de text)» (answer 393 A)

- **2026-10-30 · Screens 4.3 · Added** · #480
  - Changes: the log has filters on top: *Tot*, *Combat*, *Botí*, *Missions*, *Món* and *Tirades*, and for the master *Secret*; every kind of line belongs to one of them
  - Reason: Marc chose idea 12 (answer 394 A)

- **2026-10-30 · Screens 1.4 · Added** · #479
  - Changes: the master screen asks for rolls and sends notes. A roll goes to one character, several or the whole group: a plain d20 or a stat added, with an optional hidden difficulty, and can be only for the master's eyes. Each player rolls with one touch on a card and the master sees each result against the difficulty. A note is text for one or more characters (or all, as for a session's summary); it pops up for them and stays in the book's new *Notes* chapter. The server sends players only their own notes, and no secret results or secret log lines
  - Reason: Marc: answers 389 A, 390 A (only text) and 392 («és com una nota del màster a un jugador però a tot el grup»)

- **2026-10-30 · Screens 1.4 · Added** · #478
  - Changes: the master has a **👑 Màster** tab beside *Fitxa* that opens the master screen over the map. Its first part, *El grup*, shows a card per character: portrait, player, life bar with −1, +1 and *Curar del tot*, armour class, movement, initiative, bank room, and badges for the creator, the fight (whose turn, acted, stunned, down), spent uses and pending loot or rewards. Each card has *Tirar per …*, *Donar* and *Fitxa*
  - Reason: Marc: «podem posar una "fitxa del màster" al costat de la fitxa de jugador que sigui la pantalla del màster… fem una molt bona pantalla de màster» (answers 387 A, 388 A)

- **2026-10-30 · Screens 4.3 · Added** · #477
  - Changes: the server writes every log line, for good, to the campaign's `journal.jsonl` with the real date and time beside the game's time; the log also writes dice rolls (reason and total), talks with people, chests opened, levers pulled, books and marks read the first time (with their words), and scenes started, voted, rolled and left
  - Reason: Marc will ask for session summaries from the log, by day: «assegurem que guardem prous registres» (answer 391)

- **2026-10-30 · Screens 1.4 · Changed** · #473
  - Changes: one *🗺 Mapa* tab replaces *Món* and *Combat*; while it is shown a switch chooses *🌍 Món* or the open *🧭 Exploració* / *⚔ Combat*, off with a reason when none is open. The tab remembers the last choice, wears a dot while a fight goes on elsewhere, and the master watching a fight that closes goes back to the world
  - Reason: Marc: «juntar les dues pestanyes de mapa, a sota de la pestanya que puguin escollir si mapamundi o específic… si no tenim exploració o combat oberts, el botó de exploració està apagat»

- **2026-10-30 · Screens 1.4 · Changed** · #471
  - Changes: the character sheet is a layer over whatever is shown instead of a page of its own: *Fitxa* opens and closes it (also ✕, Escape and back), almost full screen on a phone and a large panel over the dimmed map on a wide screen; the world is the screen under it when nothing else is open; the fight's controls and zoom hide while it is open; after a lost fight the videogame opens it
  - Reason: Marc: «ja no crec que necessitem tenir la fitxa en una pestanya apartada, podria ser un overlay (quasi a pantalla completa en mòbil) damunt el mapa»

- **2026-10-30 · Screens 7.7 · Changed** · #462
  - Changes: a monster played by the bot, or by the machine in the *Videojoc* mode, stops for a moment on its new tile after moving, before attacking or ending its turn
  - Reason: Marc chose idea 4: «Quan el bot juga un torn, que s'aturi un moment després de moure, perquè es vegi on va»

- **2026-10-29 · Screens 7.2b · Changed** · #457
  - Changes: the fight camera glides to whoever it follows instead of jumping; tokens walk in map tiles, so they no longer start from a wrong place when the camera moves; the turn order chips, and while exploring the party's chips, glide the camera to that fighter, taking the master to the party's map; online, a master looking at the party's map follows it to another floor
  - Reason: Marc: «quan un enemic t'ataca, si la càmera es mou, llavors el punt inicial de l'enemic canvia… no que es teletransporti», «al canviar de pis a vegades no segueix el grup directament (potser només passa com a màster??)» and «Estaria bé que el master pogués apretar el retrat d'un jugador i saltar amb la càmera on és i el pis correcte»

- **2026-10-29 · Screens 2.4 · Changed** · #456
  - Changes: a family's tree is laid out in columns by tier when no rarity has more than four pieces: each gem sits under the one whose plain merge gives it, lucky merges open the next column, so a tier climbs straight down and its variants stand side by side; the nodes show only icon and name, with ✎ and 👁 under them, and each d20 range sits by the arrow's end
  - Reason: with the new tier 1 variants the stacked rows made the arrows and their d20 ranges run over the names (seen checking *Rapidesa* in the browser)

- **2026-10-29 · Screens 8.9 · Changed** · #447
  - Changes: a quest's offer and page no longer list the reputation it gives; it stays in the master's quest editor and the log tells it once it happens
  - Reason: Marc: «Les missions no han de mostrar canvis en la reputació»

- **2026-10-29 · Screens 4.3 · Fixed** · #443
  - Changes: the notes over the map show only the log lines just written; before, every time the server sent the campaign again the last four lines came back
  - Reason: Marc: «cada cop que alguna cosa va al registre, els 4 últims punts del registre surten»

- **2026-10-29 · Screens 4.5 · Changed** · #440
  - Changes: the master starts in the campaign played last, kept by the server across restarts and new versions
  - Reason: Marc: «fes que es guardi quina és la partida actual, ja que sempre comença amb la de la vall»

- **2026-10-29 · Screens 4.5 · Fixed** · #438
  - Changes: in *Videojoc* the master gets the creator for every character to build, players' included; the world map no longer shows the old flat look while the painted map is made, but a dark map with *Pintant el mapa…*
  - Reason: Marc: «Segueixo sense poder refer el personatge… durant una estona només veia l'anterior estil»

- **2026-10-29 · Screens 4.5 · Fixed** · #434
  - Changes: restarting a campaign keeps its play mode; the master sees the creator for characters with no player (a campaign with players gets no extra one); *Més tard* no longer hides the creator after a restart
  - Reason: Marc: «No aconsegueixo que aparegui el creador de personatges quan resetejo la partida»

## ArtAndAudio

- **2026-10-30 · ArtAndAudio 2.1 · Added** · #482
  - Changes: sound effects from what the log writes, heard by every player: a chest opening, a secret found, a page read, a quest taken and done, coins, and each attack by what it uses (blade, bow, blunt, magic, healing). They are eleven small CC0 files by Kenney (132 KB), credited in the options; the music stays made on the fly
  - Reason: Marc chose idea 28 and «afegeix efectes de so (cofre obert, secret trobat, llibre o pàgina llegida, missió acceptada, atac amb arc/espasa/...)», answer 395 A «a ser possible que pesin poquet»

- **2026-10-29 · Art 1.4 · Removed** · #439
  - Changes: no trace of the older world looks is left: the flat terrain, the colour-of-the-hour sky (the night music now follows the sun), the lake glints, the grey smoke puffs, the round lamps and the look's settings are gone, devices forget the look they kept, and the world sections of this document describe only the painted map
  - Reason: Marc: «que no quedin rastres dels estils antics enlloc»

- **2026-10-29 · Art 1.4b · Removed** · #435
  - Changes: the world looks *Atles* and *Pergamí* are gone, and with them the choice in *Opcions*, the old dotted path lines, the dark sky over the map and the round night lamps; the painted map is the only look
  - Reason: Marc: «ja podem eliminar els estils anteriors, ens quedem amb el nou»

## Platforms

- **2026-10-30 · Platforms 2.2 · Fixed** · #492
  - Changes: an action by a player online no longer erases the master's notes to other players, the secret log lines or other players' secret roll results; players no longer receive a hidden voice line or the encounter the master has ready
  - Reason: review: the server ran each player's action on what that player could see and stored it as the whole campaign
