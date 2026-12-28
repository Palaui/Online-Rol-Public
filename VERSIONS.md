# Versions

Online-Rol is a web game that plays like a tabletop role-playing game: a master and their players share one campaign on a server, in the *Rol* mode with a real master or in the *Videojoc* mode where the machine does the master's work.
Its versions are seasons: a minor bump (S 0.x.0) closes one season and releases it, and every pull request in between bumps the patch version.
Each section says what a season brought; the date is the day its work started.

## Before S 1 · The master's toolkit (2026-10-22)

- Design documents (Concepts, GDD, Progress), a room server for online play and a deploy to the VPS from the first day.
- Gems in slots as the heart of a character: gem types, families, rarities, merging devices and a d20 table that decides merges.
- The master creates everything inside the game: gems, weapons, monster templates in a bestiary, loot tables and skills.
- Dice with natural 20 and 1, a roll log, and fights on battle maps with initiative, reach, skill areas, cooldowns and a monster bot.
- A painted world map with relief, rivers, lakes, fog, places, paths, discovery and party travel.
- Exploring a map before a fight: perception, secret doors and passages, levers, traps, hidden foes, chests and exits between maps.
- The first region, the *Vall de Bruma*: 38 gems, 15 monsters, the *Font Negra*, the *Cova dels Ratpenats*, the *Mina Vella* with the *Engolidor*, the *Riudarenes* market.
- *El llibre*: every gem, weapon, monster and place as a page, vendors, healers, jewellers, consumables, bags, rumours and rests.

## S 1 · The game comes alive (2026-10-25)

- Three play modes and a start menu, with the *Videojoc* mode where the machine runs the master's work.
- Phones: explorations, fights and the world map playable sideways, a following camera, fading notices and a thin fight strip.
- Character creation with white starting gems and weapons; precision added to the roll replaces armour reduction.
- Looks: icons, colours, frames and animated effects, sold at markets, earned from bosses and places, made by the master.
- Each dungeon becomes one map of joined rooms, with fog that lifts as the party explores and marks to read with lore.
- *La Vena Blava*, a hidden and much harder dungeon.
- Music and sounds made on the fly, day and night, clouds, birds and smoke on the world map, a game log of everything.
- A first big tidy-up: faster drawing and path finding, shared helpers and dead code removed.

## S 2 · The campaign moves online (2026-10-26)

- A character can belong to a player's login, and characters go through the creator one at a time.
- The server keeps the group's campaign and the game plays it from there.
- The sample party becomes Nil, Lluc and Greta, and dungeons are balanced as whole runs for three.

## S 3 · Quests (2026-10-26)

- Quests with a reward for each character, taken from the sheet.
- People give their quests when the party talks to them.
- The master writes quests from the place's page, and the book gets a quests chapter.

## S 4 · Quest steps (2026-10-26)

- Quest steps that tick themselves as the party goes.
- Quest givers wear a mark on the maps; quest news goes to the log, with a dot for waiting rewards.
- Merging devices belong to the whole party.

## S 5 · Several campaigns (2026-10-26)

- The server keeps several campaigns sharing one world; the master picks, opens, renames them and assigns players.
- Characters wait for the master to let them in; log out from the settings.
- What the party finds goes into the book, and players know the starting pieces from the start.
- Coins are named by their colour; the master can redo a character.

## S 6 · The Veins and the three groups (2026-10-27)

- The main story: the Veins, the Drinkers and the Weavers, and three groups with opposite answers (*l'Ordre de la Vena*, *l'Equilibri*, *els Rupturistes*).
- Reputation with each group, and group decisions taken by a vote.
- The three groups get people and quests in the valley, and the valley gets three endings.
- *La Vena Blava* becomes a machine of the Weavers; campaigns move to a tab of the master's bar.

## S 7 · One world (2026-10-27)

- The world lives in one data file in the code.
- The server's world can be pulled into the code, and the code's world replaces the server's on the next deploy.
- A login with no character no longer sees anybody else's sheet.

## S 8 · Centred windows (2026-10-27)

- The master edits any slot of a sheet directly.
- The book gives pieces and devices to the party.
- Every panel becomes a centred window with a close button.

## S 9 · Merging weapons (2026-10-27)

- Weapons merge like gems, and the basic weapons climb rarities by merging; merge costs come from the rarity.
- Pieces can be dragged between slots, and dropping one on an identical piece offers to merge them.
- Filters for pieces in the slot list and the book; the sheet shows the party's artefacts.
- Gems, weapon lines and monsters keep one name at every rarity, coloured by rarity.

## S 10 · Main threads and dressed maps (2026-10-28)

- Main and side quests, quests that wait for others, a quest log and the next quest on the sheet.
- The valley's quests follow a main thread.
- People wear their trade on the map, with icons and names over their heads.
- Props on maps with their own brush and plank decks; the valley's places redrawn and dungeons dressed.

## S 11 · Steady online play (2026-10-28)

