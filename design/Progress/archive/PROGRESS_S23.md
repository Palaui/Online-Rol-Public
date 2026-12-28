# Progress: S 23 · Mounts and food

Entries of season 23, by area, newest first in each. Each area's GDD is linked from [GDD_Index](../../GDD/GDD_Index.md).

## General

- **2026-11-03 · General · Added** · #808
  - Changes: `design/Playtests/` for playtest plans, and the plan for Thursday 2026-11-05: chapter 1 in the videogame straight through and at the table in three segments plus extras, with personas, clarity ratings, pacing, fun proxies and the S 23 checklist
  - Reason: Marc: «preparem-ne una per al dijous on hi haurà reset de tokens… que sigui completable en nivell videojoc i en nivell rol»; browser runs are costly, so the plan spends them only where sims and tests cannot answer

## Mechanics

- **2026-11-03 · Mechanics 4 · Fixed** · #811
  - Changes: when the last step done is talking to the quest's giver, the log says *Ja podeu cobrar la recompensa* instead of telling the party to go back to the giver
  - Reason: the four-player playtest: «Torneu a parlar amb qui us la va encarregar» showed while the party was already talking to Tomàs

- **2026-11-03 · Mechanics 6 · Changed** · #809
  - Changes: *Anar-hi* asks first (*Vols moure el grup a…?* for the master and in the videogame); at the table a player's *Sí* opens a travel vote, *Nil proposa anar a…*, with the proposer's vote already *Acceptar*. The party goes when more than half accept; a tie refuses; the master can settle it
  - Reason: Marc: «si un jugador apreta una localització legal, surt un prompt preguntant si hi vol anar i si diu que sí, s'obre una votació… amb el vot del jugador concret ja posat a acceptar, els altres poden refusar, si hi ha empat es refusa. Amb el màster o videojoc, el prompt diu: vols moure el grup a…?»
  - Observations: refines the previous entry, where a player at the table moved the party alone

- **2026-11-03 · Mechanics 6 · Changed** · #807
  - Changes: in role mode players can send the party to a place from its card and vote at the stops of a route, as in the videogame; the master can still answer a stop for everyone and keeps moving the party without travelling
  - Reason: Marc: «en rol, els jugadors han de poder decidir on anar també mentre estigui disponible, com en el videojoc»; in the four-player playtest Quim told the players to head for the Prat and they had no way to

- **2026-11-03 · Mechanics 3 · Fixed** · #805
  - Changes: a simulated fight that runs out of rounds is won when the only foes left are hidden ones nobody has met
  - Reason: answer 696; in the Cripta de les Campanes a quarter of the "lost" fights were the party, boss beaten, timing out with a hidden lamp bearer in another room, so the boss looked harder than it is
  - Observations: `npm run balance`: the bell soul (seasoned) 38% → 47%, the eagle 92% (above the 85% bound; retuned in the next PR); the bat cave's hidden spiders are still met and fought

- **2026-11-03 · Mechanics 6 · Added** · #803
  - Changes: a marching order on the sheet, best defended first by default and changed with ↑ and ↓; arriving to explore a map, the first of the march stands furthest in
  - Reason: answer 692 A; in the four-player playtest the tank arrived last on the Pont Vell's narrow bridge and the weakest fell first

- **2026-11-03 · Mechanics 4 · Added** · #801
  - Changes: out of combat, a character can give any bank piece, coins included, to a mate with a free slot, from the piece's card
  - Reason: answer 694; the four-player playtest could not gather 4 coins for the cart or the inn

- **2026-11-03 · Mechanics 5 · Changed** · #798
  - Changes: a hurt foe that flees does so for two of its turns at most, then turns back and fights to the end
  - Reason: Marc, after the four-player playtest: wolves and a buck fled forever and a slow tank could never end the fight (60 rounds at the Pont Vell)
  - Observations: `npm run balance`: decent and expert parties unchanged (chapter 100%); the weak party now always clears the Pont Vell (was 85%), and the Font Negra drops to 67% (was 81%) because hurt goats come back. The guild graveyard test failed already before.

- **2026-11-03 · Mechanics 4 · Fixed** · #794
  - Changes: the mount badge on the world map sits smaller, under the flag's cloth, away from the place's pin
  - Reason: four-player playtest: the cart badge covered the Font Negra's pin

- **2026-11-03 · Mechanics 5 · Fixed** · #791
  - Changes: when the master ends a fight with foes still standing, the log says *El màster acaba el combat a …* instead of a victory
  - Reason: four-player playtest: ending the stalled Font Negra fight logged «Victòria» with a foe alive and two characters down

