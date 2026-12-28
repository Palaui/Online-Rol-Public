# Concept: Guild Missions

Status: `Accepted` · Started: 2026-11-01

## Idea
Marc, asked for fun ideas for the valley, kept only the guild board (answer 479) and gave it its own shape: «Son missions establertes de forma específica pels gremis».

- A new reputation, **Els Gremis**, starting at 0 like the others.
- Every town or city has one or more **boards**; every board in the world shows the same missions.
- What a board shows depends on the guild reputation. A mission needs a reputation: 0 is for a starting party, 90 the absolute endgame with insane threats.
- A mission is always **to beat a boss with special mechanics**. It asks for some gear, and knowing how the boss fights helps a lot: the mission says a little, and the place where the boss waits tells the rest.
- Guild missions are neither main nor side quests. Several can be carried at once, if the party has the reputation; the book lists them as *Missions de gremi*.
- They do not count in the balance runs of the Vena Blava or the arena: a party that does them gets more loot and does better there, and that is fine.

## Ranks
Every five points is a rank with a letter (answers 477 A, with U, U+ and U++ added by Marc):

| Points | Rank | Points | Rank | Points | Rank |
|---|---|---|---|---|---|
| 0–4 | F | 35–39 | C+ | 70–74 | SS |
| 5–9 | F+ | 40–44 | B | 75–79 | SS+ |
| 10–14 | E | 45–49 | B+ | 80–84 | SSS |
| 15–19 | E+ | 50–54 | A | 85–89 | SSS+ |
| 20–24 | D | 55–59 | A+ | 90–94 | U |
| 25–29 | D+ | 60–64 | S | 95–99 | U+ |
| 30–34 | C | 65–69 | S+ | 100 | U++ |

- Each rank has **three missions**, and each is done once per campaign (479 A).
- A mission gives reputation by the party's rank when it is done: 3 points for a mission of the party's rank, 2 for one rank below, 1 for anything lower. A party at 17 (E+) gets 3 for an E+, 2 for an E and 1 for an F+.
- Done in order, the three F take a party from 0 to 8 (3, 3, then 2 once at F+), and the three F+ from 8 to 15 (3, then 2 and 2 once at E).

## The board
- One board in the market of Riudarenes, touched like a shop (480 A).
- It shows the missions of the party's rank and every rank below (478 A at first showed the next rank greyed; after trying it Marc asked to hide higher ranks behind one entry, *Augmenteu el rang per aconseguir més missions*, and the same for the guild shop). Each mission shows the reputation it would give now.
- The gear a mission asks for is only advice written on it (481 B): any party can take it.
- The mission gives a short hint; a note or a scene in the place (sometimes hidden, found with a Perception roll) tells the whole mechanic and is written into the mission (482 A).
- Rewards: coins by rank and a piece per character to choose; the boss always drops its own piece, a weapon skill tied to its mechanic (483 A).
- Each boss is *Difícil* for the party expected at its rank, with the bot playing its mechanic well: F for the starting party, F+ for a party with a little experience (487 A).

## Boss mechanics
Four reusable pieces in the fight engine, combined two or so per boss (484 A):
- **Phases** when health falls past a mark: the boss changes behaviour or skill.
- **Summons**: calling helpers into the fight.
- **Warned attacks**: tiles marked on the map a round before they strike, so they can be dodged.
- **Shields** that only fall when something is done: lighting or putting out something, striking from behind…

## The first missions
The three F, in the valley (485 A):
- **El Senglar del Molí** (the meadow): charges in a straight line, warned a round before; if it crashes into a rock it is stunned for a round and takes double damage. The party makes it charge the rocks.
- **La Mare dels Ratpenats** (a new chamber of the cave): calls two bats every two rounds and cannot be touched in the dark; lighting the three braziers shows her and stops the calls.
- **Les Bessones del Canyar** (two water snakes): when one dies the other is enraged, unless both die in the same round. The party splits its damage.

The three F+, one in the valley and two in the odd maps, which become new places at the valley's edges (486 A):
- **El Guardià de l'Ermita** (the graveyard of Santa Bruma): cannot be hurt while two candles burn; at half health it strikes the floor in a warned ring.
- **L'Àliga del Congost** (`map_odd_gorge`): flies and cannot be reached in melee; it warns where it will dive and is grounded for a round after.
- **L'Ànima del Campaner** (`map_odd_bells`): every three rounds the bell pushes everyone two tiles out; standing behind the columns saves you, and the bells can be broken.

## Order of work
1. The guild reputation and its ranks.
2. The board and the guild missions.
3. The four boss mechanics.
4. Each boss with its map, mission, notes, special skill and test.