- The server rolls the dice online, and a dice tray animates every roll.
- A sturdier server: malformed actions refused, disk errors survived, flaky deploys retried.
- Terrain painted once and scaled, sharper close up; marks and names only when legible.
- Phone layouts fixed across the book, fight dock, settings and filters.
- Lint warnings now fail the checks; the fight reducer and map scene split into parts.

## S 12 · The painted maps (2026-10-28)

- Every map repainted in a new painted style: towns, caves, mines, plains, forests, swamps, rocks, snow, with baked light and moving water.
- Round portrait tokens for people, characters and monsters, with a face editor.
- Maps only for exploring, roamed freely with no turns; hidden exits, and floors above and below one another.
- New places: the tavern with its upper floor and cellar, a crypt under the hermitage, the *Molí de l'Estany*.
- Each campaign has its play mode, and the server plays master in the *Videojoc*.
- Scenes at places played as group dialogues, what people say to the players, and decisions that open at their moment.
- A painted world map with relief, roads, travel routes, new place kinds, and sun, hours and night lights.

## S 13 · The master screen and the living valley (2026-10-29)

- The master screen: a card for each character, asking for rolls, sending notes, and a full filtered log kept by the server.
- Arenas with practice challenges and first-win prizes, starting with the arena of *Riudarenes*.
- Dismantling pieces into dust to raise a tier; goldsmiths rent their devices; a cart for the whole party.
- Road encounters, waiting at the tavern, night hours for shops and people, and night on outdoor maps.
- Basic gems and weapons up to purple; books that teach a family; found pieces compared slot by slot.
- A balance run that plays the valley through, and the *Vena Blava* tuned for blue weapons.
- Code review: no import cycles, shared helpers, dead code removed, the master screen split by feature.

## S 14 · Faces and photos (2026-10-30)

- Photo mode that hides the interface, for players and on the master's maps tab.
- One face for each person of the world.
- Every look can be earned or bought, with a barber; characters start with few looks.
- Phones play upright only; faster deploys.

## S 15 · The Racó de la Vena (2026-10-30)

- The *Racó de la Vena*, the party's home inside the Vein, reached from the Weavers' anchors and the *Fita de la Vena*.
- A shared party chest in the Racó.
- A strange garden, floors and decor in unnatural colours, and a big heart on matching stairs.
- A bigger Racó with an upper floor and a cellar.

## S 16 · Smarter foes (2026-10-31)

- Foes plan their route across the whole map, join by sight and room, and remember the party.
- Monster behaviours chosen by each family, and the valley rebalanced for them.
- Faces for scene speakers and on cards, prompts and quests.
- Sleeping at the tavern; dragging pieces to and from the cart and the chest.

## S 17 · Guilds, bosses and traps (2026-10-31)

- *Els Gremis*: a guild reputation in ranks, guild boards, a guild hall and its shop.
- Guild missions as bosses with phases, bonds, shields, summons, warned attacks and flying: the *Senglar del Molí*, the *Mare dels Ratpenats*, the *Bessones del Canyar*, the *Guardià de l'Ermita*, the *Àliga del Congost* and the *Ànima del Campaner*.
- Odd gems with effects of their own, and three maps to try them in.
- Movement with a joystick or the keys, step by step in four directions; exploring has no turns, and combat steps can be undone.
- Traps: spike plates, wires, pressure plates, levers on threads and shooting traps, a trap corridor in every dungeon and *El Teler*.
- Berta joins and the valley is balanced for four, with a fourth bedroom in the Racó.
- Prices by kind and tier, every roll shows how it adds up, lore plaques across the valley.

## S 18 · Weapon families and the road (2026-11-01)

- A weapon family for each kind: returning spears, shadow blades, hunting axes, duel swords, piercing bows, stunning maces, siege crossbows, chains, quake hammers, and fire, ice and storm staffs.
- Weapon gems bound for good, gems for some weapons only, and a family weapon at guild rank F+.
- Road meetings: wolves, night bats, a moon wolf, a travelling merchant, the bandits of the pass and their hideout, a vanishing fog light, a wandering soul.
- Phone controls: the joystick on the left half and the camera on the right.
- Faster tests, code and content shipped apart, map art loaded on demand, lint guarding every layer.

## S 19 · Weather and the thirty days (2026-11-01)

- Game days in a cycle of thirty, with dates that count it.
- Weather for each day, set by the master, with tomorrow's shown beside today's.
- Rain, snow, fog and storms drawn over the maps, slowing travel, hiding sight and wetting fire.
- Fighters' states shown on the map and the turn line; balance runs for weapon families and road meetings.

## S 20 · Home works (2026-11-02)

- The Racó rebuilt on four floors, with rooms that have levels and a book of works.
- Alchemy from dust and game time: grenades, smoke bombs and antidotes.
- The forge becomes the merger and makes weapons and an extra slot; a garden grows dust.
- The kitchen's supper gives extra health for the next fight; the party sleeps in the Racó for free.
- The jewellery takes gems out for dust, hones gems and makes portrait looks.
- A bedroom for each character, with room styles bought, made or earned, and a small rested bonus.