- **2026-11-03 · Mechanics 5.16 · Fixed** · #790
  - Changes: striking first wakes every foe of the struck one's room besides those that see the party
  - Reason: four-player playtest: after #764 only one of the meadow's four goats joined; a room (walls and doors) is the right limit, the Font Negra's other rooms still keep resting

- **2026-11-03 · Mechanics 4 · Added** · #788
  - Changes: rations from the road and home: the travelling merchant sells four at 1, each trail's chest holds two, and the Racó garden's *L'hort* gives one a day
  - Reason: answer 670 A

- **2026-11-03 · Mechanics 4 · Added** · #786
  - Changes: the Racó kitchen cooks rations and three green meals that keep the party fed longer and give a bonus while they last: *Escudella* (18 h, +2 health), *Coca de recapte* (16 h, +1 initiative), *Mel i mató* (24 h, +1 perception); stats now follow hunger and meals even when a character itself has not changed
  - Reason: answers 680 A and 686 A (meals never spoil, their price is the slot; the bonus lasts while the meal does)

- **2026-11-03 · Mechanics 4 · Added** · #785
  - Changes: the book has a *Muntures* chapter: the master sees every mount and makes or edits them; players see the ones they own with their tier
  - Reason: answer 682 A, mounts are world content the master edits like gems

- **2026-11-03 · Mechanics 4 · Added** · #784
  - Changes: scenes can give a mount at a tier; finding one shows a card, and finding one the party already has shows the old and the kept stats side by side, keeping the higher tier
  - Reason: Marc: «si trobem una montura que ja tenim, el grup es queda la millor automàticament i se li informa amb dues targetes»

