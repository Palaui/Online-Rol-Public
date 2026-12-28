# GDD: Content

Covers: Characters, levels, items, progression, difficulty. Index: [GDD_Index](GDD_Index.md). Progress: [PROGRESS_Content](../Progress/PROGRESS_Content.md).

## 1. Monsters

### 1.1 Monster
- A monster has a name, an icon, a rarity and gem slots. Its base stats come from its core gem, like a character's ([Mechanics 4.2](GDD_Mechanics_Gems.md#42-gem-types)).
- The master creates monsters like characters, with a core and passives, but with skill slots instead of weapons and no bank. They are templates the master puts into a fight.
- Usually a monster only has the core gem that defines it and a skill or two, such as a scratch or a bite ([Mechanics 5.8](GDD_Mechanics_Combat.md#58-skills)). Passives are only added to make a particular one.

### 1.2 Monster templates
- A new monster has a name, a rarity and its number of passive and skill slots (no passive and one skill unless changed), and starts with the basic core in place, like a new character ([Mechanics 3.5](GDD_Mechanics_Characters.md#35-new-characters)).
- The master fills its slots on its sheet, the same way as a character's, and can rename it, change its rarity, duplicate it to make a variant, or delete it with whatever it holds.
- Each monster also has its own **stat adjustments**, added to what its gems give. In the bestiary (✎ on each row) the master sees the monster's final stats, each with − and +; changing one only changes that monster, never the gems it shares with others. The form shows the adjustment in brackets, for example *Armour class 12 (+1)*.
- Gems set in monsters count as copies in play, so they cannot be deleted while a monster holds them.
- Players never see monsters.

### 1.3 Loot tables
- Every monster has a loot table that says what it drops for a d20 roll. It can be extremely specific or extremely generic.
- The table has rows, each a range of the d20 (for example 1–4, 5–12, 13–19, 20). Ranges never overlap; a roll in no row drops nothing.
- A row drops any number of rewards:

| Reward | Example |
|---|---|
| A given gem × N | 1 *Vitalitat* blanca |
| A random gem × N, from the chosen types and rarities (or any) | 1 player passive of rarity 1 or 2; 2 money gems of any rarity |
| A given weapon × N | 1 *Espasa curta* |
| A random weapon × N, from the chosen rarities (or any) | 1 weapon of rarity 3 |

- A random reward picks among the campaign's gems or weapons that fit, all equally likely; if none fit, it drops nothing.
- **Kept out of random loot**: in the gem and weapon creators, *Surt al botí a l'atzar* (yes by default) can be turned off. A random reward then never picks that piece; it can still be given by name, in a loot row, a quest reward, a shop or by hand. It keeps pieces that exist only to test with out of the drops (Marc: «No com a recompenses, només per a que existeixin»). In the JSON the piece carries `"randomLoot": false`.
- Example: 1–4 nothing; 5–12 a random passive of rarity 1; 13–19 a random passive of rarity 1 and a money gem; 20 a random passive of rarity 3.

### 1.4 Rolling loot
- On a monster's sheet the master presses *Roll loot*: the game rolls a d20, which the master can change to the number of a real die, and shows what drops.
- *Give to…* puts the drop in the bank of the chosen character, as long as it has enough free bank slots.

## 2. Items

Moved to [GDD_Content_Items](GDD_Content_Items.md).

## 3. Families

Moved to [GDD_Content_Families](GDD_Content_Families.md).

## 4. Looks
- A **look** is a cosmetic a character can own: a special icon, a shining colour, a frame or an **effect** for its token. Effects are small animations around it: a pulsing glow, three orbiting sparkles, rising embers or falling snow. It changes nothing in play.
- **Room styles** (S 20, answers 593 A, 597 A): a look can also be a **room** (*Habitació*), the style of a bedroom in the Racó, a whole set that changes the bed, rug, chest, bedside light, glow, wardrobe and one detail together. Four to start, one per rarity: *Cabana del bosc* (white, 🌲: a bed with green covers, a bear-skin rug, a tanning rack, a lantern, a skinning rack and a fern), *Estudi del savi* (green, 📚: blue covers, books, a candle cluster and a bookshelf), *Armeria* (blue, ⚔️: a cot, a long red rug, an iron chest, a lantern and two weapon racks) and *Cambra de la Vena* (purple, 💎: violet covers and rug, a crystal by the bed, crystals and a cold light). The house's own furniture is the plain style, *La de la casa*.
- **Backgrounds, shapes and jewels** (S 20, answer 592 A, Marc: «tot el que te a veure amb la forma del retrat (cercle, quadrat, òval...), el marc (tant color, efecte de color, tipus de marc...) i background del personatge (color, pattern, efecte que es veu darrere del personatge...)»): a look can also be a **background** (*Fons*), what fills the portrait behind the character instead of the parchment: a plain colour (*Blau de nit*, *Granat*, *Verd de bosc*), a pattern (*Pergamí puntejat*, *Escacs*, *Estrelles*) or an effect that moves behind the face (*Estrelles que parpellegen*, *Brases que pugen*, *Nevada*). The marks always stay inside the portrait's shape. New shapes for the portrait: *Quadrat*, *Oval*, *Hexàgon* and *Rombe*. The frame is its shape (the frame look), its colour (the ring colour, which some frames follow: *Marc de filigrana*, and the ring of *Marc de joies* with its pale gems) and its colour effect (the shining colours, now with *Robí*, *Safir*, *Ametista* and *Topazi*); *Marc de perles* is new too. All twenty are made at the Racó's jewellery (Mechanics 6.8), with a rarity: white the square and oval shapes and the plain backgrounds; green the hexagon, the rhombus, the dots, the checks and the pearls; blue the four jewels, the stars and the filigree; purple the twinkling stars, the rising embers, the snowfall and the jewelled frame. A look's *craft* (the rarity) is set in the master's look editor (*Es fa a la joieria*), and the book says *Es fa a la joieria del Racó (nivell N)*. The background shows in the *Aparença* panel (*Fons*, after the frames), on the map and everywhere the token is drawn.
- Looks are campaign content, like gems. Each one has a name, a kind (icon, colour, frame, effect, background or portrait part), the style it draws, and maybe a **reward**: the monster, the place or the arena challenge ([Mechanics 5.17](GDD_Mechanics_Combat.md#517-the-arena)) that gives it.
- **Portrait parts** (Marc: «podem fer que a l'inici hi hagi menys colors/pentinats etc disponibles i que es trobin com a recompenses en diferents llocs»): a look can also be a *Peça del retrat*, one option of one part of the portrait (a hairstyle, a hair colour, a beard, a headwear, a mark, a skin or clothes), written in the JSON as `"kind": "face", "style": "hair:mohawk"`. Only the free parts of [Screens 2.6](GDD_Screens_Sheet.md#26-look) need no look; every other option of every part is a look in the catalogue, so it can be earned or bought (answer 436 A). A player sees only the parts the character owns; the master sees them all, the missing ones dimmed with the look's name. A face already chosen keeps the part. The icons and plain colours that are not free are looks too.
- Owned looks belong to one character and are never lost.
- Vendors sell the looks that are not rewards, as *Aparença: (name)*. Paying works like any purchase, but the look goes to the buyer and not to the bank, and a character who already has it cannot buy it again. Each market sells a few looks that suit it: the *Marxant* of Estanyol sells *Plata*, *Pa d'or*, *Marc daurat* and a single *Corona*; the hunter sells *Maragda*, *Marc d'heura* and *Torre*; and *Germà Pere, el cereter*, new at the hermitage, sells *Sol*, *Rellotge de sorra*, *Gebre* and *Marc de gebre*. **Llucià, barber i sastre**, in Estanyol' square (answer 436 A), sells the everyday portrait parts: hairstyles (*Cabells ondulats*, *Cabells arrissats*, *Trenes*, *Monyo*, 8 🪙), white and grey hair (6), beards (*Barba de tres dies* 4, *Barba llarga*, *Bigoti*, *Perilla* 6), *Gorra* (6), marks (*Cicatriu*, *Pegat a l'ull*, *Ulleres* 8, *Pigues* 6) and clothes of eight colours (4, *Roba daurada* 6). The *Marxant* also sells the other plain icons (*Creu*, *Violí*, *Estrella*, *Lluna*, *Flama*, *Fulla*, *Cor*, *Gemma*, 6) and plain colours (*Taronja*, *Turquesa*, *Lila*, *Rosa*, *Blanc*, *Marró*, 5). The master adds any look to any vendor in the vendor editor.
- **Rewards**: a look with a reward is never sold. When the party wins a fight against that monster, or a place becomes completed, every character in the party gets it at once. The log, and so a notice over the map, says *El grup guanya una aparença: (name)*.

| Look | Kind | How it is had |
|---|---|---|
| *Corona*, *Torre*, *Sol*, *Rellotge de sorra* | Icon | Bought |
| *Creu*, *Violí*, *Estrella*, *Lluna*, *Flama*, *Fulla*, *Cor*, *Gemma* | Icon | Bought from the *Marxant* |
| *Taronja*, *Turquesa*, *Lila*, *Rosa*, *Blanc*, *Marró* | Plain colour | Bought from the *Marxant* |
| Hairstyles, white and grey hair, beards, *Gorra*, marks, clothes | Portrait parts | Bought from Llucià, barber i sastre |
| *Cabana del bosc* (12 coins), *Estudi del savi* (24) | Room style | Bought from Ramon, el fuster, in the market of Estanyol (east street, under the bunting), once for the whole group |
| *Armeria* | Room style | Made with 3 blue dust at one's own wardrobe in the Racó |
| *Cambra de la Vena* | Room style | Completing the Vena Blava |
| *Plata*, *Pa d'or*, *Maragda*, *Gebre* | Shining colour | Bought |
| *Marc daurat*, *Marc d'heura*, *Marc de gebre* | Frame | Bought |
| *Resplendor*, *Espurnes*, *Neu* | Effect | Bought |
| *Brases del prat* | Effect | Completing the Prat de les Cabres |
| *Banyes del mascle vell* | Icon | Beating the old male |
| *Teranyina de la mare* | Icon | Beating the mother spider |
| *Calavera del capatàs* | Icon | Beating the foreman |
| *Ull de l'Engolidor* | Icon | Beating the Engolidor |
| *Ombra de la cova* | Shining colour | Completing the Cova dels Ratpenats |
| *Foc de la mina* | Shining colour | Completing the Mina Vella |
| *Marc de flames* | Frame | Completing the Font Negra |
| *Cresta* | Portrait part (hair:mohawk) | First win of arena challenge 1 |
| *Cabells roses* | Portrait part (hairColour:pink) | First win of arena challenge 2 |
| *Mocador* | Portrait part (headwear:bandana) | First win of arena challenge 3 |
| *Pintura de guerra* | Portrait part (mark:warpaint) | First win of arena challenge 4 |
| *Cabells blaus* | Portrait part (hairColour:blue) | First win of arena challenge 5 |
| *Banyes* | Portrait part (headwear:horns) | First win of arena challenge 6 |
| *Cabells de punxa* | Portrait part (hair:spiky) | First win of arena challenge 7 |
| *Casc de lluitador* | Portrait part (headwear:helmet) | First win of arena challenge 8 |
| *Cabells liles* | Portrait part (hairColour:purple) | First win of arena challenge 9 |
| *Corona de campiona* | Portrait part (headwear:crown) | First win of arena challenge 10 |
| *Pell de granota* | Portrait part (skin:green) | Completing Canyar de Ponent |
| *Pell de pedra* | Portrait part (skin:grey) | Beating the aranya mare |
| *Pell de la Vena* | Portrait part (skin:blue) | Beating the cor de la vena |
| *Cabells de molsa* | Portrait part (hairColour:green) | Completing Pont Vell |
| *Barret de mag* | Portrait part (headwear:wizard) | Completing Cova dels Ratpenats |
| *Barba trenada* | Portrait part (beard:braided) | Beating the capatàs |
| *Tatuatge* | Portrait part (mark:tattoo) | Beating the cap de colla |
| *Caputxa de llop* | Portrait part (headwear:wolfHood) | Beating the grey wolves met on the roads (answer 425) |
| *Barret de mercader* | Portrait part (headwear:merchantHat) | Bought from the travelling merchant met on the roads (answer 427) |
| *Mirada de l'altre món* | Portrait part (mark:ghostEyes) | Each character, for freeing Elisenda's soul in the graveyard of Santa Bruma (answer 430) |
| *Ulls de llop* | Portrait part (mark:wolfEyes) | Beating the moon wolf, a rare night meeting on the roads (answer 431) |
| *Ploma* | Portrait part (headwear:feather) | Bought (the hunter) |
| *Diadema* | Portrait part (headwear:circlet) | Bought (the *Marxant* of Estanyol) |

## 5. The arena of Estanyol
- **The map** (answer 372 A): *Arena d’Estanyol*, 30×20 since 2026-11-01, an oval of sand inside a stone ring, with four pillars to hide behind, a place of its own on the world map since answer 488 A, 45 minutes north-east of the village; the innkeeper tells of it. It has no foes of its own. Its keeper is **Elvira, la mestra d'armes**, beside the gate ([Mechanics 5.17](GDD_Mechanics_Combat.md#517-the-arena)).
- **The stands** (Marc: «la arena pot millorar estèticament, principalment la zona de graderies i el "feeling" general»): the sand is ringed by four tiers of stone steps on a paved ground, reached by a walled gateway from the west with crates, sacks and barrels for the fighters; a red-carpeted box with a throne and two chairs looks down from the north, canvas awnings shade the south and east stands, coloured cushions are left on the steps, braziers stand at the four corners, banners hang over the sand and the gate, weapon racks wait by the gate, and the sand keeps scuffs and old blood.
- **Ten challenges** (answer 373 A, Marc: «el nivell 5 ha de ser ja complicat com la vena blava, nivell 7 hauria de ser impossible amb només items de la vall»), measured as single fights at full health for the reference party of four (`npm run balance`; three until 2026-11-01): with its starting whites, with green passives and weapons, with one blue passive more, with every passive and weapon blue (the best the valley gives) and with every passive and weapon purple.
- **Retuned on 2026-10-30** (answer 380 A), once the reference parties hold their weapons with the gems they come with: level 5 is now closed to a party without blue weapons, like the Vena Blava, and open to an all-blue one; level 7 is out of the valley's reach; from 7 to 10 the purple party wins less and less. Levels 5 and 6 bring blue *Lluitadors* in, the wolves from beyond the fog moved to 7, and the purple arena monsters and the purple alpha wolf are stronger.
- **Retuned for four on 2026-11-01** (answer 472 A): one or two more monsters in each challenge, so the four-character reference party wins about as the three did.
- **Retuned for walking in four directions on 2026-11-01** (answer 506 A): with no diagonal steps, challenge 7 let the valley's party win 13% of the times and the purple party's wins stopped falling from 7 to 10, so challenge 7 has three purple fighters (was two) and challenge 9 six purple veterans (was five): the valley's party wins 3% at 7 and the purple one 88%, 68%, 57% and 57% from 7 to 10.
- **Prizes** (answer 374: a unique prize and a little money): the first win of each challenge gives a portrait part found nowhere else ([4](#4-looks)) and some coins. Since answer 653 A, the first wins of challenges 2 to 7 also give one odd piece each: *Provocació*, *Canvi de lloc*, *Bengala*, *Marca del caçador*, *Impacte vampíric* and *Coratge desesperat*.

| # | Challenge | Monsters (rarity) | First win | Wins |
|---|---|---|---|---|
| 1 | *Les cabres del prat* | 3 × *Cabra* (0) | *Cresta* and white coin and white coin | every party |
| 2 | *Una colla de llops* | 3 × *Llop* (0), 3 × *Llobató* (0) | *Cabells roses* and green coin | start 100% |
| 3 | *Bandolers del pas* | 4 × *Bandoler* (0), 1 × *Fonaner* (1) | *Mocador* and green coin and white coin | start 53%, green 95% |
| 4 | *Bèsties de la cova* | 3 × *Ratpenat* (0), 2 × *Aranya de pedra* (1), 2 × *Ratpenat xisclador* (1) | *Pintura de guerra* and green coin and green coin | start 100% |
| 5 | *L’alfa i els lluitadors* | 4 × *Lluitador* (2), 5 × *Lluitador veterà* (2), 3 × *Llop alfa* (2) | *Cabells blaus* and blue coin | green 0%, blue passive 8%, all blue 90% (the Vena Blava: 0%, 0%, about half) |
| 6 | *Els soldats de l’Ordre* | 1 × *Capità de l’Ordre* (3), 3 × *Soldat de l’Ordre* (1), 2 × *Ballester de l’Ordre* (1), 3 × *Lluitador veterà* (2) | *Banyes* and blue coin and green coin | blue passive 0%, all blue 93% |
| 7 | *Els llops de la boira* | 2 × *Llop alfa* (3), 5 × *Lluitador veterà* (3), 3 × *Lluitador* (3) | *Cabells de punxa* and blue coin and blue coin | all blue 5%, all purple 96% |
| 8 | *Els lluitadors* | 4 × *Lluitador* (3), 4 × *Lluitador veterà* (3) | *Casc de lluitador* and purple coin | all blue 0%, all purple 78% |
| 9 | *Els veterans* | 5 × *Lluitador veterà* (3), 4 × *Lluitador* (3) | *Cabells liles* and purple coin and blue coin | all purple 66% |
| 10 | *La campiona* | 1 × *Campiona de l’arena* (3), 5 × *Lluitador veterà* (3), 3 × *Lluitador* (3) | *Corona de campiona* and purple coin and purple coin | all purple 49% |

- The win rates of challenges 7 to 10 were measured on 2026-11-08 with the bots of the review (100 runs): challenge 9 had six veterans and three fighters and was harder than the champion's (58% against 68% for the all-purple party), so it has five veterans and four fighters, and the champion five veterans instead of four, so each challenge is harder than the one before.

- **New monsters** (Marc: «sigues lliure de seguir l'estil de tiers que hem dit per gemmes i armes amb els monstres»): the family *Lluitadors de l'arena* follows the tiers of the gems ([3.3](GDD_Content_Families.md#33-tiers)): *Lluitador* is tier 0 at green, blue and purple, *Lluitador veterà* its tier 1 at blue and purple (a shield and one more skill), and *Campiona de l'arena* the purple boss with a name of its own. *Llop alfa* gets its purple, for the wolves from beyond the fog. Each has its own soul and the usual loot of its rarity elsewhere; in the arena nothing drops.

| Monster | Rarity | Health | Armour | Damage | Damage reduction | Skills |
|---|---|---|---|---|---|---|
| *Lluitador* | 1 | 14 | 12 | 1 | 0 | *Estocada*, *Escombrada* |
| *Lluitador* | 2 | 22 | 13 | 2 | 1 | *Estocada*, *Escombrada* |
| *Lluitador* | 3 | 40 | 15 | 4 | 1 | *Tall giratori*, *Estocada* |
| *Lluitador veterà* | 2 | 24 | 14 | 2 | 1 | *Envestida d’escut*, *Estocada*, *Escombrada* |
| *Lluitador veterà* | 3 | 44 | 16 | 4 | 2 | *Tall giratori*, *Envestida d’escut*, *Estocada* |
| *Campiona de l’arena* | 3 | 70 | 17 | 6 | 3 | *Tall giratori*, *Envestida d’escut*, *Estirada amb ganxo*, *Estocada* |
| *Llop alfa* | 3 | 40 | 14 | 4 | 1 | *Envestida de llop*, *Mossegada* |

## 6. Guild missions
- **Retuned for walking in four directions** (answer 506 A): the Mare dels Ratpenats keeps at most two bats called at once (was three), so the starting party beats her 57% of the times (45% without the change), and the Guardià de l'Ermita hits for 5 (was 6) before his wrath, so a seasoned party wins 60% (38%). The others stayed in their range: boar 65%, twins 73%, eagle 70%, bell spirit 62%.
The missions of the guild board in the market of Estanyol ([Mechanics 4.10](GDD_Mechanics_Gems.md#410-quests), [Concept: Guild Missions](../Concepts/done/CONCEPT_GuildMissions.md)). Each is a boss of the family *Amenaces dels gremis* ([Mechanics 5.18](GDD_Mechanics_Combat.md#518-bosses)), waiting on a map of its own with a note that tells how it fights, and it always drops its own skill. Each is tuned *Difícil* for the party its rank expects: F for a starting party (a win in 50–85% of simulated fights), F+ for a seasoned one; `npm run balance` checks it.

| Mission | Rank | Where | Boss | How it fights | Drops |
|---|---|---|---|---|---|
| *El Senglar del Molí* | F | *Els camps del molí*, east of the Molí de l'Estany | Senglar del Molí (health 80, AC 12, damage 4, bite +1) | Warned lane of 8 every other turn, 11 damage; into a bush or the fence it is stunned and takes double harm. Scattered bushes to bait it into | *Envestida del senglar*, a green charge of 6, +7 damage |
| *La Mare dels Ratpenats* | F | *La cambra de la Mare*, behind the upper gallery of the Cova dels Ratpenats | Mare dels Ratpenats (size 2, flying, health 40, AC 12, damage 2; bite and screech) | Shielded while any of the chamber's three braziers is unlit; every third round calls 2 bats, at most 3 standing, until all three are lit | *Xiscle de la Mare*, a green blast of 1 at range 3, +1 damage |
| *Les Bessones del Canyar* | F | *La bassa de les bessones*, east of the Canyar de Ponent | Bessona del nord and Bessona del sud (health 28, AC 12, damage 2; squeeze and venom) | Bonded: at the start of a round, the one left standing becomes the *Bessona enfurismada* (AC 13, damage 5, initiative 6), unless both fell in the same round | *Doble picada*, a green line of 2, +2 damage (the northern one; the southern drops a green coin) |
| *El Guardià de l'Ermita* | F+ | *El cementiri de Santa Bruma*, behind the hermitage's yard | Guardià de l'Ermita (health 52, AC 14, damage 5, DR 2; bite +1) | Shielded while either of the two candles of the dead still burns; at half health it becomes the *Guardià despert* (health 52, AC 13, damage 4), which warns a ring around it every turn, 5 damage (answer 695 A: powerful, but not that much; a seasoned party wins 65%) | *Cop de terra*, a green blow on every tile around, +1 damage |
| *L'Àliga del Congost* | F+ | *El Pas de l'Avenc*, a new place in the north of the valley, under the mountain (paths from the hermitage, 1 h, and the shepherd's fold, 1 h 30 min); the map *El pas de l'avenc*, with its goats, buck, hidden spider, trap and chest | Àliga del Congost (flying, health 50, AC 13, damage 3, initiative 6, movement 6; bite +1) | Flying: blows of reach 1 do nothing; every other turn it warns a dive on the foe with least health and the tiles around (11 damage), after which it is grounded until the end of the next round. A hidden note (Perception 10) on the west bank | *Picat de l'àliga*, a green blow at range 5, +2 damage |
| *L'Ànima del Campaner* | F+ | *La Cripta de les Campanes*, a new place at the southern edge of the valley (paths from the Font del Camí, 1 h 30 min, and the watchtower, 2 h); the map *La cripta de les campanes*, its far room now with two columns and three bells | Ànima del Campaner (health 40, AC 13, damage 4; pick) | Every other turn it warns a toll on all it sees within 3 (4 damage, pushes 2 away); the columns shelter; it stops once the three bells are broken. The old rector's note near the entrance tells it | *Campanada*, a green push of 2 on every tile around |

- Rewards of an F mission: a green coin each and a choice of a green *Vitalitat*, *Protecció* or *Rapidesa*.
- Simulated with the reference party of four: a starting party wins the boar 66% of the times, the Mare 63% and the twins 70% (the bots never split their blows on purpose, so a party that plays the twins well does better); a seasoned party wins the Guardià 65% (a starting party never does) the eagle with the rest of the pass 72%, and the Ànima del Campaner 60% (retuned 2026-11-03, answers 695 A and 696 A) when the fight starts in its room (the balance test sets the party there, since the bots do not explore a dungeon room by room).
- Rewards of an F+ mission: two green coins each and a choice of a stronger green *Vitalitat ferma*, *Protecció de roca* or *Rapidesa alada*.

## 7. Meetings on the roads

The road maps of the valley ([Mechanics: road encounters](GDD_Mechanics.md), answers 421 to 433, S 18 plan 507 A). Each meeting is its own road map on one of the generic stretches of road, painted in the 2-Minute Tabletop art with a dirt road from edge to edge, a way out back to the road at each end and scattered flowers or mushrooms: a forest road, a meadow road and a riverbank (a mountain pass comes with the bandits).

| Meeting | When, roads | Weight, rest | Map | What is there | What it gives |
|---|---|---|---|---|---|
| *Llops* | Day, wild | 3, 2 days | Forest road | Two grey wolves | The *Caputxa de llop* face part the first time (answer 425), and their loot |
| *Un rastre* | Day, any | 3, 3 days | Meadow road, only for exploring | Fresh tracks to read and a hidden chest (Perception 13) | Two green dusts and a green coin |
| *Un rastre* (the rare one) | Day, any | 1, 3 days | The same meadow, named *Prat de les mates* so the master can tell them apart | The same | A blue dust and a green coin, so one trail in four ends in blue dust (answer 428) |
| *Ratpenats* | Night, wild | 3, 2 days | Forest road | Four *Ratpenats de la nit* | On a 20, the *Oïda de ratpenat*: a unique green passive, Perception +2 and Initiative +1, never in random loot (answer 429) |
| *Bandolers al pas* | Day, wild | 2, 3 days | Mountain pass | Two bandits and the *Bandoler del pas*, who carries the *Mapa del bandoler* | Beating him shows the *Amagatall dels Bandolers* on the world map (answer 426); on a 20, the *Ganivet del bandoler*: a unique green dagger (attack 3, precision 1, 2 slots) with *Punyalada per l'esquena* fixed in it (*Furtiva*: +4 precision and +3 damage against a foe that has not noticed the party or from behind) and one slot free (answers 426, 513 A) |
| *El mercader ambulant* | Day, any | 2, 3 days | Meadow road, only for exploring | The travelling merchant, in his own hat | The *Barret de mercader* look (8), sold by nobody else; two green pieces of the day at 3 each, drawn from *Protecció*, *Vitalitat*, *Rapidesa*, *Percepció*, *Reflexos*, *Perforació*, *Tall* and *Estocada* (4 or 5 in Estanyol); and a rumour of a place the party does not know (2) (answers 427, 514 A) |
| *La llum de la boira* | Night, any | 2, 3 days | Riverbank | The *Llum de la boira*, a pale flying light of the imps' family (keeps its distance) that vanishes at the end of its second turn | Caught, always the *Gemma de boira*: a unique blue passive, Movement +2 and sure-footed (difficult ground costs nothing), never in random loot (answers 432, 515 A) |
| *El quincallaire de nit* | Night, any | 2, 4 days | Meadow road, only for exploring | The *Quincallaire de nit*, hooded in purple, who only opens at night (answer 653 A) | Two of the six odd pieces each meeting ([Concept: Odd Pieces](../Concepts/done/CONCEPT_OddPieces.md)): *Canvi de lloc*, *Marca del caçador* and *Provocació* at 2, *Bengala*, *Impacte vampíric* and *Coratge desesperat* at 3, and a rumour |
| *El cavall salvatge* | Day, wild | 1, 14 days | Meadow road | A *Cavall salvatge* (blue, of the new *Bèsties salvatges*: they flee when hurt), which runs off at the end of its third turn | Tired out (beaten) before it runs, it follows the party: the *Cavall de la vall* at tier 1, better than the stable's (answer 673 A) |
| *El llop de la lluna* | Night, any | 1, 7 days | Riverbank | The purple alpha wolf alone, the one purple foe of the valley outside the bosses (answer 510 B) | The *Ulls de llop* face part (answer 431), and always the *Ullal de la lluna*, a unique blue weapon passive with Damage +2 and Initiative +2 (answers 431, 513 A) |

- **L'ànima errant** (answers 430, 516 A): only at night, arriving at the Cementiri de Santa Bruma, a pale girl with a pitcher floats over the fog asking for the Font Negra: Elisenda, the miller's daughter of the graveyard's gravestone, whom the fog took. After the party asks her name or tells her the spring is far, someone must speak to her calmly enough for the fog to let go (Charisma 12; a failed roll lets her flicker and they try again). Freed, she leaves everyone the *Mirada de l'altre món* look and the party a blue dust. It happens once; later the graveyard only shows a broken pitcher by her grave.
- **L'amagatall dels bandolers** (answer 512 A): once the bandit's map shows it, the hideout is a place with a map of its own instead of a stop, a camp in a forest clearing (28×18) with two tents, the bandits' cart, a fire with log seats and bedrolls. The *cap de colla* waits by the fire with a bandit and a slinger; he is a boss (answers 699 A and 707 A): at half health or less he becomes the *Cap de colla acorralat*, who whistles every sixth round for two bandits, never more than two of his standing; a note on the cart lists what they stole, and the chest beside the tent keeps it: a silver coin, two green coins and two green dusts. Beating the cap de colla gives the *Tatuatge* face part, as before.
- Simulated with the reference party of four: the bots catch the fog light 28% of the times (it acts last, AC 12, health 8, Movement 4, and appears near the road; at AC 14, health 12 and Movement 6 they never did); the starting party beats the bandits of the pass every time, and the hideout 57% of the times (a seasoned party 93%; with a second bandit it was 53%, without the slinger 93%); the starting party beats the two wolves every time (someone falls in 23% of the fights) and the bats every time; the moon wolf beats a starting party most nights (it wins 23%) but a seasoned one wins 88%, and the way back to the road is always there to run.

## 8. Fight scenarios

Every fight in the world has a scenario for the master's simulator (Season 25, answers 790 and 812 B), in `content/fightScenarios.json`: the map, the gear the party is expected to have when it gets there, and, for a big map, the area whose foes fight together and where the party stands. An arena challenge is a scenario of its own. Every foe of every map belongs to exactly one scenario.

- **Gear levels**, from weakest to strongest: *worn* (the starting party with its first weapon only and four of its six gems), *start* (the reference party as it leaves the creator), *seasoned* (green weapons for every role, green gems), *veteran* (seasoned with two blue gems each), *blue* (blue weapons and gems), *purple*. The simulator offers four choices around the expected level: weaker (one below), expected, stronger (one above) and much stronger (two above), stopping at the ends.
- **Expected gear** today: Font Negra, the Cova dels Ratpenats, the Pont Vell, the reeds, the road wolves and bats, the moon wolf, the fog light, the F guild bosses and arena 1–4 *start*; the Mina Vella with both lakes, the F+ guild bosses, the odd places, the bandits and the wild horse *seasoned*; the Vena Blava and arena 5–6 *blue*; arena 7–10 *purple*.
- `npm run lab` writes `scenarios.md` with each scenario's win rate at every gear level (`LAB_ONLY` keeps the scenarios whose id holds one of its comma-separated parts). Each scenario is played alone with full health, so dungeon rooms are easier than in a run. On 2026-11-08 (answer 819 A) every fight is won 67–100% of the times with its expected gear (12 runs), except the boss lakes of the Mina Vella, about half for a seasoned party (*Engolidor* 47%, the Order 52%, 60 runs). The first run had found the Cova's lower gallery (17%) and spider nest (8%) far too hard for a starting party: a bot fault (Mechanics 5, the back line), not the content. Arena 5 is meant to be as hard as the Vena Blava, so its expected gear is *blue*; the moon wolf and the fog light are won by a starting party.
