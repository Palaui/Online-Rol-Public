# Progress: S 17 · Guilds, bosses and traps

Entries of season 17, by area, newest first in each. Each area's GDD is linked from [GDD_Index](../../GDD/GDD_Index.md).

## General

- **2026-11-01 · General · Completed** · #607
  - Completed: S 0.17.0 to main, a new S number: the guild missions with their ranks, board, hall and six bosses with phases, devices, summons and warned attacks; one map per place with five new places; list-with-details panels; lore plaques on every map, the arena's stands and the city's roofs; walking out of a map by vote; the new movement (no turns while exploring, step by step with undo in a combat, joystick and WASD in four directions, walking into things uses them); and exploration traps (wires, plates, threads to levers, shots, held gates), a trap corridor in each dungeon and El Teler sota el Roure
  - Reason: Marc: «Ok, i anem a S 17»

- **2026-11-01 · General · Fixed** · #594
  - Fixed: the camera is drawn as an icon centred in its button, and every other round button centres its icon
  - Reason: Marc: «La icona de la càmera es veu descentrada, més o menys a tot arreu»

- **2026-11-01 · General · Completed** · #567
  - Completed: S 0.16.20 to main, without a new S number: Berta joins as the fourth player, the valley, its dungeons and the arena balanced for a party of four, and a fourth bedroom in the Racó de la Vena over the porch
  - Reason: Marc: «Si!!», after answering 470–476 on the party of four

- **2026-10-31 · General · Completed** · #563
  - Completed: S 0.16.17 to main, without a new S number: Riudarenes' faces from the server world, no random beards, the hunter's hut only for exploring, prices that follow the coins (selling at half the value, set gems never counted), the big token in the look editor, six odd gems and three maps to try them in, not linked to the world yet
  - Reason: Marc: «Si, OK», after answering 466–469 on prices

- **2026-10-31 · General · Completed** · #553
  - Completed: S 0.16.8 to main, without a new S number: the stuck-finger zoom fixed, roll breakdowns, unseen foes kept out of the players' rolls, the rest card, dust merges, throwing bank pieces away and the found pieces' cards
  - Reason: Marc: «Merge a dev i main, però main és encara la 16»

- **2026-10-31 · General · Decided** · #547
  - Decision: every roll shows its breakdown with short names (Pr, Ini, Per…); for players, foes they do not see stay *Algú que no veieu* in the log, toasts and dice, and a combat with no foe in a room with the party does not start; a summary card after resting, sleeping or waiting; dust merges up like other pieces (2 white → green, 2 green → blue, 3 blue → purple); *Llençar* on any bank piece, touched twice; the found pieces get a card each with a side-by-side comparison per place
  - Reason: Marc's playtest, answers 457–462 (all A; «per a totes les tirades, no només atac, un desglossament, podem usar diminutius Precisió → Pr»)

## Mechanics

- **2026-11-01 · Mechanics · Changed** · #606
  - Changed: everyone walks only up, down, left or right, foes and bots too, and the balance was measured again: arena 7 gets a third purple fighter and arena 9 a sixth purple veteran, the Mare dels Ratpenats calls at most two bats at once and the Guardià de l'Ermita hits for 5; every balance target passes (Concept Traps, answer 506 A)
  - Reason: Marc: «506 A» (foes also walk in four directions, and the balance is measured again)

- **2026-11-01 · Mechanics · Fixed** · #603
  - Fixed: the party never arrives standing on an armed trap, starting a map or coming through an exit
  - Reason: in a test map Lluc appeared on top of a wire

- **2026-11-01 · Mechanics · Added** · #601
  - Added: plates held down: a pressure plate marked to be held opens its gates, drawn as portcullises, only while someone stands on every plate linked to them, so the party has to split up; a gate never shuts on someone in it (Concept Traps, answer 504 A)
  - Reason: Marc: «504 A» (some plates open a door only while someone stands on them)

