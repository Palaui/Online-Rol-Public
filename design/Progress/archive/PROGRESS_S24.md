# Progress: S 24 · Bosses and bots

Entries of season 24, by area, newest first in each. Each area's GDD is linked from [GDD_Index](../../GDD/GDD_Index.md).

## General

- **2026-11-08 · General · Changed** · #942
  - Changes: the balance lab plays 12 runs per case by default (was 20)
  - Reason: Marc: with a d20 rolled as four d5 underneath, chance weighs much less, so fewer runs tell the same

- **2026-11-08 · General · Added** · #940
  - Changes: `LAB_SEED` sets the dice of the balance lab (7 by default), so it can be run again with other dice to see how much its results vary
  - Reason: Marc asked for an analysis of the variation between runs; ten runs of ten fights with ten seeds spread as much as chance alone predicts (about ±15 points at 50%), so the simulation is steady and the noise is the sample size

- **2026-11-08 · General · Added** · #935
  - Changes: the balance lab plays the Cor de la Vena alone too (`veinHeart`, the party rested at the heart's door) for every reference party, and compares the blue weapons there instead of over the whole Vena Blava
  - Reason: answer 797 A; over the whole Vena the reference party cleared 9–13% and every weapon row jumped ±20 points by chance; alone, the blue party wins the Cor 47% of the time and the weapons read clearly

- **2026-11-08 · General · Changed** · #933
  - Changes: the weapon lab's first table gives each weapon to the one who would carry it, as their first weapon: Lluc a ranged weapon, Greta a healing staff, Nil a mace and shield, Berta any other melee weapon
  - Reason: Marc (answer 795): every player carries two weapons and the party keeps itself balanced, so a weapon is measured in the hands of the role that would use it, not always Berta's

- **2026-11-08 · General · Changed** · #928
  - Changes: the weapon lab tries each weapon as players carry two: Berta takes it as her first weapon and keeps her second, and every character takes it as their second and keeps their first; a weapon stops early only when it is two and a half pooled standard errors from the reference
  - Reason: Marc: «tots els jugadors duran dues armes»; and a weapon that failed ten times stopped against a reference that seldom won either, because ten zeros looked certain

- **2026-11-08 · General · Changed** · #927
  - Changes: the weapon lab stops a weapon once it is clearly apart from the reference or clearly alike (each run scores the party's health left after a clear, 0 when it fails; at least 10 runs, checked every 5, two standard errors apart), and the report says how many runs each weapon took; each table runs in one file again
  - Reason: Marc asked for shorter lab runs; the whole lab takes 1 min 41 s instead of 2 min 6 s on a quarter of the cores, and the clear cases (the bows) stop at 10 runs

- **2026-11-08 · General · Changed** · #924
  - Changes: `npm test` runs on half of the cores at most
  - Reason: Marc's computer froze while long simulations ran beside the tests; the suite takes about two minutes this way

- **2026-11-07 · General · Added** · #922
  - Changes: `npm run lab`, a balance lab that plays every dungeon with the reference parties (start, seasoned, veteran, blue) and every weapon of a rarity in that tier's dungeons, carried by one fighter alone and by the whole party, writing reports to `.local/lab/`; it runs on a quarter of the cores so the computer stays usable
  - Reason: answer 782 A; the season's goal is bots that tell whether a weapon is too strong or unviable and how hard each fight is for a party that plays well, in minutes and without tokens

- **2026-11-05 · General · Fixed** · #872
  - Changes: the Cova dels Ratpenats room ratings test may take up to two minutes
  - Reason: since it plays 200 fights per room (#845) it took 30.6 s on the deploy runner, over its 30 s limit, and stopped the S 0.23.52 deploy

## Mechanics

- **2026-11-08 · Mechanics 5 · Removed** · #948
  - Changes: the master's hand reordering of the turn order (`reorderFighter`) is gone
  - Reason: answer 803 A; no screen ever sent it, and with initiative kept for the whole fight it is not needed

- **2026-11-08 · Mechanics 2 · Changed** · #941
  - Changes: every d20 roll but loot is four d5 underneath (4 to 20, mostly near 12) while still shown as a d20; a critical is 17 or more and a fumble 7 or less (5.6% each), shown as *Crític!* and *Pífia!*; loot stays an even d20 with neither
  - Reason: Marc, after the balance lab compared d20, d10 + 5, 2d10 and 4d5: «una mica d'atzar, però poc»; with a d20 the dice decided too much of who won

- **2026-11-08 · Mechanics 5 · Changed** · #939
  - Changes: initiative is rolled when exploring starts, when a combat begins and when exploring resumes after it, and the order is kept every round in between (it was rolled again every round); a fighter who joins and is not in the order makes everyone roll again
  - Reason: Marc, to make fights steadier and the simulations easier to read; a new roll every round shuffled who struck first in every round of every fight

- **2026-11-08 · Mechanics 5 · Fixed** · #936
  - Changes: the bots throw a returning spear at a foe and call it back, weighing both as blows; they only weigh the attacks the game allows (no throwing a weapon already thrown, no shooting a weapon that is reloading)
  - Reason: the balance lab gave everyone a returning spear as a second weapon and the party never won against the Cor de la Vena: the bots never threw it (a throw was worth nothing to them), and once thrown they kept planning throws the game refused

- **2026-11-08 · Mechanics 4 · Changed** · #930
  - Changes: two new stats, melee damage and ranged damage; *Força* gives melee damage only, and a new family *Tensió* (white to purple, with *Tensió ferma* and *Tensió certera*, merging like *Força*) gives ranged damage; *Tensió* is offered at character creation and the archer's starting build takes it
  - Reason: answer 785 A; with *Força* adding to every weapon, a bow carried as a second weapon was the best choice for everybody, and now a character has to lean one way

- **2026-11-08 · Mechanics 5 · Added** · #929
  - Changes: every attack is ranged or melee: bows, crossbows and the elemental staffs are ranged weapons, the rest melee; a skill can say otherwise (throwing and recalling the returning spear, the hunting axe's mark and the chain's pull are ranged); editable in the weapon and gem editors
  - Reason: answer 787 B; the damage gems will split into melee and ranged ones (answer 785 A), so that carrying a bow as a second weapon stops being the best choice for everyone

- **2026-11-07 · Mechanics 5 · Changed** · #919
  - Changes: the party bots take the behaviours of their arms (finish the hurt, keep their distance with a long reach, push and pull, mend first) instead of the plain weighing
  - Reason: the bots must play like a coordinated party so the simulations say what players can do; over every chapter fight the wins went up where it was close (bat nest 80 → 97%, quartz room 40 → 67%, Engolidor 7 → 23% with the playtest party) and the falls down

- **2026-11-06 · Mechanics 5 · Fixed** · #916
  - Changes: the bots weigh a charge by the tile its run ends on, and line up a charge only from tiles no more dangerous than the safest within reach
  - Reason: bot review of every chapter fight; with the starting party a fighter with a shield rush stood in the old buck's warned lane to aim its own charge and took 14 (falls at the old buck 0.60 → 0.15 per fight), and the tank charged into warned tiles at the Engolidor

- **2026-11-06 · Mechanics 5 · Fixed** · #915
  - Changes: holding a pass, staying behind the front, giving way and making way only move a party bot to tiles no more dangerous than the one it had chosen
  - Reason: bot review of every chapter fight; the healer stepping back behind the tank walked onto warned tiles (avoidable warnings at the Engolidor 1.57 → 0.47 per fight with the starting party, at the Capatàs 0.45 → 0.10)

- **2026-11-06 · Mechanics 5 · Changed** · #914
  - Changes: a party bot heading for a device it cannot reach this turn steers around warned tiles and strikes a foe within reach from where it stops
  - Reason: bot review of every chapter fight; in the heart of the Vena Blava the bots walked to the crystals through the warned rings and past the foes without a blow (6 idle turns beside a foe and 3 avoidable warnings per fight)

- **2026-11-06 · Mechanics 5 · Changed** · #913
  - Changes: inside a warned area too wide to leave in one turn, the bots end their move nearer the nearest free tile out of it
  - Reason: bot review after the Engolidor agent runs; the flood reaches 4 tiles and the party walks 2, so a bot warned with two turns to go stood still and was struck, where players walked to the boss in two steps

- **2026-11-06 · Mechanics 5 · Changed** · #912
  - Changes: a back-line party bot, or one that would not last two expected blows, weighs the tiles the foes can strike next turn as dangerous and strikes from out of their reach when it can
  - Reason: bot review after the Engolidor agent runs; bot archers and the healer stayed beside the boss at a few life and were bitten down, where players stepped back

- **2026-11-06 · Mechanics 5 · Fixed** · #911
  - Changes: a simulated fight that starts at an exit no longer puts anyone on the exit tile, and places the back line nearest the exit and the sturdiest front fighter furthest in
  - Reason: bot review; in the Engolidor simulations the tank started on the stair, behind the healer on a one-tile-wide way down, and could not reach the fight for rounds

- **2026-11-06 · Mechanics 5 · Fixed** · #910
  - Changes: a bot whose every reachable tile is warned alike no longer gives up its blow to keep off the warning
  - Reason: bot review after the Engolidor agent runs; under the flood, which covers the whole shore, party bots stood still instead of striking, and they won 18% of the fights at 36 life where an agent won

- **2026-11-06 · Mechanics 5 · Changed** · #908
  - Changes: a simulated fight on a map reached only through an exit starts with the party beside that exit
  - Reason: answer 767 A; the Engolidor simulations put the party at the far end of the lake, while players come down the stairs beside it

- **2026-11-06 · Mechanics 5 · Fixed** · #907
  - Changes: the party bot's narrow pass is ground at most 2 tiles wide; a tile beside the wall of an open room no longer makes it stop and wait for the foes
  - Reason: answer 766 A; found while reviewing the Engolidor simulations, where any tile along a wall counted as a pass

- **2026-11-06 · Mechanics 5 · Fixed** · #906
  - Changes: when no tile beside a foe can be stood on, the bots head for the nearest tiles around it they can stand on
  - Reason: answer 764 A; in the Engolidor simulations the party bots found no way to a boss swimming in the lake and stood still for rounds

- **2026-11-06 · Mechanics 5 · Changed** · #903
  - Changes: a boss that changes form starts the new one with its first warned attack, and a form that calls helpers calls them at the next round's start
  - Reason: answer 761 A; in the playtest the Engolidor kept counting its warned attacks across forms, so the roof's stones, the spawn and the whirl's pull never showed

- **2026-11-06 · Mechanics 5 · Changed** · #902
  - Changes: a warned strike that does not move the boss (ring, flood, toll, blast, cross) no longer takes its action, so it can still move and attack that turn; lanes and dives stay its whole action
  - Reason: answer 760 A; in the playtest the Engolidor spent every other turn on warned strikes that a careful party dodged, and fell in 5 rounds without hurting anyone

- **2026-11-05 · Mechanics 3 · Changed** · #901
  - Changes: every map of a dungeon follows the rest room rule, and each rest room is used once per run, kept across the dungeon's maps; a dungeon may have several rooms
  - Reason: answer 757 A; in the playtest the Mina Vella's lake below had no rest room, so the party could rest there anywhere after resting upstairs, and going back up gave the used room again

- **2026-11-05 · Mechanics 5 · Fixed** · #900
  - Changes: healing while exploring no longer marks the healer as having acted nor starts the skill's wait, so every use left can be spent
  - Reason: in the playtest Lluc's second Cura de camp while exploring said «Ja ha actuat» with uses left

- **2026-11-05 · Mechanics 3 · Changed** · #898
  - Changes: in the videogame mode the long rest cannot be forced in an unsafe place; it stays greyed and says to rest in a village, a temple or a camp
  - Reason: answer 755 A; in the playtest «Forçar descans llarg» showed on the world map with no master and nothing said why it was forced

- **2026-11-05 · Mechanics 4 · Changed** · #893
  - Changes: jewellers lend the device of 2 for free and rent the device of 3 for 1 and the device of 4 for 2; their panel has a ⚒ Fusionar row that opens the merge panel; Joana and the full bank hint say so
  - Reason: answer 749 C; in the playtest the party had 17 in coins spread over every bank and never learnt it could merge them at Joana

- **2026-11-05 · Mechanics 5 · Changed** · #891
  - Changes: healing, reviving, restoring and cleansing skills can be used on mates while exploring, spending their uses as in a fight
  - Reason: answer 747 A; in the playtest two characters walked a dungeon at 1 life after its one rest, with Cura de camp uses left but no way to use them

- **2026-11-05 · Mechanics 3 · Fixed** · #890
  - Changes: a mark on a floor tile is walked over once it has been read, instead of being read again at every step
  - Reason: in the playtest the Gravat of the Cova dels Ratpenats sits on the only way down to the lower gallery, and stepping into it only opened its text again, so the party could not go on

- **2026-11-05 · Mechanics 5 · Changed** · #889
  - Changes: a foe in a fight that sees nobody in the party for 3 rounds in a row leaves the fight and goes back to sleep
  - Reason: answer 744 A; in the playtest a spider woken in the far nest of the Cova dels Ratpenats could neither reach the party nor be reached, and the combat never ended

- **2026-11-05 · Mechanics 5 · Fixed** · #888
  - Changes: when a known trap closes the only way to the foes, the party bot walks beside it and disarms it instead of treating it as a wall
  - Reason: in the playtest the Cova dels Ratpenats' upper and lower halves meet only through a one-tile corridor with a wire; once found, the bots had no way down and the combat never ended

- **2026-11-05 · Mechanics 3 · Fixed** · #884
  - Changes: the rest room rule only holds on maps that have a rest room, so road scenes and towns no longer say *A la masmorra només es pot descansar a la sala de descans*; the Cova dels Ratpenats' first quest step ticks right inside its mouth
  - Reason: in the playtest a road scene by Riudarenes showed the dungeon note, and «Entrar a la Cova dels Ratpenats» stayed unticked after entering (its tile was deeper, behind a wall)

- **2026-11-05 · Mechanics 6 · Fixed** · #882
  - Changes: a party arriving through an exit or a stair is placed on the tiles nearest the arrival by walking, never across a wall
  - Reason: in the playtest, coming down from the mill's library, Berta was put on the grass outside the mill's wall

- **2026-11-05 · Mechanics · Changed** · #879
  - Changes: a new kind of quest step, winning a whole map; *Les cabres del prat* now asks to win the meadow (every goat), and its description no longer says three goats
  - Reason: answer 739 A; in the playtest the step ticked after the first goat while three more stayed, and Tomàs spoke of three

- **2026-11-05 · Mechanics 5 · Changed** · #878
  - Changes: each combat round is 30 seconds of the journey's clock (a minute every two rounds)
  - Reason: answer 740; in the playtest a 13-round combat left the clock unmoved

- **2026-11-05 · Mechanics 3 · Changed** · #877
  - Changes: a new character leaves the creator with one green coin and nothing else in its bank; a new campaign's food bag starts with one travel ration
  - Reason: answer 741 B, after the playtest where Nil began with a single white coin, exactly a ration's price

- **2026-11-05 · Mechanics 3 · Added** · #870
  - Changes: dungeon rest rooms: inside a dungeon not yet won, the short rest only with the whole party in its rest room (campfire, bedrolls, warm glow), once per visit, no long rest there; a first-time hint explains it; rests are in the exploration's ⋯; each of the four dungeons has one, the Font Negra's with a chest holding a ration
  - Reason: Marc, after the videogame playtest, where players looked for the dungeon's short rest on the world map and left the dungeon to rest

- **2026-11-05 · Mechanics · Added** · #869
  - Changes: the party's food bag, two slots for food only: food never goes into banks, the group bank or the chest; found and bought food goes to the bag, more is refused when it is full, and meals are eaten from it; older saves move their food into it (save version 72)
  - Reason: Marc, after the videogame playtest, where food filled the banks and nothing found could be kept

- **2026-11-05 · Mechanics · Changed** · #868
  - Changes: every party has a group bank of one slot from the start, without a cart or mount; older saves get it too (save version 71)
  - Reason: Marc, after the videogame playtest, where every bank was full and nothing found could be kept

- **2026-11-05 · Mechanics 6 · Fixed** · #866
  - Changes: a chest one character found can be opened by anyone in the party; older saves share the chests already found (save version 70)
  - Reason: in the videogame playtest the Font Negra chest showed *Trobat, per obrir* to Nil, but only Greta and Lluc had found it, so Nil's taps did nothing

- **2026-11-05 · Mechanics 5 · Changed** · #861
  - Changes: the party bot keeps out of tiles lined up with a lane-warning foe (the bucks) when no tile beside them is out of every lane, since the next warned charge could not be dodged there
  - Reason: answer 736 (Marc: «si els bots deixen que un boss amb un sol atac telegrafiat els impacti… clarament moriran»); in the videogame playtest Greta walked into the bucks' corridor and Nil and Lluc ended at 1 life. Font Negra sims stay at 100%

- **2026-11-05 · Mechanics · Changed** · #859
  - Changes: hunger only costs −3 to every roll; rests heal a hungry party as usual, and the rest card's hunger lines from #854 are gone
  - Reason: answer 735, after the videogame playtest where the party woke from a long rest hungry

- **2026-11-05 · Mechanics 6 · Fixed** · #858
  - Changes: saves from before #857 open for the whole party the secret doors and hidden exits one character had already found (save version 69)
  - Reason: #857 only shared the ways found from then on, so in an older save, like the live campaign, the others still saw a wall

- **2026-11-05 · Mechanics 6 · Changed** · #857
  - Changes: a secret door, the secret passage behind it, and a hidden exit open for the whole party as soon as one character finds them, instead of only for whoever found them
  - Reason: Marc, after the videogame playtest: in the Font Negra Nil found the way past the bucks, went through alone and fell, and the other three could not follow; levers, traps, chests and hanging things still count only for whoever found them

- **2026-11-04 · Mechanics 5 · Added** · #856
  - Changes: the rule for leaving a dungeon unfinished is written down and tested: its foes come back whole on return, the chests opened and the loot taken do not
  - Reason: Marc, after the videogame playtest, where the party left the Font Negra to rest and met the entrance fight again; the game already behaved this way

- **2026-11-04 · Mechanics 3 · Fixed** · #854
  - Changes: a rest taken hungry says so on its card (*🍞 Passeu gana…* and *no s'ha curat* for each one) instead of *ja estava sencer*
  - Reason: in the videogame playtest Nil and Berta rested at 1 life inside the Font Negra; the party was hungry, so nothing healed, and the card said everyone was already whole

- **2026-11-04 · Mechanics 5 · Changed** · #853
  - Changes: what was found can no longer be thrown away (*Llençar* and *Llençar-ho tot* are gone from *Heu trobat*); only the last find waits, and a new one (a fight's loot, a chest, a scene, the arena) replaces what was left unclaimed, without warning
  - Reason: answer 732; in the videogame playtest one player's *Llençar-ho tot* threw away the whole party's finds

- **2026-11-04 · Mechanics 3 · Fixed** · #851
  - Changes: the party can rest while walking a map freely (a dungeon between its combats, a town square); only a combat in progress stops a rest
  - Reason: in the four-player videogame playtest Nil was left at 1 life in the middle of the Font Negra with no way to heal: every rest said «No es pot descansar enmig d'un combat» although no combat was on, while the sims always counted one short rest per dungeon

- **2026-11-04 · Mechanics 5 · Changed** · #848
  - Changes: the party bot weighs a blow on a boss that summons help twice as much, so it strikes the summoner instead of its endless summons
  - Reason: answer 729 A, gross mistake 6, found probing the Pont Vell: in lost fights the party struck the cubs 36–56 times and the Llop alfa 4–7. Pont Vell sims: rebuilt party 75% → 96%, the playtest's first party 22% → 82%, reference 100%

- **2026-11-04 · Mechanics 5 · Changed** · #847
  - Changes: before a narrow pass, a party bot fighter with no blow to strike waits at its mouth while the near foes are all coming to it, until round 8
  - Reason: answer 729 A, gross mistake 3 (Marc: «si hi ha un pont, faran que sigui l'oponent el que quedi bloquejat»); Pont Vell sims unchanged (reference 100%, rebuilt 75%), since the simulated fights start with the party at the map's entrance

- **2026-11-04 · Mechanics 5 · Changed** · #846
  - Changes: the healer bot heals the mate most in need first (weighed by the share of life missing), and the sturdiest mate a fifth more
  - Reason: answer 729 A, gross mistake 5; Pont Vell sims: reference party 97% → 100%, rebuilt party 71% → 75%

- **2026-11-04 · Mechanics 5 · Changed** · #845
  - Changes: walking toward the foes without a blow to strike, a back-line party bot fighter (a healer, or one whose weapons all reach 3 tiles or more) stays no nearer to them than the nearest front-line mate, so the melee fighters lead
  - Reason: answer 729 A, gross mistake 1 (the tank goes first); Pont Vell sims: reference party 96% → 97%, rebuilt party 70% → 71%. Measured by role, not life: by life the reference healer (14) led and the Cementiri de l'Ermita guild boss fell to 30%; by role it stays at 60%. The Cova dels Ratpenats room ratings are now measured over 200 fights, like the game's own estimate: over 20 the upper room flickered into easy (it is normal, 12% fall chance)

- **2026-11-04 · Mechanics 5 · Changed** · #844
  - Changes: the party bot gives the front to a sturdier mate (a frailer fighter beside a foe, with a mate 3 life sturdier behind, strikes and steps back past it), and a healer heals a mate before itself when both miss as much
  - Reason: answer 728 A; in the videogame playtest Nil, the tank, never reached a wolf on the narrow Pont Vell while the healer took the hits and healed only himself. Pont Vell sims: the playtest's first party 17% → 35%, reference party 95% → 96%, rebuilt party 70% (unchanged)

- **2026-11-04 · Mechanics · Added** · #841
  - Changes: when the party falls a second time in a row at the same map, Quim's advice is to go and grow elsewhere (other quests and roads, better gems and weapons) and come back stronger; the master's wipe card keeps the map for it
  - Reason: answer 725 C, after the four-player videogame playtest lost the Pont Vell three times and each wipe left the party weaker

- **2026-11-04 · Mechanics · Fixed** · #840
  - Changes: after a wipe, Quim's card first says what happened: each one lost a gem from the sheet and part of the coins (less life if the gem gave life), they are at 1 life and should rest before trying again; then his advice
  - Reason: in the four-player videogame playtest the party went back to the Pont Vell at 1 life three times; nothing told them to rest or why their life had dropped

- **2026-11-04 · Mechanics 5 · Fixed** · #836
  - Changes: a warned blow's push on a big boss starts from the tile of its body nearest to whoever is struck, so the Engolidor's wave throws everyone straight away from it instead of slanting them away from its top-left corner
  - Reason: found while reviewing the boss stack before merging; the same lopsidedness #827 fixed for rings

- **2026-11-03 · Mechanics 5 · Added** · #833
  - Changes: a boss form can be **exposed**: it takes double harm from every blow while it has that form; tapping it and the bestiary say so
  - Reason: answer 710 A, for the Cor de la Vena's overload («3 esclats cada 2 rondes, però el Cor rep el doble de mal»)

- **2026-11-03 · Mechanics 5 · Added** · #832
  - Changes: a fourth fight device, the **cristall de la Vena**: blue shards that shine until someone beside them smashes them, spending the action. It shields a boss and silences its warnings like the other devices
  - Reason: answer 710 A, for the Cor de la Vena's first phase («escut de cristalls de la Vena»)

- **2026-11-03 · Mechanics 5 · Added** · #831
  - Changes: a warned boss blow can leave ground where it fell for 2 rounds (`leaves`: fire, rubble, ice or smoke), the same marks the weapon traits leave; the bestiary says which
  - Reason: answer 715 A (lingering ground in the last phase of the Engolidor and the Cor de la Vena), so the room shrinks and stepping aside gets harder

- **2026-11-03 · Mechanics 5 · Added** · #830
  - Changes: a warned area blow can pull whoever it strikes toward the boss (`pull`, 1 to 6 tiles), and the push of the toll now works for every area kind. The bestiary tells both
  - Reason: answers 711 A and 715 A (pulls drag the party into the next marked blow), for the Engolidor's whirlpool and the Cor de la Vena's pull (709 A, 710 A)

- **2026-11-03 · Mechanics 5 · Added** · #829
  - Changes: a seventh kind of warned boss attack, the **flood**: every tile within its reach except those touching the boss, so the only safe place is against it. The log and the bestiary describe it
  - Reason: answer 715 A (few safe tiles, so stepping aside is not enough), for the Engolidor's wave (709 A)

- **2026-11-03 · Mechanics 5 · Added** · #828
  - Changes: a sixth kind of warned boss attack, the **cross**: four straight lines from the boss up to its reach or a wall, two tiles wide for a 2×2 boss. The log and the bestiary describe it
  - Reason: answer 711 A, for the Cor de la Vena's second phase (710 A); Marc: «necessitem més mecàniques d'àrea»

- **2026-11-03 · Mechanics 5 · Fixed** · #827
  - Changes: a big boss's warned ring and toll reach from every tile it covers, not from its top-left corner
  - Reason: the Engolidor and the Cor de la Vena (2×2) get warned attacks next (answers 709 A and 710 A); their rings would have been lopsided

- **2026-11-03 · Mechanics 5 · Added** · #820
  - Changes: a warned attack can carry its own line (`says`), which the log shows instead of the kind's warning
  - Reason: with the dungeon bosses getting boss rules (699 A) and new area attacks, a blast from the Capatàs, the Engolidor or the Cor de la Vena should not all read the same

- **2026-11-03 · Mechanics 5 · Added** · #819
  - Changes: a fifth warned attack, the **blast**: up to three squares around where most of the party stands together, wherever they are on the map
  - Reason: Marc: «necessitem més mecàniques d'àrea i més fases, sobretot pels bosses més importants»; the Capatàs's cave-in (702 A) and the Engolidor's and the Cor de la Vena's phases will use it

- **2026-11-03 · Mechanics 5 · Added** · #837
  - Changes: a boss's warned attack can be a list of up to three, used in turn, each with its own wait; a warning keeps the attack it was placed with
  - Reason: Marc (after 699–708): «necessitem més mecàniques d'àrea i més fases, sobretot pels bosses més importants com l'engolidor i el cor de la vena»; a phase can now alternate two area attacks

- **2026-11-03 · Mechanics 6 · Changed** · #816
  - Changes: a map is left out of a place's progress when its only foes are what guild missions ask to beat, instead of when they are all bosses
  - Reason: Marc wants the dungeon bosses (the Engolidor and the rest) to count as bosses; with the old rule, the Engolidor's lake would have dropped out of the Mina Vella's progress as soon as he had boss rules

## Content

- **2026-11-08 · Content 3 · Changed** · #953
  - Changes: every form of the *Cor de la Vena* has 40 health and 4 less damage (was 13 and 3 less); the reed twins 1 less damage; the gorge eagle 3 more damage and 10 more health
  - Reason: answer 810; with forms of 13 health the party that plays the valley through beat the blue reference party in the Vena, so the two targets clashed; now the blue party clears it 77% and the valley party 41%, and every `npm run balance` check passes

- **2026-11-08 · Content · Changed** · #952
  - Changes: realistic reference parties (seasoned: green weapons for every role and green gems in every slot; veteran: two blue gems each) and content tuned to the targets again: stone spider, the *Engolidor*, the Order's lake, the quartz guardian and the *Cor de la Vena*; arena challenge 5 (four fighters, five veterans, three alphas); the guild bosses: the mill boar (+3 damage, +16 health), the bat mother (one bat at a time), the hermitage guardian (+3 damage, +12 health), the gorge eagle (+1 damage, +4 health)
  - Reason: answer 807 A; with initiative kept and four d5 the stronger side wins more often, so most targets were off; the balance lab now has arena and guild tables too

- **2026-11-08 · Content 5 · Fixed** · #938
  - Changes: arena challenge 9 has five purple veterans and four fighters (was six and three) and challenge 10 five veterans with the champion (was four)
  - Reason: with the reviewed bots challenge 9 was harder than the champion's (58% against 68% for the all-purple party); now 96%, 78%, 66% and 49% from 7 to 10

- **2026-11-08 · Content 3 · Changed** · #937
  - Changes: new dungeon targets (Font Negra 80–100% for the starting party; Cova dels Ratpenats 30–60% starting, 85%+ seasoned; both Mina Vella endings 30–60% seasoned, 60–85% veteran; Vena Blava 60–85% with blues) in `npm run balance`; the stone spider 16 → 14 health, the *Engolidor*'s forms 60 → 54, one more soldier and crossbowman at the Order's lake, and the *Cor de la Vena*'s forms 30 → 26 health, 3 less damage and a ring of shards of 3
  - Reason: answers 796–801 A; after the bot review and the weapon changes the Cova was 20% for the starting party, the Order's ending far easier than the Engolidor's (92% against 42% seasoned), and the Vena Blava 22% with blues

- **2026-11-08 · Content · Changed** · #934
  - Changes: every healing staff has 2 less base attack, 1 at least (pilgrim 2 → 1, iron 3 → 1, green blessed 4 → 2, oak 4 → 2, dawn 5 → 3, elder 5 → 3, purple blessed 6 → 4)
  - Reason: answer 794 C; a healing staff should be a very mediocre weapon to strike with, so carrying many of them costs damage (they hit only 1 less than a sword of their rarity)

- **2026-11-08 · Content · Changed** · #932
  - Changes: the green strong bow's base attack 3 → 1 and the green duel blade's 4 → 3; *Glop de cura* waits a turn between uses (cooldown 1) on the dawn, elder and purple blessed staffs
  - Reason: balance lab cycles 5–7 (60 runs a case): the strong bow carried by everyone was +43 points over the reference party in the Mina Vella, the duel blade +23, and the dawn staff healed 5 every turn without limit; after the change each is within 15 points, except the dawn staff in the Vena Blava (its revive, asked separately)

- **2026-11-08 · Content · Changed** · #931
  - Changes: every bow and crossbow has 1 less base attack (the hunting bow 2 → 1, the eagle bow 5 → 4, the siege crossbows 7 → 6 and 8 → 7, and so on)
  - Reason: answer 789 A; the balance lab found a bow carried as a second weapon was the best choice for everyone at every rarity; the weapons that still stand out will be tuned one by one

- **2026-11-07 · Content 3 · Fixed** · #920
  - Changes: the corridor into the Vena Blava's side room is two tiles wide (rows 12 and 13, from 20 to 24)
  - Reason: as for the quartz room (answer 778 A); the side room's 2×2 Fus could not leave its room, and half the simulated fights ended at round 30 with Berta poking it from the one-tile corridor

- **2026-11-06 · Content 3 · Fixed** · #918
  - Changes: the Vena Blava's quartz room door is two tiles wide (19, 3 and 19, 4)
  - Reason: answer 778 A; the bot review found the 2×2 Fus could not pass the one-tile door, so a healer could shoot it from the other side without any risk

- **2026-11-06 · Content 3 · Changed** · #909
  - Changes: the Engolidor del remolí's whirlpool does 5 instead of 2
  - Reason: answer 765; a warned attack that hurts so little is not worth dodging, and the simulated party lost whole turns sheltering from 2

- **2026-11-06 · Content 3 · Changed** · #905
  - Changes: the Engolidor's three forms have 60 health instead of 36, so each lasts about 3 rounds of a party of four
  - Reason: answer 759 A; in the playtest the party felled it in 5 rounds and its forms barely showed

- **2026-11-06 · Content 3 · Changed** · #904
  - Changes: *Engolida* hurts 3 as well as pulling (a push or pull gem now hurts by its damage bonus); the party's Llengua de l'Engolidor gets it too
  - Reason: answer 762 A; in the playtest the Engolidor's pull on Berta did no harm, one of its four turns lost

- **2026-11-05 · Content 2 · Added** · #899
  - Changes: Quim tells the party about the guilds' board and the arena once the first quest is done
  - Reason: answer 754 B; in the playtest the party never tried the guilds nor the arena, and nothing in the game pointed to them

- **2026-11-05 · Content · Fixed** · #883
  - Changes: the Font Negra step «Trobar el camí que esquiva els bocs» ticks inside the secret tunnel (30, 8) instead of on a niche of the bucks' corridor (29, 3)
  - Reason: in the playtest the party took the tunnel and beat the old buck, and the step stayed unticked: it could only tick by walking the corridor it tells you to avoid

- **2026-11-05 · Content · Changed** · #880
  - Changes: Pere says the Pont Vell is crossed two by two; Tomàs speaks of «unes quantes» goats and, once the meadow is clear, thanks the party before it hands the quest in instead of repeating his first line
  - Reason: answer 742 A and Marc's «la frase si vols ho podem millorar» after the playtest

- **2026-11-05 · Content · Changed** · #863
  - Changes: the Font Negra's secret tunnel runs one row lower (door at 24, 8, tunnel to 36, 8), with two rows of rock between it and the bucks' corridor
  - Reason: Marc, after the videogame playtest: the tunnel lay right under the corridor's wall and looked out of place

- **2026-11-03 · Content 3 · Changed** · #835
  - Changes: the *Cor de la Vena* is a boss in three phases: **L'escut** (two *Cristalls de la Vena* in its hall shield it until smashed; a warned ring of shards), **El pols** at 60% (a warned cross over the hall alternating with a warned pull toward it, and an *Espurna blava* every fifth round) and **La sobrecàrrega** at 25% (three warned blasts that leave burning ground, but it is exposed and takes double harm). It has 30 less health in every form
  - Reason: answers 710 A, 713 A and 715 A; Marc: «el boss engolidor i la vena han de tenir fases diferenciades amb mecàniques a cada fase»
  - Observations: the valley played through (6 journeys × 20 runs): the Vena Blava 72% → 58%, back inside the journey test's 30–65% (it failed at 72%). With three crystals and the old health it fell to 7%; a wisp every third round, 32%

- **2026-11-03 · Content 3 · Changed** · #834
  - Changes: the *Engolidor* is a boss in three phases, each with warned area blows: **L'aigua** (a wave around it, safe only clinging to it or far away, alternating with a tongue that pulls), **El sostre** at 60% (two falling stones and the wave, and a *Cria de l'Engolidor* every fourth round) and **El remolí** at 30% (a whirlpool over the whole cave that pulls, the rocks shelter, then a bite around it that leaves rubble). It has 6 less health in every form
  - Reason: answers 709 A, 712 A and 715 A; Marc: «el boss engolidor i la vena han de tenir fases diferenciades amb mecàniques a cada fase»
  - Observations: the lake alone (80 runs): start 88% → 38%, seasoned 100% → 75%, veteran 100% → 81%; the whole Mina Vella (40 runs) 13 / 95 / 100% → 5 / 73 / 75%. A wave over the whole cave killed almost every party (seasoned 8%), since far characters cannot reach the boss in one move, so the wave reaches 4 tiles

- **2026-11-03 · Content 2 · Changed** · #826
  - Changes: the bucks are no longer stunned when their warned charge runs into rock; a dodged buck just stops at the wall. Warned lanes can be `steady`, and the bestiary says so. The goats' and the book's lines say the bucks are not stunned
  - Reason: answer 714 A, Marc: «no és un error, hi ha un passadís secret per evitar-los»

- **2026-11-03 · Content 7 · Changed** · #825
  - Changes: the *Cap de colla* of the bandits' hideout is a boss: at half health he becomes the *Cap de colla acorralat*, who whistles two bandits in every sixth round, never more than two of his standing
  - Reason: answers 699 A and 707 A
  - Observations: the hideout (40 runs): start 83% → 73%, seasoned 98%, veteran 100% → 98%. A whistle every third round took the start to 55%

- **2026-11-03 · Content 3 · Changed** · #824
  - Changes: the *Llop alfa* is a boss: every third round he howls a wolf cub in, never more than two of his standing
  - Reason: answers 699 A and 706 A
  - Observations: the Pont Vell (40 runs): start 100% → 98% (health lost 23% → 33%), seasoned and veteran 100%. The arena, with the captain's warned rush too: challenge 5 seasoned 8% → 3%, valley 95% → 88%; challenge 6 valley 80% → 83%; the rest unchanged

- **2026-11-03 · Content 3 · Changed** · #823
  - Changes: the *Aranya mare* is a boss: every fourth round she calls a stone spider, one at a time; she loses her extra 5 health and 1 damage
  - Reason: answers 699 A and 704 A; calling every third round with two at once made her nest far harder (start 93% → 23%), so the calls are slower and she is weaker (708 A: keep the difficulty)
  - Observations: her nest (40 runs): start 93% → 80%, seasoned and veteran 100%; the whole Cova dels Ratpenats 60 / 98 / 98% → 45 / 100 / 100%

- **2026-11-03 · Content 3 · Changed** · #822
  - Changes: the *Capità de l'Ordre* is a boss: every third round he warns a shield rush, a lane of 5 tiles and 4 damage that stuns him if he runs into rock; his unwarned shield rush is gone
  - Reason: answers 699 A and 703 A
  - Observations: the Order's lake (40 runs): start 35% → 38%, seasoned 100%, veteran 100% → 98%; the whole run with the Order 0 / 100 / 100% → 0 / 88 / 100%, with the foreman's cave-in

- **2026-11-03 · Content 3 · Changed** · #821
  - Changes: the foreman (*Capatàs*) of the Mina Vella is a boss: every third round he warns a cave-in, a blast of reach 1 and 5 damage where the party stands closest, which also hurts his own dead. Warned blows can now strike both sides (`everyone`)
  - Reason: answers 699 A and 702 A
  - Observations: his chamber (40 runs): start 100% → 98%, seasoned and veteran 100%; the whole Mina Vella 13 / 100 / 100% → 13 / 95 / 100%

- **2026-11-03 · Content 2 · Changed** · #818
  - Changes: the bucks (*Boc*, green and blue) warn their charge: they mark their lane at the end of their turn and run it at the next, 12 and 14 damage; a buck that hits rock is stunned. They have 8 and 12 more health. The goat's *Banyada* stays unwarned
  - Reason: answer 705 A and Marc: «Estaria bé que els bocs normals també avisessin de l'envestida. Els bocs no queden atordits si impacten una paret»: the bot never charged into rock and an unwarned charge could not be dodged, so no buck was ever stunned
  - Observations: simulated Font Negra fight (40 runs): start 45% → 60%, seasoned 93% → 95%, since the bots dodge every warned lane; El pas de l'avenc unchanged (seasoned 73% → 75%)

## Screens

- **2026-11-08 · Screens 6 · Added** · #949
  - Changes: the map editor has a *Nom del mapa* field that renames the map
  - Reason: answer 804 A; the game could rename a map (`renameMap`) but no screen offered it

- **2026-11-05 · Screens 7 · Added** · #897
  - Changes: every exit the party can see is named on the map: «🚪 Sortida» for the way out, «➜» and the map's name for stairs and doors
  - Reason: in the playtest the party found no way out of the Mina Vella but «Acabar l'exploració», and could not tell where the stair down to the Engolidor's lake was

- **2026-11-05 · Screens 7 · Changed** · #896
  - Changes: «Heu trobat» is titled «Heu trobat (per a tot el grup)» and its hint says whoever takes a piece keeps it
  - Reason: answer 753 A; in the playtest each player thought the find shown in every sheet was their own, and pieces seemed to vanish when a mate took them

- **2026-11-05 · Screens 7 · Changed** · #895
  - Changes: tapping a mate on the map while exploring shows their card instead of switching the character the player carries; only the party chips switch it
  - Reason: answer 751 A; in every playtest run a tap to focus the map switched the carried character without warning and the next steps moved someone else

- **2026-11-05 · Screens 7 · Added** · #894
  - Changes: a dungeon's rest room is drawn on the map with a warm frame, a small campfire and the label «🔥 Sala de descans»
  - Reason: answer 750; in the playtest the party took the deserters' camp at the Mina Vella's entrance for the rest room and could not rest

- **2026-11-05 · Screens 4 · Added** · #892
  - Changes: every coin's icon shows its value as a number inside the coin
  - Reason: answer 748 A; in the playtest nobody could tell what each coin was worth, and banks filled up with coins that could have been merged or spent

- **2026-11-05 · Screens 1 · Added** · #887
  - Changes: a first-time hint when a player's bank is full for the first time: the Marxant sells bigger banks and carts for the group, and a merging device joins repeated pieces into a rarer one
  - Reason: answer 743 A; in the playtest every bank filled up and the party threw rewards away instead of buying more room

- **2026-11-05 · Screens · Fixed** · #881
  - Changes: a new rest card closes the one still open, so only the latest rest shows
  - Reason: in the playtest every rest left its card in each player's tab, piled over the sheet

- **2026-11-05 · Screens · Fixed** · #876
  - Changes: with the food bag full, buying food at a shop or from Quim is greyed and says *La bossa de menjar és plena*; shop food says *Va a la bossa de menjar (1/2)*; the food glossary says food only goes in the bag
  - Reason: Marc: «assegurem que les indicacions del menjar tenen sentit (no podem comprar si el banc de menjar està ple etc)»

- **2026-11-05 · Screens · Added** · #867
  - Changes: in *Heu trobat*, a greyed *Al banc* or *Posar-hi* says why for a few seconds when pressed or hovered (the bank is full, or the piece taken off would not fit)
  - Reason: in the videogame playtest the buttons were greyed with no reason, and the hint suggested equipping would work; Marc: a short note, without cluttering the screen

- **2026-11-05 · Screens 1 · Added** · #860
  - Changes: a first-time hint when the party votes to leave a place whose foes are still standing: *🚪 Marxeu sense acabar*, their foes will be back whole and what was taken stays; the *Heu trobat* hint no longer speaks of throwing pieces away
  - Reason: answer 734 B (once, like the tutorials), after the videogame playtest where the party left the Font Negra to rest and nothing told them the dungeon would fill again

- **2026-11-04 · Screens 7 · Added** · #855
  - Changes: walking into a purple thing that cannot be used now (a found hanging rock while exploring, an exit closed by a missing quest) flashes *🔒 Ara no està disponible: requereix…*
  - Reason: Marc, after the videogame playtest: Nil stood on a found hanging rock in the Font Negra and nothing told the players it only falls in a combat

- **2026-11-04 · Screens 7 · Fixed** · #852
  - Changes: a combat begun while exploring shows its own rounds from *Ronda 1*; the game keeps its own count for the effects that last until a round
  - Reason: answer 733 A; in the videogame playtest the second combat in the Font Negra began at «Ronda 11»

- **2026-11-04 · Screens · Fixed** · #843
  - Changes: while exploring, each player carries their own character until they tap another one, instead of the first of the party
  - Reason: in the four-player videogame playtest every tab said «Portes Nil» and players walked Nil by mistake

- **2026-11-04 · Screens 3 · Added** · #842
  - Changes: the character creator offers four recommended builds (tank, healer, melee, ranged) that fill the six slots and the weapon in one tap, and warns when a finished character has 8 life or less
  - Reason: answer 726 A, after the four-player videogame playtest built characters with four equal gems and 8 life

## ArtAndAudio

- **2026-11-05 · ArtAndAudio · Fixed** · #862
  - Changes: a found secret passage is drawn as a dark tunnel floor; only its entrance shows a door
  - Reason: Marc, after the videogame playtest: every tile of the Font Negra's tunnel showed an open door, and in a row they looked like mine carts with nothing telling it was walkable

## Platforms

- **2026-11-08 · Platforms · Changed** · #951
  - Changes: what the automatic master does next (admit, open a due decision, start the fight, close it with its loot, roll initiative, play the foes) is decided in one place, `masterDue` in `core/online/machine.ts`; the server and the game played alone (`ui/director.ts`) both ask it
  - Reason: answer 806 A; the two had their own copies of the same order of checks, and the one played alone did not leave exploring alone as the server does

- **2026-11-04 · Platforms · Fixed** · #849
  - Changes: in a videogame campaign, when a player's action makes the server's next queued step refused (a foe's turn played in steps with pauses), the server plans again from the new state instead of standing still
  - Reason: in the four-player videogame playtest the fight stopped at «Cal tirar iniciativa per començar la ronda» with no button for anyone; any later action woke it

- **2026-11-04 · Platforms 2.2 · Fixed** · #839
  - Changes: in the videogame the server seats each player on their own character instead of the campaign's selected one (Nil), and the character a player picks to carry reaches the server, so every player's own votes count
  - Reason: four-player playtest: prova2–4 could not vote to leave the merchant's map, and every tab started «Portes Nil»
