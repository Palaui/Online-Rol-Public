# Progress: S 1 · Before S 1 and the game comes alive

Entries of season 1, by area, newest first in each. Each area's GDD is linked from [GDD_Index](../../GDD/GDD_Index.md).

## General

- **2026-10-26 · General · Completed** · #260
  - Completed: the first release, S 0.1.0, goes live on our own server, behind a password, deployed from `main`
  - Reason: the single-player base (characters, gems, maps, fights, exploring and dungeons) is solid enough to play from the server

- **2026-10-22 · General · Decided** · #9
  - Decision: the game is built and tested with a single player first, until it has a solid base; online play on the room server and the VPS come after
  - Reason: Marc's call; the VPS gets set up in a few days, and the gem and slot system needs to work before anyone plays together

- **2026-10-22 · General · Decided** · #3
  - Decision: the game comes from the [Coop Role](../../Concepts/CONCEPT_CoopRole.md) concept; its base decisions (kind of game, server, language, look) go to the GDD, and the rules are designed next
  - Reason: answers 1 to 5

- **2026-10-22 · General · Decided** · #2
  - Decision: the game is made with Phaser 4, TypeScript and Vite, and follows the same code rules, git flow and design documents (Concepts, GDD and Progress) as an earlier project
  - Reason: the tools and process already work well for the team, so the new project starts from them

## Vision

- **2026-10-22 · Vision 1.3, 1.4 · Decided** · #5
  - Decision: high fantasy as the general idea, maybe with some modern zones; one big campaign saved and continued over many sessions
  - Reason: answers 6 A and 10 A

- **2026-10-22 · Vision 1 · Decided** · #3
  - Decision: a cooperative role-playing game for 2 to 6 friends, online and in turns, with rules entirely our own
  - Reason: answer 1 B

## Mechanics

- **2026-10-26 · Mechanics 5.16 · Added** · #259
  - Changes: while exploring, the party follows whoever walks; a button splits it up and brings it together again
  - Reason: answer 229 A; moving four characters one by one made exploring slow to play

- **2026-10-26 · Mechanics 5.16 · Changed** · #258
  - Changes: while exploring, the triple stride only holds while no foe is in the party's view; a long walk stops where the walker first sees a foe; the fight strip shows which pace holds
  - Reason: answer 228 A; triple strides made it too easy to flank foes, and plain steps made dungeons slow

- **2026-10-26 · Mechanics 6.6 · Fixed** · #257
  - Changes: a combat begun while exploring is won once the foes in sight fall; hidden foes stay hidden for later
  - Reason: in the dungeons, unseen stone spiders in far rooms kept the combat from ever ending

- **2026-10-25 · Mechanics 6.4 · Added** · #256
  - Changes: the master can make the party forget a map with *Oblidar el que han vist* in the map editor, bringing the whole fog back
  - Reason: so a dungeon can be played again from scratch

- **2026-10-25 · Mechanics 5.16 · Fixed** · #255
  - Changes: while exploring, a walk stops on the first tile where a foe sees the walker
  - Reason: with three times the steps, a character could cross a foe's sight in one walk and never be seen

- **2026-10-25 · Mechanics 5.16 · Changed** · #254
  - Changes: while exploring, each character walks three times their Movement per turn. In a combat it is back to their Movement
  - Reason: with dungeons now one big map, crossing them two or three tiles a turn was too slow

- **2026-10-25 · Mechanics 6.4 · Added** · #253
  - Changes: fog for players on indoor maps.
    - The party sees 7 tiles around each member, not through walls, and the map remembers what it has seen.
    - Unseen tiles are hidden and remembered ones are shaded. Foes only show in sight.
    - Players can't zoom out past about 18 tiles there. The master sees everything
  - Reason: Marc: players should not see the whole dungeon; it should unlock as they go, and the dungeon zoom needed fixing

- **2026-10-25 · Mechanics 5.16, Screens 7.2e · Changed** · #251
  - Changes: during an encounter, the foes resting outside it are drawn dimmed, and their touch card says they have not seen the party yet. Fallen foes also keep their faded look every time the tokens are drawn
  - Reason: in a big dungeon map it has to be clear which foes are in the fight

- **2026-10-25 · Mechanics 5.16 · Fixed** · #250
  - Changes: a combat begun with no foe near the party brings in the nearest foe and its group, instead of being won at once with nobody in it
  - Reason: found while trying the Vena Blava: the master began a combat at the door and it said *Victòria!* straight away

- **2026-10-25 · Mechanics 6.6, Content 3.2 · Added** · #248
  - Changes:
    - A new hidden thing, the **mark**: an inscription or sign on a wall or the ground, with a text the master writes. It is found with Perception like any secret and read by touching it.
    - The cave and the mine get seven marks telling their story; one, behind the secret door of the Galeria alta, points to a hidden door under the Font Negra
  - Reason: Marc: more information in the dungeons

- **2026-10-25 · Mechanics 5.16 · Added** · #246
  - Changes: a combat begun from an exploration is an **encounter**.
    - Only the foes near the party join: those within 6 tiles and in sight, and then those near them.
    - The rest rest until they see the party or are hit.
    - Once the encounter is won, the loot is rolled and the party keeps exploring the same map, with the fallen foes staying fallen. The map is won with its last foe
  - Reason: Marc: dungeons should be one map to move around in, with fights kept to a zone; this is the base for that

- **2026-10-25 · Mechanics 4.8 · Fixed** · #213
  - Changes: something a vendor gives for 0 coins can be taken by a character with no money; it only needs room in the bank
  - Reason: found in the code review; the vendor editor allows price 0

- **2026-10-25 · Mechanics 3.5 · Fixed** · #212
  - Changes: during character creation no slot can be touched or merged, so the endless white gems and the starting weapons cannot be moved to the bank and copied. A player builds only their own character, and picking a tab selects that character. The game only starts if every character is still complete, not just marked ready
  - Reason: found in the code review

- **2026-10-25 · Mechanics 5.16 · Fixed** · #209
  - Changes: a consumable that hurts, pushes or pulls a foe while exploring now starts the fight as a surprise attack, like a weapon does. Before, a fire bomb could kill foes during the exploration without any combat
  - Reason: found in the code review

- **2026-10-25 · Mechanics 5.16 · Added** · #199
  - Changes: surprise attacks. While exploring, a character can attack a seen foe in reach. The blow lands, the combat begins, and in its first round the party goes first, with the attacker counting as having acted. The weapon in hand shows while exploring too. Saves keep a pending surprise (save version 50)
  - Reason: answer 233 A: players out of combat must be able to attack a foe in range

- **2026-10-25 · Mechanics 5.8, 5.13 · Changed** · #189
  - Changes: a monster's charge only runs the way it faces; a character's still runs any of the four ways toward the tile touched. Bots only fear the lane ahead of a charging monster
  - Reason: answer 227 A: the players must learn not to stand where a goat is looking
  - Observations: with the white starting party, the Pou of the Font Negra is easy again; the Boca stays hard and the Font Negra hard

- **2026-10-25 · Mechanics 3.5, Screens 3.0 · Added** · #187
  - Changes: a character creation screen. A new campaign starts with every character empty (bank included) and waits until all are built. Each one fills its six slots with endless white gems, repeats allowed, and picks a white weapon that brings its white skill. The game starts when everyone is ready, and the unused gems are gone. Saves keep a creation in progress, and older saves have none
  - Reason: answers 222 C and 223
  - Observations: checked with Playwright at phone size, building the four characters and starting. The stronger party makes most maps one notch easier until the next PR recalibrates them, so three difficulty tests are loosened here for one PR

- **2026-10-25 · Mechanics 3.5 · Changed** · #185
  - Changes: characters start with six passive slots instead of four, both new ones and the sample party
  - Reason: Marc: the soul gives six; the extra power is balanced in the recalibration (answer 226 A)

- **2026-10-25 · Mechanics 5.13 · Changed** · #183
  - Changes: bots step out of the lanes of foes with a ready charge: an attack from a tile in a lane loses the charge's expected damage, and walking prefers safe tiles before near ones
  - Reason: with the goats' stronger charge (answer 224 A) the difficulty estimate must play like players who have learnt to dodge

- **2026-10-25 · Mechanics 3.3, 5.3 · Changed** · #182
  - Changes: armour class reduction is now **Precisió**, read as a bonus to the attacker's d20 instead of a cut in the target's armour class; every label, glossary entry and skill text says so. The rule works out the same
  - Reason: answer 225 A: Marc reads it as the attacker's aim, and *Precisió* is the name

- **2026-10-25 · Mechanics 5.15, 5.8 · Changed** · #174
  - Changes: facing is always automatic, and *Mira cap a* leaves the fight panel. A charge now runs up, right, down or left toward the tile touched and turns the user that way, instead of only the way it already faced.
  - Reason: answer 218 A (always automatic)

- **2026-10-25 · Mechanics 6.5 · Changed** · #171
  - Changes: the party cannot travel during an exploration or a fight; the world panel says to end it first.
  - Reason: answer 215 A

- **2026-10-25 · Mechanics 3.4 · Changed** · #169
  - Changes: the core gem never leaves its slot, for players or the master; the master can only swap it by putting another core on it.
  - Reason: answer 212 A (some places may allow changing it later)

- **2026-10-25 · Mechanics 5.16b · Changed** · #167
  - Changes: foes see the party in a cone of 90° the way they face, as far as 3 plus their Perception, and anyone right beside them; walls block it. They do not turn while exploring. This replaces the flat 6 tiles in every direction.
  - Reason: answers 207 A and 208 A (for now)