- **2026-11-01 · Mechanics · Added** · #600
  - Added: a trap disarmed by a lever shows a thread from it to that lever once found, and following it to the lever finds the lever; a delicate trap is set off from afar with an arrow or a magic bolt, harmlessly and without starting a fight (Concept Traps, answer 502)
  - Fixed: touching a foe while exploring strikes first again (with no turns, the tap looked for whoever's turn it was)
  - Reason: Marc: «altres tenen una palanca de desactivació que podem trobar resseguint un "fil" que es pot veure amb percepció. Altres les pots activar amb una fletxa o projectil màgic»

- **2026-11-01 · Mechanics · Added** · #599
  - Added: three kinds of trap, the spike plate, the wire that spans a corridor tile by tile (found, sprung and disarmed as one) and the pressure plate that works its linked mechanism like a lever; a found trap blocks the way, and a trap disarmed from beside is set off safely by walking into it or touching it; levers disarm whole wires; tapping a trap says what it is and how to deal with it (Concept Traps, answers 501 A to 503 A)
  - Reason: Marc: «Depèn de la trampa, algunes es desactiven des del costat (quan són detectades s'entén que les actives però de forma segura, així que no t'afecten)»

- **2026-11-01 · Mechanics · Added** · #597
  - Added: *↩ Desfer pas* in a combat takes the last step back and gives its movement back, until the fighter acts; an attack or a skill is never undone and closes the steps before it, and a step that springs a trap, opens a door or uncovers a foe stays (Concept Movement, answer 495 A)
  - Reason: Marc: «495 A, però el desfer no fa mai l'atac/skill usada, així doncs algú amb 5 moviment si fa 2 + skill mai podrà recuperar els dos abans de fer la skill d'aquest torn»

- **2026-11-01 · Mechanics · Changed** · #596
  - Changed: exploring has no turns and no initiative on any map: every character walks freely on their own, nobody follows anyone, hidden things are found with 10 + Perception, and a character with a seen foe in reach can strike first at any moment, which begins the combat; the first of the new movement (Concept Movement, answers 493 B and 494 A)
  - Reason: Marc: «el moviment actual no convenç»

- **2026-11-01 · Mechanics · Added** · #591
  - Added: walking out of a map: every place's map has a wooden signpost beside where the party arrives, an exit to no map; taking it proposes going back to the road, everyone votes on a card (*Marxem* / *Ens quedem*), more than half leaves and half stays, the proposer decides alone when nobody else can vote yet, and the master can settle it; leaving ends the exploration on the world map at the place, written in the log
  - Reason: Marc: «Necessitem sortides a peu dels mapes de exploració, igual que pujar i baixar un pis, però per retornar al mapamundi (acabar exploració), amb votació per part del grup»

- **2026-11-01 · Mechanics · Changed** · #590
  - Changes: the guild board and the guild shop no longer show players what a higher rank holds: missions and goods above the party's rank are hidden, and the list ends with one greyed entry, *Augmenteu el rang per aconseguir més missions* or *… per desbloquejar més articles*, whose details show the rank card; the master still sees everything; the guilds' description no longer lists the ranks from F to U++
  - Reason: Marc: «Les missions de gremi no mostren missions de rang superior, que aparegui una entrada del estil: augmenta el rang per a conseguir més missions. El mateix per als items de les botigues gremials… Els gremis no cal que expliquin que comencen des de F i van a U++, això ho descobriran ells»

- **2026-11-01 · Mechanics · Added** · #587
  - Added: climbing a guild rank is celebrated: a log line (*🏛 Ara sou rang F+ amb els gremis! Al tauler hi ha feina nova.*) and a card for everyone with the new rank's letter big and the missions it opens on the board, also when the first points already reach a rank; the guilds' bar in the book runs from 0 to 100
  - Reason: answer 491 A, Marc: «la idea és que aquest nou sistema de gremi és un sistema completament nou que permet sentir que els personatges progressen»

- **2026-11-01 · Mechanics · Added** · #584
  - Added: doors that cannot open yet: an exit can need a quest, and until the party has it the door wears a golden padlock, tapping it says there is nothing to look for and which mission opens it, and only the master goes through; the door to the Mare's chamber needs her guild mission
  - Reason: answer 489 A, Marc: «hem de marcar les portes que "encara" no es poden obrir per evitar que els jugadors busquin una manera de obrir si no tenen els requisits (missió, objecte...)»

- **2026-11-01 · Mechanics · Fixed** · #581
  - Fixed: a device stands in the way like a vendor, so nobody starts a fight or walks onto a brazier, candles or a bell (in the Mare's chamber a character began the fight standing on a brazier)
  - Reason: seen in the browser while checking the guild bosses

- **2026-11-01 · Mechanics · Added** · #574
  - Added: warned boss attacks, red tiles marked at the end of the boss's turn and struck at the start of its next, in four kinds: a lane it runs along (into a wall it is stunned and takes double harm), a ring around it, a dive on the weakest foe (after which it is grounded), and a toll on all it sees that pushes them away (columns shelter); flying bosses ignore blows of reach 1 unless grounded; bots keep off warned tiles and a lane boss lines up first
  - Reason: the last boss mechanics Marc took (answer 484 A), needed by *El Senglar del Molí*, *El Guardià de l'Ermita*, *L'Àliga del Congost* and *L'Ànima del Campaner*

- **2026-11-01 · Mechanics · Added** · #573
  - Added: boss summons, helpers a boss calls at the start of every few rounds onto free tiles it sees within 4 squares, capped by how many may stand at once, playing right after it, written in the log; they can stop once every device of the map is used, and drop no loot
  - Reason: the third boss mechanic Marc took (answer 484 A), needed by *La Mare dels Ratpenats*, who calls bats until the braziers are lit

- **2026-11-01 · Mechanics · Added** · #572
  - Added: devices on maps, braziers, candles and bells the character on turn uses from beside them for its action (lit, put out or broken, once a fight, written in the log), and the first boss shield, *devices*, which turns every blow to nothing while any device of the map is unused (a blue dome on the token, *🛡 Protegit* on tapping it); the party's bots send the nearest character to each device and stop hitting a shielded boss
  - Reason: the second of the boss mechanics Marc took (answer 484 A), needed by *La Mare dels Ratpenats* (braziers) and *El Guardià de l'Ermita* (candles), and by the bells of *L'Ànima del Campaner*

- **2026-11-01 · Mechanics · Added** · #571
  - Added: bosses, monsters with rules of their own (Mechanics 5.18); the first two are phases, a boss that becomes another monster when its health falls to a share (keeping its name and wounds, *⚠ … canvia: ara és …!*), and bonds, partners of the same monster where the one left standing enrages at the next round unless both fell in the same round; a boss in another form still counts as its first monster for quests and the bestiary, and the master reads the rules in the bestiary
  - Reason: the first of the four boss mechanics Marc took for the guild missions (answer 484 A: «A és genial»), needed by *Les Bessones del Canyar* and *El Guardià de l'Ermita*

- **2026-11-01 · Mechanics · Added** · #570
  - Added: guild missions, a third kind of quest beside main and side ones, with a rank from F to U++; a *Tauler dels gremis* in the market of Riudarenes, drawn as a wooden board with pinned notes, offers every guild mission of the party's rank and below, the next rank greyed out with a 🔒 and the reputation it needs, and how much guild reputation each would give now; players take only what their rank allows, the master gives any; done, a mission gives 3, 2 or 1 guild points by the party's rank; the book lists them under *Missions de gremi*; in the *Videojoc* they are handed in at any board; the master writes them as *De gremi* with a rank in the quest editor
  - Reason: Marc, answers 477 A to 483 A: «Cada poble o ciutat te un butlletí (o diversos) amb missions, tots els butlletins a tot el món son iguals… en el registre de missions apareixen com a missions de gremis»

- **2026-11-01 · Mechanics · Added** · #569
  - Added: a fifth group, *Els Gremis*, whose reputation is named by a rank for every five points, from F to SSS+ and then U, U+ and U++ at 100; the book shows *Rang E+ · 17 punts* with a golden bar, the log *⚖ Els Gremis: +3 → E+ (17).*, and a guild mission will give 3 points at the party's rank, 2 one rank below and 1 lower; the Concept Guild Missions keeps the whole plan
  - Reason: Marc kept only the guild board of the valley ideas (answer 479) and shaped it: «Nova reputació: Conjunt de gremis, comença a 0 com la resta exactament… Les missions de cada rank tenen una lletra per identificar la seva dificultat», answers 477 A to 487 A

- **2026-10-31 · Mechanics · Changed** · #562
  - Changes: prices follow the coin of their colour: a gem 1.5 coins, a weapon twice the gem, a dust its coin, and every tier half as much again on the total before it, rounded up (white gem 2, green 3, blue 6, purple 18; weapons 3, 6, 12, 36); selling gives half the value whatever the vendor asks, and the gems set in a weapon count neither buying nor selling; shop pieces raised in #558 come down to the new value (the smith's green weapons 6, the hunter's and the marxant's whites 2)
  - Reason: Marc's pricing rule and answers 466 A to 469 A, after asking whether the economy could be exploited: with buying at least at the value and selling at half, nothing can be bought, changed and sold back for more

- **2026-10-31 · Mechanics · Added** · #560
  - Added: four skill effects (swap places, mark, flare, taunt) and two passive traits (a thirsty weapon that heals 1 per blow, last-stand courage +2 damage when badly hurt), with six gems in a new *Curiositats* family, out of shops and random loot, waiting for the master
  - Reason: Marc, before a flight: «gemmes que, encara que no siguin molt poderoses, tinguin algun efecte únic, pensa en alguna cosa que pogués ser divertida per als jugadors… no cal que ho lliguis al món encara»

- **2026-10-31 · Mechanics · Changed** · #558
  - Changes: a gem is worth 3 × 2^rarity and a weapon 5 × 2^rarity, coins keeping their value (1, 2, 4, 12), and a tier 1 piece half as much again; shops ask at least that, so the valley's white and green pieces cost more (green weapons 10, green gems 6, white gems 3); the dear blues stay
  - Reason: Marc: «recalcular preus i costos de les coses (monedes < gemmes < armes), més tier + preu» (answers 463 A and 464 A, chosen by Claude while Marc was flying)

- **2026-10-31 · Mechanics · Fixed** · #556
  - Fixed: faces made for people, vendors, scene speakers and human foes no longer grow a beard by chance (four in ten did, women too); beards come only from a trade or foe that wears one (the hermit, the bandits, the captains) or from the master's portrait
  - Reason: Marc: «hi ha dones amb vel facial, ho hauríem de corregir»

- **2026-10-31 · Mechanics · Added** · #549
  - Added: a card after every short or long rest, sleep at the tavern or wait there, with the times, each character's health and skill uses back, a camp kit used and the inn's price; the log lines keep the times and the health
  - Reason: Marc: «necessitem feedback al dormir/passar temps/descansos curts i llargs etc.» (answer 459 A)

- **2026-10-31 · Mechanics · Changed** · #548
  - Changes: players no longer see the initiative or attack rolls of foes in the fog, the initiative line names only those they see (*i 2 que no veieu*) and an unseen attack is *Algú que no veieu ataca*; a combat with no foe in a room with the party does not begin, unless the map has no foes at all
  - Reason: Marc: «monstres que no estan en escena sembla que estan tirant iniciatives, no sé si juguen o no» (answer 458 A)

- **2026-10-31 · Mechanics · Changed** · #547
  - Changes: every roll shows how it adds up with short names, *d20 14 + Pr 2 = 16 contra CA 15*: attacks (Precisió added to the die, each target's CA and damage minus its reduction), initiative, the master's asked rolls and scene rolls, in the dice tray, the dice panel, the attack line and the log; only the master sees the hidden ±3
  - Reason: Marc: «quan faig la tirada d'atac no veig modificadors ni res… per a totes les tirades, no només atac, un desglossament» (answer 457 A)

## Content

- **2026-11-01 · Content · Added** · #605
  - Added: *El Teler sota el Roure*, the Santuari del Roure's map: a Weavers' trial with no foes, about ten minutes if the party knows what to do: a wire to disarm, a plate whose thread leads to its lever, a plate on an island to shoot, two plates to hold at once under a portcullis, hidden spikes, and a chest with *Percepció aguda*, blue dust and a silver coin; a lever tied to a gate now jams it open for good; single wires are drawn across their passage (Concept Traps, answer 505 B)
  - Reason: Marc: «una minimasmorra 10 minuts de joc si saben què fer (alguna prova de pensar també, sense enemics)»

- **2026-11-01 · Content · Added** · #604
  - Added: a trap corridor in each dungeon: wires and spikes in the Cova dels Ratpenats, a wire and a lever-only plate with its thread in the Mina Vella, a three-tile wire and a plate to shoot in the Font Negra, and a Weavers' lever plate and spikes in the Vena Blava (Concept Traps, answer 505 A)
  - Reason: Marc: «505 A + B» (a trap corridor in each dungeon, plus a trap mini-dungeon)

- **2026-11-01 · Content · Changed** · #595
  - Changed: Riudarenes looks lived in: each house's roof takes one of five warm tones so the houses read apart (on every outdoor map), and the market gets chimneys on the bigger roofs, lanterns by the doors, flowers at the house fronts and washing lines across the north streets
  - Reason: Marc: «Necessitem millores estètiques a la ciutat»

- **2026-11-01 · Content · Changed** · #593
  - Changed: the arena of Riudarenes grows to 30×20 so the sand has stands around it: four tiers of stone steps, a walled gateway from the west with the fighters' crates and barrels, a red-carpeted box with a throne on the north, awnings over the south and east stands, coloured cushions on the steps, corner braziers, banners, weapon racks and old blood on the sand
  - Reason: Marc: «la arena pot millorar estèticament, principalment la zona de graderies i el "feeling" general»

- **2026-11-01 · Content · Added** · #592
  - Added: lore plaques on every map, 41 texts about the valley's past (the flood that founded Riudarenes, the Pau del Pas, Santa Bruma, the Weavers' signs in the woods and at the Font Negra, the Order's mine, the arena's champions, the guilds' first master…), drawn as things of the world instead of runes: bronze plaques, carved stones, wooden signs, gravestones, small statues and floor carvings; marks gain a `style`, and tapping one shows its name and text
  - Reason: Marc: «millores de lore per a tots els mapes, plaques que donen info del món, irrellevants per al combat, però que donin sensació de món amb passat, estèticament pot ser de moltes maneres diferents en el mapa»

- **2026-11-01 · Content · Added** · #588
  - Added: the *Casa dels gremis*, a hall behind a door in the north-east of the market of Riudarenes, with the guilds' folk in blue tabards and the *Mestra dels gremis*, who sells by guild rank: potions and bombs and the *Tabard del gremi* at F, green passives and the *Boina del gremi* at F+, green weapons and the *Marc del gremi* at E, blue passives at D; goods above the party's rank show greyed with the rank they need, the guild shop carries the rank card, and climbing a rank lists the goods it opens; stock items can now need a guild rank, and the portraits gain a guild tabard, a beret and a guild frame
  - Reason: answer 490, Marc: «prefereixo que treballem ampliant el mapa de riudarenes amb un edifici de gremi que tingui representació dels gremis en general, la idea és que vengui botí interessant però que també vengui botí únic (estètica de roba de gremi o coses així??)»

- **2026-11-01 · Content · Changed** · #583
  - Changes: one map to explore for each place: the goat meadow, the arena of Riudarenes, the boar's fields, the twins' pond and the graveyard of Santa Bruma are places of their own on the world map, 45–60 minutes from their neighbours, with no door to them any more; only the floors of a building and the depths of a dungeon are still reached through a door; every new place is joined by paths to the places within four and a half cells, and none stands closer than 2.8 cells to another, so their marks never overlap; the innkeeper tells of the arena; the *Brases del prat* look now asks for completing the meadow
  - Reason: Marc: «voldria que a partir d'ara, cada zona tingui un sol mapa explorable… els jugadors a vegades no entenen la multiplicitat de mapes» (answer 488 A, «assegurem que el mapa mundi no te solapacions de icones»)

- **2026-11-01 · Content · Fixed** · #582
  - Fixed: the boar's fields are drawn with bushes and a hedge, not rocks, so the miller's note, the *Envestida del senglar* and the warned lane now speak of bushes, the fence and obstacles
  - Reason: seen in the browser while checking the guild bosses

- **2026-11-01 · Content · Added** · #580
  - Added: the guild mission *L'Ànima del Campaner* (rank F+) and a new place, *La Cripta de les Campanes*, at the southern edge of the valley (paths from the Font del Camí and the watchtower), on the second odd-gem map; its far room gets two columns and three bells; the bell-ringer's soul warns a toll on all it sees every other turn, pushing them away, until the three bells are broken; it always drops *Campanada*, a green push all around; warned attacks can now stop once the map's devices are used, and the party's bots go for any device a boss depends on; a seasoned party wins 58% from the bell room
  - Reason: answer 486 A, the last F+ boss; with it the first six guild missions are done

- **2026-11-01 · Content · Added** · #579
  - Added: the guild mission *L'Àliga del Congost* (rank F+) and a new place, *El Pas de l'Avenc*, in the north of the valley under the mountain (paths from the hermitage and the shepherd's fold), the first of the odd-gem maps tied to the world; the eagle flies over the pass with its goats, buck and spider, ignores blows of reach 1 until it dives on the weakest and lands, and always drops *Picat de l'àliga*, a green blow at range 5; a seasoned party wins 74%; the bosses' own blows are now the plain white *Mossegada*, so the valley keeps more white gems than green ones, with the boar's and the guardian's strength moved to their souls
  - Reason: answer 486 A, two F+ bosses in the odd maps, as new places at the edges of the valley

- **2026-11-01 · Content · Added** · #578
  - Added: the guild mission *El Guardià de l'Ermita* (rank F+): a new graveyard behind the hermitage's yard, with two candles of the dead and a worn gravestone that tells how he fights; the stone knight cannot be hurt while either candle burns, and at half health becomes the *Guardià desvetllat*, who warns a ring around him every other turn; he always drops *Cop de terra*, a green blow all around; a seasoned party wins 58% of the simulated fights, a starting one never
  - Reason: answer 486 A, the F+ bosses, one of them in the valley

- **2026-11-01 · Content · Added** · #577
  - Added: the guild mission *Les Bessones del Canyar* (rank F): a new pond east of the Canyar de Ponent with two bonded water snakes and a reed-cutter's warning; the one left standing at the start of a round becomes the *Bessona enfurismada*, unless both fell in the same round; the northern twin always drops *Doble picada*, a green line; bonds now pair the foes whose bond leads to the same form, so two different monsters can be partners; a starting party wins 70% of the simulated fights even though the bots never split their blows
  - Reason: answer 485 A, the three F bosses in the valley

- **2026-11-01 · Content · Added** · #576
  - Added: the guild mission *La Mare dels Ratpenats* (rank F), and maps whose only foes are bosses no longer count for a place's progress: a new chamber behind the upper gallery of the Cova dels Ratpenats with three cold braziers and a miner's scratched warning; the Mare (size 2, flying) cannot be hurt while any brazier is unlit and calls two bats every third round until they all burn; she always drops *Xiscle de la Mare*, a green blast; a starting party wins 63% of the simulated fights
  - Reason: answer 485 A, the three F bosses in the valley

- **2026-11-01 · Content · Added** · #575
  - Added: the first guild mission, *El Senglar del Molí* (rank F), on the board of Riudarenes: a new map *Els camps del molí* east of the mill, with rocks to bait the boar into, and a note from the miller that tells how it fights; the boar warns a lane every other turn and is stunned and takes double harm when it runs into a rock; it always drops *Envestida del senglar*, a green charge; a new monster family, *Amenaces dels gremis*; a balance test keeps each guild boss hard for its rank (the boar: 75% for a starting party)
  - Reason: answer 485 A, the three F bosses in the valley

- **2026-11-01 · Content · Changed** · #566
  - Changes: the Racó de la Vena's upper floor has a fourth bedroom, over the porch where the balcony was, with a bed, a chest, a wardrobe, a bedside table with a candle, a rug and flowers, so each of the four players has one
  - Reason: Marc, on the party growing to four: «474 A, ben vist!»

- **2026-11-01 · Content · Changed** · #565
  - Changes: Berta joins the group, so the valley is balanced for four: the sample campaign starts with Nil, Lluc, Greta and Berta (login `berta`), and the reference parties get a melee damage dealer (spear and sword) beside the tank, the ranged damage dealer and the healer; every group got one foe more of its weakest kind where it fits (a goat in the meadow and at the Font Negra, a wolf cub at the Pont Vell, a frog in the reed beds, two bats and two spiders in the cave, a bandit and a dead miner in the mine, an Order soldier at the lake), the arena's challenges one or two more each, and five chests one more green or blue piece; measured again: Font Negra 95%, cave 38%, mine 8% from the start, arena 5 at 8% with a blue passive and 90% all blue, arena 7 at 5% all blue, and the valley's party clears the Vena Blava 48% of the times on average
  - Reason: Marc: «la Berta… jugarà la partida també, per tant, hi haurà 4 jugadors… hem de refer el balanç del joc per a 4 jugadors» (answers 470 A, 471, 472 A, 473 A and 476 A)

- **2026-10-31 · Content · Added** · #561
  - Added: three maps not tied to the world, to try the odd pieces in: *El pas de l'avenc* (a gorge with a rope bridge, a far ford and a spider hidden at the bridge), *El laberint de canyes* (a reed maze cut by channels, full of hidden frogs and snakes) and *La cripta de les campanes* (crypts behind doors around a winding passage, a secret room); their chests hold the odd gems
  - Reason: Marc, before a flight: «aprofita el temps per generar nous mapes que puguin ser interessants… no cal que ho lliguis al món encara»

- **2026-10-31 · Content · Changed** · #557
  - Changes: the *Clariana del caçador* is only for exploring, so the party walks freely to the hunter's stall; a test keeps every map with people or vendors and no foes that way (the arena aside)
  - Reason: Marc: «la cabana del caçador hauria de ser exploració lliure (si no hi ha combat en algun cas)»

- **2026-10-31 · Content · Changed** · #555
  - Changes: the faces Marc gave Joana, la joiera, Pere, el traginer, Gener, el batlle and Quim, el taverner on the server are now the content's
  - Reason: Marc: «he fet canvis en la partida de proves amb el jugador palaui en algun dels personatges NPC de Riudarenes, el sistema que tenim ho detecta i permet pujar-ho a dev fàcilment?»

- **2026-10-31 · Content · Added** · #551
  - Added: *🗑 Llençar* on the card of any bank piece but the devices, whenever the player wants, touched twice (*Llençar? Torna a tocar*); the log says who threw what
  - Reason: Marc: «he de poder llançar coses del banc quan vulgui» (answer 461 A)

- **2026-10-31 · Content · Changed** · #550
  - Changes: dust merges up: two white *Pols* make a green, two green a blue, three blue a purple, with the merge device; purple is the last
  - Reason: Marc: «les pols s'han de poder fusionar» (answer 460 A)

## Screens

- **2026-11-01 · Screens · Added** · #602
  - Added: the map editor places the new traps: kind (spikes, wire, plate), how each is disarmed (from beside, by a lever, from afar) and whether a plate has to be held; links start from traps too, to join a wire's pieces and tie a plate to its doors and rocks (Concept Traps)
  - Changed: the *Només exploració* hint now says what it still changes (no surprise attacks, the cart at hand), since every exploration walks freely
  - Reason: Marc wants everything easy for the master; traps need to be placed in the editor

- **2026-11-01 · Screens · Changed** · #598
  - Changed: characters walk with a joystick that shows wherever a finger slides on the map (phones) or with WASD and the arrows (computers), only in four directions; holding keeps walking while exploring, and in a combat every push is one step; walking towards a plaque, chest, lever, exit, person or vendor uses it, walking into a wall turns the character, and touching a tile no longer walks there (Concept Movement, answers 496 B to 499 A)
  - Changed: whoever proposes walking out of a map votes on the card like everyone else, so a step into the signpost never leaves by mistake
  - Reason: Marc: «el moviment actual no convenç, haurem de canviar a moviment estil joystick per mòbil i WASD / fletxetes per a PC»

- **2026-11-01 · Screens · Changed** · #589
  - Changes: the healers' and jewellers' services are a list with details too: the person's face, words and the character's coins on top, *Curar-se* and every fixed gem that can be taken out as rows with their price, and the action in the details
  - Reason: answer 492 A, Marc: «en aquests dos casos i en altres que trobis, necessitem una UI més polida, menys abarrotada i més fàcil d'entendre»

- **2026-11-01 · Screens · Fixed** · #586
  - Fixed: the names on the world map never overlap: each goes under its mark, or above, to a side or at a corner when that is taken, found places first, and a name with no room is left out until zooming in; on a phone «Santuari del Roure» and «Arena de Riudarenes», or the twins' pond and the goat meadow, used to run into each other
  - Reason: answer 488 A, Marc: «assegurem que el mapa mundi no te solapacions de icones»; the new places made it worse on phones

- **2026-11-01 · Screens · Changed** · #585
  - Changes: the shops, the guild board and the arena are lists with details: compact rows (icon, name in its rarity colour, one line, price or rank letter or 🔒/✔/⭐), tabs and filter chips, and the chosen row's details with a big icon or rank letter, what it is and does, and the main action at the bottom saying why it cannot be done; on a phone the window takes all the height and the details replace the list, on a wide screen they sit beside it; the guild board shows the party's rank with a bar to the next one and opens its own panel instead of a conversation; shops show looks with their preview
  - Reason: answers 491 A and 492 A, Marc: «per al tauló d'anuncis es veu tot molt abarrotat (igual que en les botigues on es venen moltes coses)… podem tenir dues UI amb disposició diferent (però no estil) per dispositiu»

- **2026-10-31 · Screens · Changed** · #559
  - Changes: the *Aparença* panel opens with the token in big at its top (160 px, half the width on a phone) and the name and soul beside it, changing with every pick
  - Reason: Marc: «l'editor de personatges hauria de tenir un retrat ben gran a dalt per poder veure el progrés fàcilment» (answer 465 A, chosen by Claude while Marc was flying)

- **2026-10-31 · Screens · Changed** · #552
  - Changes: each found piece is a card with its icon, name, kind and stats; every slot it can go to shows the piece there and the found one side by side and a table of each stat *now → with it* in green or red, with the skills won or lost and *Posar-hi*
  - Reason: Marc: «quan obtenim un botí i surt la comparativa és lleig i no s'entén res» (answer 462 A)

- **2026-10-31 · Screens · Fixed** · #546
  - Fixed: a finger lifted over a panel or a button that redrew stayed counted as touching, so the map zoomed with one finger and taps did nothing; pinching now counts only the fingers touching the map at that moment, and the gesture is cleared when a finger lifts outside the map or the page loses focus
  - Reason: Marc: «he trobat un bug on sembla que un input ha quedat enganxat, ha començat a fer zoom amb un sol dit i no podia interactuar amb res»