## S 21 · Chapter 1 closes (2026-11-02)

- Scenes that follow a quest and branch on decisions, and lines people say after a decision.
- The close of chapter 1 with its end-of-chapter card.
- Danger signs on places of the world map.
- Ambience: flickering lights, window light by the hour, particles, water glints and the sounds of each place.
- First sessions: the valley's intro, first-time hints, *Quim* teaching the first quest, and the master's first-session guide.
- General review: dead code removed, the biggest files and the GDD split by topic.

## S 22 · Falling and getting up (2026-11-02)

- The fallen get up with 1 life after a fight, and the whole party falling has its own outcome.
- *Quim*'s advice after a wipe.
- Master cards for what the *Videojoc* does alone.
- Chapter 1 played by simulated players of three kinds, weak players who heed *Quim* included.
- The world map's river shows the chapter's ending.

## S 23 · Mounts and food (2026-11-03)

- Mounts owned by the party, bought, found or tamed, that shorten paths, swapped at the Racó and sold at the river stable.
- Food and hunger on the road, a hunger meter, meals from the Racó kitchen and food from the road and garden.
- Problem reports from the options, and campaign backups every 15 minutes the master can restore.
- Guild weapons at ranks E and E+, the night peddler, and odd pieces as arena prizes.
- Characters pass pieces to each other, and a marching order decides who goes in front.
- Players at the table propose where to go and the party votes.
- A playtest plan for chapter 1 in both modes, and many playtest fixes.

## S 24 · Bosses and bots (2026-11-04)

- Bosses warn their attacks in their own words: blasts, crosses, floods, pulls, lingering ground and summons, and the *Engolidor* and the *Cor de la Vena* fight in three phases.
- Own seats and own tokens while exploring, wipe advice and recommended builds.
- Shared secret ways and chests, a group bank, a food bag, and rest rooms in dungeons.
- Bots that play like players, and the balance lab: seeds, early stopping, weapon, arena and guild tables, 12 runs.
- Ranged and melee damage apart, with *Força* and *Tensió* gems for each.
- Initiative kept for the whole fight, and a d20 rolled as four d5 (crit on 17+, fumble on 7−).
- A big code review: dead code, shared helpers, architecture rules, file splits, one automatic master, renamed maps; content rebalanced.

## S 25 · The fight simulator (2026-11-08)

- The *Màster sol* play mode is removed: a master alone plays *Rol*.
- A scenario for every fight in the world, with the gear expected there, and a lab table that plays each one at every gear level.
- The server runs fight simulations apart, with the machine playing the foes, and keeps the results for the lab to compare.
- ⚔ buttons in the *Mapes* tab simulate any fight with four gear choices around the expected one.
- The bots keep a fighter at the back by its main weapon, so an archer with a spare spear stays behind; fights retuned to their expected gear.
- This version compendium and the docs reorganised: a START_HERE.md, Progress archived by season and done concepts in their own folder.

## S 26 · Clear fights (2026-11-08)

- The fight screen reworked: a centred camera, tile-by-tile walks, a banner for whose turn it is, an action bar with every skill under its weapon, foes that announce their attacks and a party panel on wide screens.
- Every piece shows its tier; the book gets categories (gems by type, quests, looks, places by comarca, the bestiary by mena, weapons by kind) and gem cards; magic damage with *Arcana* gems and magic staffs.
- Guild prizes stay a surprise, every game text rewritten in natural Catalan, and *La Taula de Canvi* keeps the party's coins.
- Weapon gems ordered by discipline, rarity by power, the line skill always in the first slot and free slots for passives, with renamed ids and foes retuned.
- After a chapter 1 playtest: foes show their mood and a ❗ when they see the party, under a combat banner; one line per blow in the log and on the dice card; the reach of the blow in hand painted and *Fora d'abast*; goats that never flee; usable things ringed and finds named.
- At a table the master is asked to open places, and foes, initiative and loot play themselves; a new campaign picks its mode and, in *Videojoc*, up to four characters for one player.

## S 27 · Ready for chapter 2 (2026-11-10)

- The balance lab runs in under two minutes instead of nine and a half, with the same results: a faster simulator first (bots remember what does not change within a turn, shared sight and ground, no log in simulations), then a pool of up to five worker threads.
- Places renamed where the name no longer fit: *Riudarenes* is now *Estanyol*, with the *Cova de la Font Negra*, the *Mina Vella* and the *Coll de la Boira*, and place names capitalised.
- The bell crypt's spirit hits harder, keeping the crypt in its range.
- Chapter 2 is sketched: the *Terres de Boira* beyond the Coll, a Drinker that drinks the mist, three biomes and three settlements whose leaders depend on the group the party joins as chapter 1 ends.
