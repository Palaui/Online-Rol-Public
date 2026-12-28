# Concept: Clear Fights

Status: `Accepted` · Started: 2026-11-10 · Went into [Screens 1.4, 1.6](../../GDD/GDD_Screens_General.md) (opening places, the meadow lesson), [Screens 4.3, 4.5](../../GDD/GDD_Screens.md) (one line per hit, a new campaign's mode and characters), [Screens 7.2, 7.2c, 7.2e, 7.2f, 7.2j, 7.7](../../GDD/GDD_Screens_Fights.md) (reach, finds, foe moods, the combat banner, foes playing themselves) and [Mechanics 5.13](../../GDD/GDD_Mechanics_Combat.md) (goats never flee)

## Idea
S 26's theme (Marc): «una reorganització del combat i exploració per a fer-los més clars i divertits». Nothing new to learn: the fights and the places the game already has should say what is going on, what each foe is about to do and what the party can do next, and the master should only do what a master is for.

## Where it comes from
The chapter 1 playtest of 2026-11-10, two runs on S 0.25.28 (*Les cabres del prat*): Run A, the videogame with one player and four characters, and Run B1, the table with a master and four players. Both stopped in the first quest; what they found:

- **Fights**: foes never say what they will do (the goats' straight charge is only on their card; fleeing is not shown); a tap out of reach opens the foe's card with no message; the log does not say hit or miss nor against what; the party arrives split and three of four characters walk whole fights; the goats flee, so a fight turns into a chase; the master plays every foe turn, rolls initiative and loot by hand.
- **Places**: players reach a place and have nothing to do until the master opens it, with nothing telling them so; what can be used looks like decoration; «X troba alguna cosa amagada» fires once per character and says neither what nor where; after a quest nothing points to the next one.
- **What worked**: the ⚡ surprise round, the dice cards, the cooldown ⏳ and steps 👣, the trip proposal card, the quests in the Book, the preset builds.

## Answers (2026-11-10)

868. **How a fight starts.** No change. A fight starts only when a foe sees someone of the party, or when the party hurts a foe; until then the party can spot a foe and wait (this is how it already works: foe sight with a cone and range, and the ⚡ surprise hit). Splitting up is the party's choice. The lesson that says «quan us hi acosteu, començarà el combat» is wrong and is rewritten.

869 B. **Foe states.** Every foe shows one small mark of its state: 🏃 fleeing, ⚔ attacking, 💤 still; its card explains it. 💤 is also used outside a fight, for foes that have not seen the party. The moment a foe sees the party it shows a **❗**, and the start of a fight is shown much more clearly than a toast.

870 A. **One line per hit.** The log and the dice card say the same thing: «Prova3 → Cabra 2: d20 7+2 = 9 contra CA 10 · falla».

871 A. **Reach.** While a skill is chosen, the tiles in its reach are painted, also while exploring; a tap on a foe out of reach says «Fora d'abast» instead of opening its card.

872. **Goats.** No rebalance for the first fights, but goats never flee: they always try to charge.

873 A. **Foes play themselves at the table.** In role mode the foes take their turns on their own; the master can stop them and play a turn by hand. Initiative and loot are rolled automatically.

874 B. **Arriving at a place.** The master still opens places, but the players are told («El màster us obrirà el lloc») and the master gets a clear button («El grup és al Prat · Entrar»).

875 A. **What can be used.** Things that can be used glow or carry an icon; a find is one notice that says what and where («Prova3 troba: una pedra gravada»), with a mark on the map.

876 B. **The next quest.** Whoever gives a quest the party can take carries a ❗ on the map. It already did, at the table and in the videogame, for players and master (after *Les cabres del prat*, Pere carries the main quest's ❗ and Riudarenes too); nothing was changed.

877 A. **One player, several characters.** A videogame campaign can be «1 jugador, N personatges», all characters on one login, and Rol or Videojoc is chosen when the campaign is made, not in Opcions.

## Also to fix (bugs from the playtest)
- A trip vote is drawn under an open place card and cannot be clicked.
- Players in the Exploració view never see a trip proposal.
- On «Marcar fet» Tomàs says his opening line instead of the thank-you.
- Adding a player opens character creation over the master's screen; the chapter intro blocks the master's menu.
- The player sheet opens by itself after the loot.
- *Envestida d'escut* says «abast 1» on its button and «Embestir 4» on its card.
- «Cabra 4 perd 1 de vida» next to «−4» when the hit is bigger than what is left.

## Order
1. The bugs above, each in its own PR.
2. 872 and 868's lesson text (content).
3. 870 and 871 (what a hit and a reach say).
4. 869 (foe states, ❗ and the fight start).
5. 875 and 876 (what places show).
6. 873 and 874 (the master's work).
7. 877 (one player, several characters).

## Risks
- 873 changes who plays at the table; the master must still feel in charge.
- 877 touches logins, seats and creation, the widest change of the list.
- Painting reach, states and marks can crowd a phone screen.