- **2026-10-25 · Mechanics 5.16b · Added** · #166
  - Changes:
    - The *Videojoc* mode runs without a master. The party sees what any of them found.
    - The player travels, rests, explores the place's maps and plays every party turn.
    - The machine rolls the initiative, starts the combat when a foe sees the party (in sight, 6 tiles or nearer), lets the player play each enemy turn or leave it to the bot, and ends fights with the loot rolled into the spoils for the players to share.
  - Reason: answers 204 A (sharing the loot is the players' job) and 205 A
  - Observations: checked with Playwright from a new game: the party explored the goat meadow, the combat began on its own, and the loot reached the sheet's spoils

- **2026-10-24 · Mechanics 4.7 · Added** · #163
  - Changes: people can be jewellers who take fixed gems out of weapons for 2, 4, 8… coins by rarity, into the bank. The person editor gets *Treu joies fixades*, and the place's page shows it. The healer's panel becomes a panel for a person's services, and Joana, the jeweller, stands in Riudarenes' market. Old saves make every person no jeweller.
  - Reason: answer 196 A

- **2026-10-24 · Mechanics 4.8 · Added** · #162
  - Changes: vendors can sell rumours about a monster family or a place. Buying one reveals the family in the book or discovers the place; a rumour already known is refused. The vendor editor lists a rumour for every family and place. Riudarenes' Marxant tells of the bat cave; the hunter tells of the dead miners and the *Engolidor*.
  - Reason: answer 195 A: knowing before going in helps a lot (146), so information is sold

- **2026-10-24 · Mechanics 4.8 · Added** · #161
  - Changes: vendors can sell bags of 5 and 6 slots. Buying one replaces the bank with a bigger one and keeps every piece; a bag the same size or smaller is refused. The vendor editor lists bags, and Riudarenes' Marxant sells them for 4 and 12 coins.
  - Reason: answer 202 A: the bank is the whole bag, so a bag never goes into a bank

- **2026-10-24 · Mechanics 4.9 · Added** · #160
  - Changes:
    - A new gem type, consumable, points to a skill gem (*Fa servir*) and executes it once from the bank, spending the action, also while exploring; then it is spent.
    - New effects: restore and camp. A camping kit lets the party take a long rest where it is not safe.
    - Five consumables: *Poció de cura*, *Elixir*, *Kit d'acampada*, *Bomba de foc* and *Pergamí de salt*. Riudarenes' Marxant sells potions and kits.
    - Old saves make every gem cast nothing.
  - Reason: answers 194 B, 199 A, 200 A and 201 A

- **2026-10-24 · Mechanics 4.8 · Added** · #158
  - Changes: people can heal for coins. The person editor gets a price, and the place's page shows it. While exploring, a hurt character beside the person pays like a purchase, with change, and heals fully. Old saves give every person no price.
  - Reason: answer 192 A: the hermit of Santa Bruma heals for coins outside rests

- **2026-10-24 · Mechanics 4.7 · Added** · #156
  - Changes: weapons given as pieces (chests, stock, JSON) can come with weapon gems already set in their first slots, shown as *Arma (amb Gema)*; unknown or non-weapon gems, or more than the slots, make the piece invalid
  - Reason: answer 178 D: the *Llengua de l'Engolidor* comes with *Engolida* already set and one free slot

- **2026-10-24 · Mechanics 6.3 · Added** · #155
  - Changes: monsters have a size, 1 or 2, chosen in the bestiary and shown on their page. A size-2 creature takes a 2×2 square: it is placed, moves and fights as a whole square, is reached on any of its tiles, attacks from its nearest tile, and cannot be pushed or pulled. Old saves make every monster one tile big.
  - Reason: answer 187 B: the *Engolidor* is big now, with a system of its own

- **2026-10-24 · Mechanics 6.3 · Added** · #154
  - Changes: a fourth stride, swimming, that passes through water but pays difficult ground in full
  - Reason: answer 186 A: the *Engolidor* lives in the lake and the water does not stop it

- **2026-10-24 · Mechanics 6.2 · Added** · #152
  - Changes: battle maps can have people who do not fight, each with a name and a note only the master sees; the *Persones* tool places and edits them, they block their tile, travel in the JSON and are listed with their notes on the place's page, editable from there; old saves start with none
  - Reason: answer 183 A: the trapped miner is a marker with a master's note, useful for other non-fighting people too

- **2026-10-24 · Mechanics 6.6 · Added** · #151
  - Changes: foes can be placed hidden with a difficulty: players do not see them and they take no turns until an end-of-turn Perception roll beats them, someone of the party ends a move beside them, something hits them or the master reveals them with the reveal tool; the master sees them faded; the foes tool has a hidden difficulty stepper
  - Reason: answer 182 A: the stone spiders lie camouflaged like secrets

- **2026-10-24 · Mechanics 6.3 · Added** · #150
  - Changes: cores and passives can give a stride, chosen in the gem editor and shown on the gem card: sure-footed crosses difficult ground at its plain cost, flying also passes over water; the bat's soul flies; old saves make every gem walk
  - Reason: answers 181 A (bats fly over everything) and 185 A (a green passive that ignores difficult ground, kept generic)

- **2026-10-24 · Mechanics 6.5 · Added** · #148
  - Changes: every place has master's notes, only for the master, written in the place form and shown on its page in the book; old saves start with none
  - Reason: answer 161 A: no script, a short note for the master on every place

- **2026-10-24 · Mechanics 6.2 · Added** · #146
  - Changes: battle maps can have exits that lead to other maps; while exploring, a character beside one uses it and the whole party goes on exploring on the other map beside the exit back; the *Sortides* tool places and links them, they are written in the JSON and a place's page shows where they lead
  - Reason: answer 170: a dungeon need not be a line; a castle can have ups, downs and connections
  - Observations: checked with Playwright: an exit on the goat meadow linked to the market square

- **2026-10-24 · Mechanics 6.6 · Added** · #145
  - Changes: chests as a fifth kind of secret: hidden until found, with fixed pieces inside; whoever found one opens it from beside spending the action and its pieces join the spoils; a lever linked to it keeps it locked until pulled, and pulling shows it to everyone; the master fills them and can open any at once from the place's page or the map editor; old saves give every secret an empty inside
  - Reason: answer 171 A
  - Observations: checked with Playwright: a chest on the goat meadow filled with two pieces from the editor

- **2026-10-24 · Mechanics 6.7 · Added** · #144
  - Changes: battle maps are won when a fight on them ends with every foe down, and a place is completed when all its maps with foes are won or when the master says so; the places catalogue shows it, and the master marks maps won and places completed from a place's page
  - Reason: answer 173 A (the master can call a dungeon completed earlier) and Marc's wish to follow every place from the catalogue
  - Observations: checked with Playwright on the Font Negra

- **2026-10-24 · Mechanics 5.8 · Changed** · #143
  - Changes: limited uses lower a skill's power and so its suggested rarity: times 1 − (1 − w) / uses, with w 0.7 for uses per short rest and 0.5 per long rest
  - Reason: Marc asked to finish what was pending after the rests

- **2026-10-24 · Mechanics 3.6 · Added** · #142
  - Changes: short and long rests, made by the master where the party is and never in a fight; the short rest takes an hour, gives back half the most health (rounded up) and the short-rest uses, once per place until a long rest; the long rest takes 13 hours, gives back all health and every use, clears the short rests taken, and needs a safe place (city, village, temple, camp) unless forced; buttons in the world panel's *Viatjar* mode and on the page of the party's place
  - Reason: answers 150 A, 167 A, 168 (the long rest is 13 hours from the current time) and 169 A
  - Observations: checked with Playwright at Riudarenes: 08:00 → short rest 09:00 (then greyed with its reason) → long rest 22:00 and the short rest back

- **2026-10-24 · Mechanics 5.8 · Added** · #141
  - Changes: skills can have 1 to 9 uses that come back with a short or only with a long rest, apart from their cooldown; using one spends a use and with none left it can't be used, by players or the bot; characters keep what they spent after a fight, monsters only within it; the gem editor sets uses and the rest, gem cards say it, and the fight panel shows the uses left as dots and lists the spent skills
  - Reason: Marc: short rests also bring back skills with uses per short rest, and long rests theirs; a new mechanic; answer 166 A
  - Observations: the rests themselves come next; no catalogue skill has uses yet

- **2026-10-24 · Mechanics 4.8 · Changed** · #139
  - Changes: a weapon with gems set in it can be sold, for half the sum of its price and the price of each gem in it
  - Reason: Marc: we should be able to sell weapons with gems set; the price is the sum

- **2026-10-24 · Mechanics 4.8, 6.2 · Added** · #135
  - Changes: battle maps can have vendors with a stock of gems, weapons and devices, each with a price and how many are left; while exploring, a character beside a vendor buys with the cheapest coins of the bank and gets the change in the fewest coins, if the bank has room, and sells pieces for half their price; every piece has a value (coins their worth, gems and weapons 2 to the rarity plus one, devices 4, 16 or 64); vendors block their tile and are written in the map JSON
  - Reason: Marc: a market like a dungeon map, with vendors that change coins for items and buy at half the price; answers 162 A and 163 A
  - Observations: no screen yet; placing vendors in the editor and the shop panel come next

- **2026-10-24 · Mechanics 6.2, 6.5 · Added** · #129
  - Changes: every battle map keeps a style (plains, forest, rocks, desert, snow, swamp, cave, mine, dungeon or castle) that only changes its look; the master picks it on the map screen and in the JSON; generated maps keep the style they were made in, dungeons now make caves and mines make mines; old maps become dungeons, which is how they looked; the goat meadow is plains, the Font Negra a cave and the forest clearing a forest
  - Reason: Marc: every dungeon map looks the same; answer 142 A

- **2026-10-24 · Mechanics 4.4 · Changed** · #126
  - Changes: a money gem is worth exactly what it costs to make it: its merge cost raised to its rarity, so coins of 2 copies keep doubling (1, 2, 4…) and coins of 3 copies triple (1, 3, 9…)
  - Reason: answer 141 A

- **2026-10-24 · Mechanics 4.6 · Changed** · #125
  - Changes: the basic version of anything is white and each merge climbs one rarity; a property too strong for a beginner may start higher; a monster's rarity follows its core and its loot gives pieces of about its rarity
  - Reason: answers 138 and 140

- **2026-10-24 · Mechanics 5.8 · Changed** · #124
  - Changes: the rarity a skill's power suggests is one lower, so plain hits, heals and short moves are white; the sample campaign's skills follow it (a fireball and *Tall giratori* are blue, a revive purple)
  - Reason: players start with rarity 1 at most and climb slowly, so the first valley needs far more white gems than high ones; answers 138 and 139

- **2026-10-23 · Mechanics 6.6 · Added** · #100
  - Changes: secret passages: wall tiles linked to a secret door stay wall until the door is found, then open as floor with it
  - Reason: players see the whole map, so the tunnel around the bucks' corridor (answer 124 A) would otherwise show as floor

- **2026-10-23 · Mechanics 6.6 · Added** · #99
  - Changes: levers that open, drop or disarm what they are linked to, hanging things that fall when struck or pulled and stun and hurt those beneath, leaving rubble, and hidden traps that stop and hurt whoever walks over them unaware while those who found them walk around; saves go to version 30
  - Reason: answer 123 A, with traps

- **2026-10-23 · Mechanics 6.6 · Added** · #98
  - Changes: secret doors on battle maps, found only passively with a secret d20 plus Perception at the end of each turn, against a difficulty that grows 1 per tile beyond 2 and only in sight; each character keeps what it found, each player sees the map as their character knows it, and using a secret or the master shows it to everyone; saves go to version 29
  - Reason: answers 121 (passive only, secret automatic rolls, distance and line of sight) and 123 A

- **2026-10-23 · Mechanics 5.16 · Added** · #97
  - Changes: exploring a map in turns before any fight: the party moves turn by turn with the placed foes waiting, until the master begins the combat; saves go to version 28
  - Reason: dungeons are puzzles walked through before fighting; answer 122 B, with only movement while there is no combat

- **2026-10-23 · Mechanics 3.3 · Added** · #96
  - Changes: *Perception* as a new stat, apart from initiative; the players' core gives 2, beasts 3, imps 2, goats 1 to 2
  - Reason: hidden doors, levers and traps are found with perception; answer 120 B

- **2026-10-23 · Mechanics 5.9, 6.2 · Added** · #94
  - Changes: battle maps keep placed foes with their tile and facing, set in the map screen and carried in the map's JSON; fights on that map start with them there; saves go to version 27
  - Reason: dungeons are puzzles with specific enemies at specific spots; answer 117 A

- **2026-10-23 · Mechanics 1.3 · Added** · #92
  - Changes: a read-only catalogue for players with the monsters, gems and weapons the master reveals, one at a time with an 👁 switch or a whole family up to a rarity; unknown members of a known family show as «?»; saves go to version 26
  - Reason: the library in Riudarenes unlocks part of a family of enemies, and players only see what the master shares; answer 116 A, with gems as well

- **2026-10-23 · Mechanics 5.8, 5.13, 5.15 · Added** · #91
  - Changes: *charge* as a skill effect, for weapons and monsters: before moving, the user runs straight where it faces until a wall or a fighter stops it, strikes the first fighter it meets, and is stunned for its next turn if it crashes into a wall; the bot only charges with a foe in its lane and otherwise lines up facing one; saves go to version 25
  - Reason: answers 113 and 114: the skill moves the user forward until a wall or a target, and monsters only charge when they see a target in reach, so the party must trick them

- **2026-10-23 · Mechanics 5.15 · Added** · #90
  - Changes: fighters face up, right, down or left; they face where they move and strike, turn for free on their own turn, and monsters played by the bot end their turn facing the nearest foe; saves go to version 24
  - Reason: dungeons as puzzles, where some monsters (wild goats) only charge straight ahead; answer 112 A, with four directions

- **2026-10-23 · Mechanics 6.5 · Added** · #87
  - Changes: mine as a kind of place, fighting on dungeon maps like dungeons and towers; the Mina Vella de l'Engolidor is now a mine
  - Reason: Marc: mines need an icon of their own

- **2026-10-23 · Mechanics 6.5 · Added** · #83
  - Changes: a river that ends on land without joining water, fog or another river sinks into a sinkhole; it comes out again as another river from a spring
  - Reason: the valley's stream sinks under the mountains by the old mine and reaches the sea; answer 106 A

- **2026-10-23 · Mechanics 6.5 · Added** · #82
  - Changes: fog, written `?`, a terrain for the unknown parts of the world: neither land nor water, no places on it, and rivers end in it as in the sea
  - Reason: Marc: past the starting valley the world is unknown, as sea or fog; answer 105 A

- **2026-10-23 · Mechanics 6.5 · Changed** · #81
  - Changes: a world cell is a quarter of an hour on foot; paths take minutes, hours or days, and the campaign keeps a clock from day 1 at 08:00; saves go to version 23, turning old days into minutes
  - Reason: Marc's starting valley takes about six hours to cross; answers 103 A (a world map of the continent may come above it later) and 104

- **2026-10-23 · Mechanics 6.5 · Changed** · #74
  - Changes: rivers follow a hidden relief: water runs down to the sea, gathers in the valleys and fills and spills out of lakes; generated rivers are the branches of the largest basins, which join before the sea, and every lake has a river flowing in and one flowing out; added rivers follow the valley; no seed anymore
  - Reason: Marc: rivers and lakes feel very fake and unnatural; answer 101/102

- **2026-10-22 · Mechanics 6.5 · Changed** · #71
  - Changes: lakes as a terrain; rivers that flow down to water or join another river, generated from the mountains and out of every lake, added by touching where they rise and removed by touching them, and carried in the world's JSON; saves go to version 22
  - Reason: Marc: rivers must get much better, and lakes too; answer 100 A

- **2026-10-22 · Mechanics 6.5 · Completed** · #70
  - Changes: places keep their battle maps, linked by hand or generated in eight styles from the place's kind and terrain; generated maps can always be crossed and come out the same for the same seed; saves go to version 21
  - Reason: answer 95 A, with dungeons designed on purpose

- **2026-10-22 · Mechanics 6.5 · Changed** · #69
  - Changes: the campaign day and the party's place; travelling along a path adds its days and discovers what it reaches; the master can put the party anywhere; saves go to version 20

- **2026-10-22 · Mechanics 6.5 · Changed** · #68
  - Changes: places of eight kinds and paths with days on the world, discovery per place, secret paths and revealing a zone; saves go to version 19

- **2026-10-22 · Mechanics 6.5 · Decided** · #66
  - Decision: one vector world map per campaign, painted by the master or pasted as JSON, with places joined by paths of some days; the party token travels between them, moved by the master; the geography is always seen, places only once discovered or revealed by zone; each place keeps its battle maps, dungeons included; no random encounters; submaps later
  - Reason: Marc, answers 91 A, 92 A, 93 A, 94 A (the whole world is seen, places are discovered), 95 A (dungeons designed on purpose), 96 B, 97 A, 98 A

- **2026-10-22 · Mechanics 6.5 · Started** · #66
  - Changes: the world map and its eight terrains, painted with a brush of 1 to 4 or pasted as JSON; saves go to version 18 and older ones start with an empty sea

- **2026-10-22 · Mechanics 1.4, 4.3 · Changed** · #64
  - Changes: a gem's evolution is a d20 table, like loot: merging rolls it when there is more than one possible gem and logs the roll; deleting a possible gem closes the gap
  - Reason: Marc: families can diverge, a merge can give different results by a roll of the die, usually one but sometimes a better one. Answer 88
  - Observations: old saves keep each evolution as one row for the whole d20; the sample's *Peus lleugers* give *Peus d'ocell* on 18–20

- **2026-10-22 · Mechanics 1.4, 3.4, 4.7 · Completed** · #61
  - Changes: every weapon gem says whether it can leave its weapon; players cannot take a fixed one out or swap it, though it moves with its weapon and the master can still take it out
  - Reason: Marc: weapon gems usually cannot be taken out or swapped, it depends on each gem, and special things will allow it. Answer 85
  - Observations: old saves fix every weapon gem; the sample's weapon gems are fixed too

- **2026-10-22 · Mechanics 1.4, 4.2, 5.8 · Changed** · #60
  - Changes: weapon and monster skills are one gem type, *Habilitat*, that fits a weapon or a monster's skill slots and works the same in both; a monster uses a skill bare-handed, with its damage as the attack; a skill may have its own range, used anywhere, or else takes its weapon's (melee on a monster)
  - Reason: Marc: weapon and monster skills should be exactly the same, using the monster's base stats, so they can be used either way. Answers 82 A, 83 A, 84 A
  - Observations: old saves turn both types into skills: a monster skill keeps its range as its own and adds its attack to its damage bonus, so it hits as hard as before; loot rows for either type now drop skills

- **2026-10-22 · Mechanics 5.8 · Changed** · #58
  - Changes: the creator suggests a skill's rarity from its power in a fight; the master can take it or not
  - Reason: Marc: the more powerful a skill is in a fight, the rarer it must be; answer 77 B

- **2026-10-22 · Mechanics 5.13 · Changed** · #57
  - Changes: the bot heals hurt allies and brings fallen ones back when that is worth more than its attack, keeps heals for when someone needs them, and dashes, jumps or teleports to close in when nothing is in reach; the difficulty estimate plays the same way
  - Observations: 200 fights of the sample party take 0.25 s against 2 wolves and 0.75 s against 6; ratings for the sample, which has no heals, stay as they were

- **2026-10-22 · Mechanics 5.8, 5.10, 5.13 · Completed** · #56
  - Changes: every skill effect works in a fight: damage in areas of any size, heal and revive without a roll, dash, jump and teleport, push and pull after a hit; skills reach foes, allies or everyone, never hurt the user, and wait their cooldown; monsters fight with their skills and attack bare-handed only without a basic one; the bot keeps to damage skills that are ready and avoids hurting its own side
  - Observations: a fight saved before cooldowns opens with every skill ready; the bot using heals and moves comes next

- **2026-10-22 · Mechanics 1.4, 4.2, 5.8 · Started** · #55
  - Changes: skills have an effect (damage, heal, revive, dash, jump, teleport, push, pull), an area with a size, whom they affect and a cooldown; a new gem type, monster skill, carries its own attack and range; the creator and the sheets show all of it. Using the effects in a fight comes next
  - Reason: Marc: weapon gems are the skills, from damage in an area or extra against armour to heals and movement, rarer the stronger they are; monsters carry no weapons but skills of their own. Answers 68 B, 69 B, 70 A, 71 B, 72 A, 73 (weapon attack plus the skill), 74 B, 75 C, 76 C, 77 B, 78–81
  - Observations: old saves keep each skill as a damage skill with its area, lines of 3 tiles; monsters lose their weapon slots

- **2026-10-22 · Mechanics 5.14 · Changed** · #51
  - Changes: the rating weighs the chance that at least one ally falls again: easy needs it under 10%, normal under half; the panel shows it next to how many fall on average
  - Reason: Marc: knowing the chance that a single ally falls is important, it is what makes a fight tense

- **2026-10-22 · Mechanics 5.12–5.14 · Changed** · #50
  - Changes: the difficulty is rated by the share of the party that falls instead of whether anyone falls, since with 3 or 4 players someone often falls even in easy fights; the master can let the bot play a missing player's character; a fight with a whole side down says victory or defeat and stops asking for turns; the bot skips tiles too far to attack from and character stats are kept between calls, about three times faster
  - Reason: Marc: there will usually be 3 or 4 players
  - Observations: with the sample party of four, 2 wolves win 100%, 4 wolves are normal (95%, 1.4 of 4 fall), 6 hard and 9 deadly; 200 fights take 0.15 to 0.5 s, now worked out in steps so the screen never freezes

- **2026-10-22 · Mechanics 5.12–5.14 · Completed** · #49
  - Changes: player turns, the monster bot and the difficulty rating are on screen

- **2026-10-22 · Mechanics 5.12–5.14 · Started** · #48
  - Changes: players may move, attack and end the turn of their own character; `planTurn` picks the tile and attack with the most expected damage (hit chance with the hidden ±3, every target of an area) or walks towards the nearest foe; `estimateDifficulty` plays the fight with the bot for both sides on a copy of the campaign and rates it
  - Observations: in the tests one wolf is easy and four fierce wolves are deadly, with the same result for the same seed; the screens come in the next PR

- **2026-10-22 · Mechanics 5.12–5.14 · Decided** · #47
  - Decision: players play their own character's turn; a bot plays monster turns by expected damage, by hand or on its own; before a fight the bot plays it about 200 times for both sides and rates it easy, normal, hard or deadly by how often the party wins and how often someone falls
  - Reason: asked by Marc: player and enemy turns, and a bot that understands how hard a fight is

- **2026-10-22 · Mechanics 5.11 · Changed** · #46
  - Changes: the loot of a fight becomes the party's spoils, which players take into their own banks from the victory screen; the master can close them
  - Reason: asked by Marc: the loot stays on the players' victory screen for them to take

- **2026-10-22 · Mechanics 5 · Completed** · #45
  - Changes: fights can be played from start to loot on the map screen

- **2026-10-22 · Mechanics 5 · Started** · #44
  - Changes: fights in `core`: starting on a map with the party left and numbered monsters right, initiative rolls written to the log, moving with the movement left, attacking with a weapon, a skill or bare hands within reach and sight, hits and damage with the hidden ±3 of natural 20 and 1, area skills on every foe in the area, real wounds on characters, defeated monsters kept for the loot, turns and rounds that skip the fallen, and ending the fight
  - Observations: only the master drives a fight for now; the screens come in the next PR

- **2026-10-22 · Mechanics 3.3, 5.7, 5.8 · Started** · #43
  - Changes: weapons have a range and weapon skills an area, both set in the creator; weapon skills no longer add to the character's stats
  - Observations: in the sample the long bow reaches 6 tiles and *Tall giratori* hits around; Aina's damage drops to 1 until the skill is used

- **2026-10-22 · Mechanics 3.3, 5.8–5.11 · Decided** · #42
  - Decision: weapon skill bonuses only count when the skill is used; skills affect a single target, the tiles around the attacker, a line or a blast, with one d20 against every armour class in it; weapons get a range; fights start from a map with the chosen party and monsters placed left and right, each turn is a move and one action, and the loot of defeated monsters is rolled together at the end
  - Reason: answer 67 A; the rest was chosen to start the fights and can change

- **2026-10-22 · Mechanics 6.2, 6.3 · Completed** · #41
  - Changes: maps are made, painted and pasted from the game, and movement can be measured on them

- **2026-10-22 · Mechanics 6.1–6.4, 5.7 · Started** · #40
  - Changes: battle maps live in the campaign; the JSON rows format is read and written, tiles are painted one by one, movement is searched with √2 diagonals, double cost on difficult ground and no cut corners, distance uses the same rule, and sight is blocked by walls only; the sample campaign has a forest clearing
  - Observations: the map screen comes in the next PR

- **2026-10-22 · Mechanics 3.3, 5.2 · Started** · #39
  - Changes: *Iniciativa* is a seventh stat that every gem can raise; the sample player core gives 3 and the beast core 2
  - Observations: older campaigns keep their cores without initiative until the master edits them

- **2026-10-22 · Mechanics 5.1, 5.2, 5.7, 5.8, 6 · Decided** · #38
  - Decision: square battle maps up to 40×40 with floor, wall, water, difficult ground and door; diagonal steps and distances count √2; walls block movement and sight; maps painted in the game or pasted as JSON rows, mostly written by an AI; initiative is a new stat with a base of 3 on the players' cores; weapon skills say which tiles they affect
  - Reason: answers 60 A, 61 B, 62 A, 63 A, 64 A, 65 A and 66

- **2026-10-22 · Mechanics 5.5 · Started** · #37
  - Changes: characters keep their wounds, so current health is the maximum minus them; the master changes it from the sheet
  - Observations: checked with Playwright: 8/8 goes to 5/8 and then 0/8 with *Fora de combat*; players see it but cannot change it

- **2026-10-22 · Mechanics 5 · Decided** · #36
  - Decision: fights on a tile map tied to the game map; initiative plus a d20 every round; d20 against armour class minus armour class reduction to hit; base attack plus damage minus damage reduction, at least 1, unless a weapon skill says otherwise; current and maximum health kept after the fight; several copies of a template per fight, with the loot rolled together at the end
  - Reason: answers 54 B and 55 to 59

- **2026-10-22 · Mechanics 2.3, 2.4 · Completed** · #35
  - Changes: rolling dice and reading the roll log from the dice panel

- **2026-10-22 · Mechanics 2.3, 2.4 · Started** · #34
  - Changes: any dice with count, sides and modifier and the usual `2d6+1` notation; a natural 20 or 1 on each d20 adds a hidden +3 or −3; the roll log keeps the last 1,000 rolls in the campaign and gives players the last 10
  - Observations: the dice panel comes in the next PR

- **2026-10-22 · Mechanics 2.1, 2.3, 2.4 · Decided** · #33
  - Decision: any dice with count, sides and modifier; no character modifiers or difficulty tests yet; a natural 20 or 1 on a d20 is highlighted and adds a hidden +3 or −3; a light roll log, all of it for the master and the last 10 for players, up to 1,000 kept
  - Reason: answers 48 to 53

- **2026-10-22 · Mechanics 4.3 · Completed** · #25
  - Changes: merging picks identical gems from the character's bank and turns them into their evolution in the first of their slots, with a device of the same number in that bank
  - Observations: checked with Playwright: two *Peus lleugers* become *Peus de vent* and the device stays

- **2026-10-22 · Mechanics 4.3 · Started** · #24
  - Changes: merging devices of 2, 3 and 4 are pieces the master gives from the catalogue, and they only fit in the bank
  - Observations: Aina starts with a device of 2 in the sample campaign; merging itself comes in the next PR

- **2026-10-22 · Mechanics 4.3 · Started** · #23
  - Changes: every gem has an evolution (a gem of the same type, or none) and a merge cost of 2, 3 or 4, chosen in the creator; deleting a gem clears it as the evolution of others
  - Observations: the sample campaign gets three evolutions and a second *Peus lleugers* to try merging next

- **2026-10-22 · Mechanics 1.4, 4.3 · Decided** · #22
  - Decision: each gem has an evolution and a merge cost of 2, 3 or 4 set by the master; merging needs a lasting device of the same number, of which there are three, and only uses the character's bank
  - Reason: answers 45, 46 A and 47 A; the device of 4 follows from allowing a cost of 4

- **2026-10-22 · Mechanics 1.4 · Changed** · #21
  - Changes: the master deletes gems and weapons that have no copy in any slot, weapon, bank or hand
  - Observations: answer 43 A; checked with Playwright: a used gem cannot be deleted and says how many copies are in play, an unused one disappears from the catalogue

- **2026-10-22 · Mechanics 3.5 · Completed** · #20
  - Changes: the master creates characters from the party list

- **2026-10-22 · Mechanics 3.5 · Started** · #19
  - Changes: creating a character and choosing which one is shown exist in `core`; the basic core is the commonest core gem, and a character gets up to 12 slots of each kind at the start
  - Observations: the party list and the form come in the next PR

- **2026-10-22 · Mechanics 1.3, 1.4, 3.5, 4.3 · Decided** · #18
  - Decision: players have no catalogue and only see what they carry, with a *visible to players* switch for later; content is deleted only when unused; new characters start with the basic core and 4 passive, 2 weapon and 4 bank slots; merging devices sit in the bank and merge copies from that bank only
  - Reason: answers 38, 40, 41, 43 and 44

- **2026-10-22 · Mechanics 1.4 · Completed** · #17
  - Changes: the master creates and edits gems and weapons from the game ([Screens 2.4](../../GDD/GDD_Screens_Sheet.md#24-creator))
  - Observations: creating characters and monsters comes later

- **2026-10-22 · Mechanics 1.4 · Started** · #16
  - Changes: the master can create and edit gems and weapons in `core`, with limits on every field; a gem cannot change type, and a weapon only loses empty gem slots, so nothing set in a slot is ever lost or left where it no longer fits
  - Observations: the form to do it comes in the next PR

- **2026-10-22 · Mechanics 1.4, 4.3 · Decided** · #15
  - Decision: editing a gem or weapon changes every copy; merging needs a merging device the party finds or unlocks, one for 2 copies and a rarer one for 3
  - Reason: answers 33 A and 34

- **2026-10-22 · Mechanics 1.1, 3.2–3.4, 4.2, 4.4 · Started** · #11
  - Changes: gems, weapons, characters, slots, stats, the hand and the first master tools exist as pure code in `core`, with a sample campaign to try them; putting a piece in a full slot swaps the two
  - Observations: merging, revealing and creating content are not built yet

- **2026-10-22 · Mechanics 1.4 · Decided** · #10
  - Decision: the master creates and edits gems, weapons, monsters and characters inside the game
  - Reason: answer 23 A

- **2026-10-22 · Mechanics 3.2, 4.2–4.4 · Decided** · #7
  - Decision: gem types are core, player passive, weapon passive, weapon skill and money; the core gem is the soul of a being and carries its base stats; weapon slots take weapon gems; merging gives the same gem one rarity higher; money gems double in value per rarity
  - Reason: answers 19, 20, 21 A and 22 A
  - Observations: rarity moved from 4.2 to 4.6, before any Progress entry referenced it

- **2026-10-22 · Mechanics 1.3, 3, 4 · Decided** · #6
  - Decision: characters are built from gems set in slots, as in the 2022 *Fantasy Journal* prototype; gems are also the money; 7 rarities; copies merge; the master unlocks what players see; bank-to-bank trading comes later
  - Reason: answers 13 A, 14 A, 15 A, 16 A, 17 A and 18 B
  - Observations: gem types, the slots each takes, merge results and gem values are still to design

- **2026-10-22 · Mechanics 1, 2 · Decided** · #5
  - Decision: one player is the game master with tools from the game; actions are a d20 plus a modifier against a difficulty, always at the master's discretion
  - Reason: answers 7 A and 8 A
  - Observations: the character system (Mechanics 3.1) waits for Marc's explanation (answer 9)

## Content

- **2026-10-25 · Content 3.2 · Changed** · #252
  - Changes: the Font Negra is now one 45×25 cave map too, with the mouth, the hall and the well joined by passages. The secret door to the Vena Blava stays in the well's corner, and the Vena Blava's way back leads into it
  - Reason: Marc: dungeons should be one map to move around in; the Font Negra was the last one in pieces

- **2026-10-25 · Content 3.2 · Added** · #249
  - Changes: the hidden dungeon **La Vena Blava**, far harder than the rest of the valley.
    - It is a place not discovered at the start, entered through a secret door in the Font Negra well. Reaching a map through an exit now discovers its place and path.
    - A new monster family, the Guardians de la vena: crystal beetles, quartz guardians, blue wisps that mend the others, and the Cor de la Vena. They come with six new gems.
    - Its chest holds three blues
  - Reason: Marc: a secret dungeon in the first zone, much harder, needing coordinated characters with good gems (green and some blue)

- **2026-10-25 · Content 3.2, Mechanics 6.1 · Changed** · #247
  - Changes:
    - The Cova dels Ratpenats is one 36×25 cave map, and the Mina Vella one 39×41 map. Their old rooms are joined by passages, with the same foes, people, chests and secrets, so the party walks from room to room and each fight is an encounter with the foes nearby.
    - The rooms stay in the content only to measure their difficulty.
    - Battle maps can now be up to 48×48
  - Reason: Marc: dungeons should be one map to move around in

- **2026-10-25 · Content 4 · Fixed** · #211
  - Changes: a look that is a reward can never be bought, even if a vendor still had it in stock from before it became one; the vendor editor and map files refuse it too
  - Reason: found in the code review; the GDD says reward looks are never sold

- **2026-10-25 · Content 4 · Fixed** · #210
  - Changes: a boss's look is only earned when its fight is ended as won, so starting a new game right after a win no longer hands the looks to the new party. The notice only names looks someone in the party really earned, and a look the master gives is not announced as earned
  - Reason: found in the code review

- **2026-10-25 · Content 4, Screens 2.6 · Added** · #206
  - Changes: a fourth kind of look, **effects**: small animations around a token (*Resplendor*, *Espurnes*, *Neu*, sold at the hermitage, the market and the hunter, and *Brases del prat*, earned by completing Riudarenes). *Aparença* gets an effect row once the character owns one
  - Reason: Marc: add looks and effects
  - Observations: each token with an effect redraws one small layer per frame; tokens without one cost nothing

- **2026-10-25 · Content 4 · Added** · #203
  - Changes: looks earned as rewards. Beating the old male, the mother spider, the foreman or the Engolidor, or completing the Cova dels Ratpenats, the Mina Vella or the Font Negra, gives its look to every character in the party, with a notice
  - Reason: answer 238 A: milestones give unique looks that cannot be bought

- **2026-10-25 · Content 4 · Added** · #202
  - Changes: vendors sell looks. Buying one pays like any purchase, keeps the look for the buyer instead of putting it in the bank, and cannot be repeated. The Riudarenes merchant and the hunter sell some, and a new candle-maker at the hermitage sells holy ones; the vendor editor offers every look that is not a reward
  - Reason: answer 237 A: each market sells what suits it, not everything

- **2026-10-25 · Content 4, Screens 2.6, Art 1.5 · Added** · #201
  - Changes: special looks as campaign content. There are eight icons (crown, tower, sun, hourglass, horns, web, skull, eye), six shining colours that pulse to a lighter tone, and four frames drawn around the token (gold, ivy, flames, frost). Each character keeps the looks it owns, and *Aparença* offers them beside the free ones. Save version 51 adds the campaign's looks
  - Reason: answers 236 A and 239 A (only what you own shows); buying and earning them come next
  - Observations: frames were sparse on icons with few corners, so their marks are spread evenly along the outline

- **2026-10-25 · Content 2.1, Screens 2.4 · Added** · #190
  - Changes: weapons have their own icon, one of eleven silhouettes (sword, dagger, bow, crossbow, spear, mace and shield, hammer, axe, staff, whip, sling), picked in the weapon creator; every sample weapon has its own, and older saves get one guessed from the weapon's name
  - Reason: answer 228 A: every weapon looked like a sword

- **2026-10-25 · Content 1.2, 3.2 · Changed** · #188
  - Changes: the valley's monsters are recalibrated for a party built from six white gems and a white weapon. Every monster core except the goats' has about 1.75 times its health: wolf cub 7, alpha 24, bandit 12, chief 26, bat 5, stone spider 16, dead miner 14, foreman 35, frog 8, reed snake 16, Engolidor 42, grey wolf 14. The frog core also gets +1 damage, the screeching bat +6 health and the big toad +8
  - Reason: answer 226 A: the difficulty estimate with the new reference party gives every map the rating it had with the old one
  - Observations: easy are the meadow and the bat cave mouth; normal the cave's galleries, the mine entrance and shaft, the Pont Vell and the Canyar; hard the nest, the galleries and the Font Negra; deadly the foreman and the lake. The Boca de la Font Negra (hard, was normal) and the Pou (normal, was easy) stay a notch harder because of the goats' new charges (224 A). Measured with 60 fights per map, seed 7

- **2026-10-25 · Content 2.1, 3.2 · Added** · #186
  - Changes: white starting content: *Pols ferm* (+1 precision, new family *Punteria*) and *Braç fort* (+1 damage, new family *Força*), and five white weapons with one slot each, *Espasa vella*, *Arc de caça*, *Llança de pastor*, *Maça i escut* and *Bastó de pelegrí*
  - Reason: answers 222 C and 223: the characters are built from white health, movement, armour, precision and damage gems and a basic white weapon with a fitting white skill

- **2026-10-25 · Content 2.0, 3.2 · Changed** · #184
  - Changes: the goats' charges hit much harder and almost never miss: *Banyada* +6 damage, *Banyada forta* +10 and *Envestida del mascle* +12, each with precision 10 (6, 11 and 14 with their cores). The bump stays weak. The power model counts a charge at 0.35 and ignores its precision, so the three keep rarities 0, 1 and 1, and *Embestida de llop* drops to white
  - Reason: answer 224 A: a charge can kill a character with little health and a male almost surely will; the players must learn to dodge, not to trust their armour

- **2026-10-25 · Content 3.2 · Changed** · #181
  - Changes: *Cor valent* (+3 health) is white, and the new green *Cor ferm* (+4 health) sits between it and *Cor de roure*; two *Cor valent* merge into a *Cor ferm*
  - Reason: Marc: +3 health is white and green is +4

- **2026-10-24 · Content 3.2 · Added** · #159
  - Changes: three new maps with their places' notes:
    - the Pont Vell: two wolf cubs and an alpha wolf past a one-tile bridge, and a hidden chest with *Ull de falcó*;
    - the Canyar de Ponent: two frogs and a big toad among reeds, the reed snake hidden, and a hidden chest with *Sisè sentit*;
    - the Ermita de Santa Bruma: Fra Simó, who heals for 2 coins.
  - Reason: answers 189 A, 190 A, 191 A, 192 A and 193 A
  - Observations: with the starting party the difficulty estimate rates both fights normal

- **2026-10-24 · Content 3.2 · Added** · #157
  - Changes: the Mina Vella as five maps joined by exits. They are the entrance (the deserters' watch and Ferran, their chief, with a note for a deal), the galleries (dead miners among carts), the shaft (a lamp bearer, a hidden chest with *Ull de mussol* and the miners' hut for the short rest), the foreman's chamber and the lake. The lake holds the **Engolidor**, a new family and monster: rarity 3, 2×2 and swimming, with *Engolida*, *Cop d'aigua* and *Pluja de roques*. Its chest holds the purple whip *Llengua de l'Engolidor* with *Engolida* set, the device of 3 and gold. The mine's note is rewritten.
  - Reason: answers 174 A, 176 A, 178 D, 179 A, 180 A, 186 A, 187 B and 188 A
  - Observations: the power model rates a pull low, so *Engolida* and *Cop d'aigua* are white gems; the whip itself is the purple. With the starting party, the difficulty estimate rates the entrance and the shaft normal, the galleries hard, and the foreman and the lake deadly (the lake is won 43% of the time). By then the party will have the Font Negra's and the cave's loot.

- **2026-10-24 · Content 3.2 · Added** · #153
  - Changes: the Cova dels Ratpenats as four cave maps joined by exits: the mouth (bats flying over a pool), the upper gallery (screeching bats, a hidden spider, a lever that opens a shortcut back to the mouth), the lower gallery (two hidden spiders, Jaume the trapped miner with a master's note, a hidden chest with the new green passive *Potes d'aranya* and a silver coin) and the nest (the mother spider, two spiders, one hidden, under a hanging rock); the place's note is rewritten for it
  - Reason: answers 177 A, 184 A (harder than the Font Negra: the players must keep watch) and 185 A
  - Observations: the difficulty estimate with the starting party rates the mouth easy, both galleries normal and the nest hard

- **2026-10-24 · Content 3.2 · Added** · #148
  - Changes: notes for the master on the twelve places of the Vall de Bruma: who lives there, the clues (the river running low, the dark spring and the miners' marks pointing to the mine, the screeches the hermit hears, the cold the hunter feels), the shops, the safe places for a long rest, the deserters at the pass, and what is still to build
  - Reason: answers 159, 160 and 161 A; a draft for Marc to correct

- **2026-10-24 · Content 3.2 · Changed** · #147
  - Changes: the Font Negra becomes three maps joined by exits: the *Boca* (two goats and a buck facing a ford), the cave with the bucks' corridor and the old male, now with a hidden chest (*Pell de pedra*, *Moneda d'argent*), and *El pou* (two goats under a hanging rock and a hidden chest with coins and *Reflexos*)
  - Reason: answers 170, 171 A and 172 A
  - Observations: checked with Playwright; the master's note with the story clue comes with the notes for every place

- **2026-10-24 · Content 2.0, 3.2 · Changed** · #143
  - Changes: the first skills with uses: *Alè de vida* 1 per long rest (now rarity 2), *Cura de camp* 2 and *Pas d'ombra* 1 per short rest, and the imp's *Bola de foc* and the foreman's *Ensulsiada* 2 each, which for a monster means twice a fight
  - Reason: Marc asked to finish what was pending after the rests; reviving is the strongest thing a party has, so it waits for a night's sleep

- **2026-10-24 · Content 3.2 · Added** · #138
  - Changes: Riudarenes gets the *Plaça del mercat* (castle style) with the *Ferrer* (device of 2 at 4, the four starting weapons at 4) and the *Marxant* (*Pell de cuir*, *Peus lleugers*, *Fil esmolat* at 2); the hunter's hut gets the *Clariana del caçador* (forest) with the hunter selling *Ull atent* and *Reflexos* at 2 and *Ull de falcó* and *Peus de vent* at 4; Aina no longer starts with the device of 2
  - Reason: answers 156 (the device of 2 is bought cheap at any market), 157 A and 164 A
  - Observations: checked with Playwright; the hermitage healing for coins is still to make

- **2026-10-24 · Content 1.3, 3.2 · Changed** · #128
  - Changes: monsters drop coins of their own rarity instead of any coin: a goat drops an *Esquerda* (1), the foreman a *Moneda d'or* (8)
  - Reason: with the seven-coin ladder, a coin of any rarity could give a goat's killer a *Tresor reial* worth 64

- **2026-10-24 · Content 3.2 · Changed** · #127
  - Changes: the coins are a ladder of seven, one per rarity, two of each merging into the next: *Esquerda de moneda* 0, *Moneda de coure* 1, *Moneda d'argent* 2, *Moneda d'or* 3, *Corona de moneda* 4, *Cofre de monedes* 5 and *Tresor reial* 6, worth 1 to 64
  - Reason: Marc: two whites make a green, two greens a blue, and so on, and no other coins

- **2026-10-24 · Content 2.0, 3.2 · Changed** · #125
  - Changes: the first valley starts white: basic passives and cores are rarity 0 and each merge climbs one (*Pell de cuir* 0 → *Pell de pedra* 1 → *Pell de granit* 2, *Fil esmolat* 0 → 1 → 2), *Cor valent* starts at 1 for being strong; every monster drops one rarity with its core (goat 0, buck 1, old male 2, foreman 3) and its loot with it; the long bow is 1 like the other starting weapons; money is untouched. The gems now count 34 white, 25 green, 10 blue and 3 higher, against 11, 24, 25 and 12 before
  - Reason: players start with rarity 1 at most and climb slowly, so early content needs more white than anything; answers 138, 140 and 141

- **2026-10-23 · Content 3.2 · Changed** · #106
  - Changes: eight new places in the Vall de Bruma with their paths: the Molí de l'Estany with the library, the Ermita de Santa Bruma, the Cova dels Ratpenats, the Cabana del Caçador, the Pont Vell, the Canyar de Ponent, the Torre de Guaita and the Amagatall dels Bandolers; only the mill starts discovered
  - Reason: Marc: a good number of places for the new catalogue; answers 127 A and 128 A
  - Observations: draft for Marc to correct; checked with Playwright, moving places whose labels overlapped; tests check that places keep apart, that path times fit the distance and that every place can be reached from Riudarenes

- **2026-10-23 · Content 3.2 · Changed** · #105
  - Changes: 15 new monsters in the bestiary: the wolf cub and the alpha wolf, and four new families: *Bandolers del pas*, *Bèsties de cova*, *Morts de la mina* and *Bèsties del canyar*, each with its trick in the family description and loot that ends in a fitting gem
  - Reason: Marc: a good number of bestiary entries; answer 127 A, nothing revealed to players (answer 128 A)
  - Observations: draft for Marc to correct; checked with Playwright; a test checks that every monster is built from existing gems with a valid loot table

- **2026-10-23 · Content 3.2 · Changed** · #104
  - Changes: 38 new gems for the valley: a core for each new creature, perception and initiative passives (*Ulls*, *Instint*), new merges for the skin, heart and edge families, weapon skills that use charges, pulls and jumps, and monster skills for venom, bats and spiders, the dead of the mine and the bandits; six new gem families
  - Reason: Marc: a good number of new catalogue entries; answer 127 A
  - Observations: draft for Marc to correct; every skill has the rarity its power suggests, and a test checks that every sample gem could be saved from the editor and that every family is used

- **2026-10-23 · Content 1.2 · Added** · #102
  - Changes: monsters have their own stat adjustments on top of their gems; the bestiary has an ✎ on each row that opens the monster's form, now with its final stats and − and +
  - Reason: Marc: from the bestiary the master must change monsters' names and stats; answer 125 A
  - Observations: checked with Playwright; a test checks that adjusting one monster leaves its copy and the shared gems as they were

- **2026-10-23 · Content 3.2 · Changed** · #101
  - Changes: the Font Negra hides a secret door at the foot of the shaft and a tunnel under the corridor to the hall behind the bucks
  - Reason: the solution to the bucks' puzzle; answer 124 A, the passage only
  - Observations: checked with Playwright; a test checks that the tunnel is wall to a player until their character finds the door

- **2026-10-23 · Content 2.0, 3.2 · Changed** · #95
  - Changes: the tutorial's first lesson: the *Cabres* family (wild goat, wild buck, old male) with charges and a weak bump, the *Banyes* gem family, the *Prat de les cabres* map for Riudarenes with three goats placed, the library of Riudarenes, and the *Font Negra* dungeon map with the two-tile corridor guarded by two bucks and the pillared hall of the old male; *Embestida* the dash is renamed *Arrencada*
  - Reason: Marc's example of dungeons as puzzles; answer 119 A
  - Observations: draft for Marc to correct; tests check that the meadow rates easy and that a buck charging down the empty corridor crashes into the far wall and is stunned

- **2026-10-23 · Content 3.2 · Changed** · #89
  - Changes: the riu Clar ends in a small lake by the Mina Vella de l'Engolidor instead of a sinkhole
  - Reason: Marc: the sinkhole looks strange; a small lake is enough
  - Observations: checked with Playwright

- **2026-10-23 · Content 3.2 · Changed** · #86
  - Changes: the Vall de Bruma keeps only the riu Clar, its spring to the sea and one torrent from the south-east slopes that joins downstream; the riu Clar now rises inside the mountains instead of at their outer edge; snow as ground is gone, since it showed as white holes, and the peaks keep their snow caps
  - Reason: Marc: too many rivers, and some clearly don't fit or stick out
  - Observations: checked with Playwright

- **2026-10-23 · Content 3.2 · Changed** · #84
  - Changes: the sample world is now the Vall de Bruma, the tutorial valley: a round valley six hours across closed by mountains, the riu Clar from the Font Negra through Riudarenes's lake to the sinkhole by the old mine and out to the sea, three torrents, sea to the north and west and fog to the east and south, and the Pas del Sud-est as the only way out; Aldària is gone
  - Reason: Marc's description of the starting valley; answers 103 A, 105 A, 106 A, 107 A, 108 B, 109 A and 110 A
  - Observations: checked with Playwright in Atles and Pergamí

- **2026-10-22 · Content 3.2 · Changed** · #71
  - Changes: Aldària gets three lakes and seven generated rivers

- **2026-10-22 · Content 3.2 · Changed** · #70
  - Changes: the Clariana del bosc place keeps the forest clearing battle map

- **2026-10-22 · Content 3.2 · Changed** · #69
  - Changes: the sample party starts in Vilaclara on day 1

- **2026-10-22 · Content 3.2 · Changed** · #68
  - Changes: Aldària gets nine places and nine paths, three places discovered at the start

- **2026-10-22 · Content 3.2 · Changed** · #66
  - Changes: the sample campaign has a world, Aldària, made once from seeded noise and written into the content

- **2026-10-22 · Content 3.1 · Completed** · #65
  - Changes: a family's pieces are shown as a tree by rarity and evolution

- **2026-10-22 · Content 3 · Completed** · #63
  - Changes: gem and monster families, each with a name, a colour and a description; every gem and monster belongs to one or none; the sample campaign is sorted into 13 gem families and 2 monster families
  - Reason: Marc: many gems are more or less the same with a different rarity and grow as a family; every gem and monster should say its family and the catalogue should be browsed by family. Answers 86 A (Claude picks the family of what it makes), 87 B, 89 A, 90 A
  - Observations: old saves start with no families

- **2026-10-22 · Content 2.0 · Changed** · #60
  - Changes: *Mossegada*, *Esgarrapada* and *Bola de foc* are ordinary skills, their attack moved to their damage bonus; the fireball has its own range of 5 and rarity 3

- **2026-10-22 · Content 2.0 · Changed** · #59
  - Changes: the sample campaign gets ten weapon skills and three monster skills as examples, a fire imp that throws fireballs, and gives the party a heal, a dash, an arrow rain and a quake; the grey wolf bites with its own skill and its core loses 1 damage to stay as strong
  - Observations: with the new skills the party of four beats 2 wolves with an ally falling 17% of the time instead of 52%, 4 wolves 49% instead of 83%; 3 wolves and a fire imp are normal (an ally falls 40%); a test keeps every sample skill at its suggested rarity. Checked with Playwright: the imp's fireball took in three of the party at once

- **2026-10-22 · Content 1.1, 1.2 · Changed** · #55
  - Changes: monsters have skill slots instead of weapon slots, one by default, which only take monster skills
  - Reason: answer 79 A: monsters carry no weapons, their skills are their own

- **2026-10-22 · Content 1.1, 2.1 · Decided** · #6
  - Decision: monsters and weapons as in the 2022 prototype, with gem slots
  - Reason: answer 13 A

- **2026-10-22 · Content 1.1, 2.1 · Changed** · #7
  - Changes: a monster's base stats come from its core gem; weapon slots take weapon gems
  - Reason: answers 19 and 20

- **2026-10-22 · Content 1.1 · Decided** · #18
  - Decision: monsters are made like characters without a bank, as templates for fights
  - Reason: answer 42 A

- **2026-10-22 · Content 1.2 · Decided** · #26
  - Decision: monster templates with a name, rarity and starting slots, filled on their own sheet, which can be renamed, duplicated and deleted; players never see them
  - Reason: Marc asked for the monster creator and templates; the details follow answer 42 A and the character creator

- **2026-10-22 · Content 1.2 · Started** · #27
  - Changes: monster templates exist in `core`: created with the basic core, filled like characters but never with a bank, renamed, duplicated and deleted by the master; the sample campaign has a grey wolf with a beast core
  - Observations: the bestiary screen comes in the next PR

- **2026-10-22 · Content 1.2 · Completed** · #28
  - Changes: the master creates, fills, renames, duplicates and deletes monster templates from the bestiary

- **2026-10-22 · Content 1.1–1.4 · Decided** · #29
  - Decision: monsters usually only carry their core gem, so new ones start with no passive or weapon slots; every monster has a d20 loot table of ranges with given or random gems and weapons, and the master rolls it and gives the drop to a character's bank
  - Reason: asked by Marc, who wants tables that can be extremely specific or extremely generic

- **2026-10-22 · Content 1.2–1.4 · Started** · #30
  - Changes: new monsters start with no passive or weapon slots; loot tables, drawing a roll and giving the drop to a bank exist in `core`; deleting a gem or weapon also removes it from every loot table; the grey wolf has the example table
  - Observations: the table editor and the roll come in the next PRs

- **2026-10-22 · Content 1.3 · Completed** · #31
  - Changes: the loot section on the monster sheet and its table editor
  - Observations: checked with Playwright: adding 2× *Cor valent* to 1–4 shows on the sheet after saving, and overlapping rows are refused

- **2026-10-22 · Content 1.4 · Completed** · #32
  - Changes: rolling a monster's loot and giving the drop to a character's bank
  - Observations: checked with Playwright: a 2 drops nothing, a 15 drops a passive and a money gem, *Give* waits for two free bank slots and then puts both there

- **2026-10-22 · Content 2.0 · Added** · #50
  - Changes: the sample campaign gets Pau, Laia and Biel next to Aina, and a war hammer and a spear

## Screens

- **2026-10-25 · Screens 7.2e, Mechanics 6.7 · Added** · #245
  - Changes: touching a fighter or a thing on the battle map that the touch can't act on opens a card about it.
    - Characters: look and health.
    - Foes: look, name, rarity, family, health and skills. *Per descobrir* until the party has beaten that kind or it is revealed.
    - Vendors, people, found secrets and exits: what they are and what to do.
    - The campaign now remembers which monsters were beaten (save version 52)
  - Reason: Marc: players can touch an enemy or an object to see information about it; an enemy not beaten and not discovered says *Per descobrir*

- **2026-10-25 · Screens 2.6 · Changed** · #244
  - Changes: in a character's *Aparença*, the master sees every look of the campaign in its row, the locked ones dimmed. Touching one unlocks it for the character and puts it on
  - Reason: Marc: as master he could not see the players' locked looks

- **2026-10-25 · Screens 2.6 · Changed** · #242
  - Changes: initials are empty by default, for characters and monsters alike, and empty means no letters on the token. Foe copies still show their number (*2*), or initials and number (*Ca2*) when the master gives them initials
  - Reason: Marc: players and enemies can have empty initials, and that is the default

- **2026-10-25 · Screens 2.3 · Removed** · #241
  - Changes: the hand bar no longer shows *Toca una gema o una arma per veure què fa* when the hand is empty; it simply isn't there
  - Reason: Marc: the message can go

- **2026-10-25 · Screens 6.2 · Changed** · #240
  - Changes: the master's battle map toolbar folds with ▴ down to *← Tornar*, the name, *Explorar* and *Començar combat*, so the map gets the screen; ▾ unfolds it
  - Reason: found while checking the monster looks; the full toolbar left the map tiny on a phone and even on a computer

- **2026-10-25 · Screens 2.6, Content, Art 1.5 · Added** · #239
  - Changes: monsters have looks like characters: icon, colour, initials, frame and effect. The master picks any style from the monster's sheet. A foe's facing wedge stays red, and each copy shows its number after the initials. Every monster of the valley gets its own look (wolves a moon, bandits a sword, spiders a web, the dead a skull, goats horns, the Engolidor a glowing eye…)
  - Reason: Marc: enemies should have the same customisation, with different icons and so on

- **2026-10-25 · Screens 1.2b · Changed** · #219
  - Changes: every panel over the screen behaves as a dialog. The focus moves into it, Escape closes it (an editor cancels), and the focus goes back to where it was. With the keyboard, the same panel can no longer be opened twice behind itself
  - Reason: found in the code review

- **2026-10-25 · Screens 2.6 · Fixed** · #216
  - Changes: *Aparença* follows the game while open. A look the master unlocks or takes back shows at once. A change after taking back a worn look is saved again, and the initials hint follows the name. The creation screen no longer leaves a stale panel when a character disappears
  - Reason: found in the code review

- **2026-10-25 · Screens 2.6 · Added** · #208
  - Changes: the master unlocks any look for any character, or takes it back. In *Aparença* there is a *Desbloquejar* grid of every special look, and on a look's page in the book there is a toggle per character
  - Reason: Marc: the master must be able to unlock whatever looks they want for any player

- **2026-10-25 · Screens 8.7 · Added** · #207
  - Changes: the master creates and edits looks from the book. The form has a name, a kind, a style picked from previews, and either sold or the reward of a monster or a place. Deleting a look takes it from owners and shops and resets whoever wears it
  - Reason: Marc: add looks and effects to the catalogue

- **2026-10-25 · Screens 6b.1f · Fixed** · #205
  - Changes: sideways on a phone, the master's battle map editor puts its panel in a right column that scrolls and the map fills the rest. Before, the panel covered the screen and the navigation hid *Explorar*
  - Reason: found while testing the surprise attack sideways

- **2026-10-25 · Screens 8.7 · Added** · #204
  - Changes: the book's new chapter *✨ Aparences* lists the special looks. The master sees all of them, with where each is sold or what earns it; players see those the party owns. Each look has a page saying who has it
  - Reason: Marc: add the looks to the catalogue

- **2026-10-25 · Screens 2.6 · Added** · #200
  - Changes: characters choose their look in *Aparença*, opened from their token on the sheet or the creation screen. The look is a name, up to two initials, one of twelve free icons and one of ten plain colours. On the battle map the token is that silhouette, outlined in the colour, with the initials
  - Reason: answers 234, 235 A and 239 A: players identify themselves and each other; paid and earned looks come next

- **2026-10-25 · Screens 6.1 · Fixed** · #197
  - Changes: a map's placed foes no longer stay drawn over the world after the master leaves the map
  - Reason: found while checking the party's walk; only the fight's tokens were cleared when no map was shown
  - Observations: checked with Playwright: open the *Prat de les cabres* from *Mapes*, then *Món*. It lives in the Phaser scene, so there is no unit test

- **2026-10-25 · Screens 6b.1 · Changed** · #193
  - Changes: the world map opens close in on the party (2.5 times the whole-world fit), so its place and the nearby ones fill the screen, and a ⌖ on the strip goes back to it
  - Reason: answer 231 A

- **2026-10-25 · Screens 6b.1f · Changed** · #192
  - Changes: the world screen works sideways on a phone. The navigation becomes the left icon bar, the strip a right column, and the map fills the rest. Before, the map did not show at all
  - Reason: answer 229 A
  - Observations: checked with Playwright at 844×390 and 400×820

- **2026-10-25 · Screens 6b.1 · Changed** · #191
  - Changes: the world screen's panel is a thin strip with ⚙, the day, the hour, the place and ⋯. The ⋯ holds the entries to the place's maps, the rests and the master's editing modes. *↩ Tornar a (map)* stays on the strip while an exploration or a fight is open. The master's editing modes still show their full panel
  - Reason: answer 230 A: the world map must have the screen

- **2026-10-25 · Screens 7.2 · Changed** · #180
  - Changes: lit tiles get a solid border in their colour over a dark halo, with a lighter fill, so they show on every ground. Vendors, people who serve, exits that lead somewhere and found levers and chests always carry a teal ring on one's turn, lit fully when within reach.
  - Reason: in the playtest the gold of the move tiles was hard to see on some grounds, and what could be used was not marked
  - Observations: checked with Playwright: Biel's reach shows clearly on the meadow's grass, and in the market both vendors and Joana carry their ring

- **2026-10-25 · Screens 7.2d · Changed** · #179
  - Changes: on a phone held sideways, the fight strip becomes a column on the right with the turn's buttons at its foot, instead of a bar across the top, and ⋯ offers *⛶ Pantalla completa*.
  - Reason: in the playtest the browser's bar pushed everything down and the strip covered the map
  - Observations: checked with Playwright at 780×340: the meadow takes the whole height between the navigation on the left and the column on the right

- **2026-10-25 · Screens 7.2d · Added** · #178
  - Changes: on phones, explorations and fights only play sideways: upright, a *Gira el mòbil* screen covers the map with *Posar en horitzontal* (full screen and orientation lock where supported) and *Anar a la fitxa*. Sideways, the navigation moves to a column of icons on the left and the map takes the height.
  - Reason: answer 220 C
  - Observations: checked with Playwright at 844×390 (the rail on the left, the strip and the bottom bar over the meadow) and the turn screen at 390×844; the gate itself only shows on touch phones, so it was opened by hand in the desktop browser

- **2026-10-25 · Screens 7.0, 7.2, 7.2b · Changed** · #177
  - Changes: the fight panel becomes a thin strip on top (round, small turn-order chips, one status line and ⋯) and a bottom bar only on a turn one plays (the weapon in hand and *Acabar torn*). ⋯ holds what is seldom needed: starting the combat, ending the exploration, *Monstres automàtics*, *Jugar torn*, the master's *Col·locar*, *Revelar* and *Acabar el combat*, and the dice. The zoom buttons stack on the right edge, and the panel no longer folds.
  - Reason: answers 216 A and 221 A, after the playtest found the exploration menu covering the map
  - Observations: checked with Playwright on a phone (390×844): the meadow takes almost the whole screen under a two-line strip, the weapon picker and ⋯ open as sheets from below

- **2026-10-25 · Screens 7.2c · Changed** · #176
  - Changes: what happens shows as notices over the map that fade after a few seconds (up to four), instead of the last three log lines and the last attack inside the fight and world panels. 📜 keeps the whole log.
  - Reason: answer 219 A

- **2026-10-25 · Screens 7.2 · Changed** · #175
  - Changes: the turn has no modes any more. The map lights where the fighter can go (gold), strike (red, green to help) and use something (teal), and touching the tile does it. The panel only chooses the weapon in hand, listing the weapons with the skills of their gems; by default the plain attack. The master keeps *Col·locar* and *Revelar*.
  - Reason: answer 217 A (without forgetting the skills of the weapons carried)
  - Observations: checked with Playwright: in the goat meadow Laia's panel offers *Espasa curta*, *Tall giratori* and *Arrencada*, and her reach is lit in gold

- **2026-10-25 · Screens 7.2b · Added** · #173
  - Changes: explorations and fights show the map close up (about seven tiles on its shorter side), following whoever's turn it is, with dragging, pinching, the wheel and *−* / *+* to move and zoom. The map now uses all the space under the panel, and ▴ folds the panel to the essentials.
  - Reason: answer 213 A, asking for much more room for the map
  - Observations: checked with Playwright on a phone: the market fills the screen close up, folding the panel gives about half the screen more, dragging pans, and touching a lit tile still moves Pau

- **2026-10-25 · Screens 6b.1e · Added** · #172
  - Changes: the world panel has *🧭 Entrar: (map)* for each battle map of the place where the party is, or *↩ Tornar a (map)* while an exploration or a fight is open, for the master and in *Videojoc*. The place's card shows the same buttons. Before, a player had to touch the place, and its maps vanished while an exploration was open.
  - Reason: answer 214 A, after a soft lock in the first solo playtest
  - Observations: checked with Playwright in *Videojoc*: with the meadow open, *Tornar* goes back to it; after ending it, *Entrar: Plaça del mercat* starts exploring the market

- **2026-10-25 · Screens 2.2 · Changed** · #170
  - Changes: touching a full slot no longer picks its piece up: it opens a card with what the piece does and *Agafar* (or *Canviar per…* with something in the hand), or why it cannot move. Empty slots still take the held piece at once.
  - Reason: answer 211 A

- **2026-10-25 · Screens 4.3 · Added** · #168
  - Changes:
    - A game log with the time of day for travels, rests, explorations, fights, initiatives, attacks with their d20, health lost or won, falls, foes revealed, secrets found, loot, spoils taken, purchases, sales, healings and gems taken out.
    - It is written from each action and the change it made, and keeps the latest 300 lines.
    - 📜 opens it next to the 🎲, and the last three lines show at the foot of the fight and world panels.
    - Old saves start with an empty log.
  - Reason: answers 209 A and 210 A

- **2026-10-25 · Screens 4.0 · Added** · #165
  - Changes:
    - There are three play modes: *Rol*, *Màster sol* and *Videojoc*.
    - A start menu, *Com voleu jugar?*, appears the first time and after *Començar partida nova*.
    - *Configuració* has *Mode de joc* to change the mode at any moment.
    - In *Màster sol*, the HUD reminds the master on enemy turns to play them or use *🤖 Jugar torn*.
    - Old saves are *Rol*.
    - What the machine does in *Videojoc* comes in the next changes.
  - Reason: answers 203 A (the mode can change at any moment if you are the master) and 206 A

- **2026-10-24 · Screens 4.1 · Added** · #164
  - Changes: *Començar partida nova* in *Configuració*, only for the master, after a second touch to confirm; it starts the valley again with all the current content
  - Reason: Marc wants to play a test game alone with the new content, and old saves do not get new maps or monsters

- **2026-10-24 · Screens 6b.4 · Added** · #140
  - Changes: a place's page in the book lists the vendors of its maps with what they sell, price and units left; the master edits any of them from there with *✎ Editar*, in the same editor as the map tool
  - Reason: Marc: always make it as easy as possible for the master, who should see the vendors and what they sell from the places catalogue and change, add or remove things
  - Observations: checked with Playwright: Riudarenes shows the *Ferrer* and the *Marxant*; raising the devices left from 3 to 4 in the panel shows at once on the page

- **2026-10-24 · Screens 7.0 · Added** · #137
  - Changes: touching a vendor while exploring, on the turn of a character beside it, opens its shop: coins carried, what it sells with price, units left and *Comprar*, and what it buys from the bank with its price and *Vendre*; disabled buttons say why; from afar the panel asks to come closer
  - Reason: answer 162 A
  - Observations: checked with Playwright: a vendor on the goat meadow, Laia moved beside it and opened the shop

- **2026-10-24 · Screens 6.2 · Added** · #136
  - Changes: a *Venedors* tool in the map editor: touch a free tile to place a vendor, drawn as a stall with a striped awning, or touch one to edit its name and stock (price and units left per piece, ✕ to remove, *+ Afegir* from every gem, weapon and device, *Treure el venedor*)
  - Reason: answer 162 A
  - Observations: checked with Playwright on the goat meadow, adding a device of 2 and a spear

- **2026-10-23 · Screens 6b.3 · Fixed** · #114
  - Changes: the world map keeps its painted ground while hidden and paints it in small pieces in spare time after the game starts, so opening it is immediate instead of about 0.7 s each time (several seconds on a phone); map labels are reused instead of rebuilt on every move; dragging only moves the camera; redraws are gathered into one per frame, also on battle maps
  - Reason: Marc: opening the map is very slow
  - Observations: measured with Playwright: opening the world went from 700 ms to under 60 ms, and every screen opens in under 100 ms with the CPU slowed four times

- **2026-10-23 · Screens 1.4 · Added** · #113
  - Changes: a ‹ at the left of the bottom bar goes back screen by screen (book pages, world, maps, monster sheets), up to 50; touching a tab or switching profile forgets them
  - Reason: Marc: a back button to the previous screen, remembering as many as needed, emptied when a bottom button is pressed
  - Observations: checked with Playwright on a phone; tests walk back through book pages, from a map to the world, and check that tabs and profile changes clear it

- **2026-10-23 · Screens 1.5 · Added** · #112
  - Changes: game words (effects, areas, targets, cooldown, stats, gem types, attack, range, rarity, merging, devices, fixed gems) are highlighted and open a card explaining them, in the hand bar, the sheet and the book
  - Reason: Marc: words like *Embestida 8* should be clickable and explain what they mean; many such explanations are needed
  - Observations: checked with Playwright on a phone; tests check that skill lines find their terms, the longest term wins and nothing matches inside a word

- **2026-10-23 · Screens 8.6 · Added** · #111
  - Changes: every gem, weapon, monster and place has its own page in the book, after its family; touching an entry opens it; monsters show their stats, skills explained and (to the master) loot; places their paths and maps; players get a «?» page for what they do not know yet; taking pieces moved to *Agafar a la mà* on their page
  - Reason: answer 131 A, the page can scroll
  - Observations: checked with Playwright on a phone, as master and player; tests check that every entry gets a page after its family and that players only get pages for what they know

- **2026-10-23 · Screens 1.4 · Added** · #110
  - Changes: a navigation bar at the bottom with Fitxa, Món, Llibre, Mapes (master) and Combat (while there is one); the map list is now the Mapes tab; the hand bar only shows on the sheet and in the book and the 🎲 only on battle maps and fights; the old buttons to go back and forth (*📖 Llibre*, *Mapes*, *🗺 Món*, *⚔ Combat*, *← Fitxes*, *📜 Fitxa*) are gone
  - Reason: Marc: a typical app navigation at the bottom; answers 129 A and 132 A, dice only on maps and fights
  - Observations: checked with Playwright on a phone, as master and player, on the sheet, the world, the book, a map and an exploration; tests check where every tab leads

- **2026-10-23 · Screens 8 · Added** · #109
  - Changes: the catalogues become a book: *📖 Llibre* with ribbons for Gemes, Armes, Bestiari and Llocs, an index page per chapter, a page per family with its tree, ‹ › and swiping to turn pages, two facing pages on wide screens; the master's catalogue, the bestiary, the players' catalogue and the places catalogue no longer open as panels
  - Reason: Marc: the catalogues should be their own tab, like a digital book; answers 130 A and 133 A
  - Observations: checked with Playwright on desktop and phone, as master and player; tests check the page order and that players only get pages for families they know. The bottom navigation and the entry pages come next

- **2026-10-23 · Screens 1.2 · Fixed** · #108
  - Changes: the buttons at the top of the sheet wrap onto more lines on a phone instead of running off the screen, and never break a label in two
  - Reason: on a phone the master's buttons ran past the edge, and *📍 Llocs* made it worse
  - Observations: checked with Playwright at 390 px and on desktop, as master and as player

- **2026-10-23 · Screens 2.4 · Fixed** · #107
  - Changes: in family trees the ✎ and 👁 of each piece are stacked small beside it, so names fit on one or two lines
  - Reason: with the ✎ on bestiary rows, names in the trees were squeezed to a word per line
  - Observations: checked with Playwright on desktop and phone width

- **2026-10-23 · Screens 6b.4 · Added** · #103
  - Changes: *📍 Llocs*, a catalogue of the world's places grouped by kind, everything for the master (✎ to edit, 📍 to see it on the map) and only the discovered places for the players
  - Reason: Marc: catalogues of places (villages, dungeons…); answer 126 A
  - Observations: checked with Playwright; a test checks that players only get the discovered places

- **2026-10-22 · Screens 4.2 · Completed** · #73
  - Changes: ⚙ *Configuració* on the sheet and on the world panel, with the world look; the choice is kept on the device

- **2026-10-22 · Screens 4.2 · Decided** · #72
  - Decision: each player chooses the world's look, Atles or Pergamí, on their own device
  - Reason: answer 99

- **2026-10-22 · Screens 6b · Changed** · #71
  - Changes: the *Rius* mode, with *Generar rius* and *Treure tots els rius*, and *Llac* in the terrain palette
  - Observations: checked with Playwright; the new drawing of the world comes in the next PR

- **2026-10-22 · Screens 6b · Changed** · #70
  - Changes: the place editor links battle maps and generates new ones; the master's card of a place opens its maps
  - Observations: checked with Playwright: a dungeon map generated for the dwarf mine opened ready for a fight

- **2026-10-22 · Screens 6b · Changed** · #69
  - Changes: *Viatjar* mode, the party's gold flag gliding along paths, and the day and place in the world panel
  - Observations: checked with Playwright: from Vilaclara on day 1 the party reached the dwarf mine on day 3 and the mine came out discovered

- **2026-10-22 · Screens 6b · Changed** · #68
  - Changes: the master's world has the modes *Terreny*, *Llocs*, *Camins* and *Revelar*; players see only discovered places and open their cards
  - Observations: checked with Playwright: revealing near the east coast found the Ruïnes de Verdor, and the player saw Vilaclara's card with its two known paths

- **2026-10-22 · Screens 6b.3 · Completed** · #67
  - Changes: the world zooms with a pinch or the mouse wheel and pans by dragging, kept within its edges, filling the space under the panel
  - Observations: checked with Playwright on a phone, zooming into the mountains and dragging across them

- **2026-10-22 · Screens 6b · Started** · #66
  - Changes: *🗺 Món* opens the world map for the master, with the terrain palette, brush size, copy and import, and for players, read only
  - Observations: checked with Playwright on a wide screen and a phone; on a phone the world is small, so zooming and panning will be needed

- **2026-10-22 · Screens 2.4, 3.2 · Completed** · #65
  - Changes: touching a family in the catalogue or the bestiary opens its tree: rows by rarity, arrows for evolutions (round the side when they skip a rarity, with the d20 range when the merge diverges), pieces taken into the hand from there, and *← Famílies* to go back
  - Reason: answer 89 A
  - Observations: checked with Playwright on a phone and a wide screen with *Peus* and *Ànimes*

- **2026-10-22 · Screens 2.4, 2.5 · Changed** · #64
  - Changes: the gem creator edits the evolution table row by row; the merge panel lists every possible result with its d20 range
  - Observations: checked with Playwright: Aina's two *Peus lleugers* merged into *Peus de vent*

- **2026-10-22 · Screens 2.4, 3.2 · Changed** · #63
  - Changes: the catalogue and the bestiary are grouped by family, each closed until touched; *+ New family* and ✎ open the family form; the gem and monster creators pick a family; a monster's sheet names its family
  - Observations: checked with Playwright on a phone-sized screen

- **2026-10-22 · Screens 3.2 · Fixed** · #62
  - Changes: a monster's skills on its sheet show their bonuses and what they do, no longer the reminder that a skill only counts when used

- **2026-10-22 · Screens 2.1, 2.4 · Changed** · #61
  - Changes: the creator asks whether a weapon gem can leave its weapon; a player's fixed weapon gems carry a small lock and touching them does nothing
  - Observations: checked with Playwright on a phone-sized screen with Aina's sword

- **2026-10-22 · Screens 2.4 · Changed** · #60
  - Changes: the gem creator has one skill type; it picks the weapon's range or an own one instead of a monster skill's attack and range
  - Observations: checked with Playwright on the fire imp and its fireball

- **2026-10-22 · Screens 2.4 · Changed** · #58
  - Changes: the gem creator shows the suggested rarity of a skill, with *Posar-la* to take it
  - Observations: checked with Playwright: a blast with +2 damage suggests rarity 3

- **2026-10-22 · Screens 7.2 · Changed** · #56
  - Changes: *Attack* only offers skills that are ready and names those waiting with the rounds left; the map marks in green where heals and moves can go, and shades the area of skills around the user
  - Observations: checked with Playwright: a heal took Aina from 4 to 8 with a green +4, a jump of 3 landed on a marked tile and then waited a round

- **2026-10-22 · Screens 2.4, 3.2 · Changed** · #55
  - Changes: the gem creator edits a skill's effect, area, size, distance, targets, cooldown and, for monster skills, attack and range; a monster's sheet shows its skills instead of weapons
  - Observations: checked with Playwright, making *Urpada* and setting it on the sample wolf

- **2026-10-22 · Screens 7.6–7.8 · Completed** · #49
  - Changes: the player sees the fight and plays their own turn, with *📜 Fitxa* / *⚔ Combat* to switch; the master plays monster turns with *🤖 Jugar torn* or lets them play on their own, and can leave the fight to the sheets and come back; the start panel rates the fight as fighters are chosen
  - Observations: checked with Playwright: one sample wolf is *Normal* (92% wins) and four are *Mortal*, about 0.2 s for 200 fights; the wolves walked towards Aina on their own; the player moved Aina and waited on the wolf's turn. Monster turns only play by themselves while the master profile is on

- **2026-10-22 · Screens 7.4, 7.5 · Changed** · #46
  - Changes: ending a fight shows the loot rolls and leaves the drop as spoils; the character sheet shows *Victòria!* with them, and touching a piece puts it in that character's bank; the master can close them
  - Observations: checked with Playwright: a defeated wolf dropped *Peus lleugers*, the player took it into Aina's bank and the spoils disappeared

- **2026-10-22 · Screens 7 · Completed** · #45
  - Changes: starting a fight from a map, the fight panel with initiative, turn order, moving, attacking and placing, the tokens on the map and the joint loot at the end
  - Observations: checked with Playwright: Aina against two wolves, initiative ordered by roll plus stat, a hit for 4 with the short sword, a wolf down after two hits, and its loot rolled at the end; monsters are played by the master

- **2026-10-22 · Screens 6.1, 6.2 · Completed** · #41
  - Changes: the master's map list, map creator and JSON paste, and the map screen drawn by Phaser with the terrain brush and the movement measure
  - Observations: checked with Playwright: measuring from a tile lights an octagon cut by difficult ground and walls, dragging paints a row of walls that is saved, a broken JSON says why and a good one opens as a new map

- **2026-10-22 · Screens 5.1 · Completed** · #35
  - Changes: the 🎲 button next to the hand bar and the dice panel with shortcuts for the usual dice, count, sides, modifier, reason and the log
  - Observations: checked with Playwright: a natural 20 shows 20 to the player and 23 with *+3 amagat* to the master, and 2d6+1 rolls as expected

- **2026-10-22 · Screens 5.1 · Decided** · #33
  - Decision: a 🎲 button at the bottom of every screen opens the dice panel with the log
  - Reason: answer 53 A

- **2026-10-22 · Screens 3.2 · Changed** · #31
  - Changes: the monster sheet shows its loot table, with an editor for rows and rewards

- **2026-10-22 · Screens 3.2 · Completed** · #28
  - Changes: *Bestiari* in the master's tools, the monster list and form, and the monster sheet without a bank
  - Observations: checked with Playwright: the grey wolf shows its beast core stats, duplicating and creating open the new template, and the player profile goes back to Aina with no master tools

- **2026-10-22 · Screens 3.2 · Decided** · #26
  - Decision: a master-only bestiary list and a monster sheet like a character's without the bank
  - Reason: Marc asked for the monster creator

- **2026-10-22 · Screens 2.5 · Completed** · #25
  - Changes: *Fusionar* on the bank opens a panel with that bank only, saying what is missing or what will come out

- **2026-10-22 · Screens 2.4 · Changed** · #21
  - Changes: *Esborrar* in the creator, off while copies are in play

- **2026-10-22 · Screens 3.1 · Completed** · #20
  - Changes: the name at the top opens the party list (*Grup* as master, *Qui sóc?* as player), and the master creates characters from it
  - Observations: checked with Playwright: a new character starts with the basic core and 4, 2 and 4 slots, and the player list has no create button

- **2026-10-22 · Screens 3.1 · Decided** · #18
  - Decision: the master's party list also creates characters; the player profile picks who they are from it until the server brings accounts
  - Reason: answers 37 A and 39 A

- **2026-10-22 · Screens 2.4 · Completed** · #17
  - Changes: the creator for gems and weapons, opened from the master's catalogue
  - Observations: answer 32 A; checked with Playwright: a new gem appears in the catalogue, the sword grows to 3 gem slots on the sheet, and an empty name or removing a used slot turns *Save* off with the reason

- **2026-10-22 · Screens 3.1, 4.1 · Decided** · #15
  - Decision: a party list for the master, players only see their own character; restarting the campaign from a master-only settings menu, with a confirmation
  - Reason: answers 35 A and 36 A

- **2026-10-22 · Screens 1.2, 1.3, 2 · Completed** · #14
  - Changes: the character sheet with soul, attributes, weapons and bank, the hand bar, the profile switch and the master's catalogue of pieces; slots that take the held piece glow
  - Observations: answers 24 A, 25 A, 26 A, 27 A and 29 A; checked with Playwright on a phone and a wide screen, moving gems updates the stats and the autosave keeps everything after a reload

- **2026-10-22 · Screens 1.1 · Decided** · #3
  - Decision: the game is in Catalan only for now; the design documents stay in English
  - Reason: answer 3

## ArtAndAudio

- **2026-10-25 · Audio 2.1, Screens 4.2 · Added** · #198
  - Changes: music and sounds, made with Web Audio and no files. A soft ambience of wind, chords and bells follows the moment (day, night with crickets, exploration, fight). Travelling plays footsteps, a hit a thump and a miss a whoosh. *Configuració* has *So*: *Apagat*, *Suau* or *Fort*
  - Reason: answer 232 D
  - Observations: a first try made the sound before any touch, which browsers refuse; it now waits for the first one. It is quiet while the game is in the background

- **2026-10-25 · Art 1.4g, Screens 6b.1c · Added** · #196
  - Changes: the world takes the colour of the hour: dawn, day, dusk and night, blending and easing when the clock jumps. At night the settlements light up. The party's flag walks along the path, bobbing and leaving fading footprints, for longer on longer journeys
  - Reason: answer 232 C
  - Observations: checked with Playwright at 22:00 and walking from Riudarenes to the mill. Found on the way: placed foes of a map stayed drawn over the world after leaving an exploration; fixed separately

- **2026-10-25 · Art 1.4f · Added** · #195
  - Changes: life on the world map. Cloud shadows drift across it, lakes glint, smoke rises from villages, cities, castles and camps, and birds cross the valley
  - Reason: answer 232 B, kept light for phones
  - Observations: only drawn while the world is on screen, with one texture and three redrawn layers. *Reduce motion* freezes it. The first smoke was too pale to see on the grass

- **2026-10-25 · Art 1.4e · Added** · #194
  - Changes: the world map's square edge is gone. The land fades into the night over its outer nine cells along a wobbly line, and a soft vignette darkens the corners of the world screen
  - Reason: answer 232 A, the first step to a world that feels finished and immersive
  - Observations: the fade is one texture painted once per world size, so it costs nothing on phones. A first version with a white mist band looked like a frame, so the fade goes straight into the dark

- **2026-10-24 · ArtAndAudio 1.4 · Added** · #133
  - Changes: small details on about one floor tile in six, chosen by style (flowers, mushrooms, leaves, pebbles, bones, cracks, cactus, glowing fungi), and torches on about one wall face in five in mines, dungeons and castles; none of them change play
  - Reason: answer 145 A
  - Observations: checked with Playwright on the meadow, the forest clearing and the Font Negra as cave, mine and plains

- **2026-10-24 · ArtAndAudio 1.4 · Changed** · #132
  - Changes: water is a rounded pool set into the land with a muddy bank, a light rim and still reflections, instead of a square with foam lines; difficult ground follows the style: tall grass over the tile's edge, mud with reeds, loose stones, snow drifts or rippled sand
  - Reason: Marc: the water and the grass are not pretty; answer 144 A, keeping it light for phones
  - Observations: checked with Playwright on the forest clearing as forest, swamp and snow, and the Font Negra as cave; still drawn once into a texture, only the ripples move

- **2026-10-24 · ArtAndAudio 1.4 · Changed** · #131
  - Changes: walls take a shape from the map's style: boulders on plains, rocks, desert and snow, trees on forest and swamp, rough rock in caves, rock with timber posts and beams in mines, bricks in dungeons and castles; grassy styles get tufts of grass on the floor
  - Reason: answer 143 A
  - Observations: checked with Playwright on the four sample maps (Font Negra as cave and as mine); all of it is drawn once into a texture (#130) so phones keep up

- **2026-10-24 · ArtAndAudio 1.4 · Changed** · #129
  - Changes: battle maps take the colours of their style: floor, walls, water and rough ground change together, from green plains to a dark brown cave
  - Reason: Marc: every dungeon map looks the same; answer 142 A
  - Observations: only colours for now; the drawings of each style come next (answer 143 A)

- **2026-10-23 · ArtAndAudio 1.4c · Changed** · #88
  - Changes: new drawings for every kind of place, built from outlined shapes with a pale rim instead of the grey shadow: a walled city, a village around a bell tower, a castle with banner, a dungeon gate in rock, a mine with a timber frame and a pick, ruins, a crenellated tower, a temple and a tent with a fire; the party's flag stands beside its place
  - Reason: Marc: we need better icons for villages, mines and the rest, and the shadows under the icons look bad
  - Observations: checked with Playwright with one place of every kind, in Atles and Pergamí

- **2026-10-23 · ArtAndAudio 1.4d · Changed** · #85
  - Changes: a river's width follows the river network instead of the hidden relief: it grows with its length and with every river joining it, and a lake passes on all it receives; streams meet the drawn course of the river they join a little downstream, in a Y, instead of stopping short or poking through it
  - Reason: Marc: some rivers clearly don't fit or stick out
  - Observations: checked with Playwright on the starting valley

- **2026-10-23 · ArtAndAudio 1.4d · Added** · #83
  - Changes: sinkholes drawn as a dark mouth in a ring of stone at the end of a river that sinks
  - Reason: the valley's stream sinks under the mountains by the old mine and reaches the sea; answer 106 A
  - Observations: checked with Playwright on the starting valley

- **2026-10-23 · ArtAndAudio 1.4b · Added** · #82
  - Changes: fog drawn as an opaque cloud bank with billows and a wide, wavy edge, with no decor beside it
  - Reason: answer 105 A
  - Observations: checked with Playwright on the sample world with its east half in fog

- **2026-10-23 · ArtAndAudio 1.4d · Changed** · #80
  - Changes: rivers painted into the terrain image in the colour of the water at the shore, never over water, opening the sand and the coast line at their mouths; in Pergamí, washed water between ink banks that meet the coast ink
  - Reason: Marc: rivers look very strange where they enter a lake or the sea because of the colour difference
  - Observations: checked with Playwright in Atles and Pergamí, also removing and generating the rivers

- **2026-10-23 · ArtAndAudio 1.4b · Changed** · #79
  - Changes: lakes drawn like small seas, with a sandy shore, shallow edges and deep middles, irregular lobed shapes that keep even narrow lakes visible, and rivers that visibly flow into and out of them
  - Reason: Marc: lakes still look horrible
  - Observations: checked with Playwright in Atles and Pergamí

- **2026-10-23 · ArtAndAudio 1.4d · Changed** · #78
  - Changes: rivers rise from a spring or a thaw with a visible width and a small round head, instead of a hair-thin thread
  - Reason: Marc: rivers often rise from a spring or a thaw, so they need not be thin at first
  - Observations: checked with Playwright

- **2026-10-23 · ArtAndAudio 1.4b · Changed** · #77
  - Changes: forests as merged masses: a shaded canopy under the wooded cells, irregular at the edges, with denser crowns on top
  - Reason: Marc: answer 101 C
  - Observations: checked with Playwright in Atles and Pergamí

- **2026-10-23 · ArtAndAudio 1.4b · Changed** · #76
  - Changes: mountains as ranges of overlapping peaks, larger in the heart of the range, with a lit and a shaded face and snow on the tallest
  - Reason: Marc: answer 101 B
  - Observations: checked with Playwright

- **2026-10-23 · ArtAndAudio 1.4b · Changed** · #75
  - Changes: organic coasts with bays and capes, irregular lakes, a rough grain on the shore and soft blending between terrains
  - Reason: Marc: answers 101 A and 102 A
  - Observations: checked with Playwright in Atles and Pergamí

- **2026-10-23 · ArtAndAudio 1.4d · Changed** · #74
  - Changes: rivers drawn as on an atlas, after Azgaar's map generator: thin single-colour ribbons, a thread at the source and wider with length and water, a course smoothed off the grid and bent into long meanders, no bank or outline; decor leaves the river cells free
  - Reason: Marc: rivers feel very fake and unnatural
  - Observations: checked with Playwright in Atles and Pergamí

- **2026-10-22 · ArtAndAudio 1.4b · Completed** · #73
  - Changes: the Pergamí look: aged paper, coast lines on the sea, an inked coast, inked trees, peaks and hills, blue-grey rivers, red dashed paths, italic names and a double frame
  - Observations: checked with Playwright on a wide screen

- **2026-10-22 · ArtAndAudio 1.4b, 1.4d · Changed** · #72
  - Changes: the world is drawn in the new Atles look: terrain from a soft field with curved coasts, terrain edges and lakes, a sea halo fading into the background, flat trees and peaks, white paths and dark names; rivers take the look's colours
  - Reason: Marc: the map was too square; vector but more stylised, with curved shores. Answer 99: Atles and Pergamí, each player picking theirs
  - Observations: checked with Playwright; the terrain image is redrawn at most every 140 ms while painting

- **2026-10-22 · ArtAndAudio 1.4d · Started** · #71
  - Changes: rivers meander, widen downstream and with every river that joins, with a bank, water and a deeper middle

- **2026-10-22 · ArtAndAudio 1.4c · Completed** · #68
  - Changes: drawings for the eight kinds of place, dashed paths with their days and names that keep their size

- **2026-10-22 · ArtAndAudio 1.4b · Completed** · #66
  - Changes: the world's look: soft tone drift, shallow water at the coast, rounded shores with sand, and small drawings for every terrain

- **2026-10-22 · ArtAndAudio 1.5 · Changed** · #56
  - Changes: healing rises in green over the fighter

- **2026-10-22 · ArtAndAudio 1.6 · Completed** · #54
  - Changes: pieces pop into slots, changed stats glow green or red, the hand floats, the core breathes and slots lift under the pointer, all off with reduced motion; health takes the first row of the attributes so the seven stats no longer leave one alone
  - Observations: made while Marc was flying; checked with Playwright on a phone-sized screen

- **2026-10-22 · ArtAndAudio 1.5 · Completed** · #53
  - Changes: new fight tokens with shadows, rings and coloured health bars, a pulsing ring on the current fighter, gliding moves, bolts and slashes for attacks, flashes and floating damage or misses, and greyed crossed-out fallen
  - Observations: made while Marc was flying; checked with Playwright on a wide screen during bot-played fights of four against three wolves

- **2026-10-22 · ArtAndAudio 1.4 · Completed** · #52
  - Changes: textured terrain for the battle maps: specked stone floor, dark walls with brick faces and shadows, animated water with foam, grassy difficult ground and wooden doors; the terrain is painted once per map change and only the water moves
  - Observations: made while Marc was flying; checked with Playwright on a wide screen

- **2026-10-22 · ArtAndAudio 1.2 · Changed** · #24
  - Changes: an anvil icon with its number for the merging devices

- **2026-10-22 · ArtAndAudio 1.3 · Completed** · #14
  - Changes: the title scene is replaced by a backdrop of slowly rising motes of light

- **2026-10-22 · ArtAndAudio 1.2 · Completed** · #13
  - Changes: one SVG shape per gem type and a blade for weapons, painted with the rarity colours of the 2022 prototype, slightly brightened to read on the dark background
  - Observations: answer 30 A, with the shape changing by type

- **2026-10-22 · ArtAndAudio 1.1 · Decided** · #3
  - Decision: the style is not chosen yet; until then, the simplest clean vector look drawn in code
  - Reason: answer 5, leaning to B

## Platforms

- **2026-10-25 · Platforms 4.1 · Fixed** · #243
  - Changes: a campaign saved before the looks existed gets them when it is loaded: the campaign's looks, the monsters' looks, and the looks for sale in the markets (with the hermitage's candle-maker). The master could see no looks at all in such a campaign, neither in *Aparença* nor in the book
  - Reason: Marc: as master he could not see the locked looks nor find them in the codex

- **2026-10-25 · Platforms 4.1 · Changed** · #228
  - Changes: the browser save is written at most every 1.5 seconds during continuous play, instead of every 0.4. Hiding or closing the page still saves at once
  - Reason: found in the code review; each save writes the whole campaign, which is slow on phones in long fights

- **2026-10-23 · Platforms 4.1 · Changed** · #115
  - Changes: the game is saved a moment after changes, once per burst, and at once when the page is hidden or closed, instead of serialising the whole campaign on every action
  - Reason: code review for Marc's slowness report: every drag step and tap wrote about 60 KB to the browser storage
  - Observations: tests check that a burst of changes is written once and that flushing writes at once; checked with Playwright that a change survives a reload

- **2026-10-22 · Platforms 4.1 · Changed** · #46
  - Changes: saves move to version 11 and keep the spoils

- **2026-10-22 · Platforms 4.1 · Changed** · #44
  - Changes: saves move to version 10 and keep a fight in progress

- **2026-10-22 · Platforms 4.1 · Changed** · #43
  - Changes: saves move to version 9; older weapons get a range of 1 and older gems a single-target area

- **2026-10-22 · Platforms 4.1 · Changed** · #40
  - Changes: saves move to version 8 with the battle maps; older ones open with none

- **2026-10-22 · Platforms 4.1 · Changed** · #37
  - Changes: saves move to version 7 with wounds; older characters and monsters open unhurt

- **2026-10-22 · Platforms 4.1 · Changed** · #34
  - Changes: saves move to version 6 with the roll log; older ones open with an empty log

- **2026-10-22 · Platforms 4.1 · Changed** · #30
  - Changes: saves move to version 5 with the loot tables; older monsters open with an empty table

- **2026-10-22 · Platforms 4.1 · Changed** · #27
  - Changes: saves move to version 4 with the monsters; older saves open with an empty bestiary

- **2026-10-22 · Platforms 4.1 · Changed** · #23
  - Changes: saves move to version 3 and older ones are upgraded step by step, so no save is lost

- **2026-10-22 · Platforms 4.1 · Changed** · #19
  - Changes: saves remember which character is shown; saves from before open on their first character instead of being lost

- **2026-10-22 · Platforms 4.1 · Completed** · #14
  - Changes: the game loads the browser save at start, or the sample campaign when there is none

- **2026-10-22 · Platforms 4.1 · Started** · #12
  - Changes: the whole state is saved in the browser after every change and checked when loaded
  - Observations: answer 28 A; the screen that uses it comes with the character sheet

- **2026-10-22 · Platforms 3.1 · Started** · #8
  - Changes: deploys to our own server behind a password (answers 11 A and 12 A); the room server runs under systemd and restarts with each release
  - Observations: the VPS still needs the one-time setup

- **2026-10-22 · Platforms 2.1 · Started** · #4
  - Changes: rooms by 4-letter code, up to 6 players, written messages with the last 100 kept; the room rules are pure code in `core`, and the server runs inside `npm run dev` too
  - Observations: rooms live in memory until saving them is designed; the deploy to the VPS comes in the next PR

- **2026-10-22 · Platforms 2, 3 · Decided** · #3
  - Decision: our own server on our VPS, and every release on `main` deployed there on a subdomain of our own
  - Reason: answers 2 and 4 A; Firebase would also work for a simple text multiplayer, but the VPS keeps everything ours