- **2026-11-03 · Mechanics 4 · Added** · #783
  - Changes: in the Racó the party can ride another of its mounts (*🐴 L'estable del Racó* on the sheet); each mount keeps its own saddlebags
  - Reason: answer 672 A

- **2026-11-03 · Mechanics 4 · Added** · #781
  - Changes: the world map's bar shows a 🍞 meter of the meal left, saying the hours left or that the party is hungry, red then
  - Reason: answer 667 A, Marc: «una barra en el mapamundi ho mostra»

- **2026-11-03 · Mechanics 4 · Added** · #780
  - Changes: food: a new gem kind with the *Ració de viatge* (1 white coin at the Marxant or from Quim); the party eats one every 12 hours away from home, taken by itself from the mount's bank first; free at a tavern's village or city and in the Racó; hungry without food: −3 to precision, initiative and perception and no healing on rests; a player can eat a piece now
  - Reason: S 23 theme, answers 666 B, 667 A, 668 (−3), 669 B, 670 A, 678 A, 679 A
  - Observations: the hunger bar on the world map, the Racó kitchen's meals and food from road meetings come next

- **2026-11-03 · Mechanics 5.16 · Fixed** · #778
  - Changes: in the round after a surprise attack, the turn order shows a ⚡ between the party and the foes, saying the party goes first that round
  - Reason: chapter 1 playtest: after a surprise, «17 Palaui» before «21 C1» looked like a sorting bug

- **2026-11-03 · Mechanics 6 · Fixed** · #777
  - Changes: the hermitage is sheltered, so rain no longer falls inside the church; the backdrop behind windows and dialogs is darker, so the weather no longer shows through them
  - Reason: chapter 1 playtest: rain fell inside the church and over the dialog backdrops

- **2026-11-03 · Mechanics 6 · Fixed** · #776
  - Changes: a map can have an entry tile where the party starts exploring; the hermitage's is in the nave, five rows from its exit sign
  - Reason: chapter 1 playtest: the party started beside the hermitage's exit, so the first step opened *Tornar al camí?*, under the log button

- **2026-11-03 · Mechanics 6 · Fixed** · #773
  - Changes: the master's *Camins* section says how many road meeting maps there are and how many paths leave from here, the ones listed below
  - Reason: chapter 1 playtest: «Hi ha 8 mapes de camí» above a list of 15 paths looked wrong

- **2026-11-03 · Mechanics 6 · Fixed** · #772
  - Changes: with an exploration open, the travel button says that going there ends it; the place's note about the open exploration now only speaks of exploring another map
  - Reason: chapter 1 playtest: the place said «tanca-la per explorar un altre mapa» beside an *Anar-hi* that worked, which read as if travel were blocked

- **2026-11-03 · Mechanics 4 · Added** · #769
  - Changes: the party's flag on the world map carries the ridden mount's icon on a round badge
  - Reason: answer 674, Marc: «cada montura té una icona diferent i es veu al mapamundi com la party»

- **2026-11-03 · Mechanics 6 · Added** · #768
  - Changes: travelling a path takes its time divided by the ridden mount's speed when the mount rides that path's ground, at walking pace otherwise; the route cards and the quickest route show it
  - Reason: S 23 mounts (answers 666–686, 683 B: the mount goes along at walking pace where it cannot ride)

- **2026-11-03 · Mechanics 4 · Changed** · #766
  - Changes: a reward's weapon goes into an empty weapon slot and a passive gem into an empty passive slot when there is one; only the rest needs room in the bank
  - Reason: answer 687 A; the chapter 1 playtest got three rewards stuck with a full bank of coins and an empty second weapon slot

- **2026-11-03 · Mechanics 6 · Fixed** · #765
  - Changes: a scene after a quest waits until the party is at its place; people's lines can hang on a finished quest or on the step to do, besides decisions; Rosa thanks the party once Jaume is home, Fra Simó answers the letter, Ferran stops offering the deal once the group chose; reaching the Vena Blava by the road ticks going down the well
  - Reason: chapter 1 playtest: the council began at the mine, the letter had no answer, Rosa and Ferran said stale things, and the Vena Blava road left *La porta dels Teixidors* stuck at its first step

- **2026-11-03 · Mechanics 5.16 · Fixed** · #764
  - Changes: striking a foe from an exploration starts the fight only with the foes around, as when they see the party; the rest of the map keeps resting
  - Reason: found by the chapter 1 playtest: hitting a goat at the Font Negra's entrance brought every foe of the dungeon into the initiative

- **2026-11-03 · Mechanics 4 · Added** · #763
  - Changes: mounts: world content with level, speed, bank, grounds and strength; the party owns mounts with a tier (0–3) and rides one, whose bank is the party bank; the carts are the first two mounts and old saves ride the cart they had; eight mounts in three levels; buying rides at once and carries over what fits; the sheet shows the ridden mount and its stats
  - Reason: S 23 theme, answers 666–686
  - Observations: travel speed, the stable, swapping at the Racó, the book editor, food and the world map icon come in the next PRs

- **2026-11-03 · Mechanics 4 · Added** · #762
  - Changes: reaching rank E+ with the guilds gives each character one purple family weapon, of any family they want; the guild board names it as the next prize from E
  - Reason: answer 663, Marc: «de la que vulguin»

- **2026-11-03 · Mechanics 6 · Added** · #761
  - Changes: every path has a ground, *Camí*, *Camp a través* or *Muntanya*, worked out from the world tiles its road crosses and the places it joins; the master can set another beside the path's time or go back to the worked out one
  - Reason: answer 681 A, the first piece of the mounts (each mount rides some grounds at its speed)

- **2026-11-03 · Mechanics 4 · Added** · #758
  - Changes: the guild rank card (board and guild shop) names the next rank with a prize and what it brings: family weapon colour and Racó rooms
  - Reason: Marc: «que en el butlletí de missions de gremi puguin veure el premi de la següent recompensa de rang»

- **2026-11-03 · Mechanics 5 · Added** · #757
  - Changes: the bot plays the odd skills: *Marcar* on unmarked foes (worth more with more mates standing), *Il·luminar* where it knows a foe is hidden, *Provocar* on a foe beside a mate more hurt than itself, *Canviar de lloc* to pull a mate below 40% health out of a foe's reach
  - Reason: answer 653 A, so the videogame and automatic foes use the odd pieces

- **2026-11-03 · Mechanics 4 · Added** · #755
  - Changes: reaching rank E with the guilds gives each character another blue family weapon to choose, among those they do not hold yet; a mission climbing past F+ and E at once gives both picks
  - Reason: answer 663, Marc: «escollir una altra de la família en blau i a E+ la lila»

- **2026-11-03 · Mechanics 5 · Changed** · #754
  - Changes: *Impacte vampíric* heals by its rarity, still once a round: 1 green, 2 blue, 3 purple
  - Reason: answer 664 A

- **2026-11-03 · Mechanics 5 · Changed** · #753
  - Changes: *Set* is now *Impacte vampíric* and heals its wielder at most 1 a round, ripostes included; *Canvi de lloc* only swaps with a mate in reach and in sight, never with a foe. The world file takes the server's base, which had moved with nothing else changed
  - Reason: answer 659 A, Marc accepted the six odd pieces with these two changes

## Content

- **2026-11-03 · Content 3 · Changed** · #806
  - Changes: the Ànima del Campaner has 40 health (was 50) and its toll hits for 4 (was 5); the Àliga del Congost has 50 health (was 45) and its dive hits for 11 (was 9)
  - Reason: answer 696 A; once simulated fights stopped waiting for unseen foes, a seasoned party won the bell soul 47% and the eagle 87–92%, outside the 50–85% band of the guild bosses
  - Observations: `npm run balance`: seasoned Guardià 65%, eagle 72%, bell soul 60%; starting-party bosses unchanged (65%, 57%, 73%)

- **2026-11-03 · Content 3 · Changed** · #804
  - Changes: the Guardià de l'Ermita has 52 health (was 60) in both phases; the Guardià desvetllat hits for 4 (was 5) and its ring for 5 (was 8)
  - Reason: answer 695 A (Marc: «ha de ser poderós, però no tant»); a seasoned party won only 38% of the times, below the 50–85% band of the guild bosses
  - Observations: `npm run balance`: the seasoned party now wins 65%. The ring alone (8 → 6) or the base damage alone changed little; the fights lost were long ones with the guardian at a third to half health. The test now stops at the Cripta de les Campanes (seasoned 38%), hidden until now behind the graveyard

- **2026-11-03 · Content 3 · Changed** · #802
  - Changes: the whole goat family has −10 initiative at every tier (the old buck too), and only their charges carry precision, raised to +12, so against a starting party they almost never miss
  - Reason: Marc: «les cabres no tenen cada cop més iniciativa, −10 constant a la família; la precisió només a l'envestida, però aquesta no hauria de fallar quasi quasi mai contra jugadors de nivell baix»
  - Observations: `npm run balance`: weak Font Negra 71%, decent chapter 100%, expert 100%. The Vena Blava figures swing from run to run (decent 63%, 52%, 33% across today's runs; the journey test 77%, 72%), so they are noise from few runs; the guild graveyard test already failed

- **2026-11-03 · Content 3 · Changed** · #800
  - Changes: goats and bucks have −6 initiative and the old buck −4, so they nearly always act last; their charge keeps its very high precision
  - Reason: answer 691, Marc: the goats' mechanic is very high precision and very low, negative initiative, so players learn that enemy families have mechanics
  - Observations: `npm run balance`: weak party Font Negra 69%, decent chapter 98%, expert 100%. The journey test now gives the reference party 77% at the Vena Blava (bound 65%), from the changed rolls before it; the guild graveyard test already failed

- **2026-11-03 · Content 2 · Fixed** · #797
  - Changes: Tomàs speaks of the Font Negra once the meadow is clear, and thanks the party once the spring is done
  - Reason: four-player playtest: handing out the Font Negra he still spoke of the goats in the meadow

- **2026-11-03 · Content 7 · Added** · #789
  - Changes: a rare day meeting on wild roads with a wild horse that runs off after its third turn; beating it before then tames it into a *Cavall de la vall* at tier 1; monsters can now give a mount when beaten (`tames`)
  - Reason: answer 673 A (rarely, a wild horse tamed in a road meeting) and Marc's tiers: exploring brings better tiers than the stable

- **2026-11-03 · Content 2 · Added** · #787
  - Changes: *L'Estable del Riu*, half an hour from Riudarenes on the river: a painted 24×16 farm with a stable, a paddock and a yard, where *Bernat, el traginer* sells the valley's mounts (levels 1 and 2)
  - Reason: answer 673 A, Marc: «el estable és una exploració apartada al costat del riu molt a prop de Riudarenes»

- **2026-11-03 · Content 7 · Added** · #756
  - Changes: the *Quincallaire de nit*, a night meeting on any road that sells two of the six odd pieces each time (white ones at 2, green at 3) and a rumour; the first wins of arena challenges 2 to 7 give one odd piece each
  - Reason: answer 653 A, so the odd pieces can be had in play

## Screens

- **2026-11-03 · Screens 6 · Fixed** · #812
  - Changes: mount news waiting in the campaign (the two cards, old and new tier) shows as soon as a player opens the game, not only after the next change
  - Reason: the S 23 browser check: a player who joined after the news saw no cards until someone acted

- **2026-11-03 · Screens 6 · Fixed** · #810
  - Changes: an open place card redraws when the party moves, a fight starts or ends, or the place changes, so *Anar-hi* and the place's maps match where the party is
  - Reason: the four-player playtest: a player's open place panel went stale after the party moved

- **2026-11-03 · Screens 7 · Fixed** · #795
  - Changes: with a healing skill armed, the fight hint says that a fallen ally only stands with a revive skill or when the fight ends
  - Reason: four-player playtest: the healer could not pick a fallen ally and nothing said why (answer 629 B: only revive skills lift the fallen)

- **2026-11-03 · Screens 7 · Added** · #793
  - Changes: a refused step in a fight says why: rooted, stunned, no movement left this turn, or the tile is taken
  - Reason: four-player playtest: the archer's steps beside a wolf did nothing and nothing on screen said why

- **2026-11-03 · Screens 2 · Fixed** · #792
  - Changes: the reward window's *Peces per guardar* no longer counts a weapon or passive that goes into an empty slot
  - Reason: four-player playtest: with an empty weapon slot it said 3 pieces to keep when 2 went to the bank

- **2026-11-03 · Screens 1 · Fixed** · #782
  - Changes: at a table, Quim's first lesson tells the players that the master takes the party on the valley's map, instead of telling them to travel themselves
  - Reason: four-player playtest: players at a table have no travel button, yet Quim told them to open the map and go

- **2026-11-03 · Screens 4 · Fixed** · #779
  - Changes: world map names keep off the whole raised pin of every place (its head and badges), not only the square on its spot
  - Reason: chapter 1 playtest: the *Fita de la Vena* name covered the *Vena Blava* pin

- **2026-11-03 · Screens 8 · Fixed** · #774
  - Changes: a quest nobody gave (like *La porta dels Teixidors*) shows no *Ho encarrega:* line in the book, and its ready banner just says *⭐ Tots els passos fets!*
  - Reason: chapter 1 playtest: quest 7 showed an empty *Ho encarrega:*

- **2026-11-03 · Screens 1 · Fixed** · #771
  - Changes: at a table, the master closing a lesson of Quim or his advice after a wipe only hides it on the master's screen; each player still gets it until they close it. In the videogame one close is still for everyone
  - Reason: chapter 1 playtest: Quim's first lesson only ever showed on the master's tab, because the master's *D'acord* closed it for the players before they saw it

- **2026-11-03 · Screens 1 · Added** · #767
  - Changes: after *Ara no* on *⚔ Els han vist*, the master's bar on the map keeps *⚔ Començar el combat* while the foes still see the party
  - Reason: answer 688 A; in the chapter 1 playtest the foes froze after *Ara no* and the fight only began when a player struck

- **2026-11-03 · Screens 5 · Fixed** · #759
  - Changes: the fight hint says to walk with the joystick or the keys, a step per movement, instead of touching a golden tile, which no longer walks
  - Reason: found by the chapter 1 playtest (648 A): following the hint, tapping a tile in a fight did nothing

## ArtAndAudio

- **2026-11-03 · ArtAndAudio 4 · Fixed** · #799
  - Changes: carts and the covered wagon have drawn icons of period wooden carts instead of a shopping trolley and a tyre, on the sheet, the book, the shops, the cards and the world map
  - Reason: Marc: «per al carro has afegit la icona d'un carro de supermercat!!!!! Necessitem un carro de fusta de l'època!»

- **2026-11-03 · ArtAndAudio 4 · Fixed** · #775
  - Changes: a numbered foe whose look has no initials shows the first letter of its name with its number (*C1*, *B1*)
  - Reason: chapter 1 playtest: *Cabra 1* and *Boc 1* both wore a «1» badge

## Platforms

- **2026-11-03 · Platforms 2.2 · Fixed** · #796
  - Changes: on the server, a player's *Qui sóc?* lists only their own character
  - Reason: four-player playtest: it listed every character, and picking another did nothing

- **2026-11-03 · Platforms 2.2 · Fixed** · #770
  - Changes: on the server the master's tab never opens the character creator in role mode; a character without a player waits for the player the master adds
  - Reason: chapter 1 playtest: creating a new campaign opened *Creació de personatges* on the master's tab for its empty character

- **2026-11-03 · Platforms 4.2 · Added** · #752
  - Changes: the server keeps a campaign copy every 15 minutes of play (was every hour, the last 72), all of the last two days with play and the last of each of the 30 before; the master lists the copies on the campaign's page in *Partides* and goes back to one, keeping a copy of what it replaces
  - Reason: answer 650 A; Marc: «si pesa poc, podem fer que es facin més sovint, només mentre es juga»

- **2026-11-03 · Platforms 2.2 · Fixed** · #751
  - Changes: a player with no character yet, or waiting to be let in, can open *⚙ Opcions* again (to log out or report a problem); the waiting card no longer covers it
  - Reason: found checking the problem reports: *Encara no tens personatge* covered the options page

- **2026-11-03 · Platforms 2.4 · Added** · #750
  - Changes: *⚙ Opcions* has *🐞 Informar d'un problema* on the server: the words go to the server with the login, campaign, version, time and the whole campaign as it was; `npm run reports:pull` brings the new ones into `.local/reports` for Claude to read
  - Reason: answer 649 A, so players can tell what went wrong while it happens
