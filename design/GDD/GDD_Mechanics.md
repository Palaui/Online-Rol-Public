# GDD: Mechanics

Covers: Core loop, controls, rules, systems. Index: [GDD_Index](GDD_Index.md). Progress: [PROGRESS_Mechanics](../Progress/PROGRESS_Mechanics.md).

## 1. Roles

### 1.1 Game master
- One player is the game master (for our group, Marc). The master runs the story, the world and everyone the players meet.
- The game gives the master tools to run the session. The first ones work on a character's slots:
  - Add a slot of a kind, or remove the last one if it is empty.
  - Take a new copy of any gem or weapon into the hand, to set it in a slot.
  - Throw away what is in the hand.

### 1.4 Creating content
- The master creates and edits the game's content inside the game, with the master profile: gems, weapons, monsters and characters, as in the 2022 prototype.
- There is no separate editor and no hand-written data files for content.
- Editing a gem or a weapon changes every copy of it, wherever it is: copies only point to it.
- Rules for what the master writes:

| Field | Allowed |
|---|---|
| Name | 1 to 40 characters |
| Description | Up to 300 characters |
| Rarity | 0 to 6 |
| Gem bonus to a stat | −99 to 99 |
| Evolution | None, or rows of a d20 that cover 1 to 20 without gaps, each giving another gem of the same type |
| Weapon attack, precision | 0 to 99 |
| Weapon gem slots | 0 to 6 |
| Weapon range | 1 to 20 tiles |
| Skill effect | Damage, heal, revive, dash, jump, teleport, push, pull, charge, restore or camp (skills only, [Mechanics 5.8](GDD_Mechanics_Combat.md#58-skills)) |
| Skill area | Single, around, line or blast, and whom it affects: foes, allies or everyone |
| Skill area size | 1 to 10 tiles |
| Skill distance (moving, pushing and charging) | 0 to 20 tiles |
| Skill cooldown | 0 to 10 rounds |
| Skill uses | 0 (no limit) to 9 per rest |
| Skill own range | None (the weapon's) or 1 to 20 tiles |
| Family | One of the master's families, or none ([Content 3](GDD_Content_Families.md#3-families)); a family's name 1 to 40 characters, its description up to 300 |
| Can leave its weapon | Yes or no (weapon gems only, [Mechanics 4.7](GDD_Mechanics_Gems.md#47-fixed-gems)) |

- A gem or weapon can be deleted only when no copy of it is left anywhere.
- A gem keeps the type it was created with.
- A weapon only loses gem slots that are empty in every copy; when it gains slots, every copy gains them.

### 1.2 Players
- The other players, 1 to 5, each play one character.

### 1.3 Revealing content
- Players see what their character carries, the map, and a read-only **catalogue** of what the party knows about the world: monsters, gems and weapons the master has revealed.
- In the master's catalogue and bestiary every gem, weapon and monster has an 👁 switch, off by default, that shows it to the players or hides it again.
- What the character creator offers is **known from the start**: its white gems, its weapons and their skills, and the core gems of the party, so even before a campaign begins the book is not empty (answer 248 A). Their 👁 is off, since they cannot be hidden.
- What the party **finds** goes into the book of every player of that campaign at once and stays there: a gem or weapon as soon as one of its characters has it anywhere (slots, a weapon's gems, the bank) or it lies in the spoils, however it came (loot, a shop, a reward, the master's hand); a monster as soon as the party fights it, unless it is still hiding (Marc's request). The master can still hide one with 👁, but it comes back the next time the party's pieces change while they still have it.
- A known weapon makes **the gems it comes with** known too (answer 828 A), so a weapon in the book can always be understood: its gems' cards and pages show in full.
- A gem or monster family can also be revealed **up to a rarity**: every member of that rarity or lower becomes known at once, as when the party learns about a kind of creature in a library. Higher members are not revealed.
- In the players' catalogue a family appears once one of its members is known. Its tree shows the known members with their details (a monster's stats and skills, a gem's bonuses and skill) and the rest as **?** with their rarity, so players know there is more to find. Families with nothing known stay hidden.

## 2. Resolving actions

### 2.1 Rolls
- An uncertain action is resolved with a d20 plus the character's modifier, against a difficulty the master sets.
- Reaching the difficulty succeeds; falling short fails.
- For now there are no modifiers from the character: they will come from a stat, such as the hit of a weapon's skills. Tests against a difficulty, with a bonus from a stat and a difficulty the player may or may not see, come later with the map.

### 2.3 Dice
- Any die can be rolled: a count, a number of sides and a flat modifier, written like `2d6+1`. The usual ones are d4, d6, d8, d10, d12, d20 and d100, but any number of sides works, even a d7.
- **A d20 is four d5 underneath** (Marc, 2026-11-08: «estèticament farem servir un dau de 20… estadísticament… 4d5, una mica d'atzar, però poc»): every d20 roll (attacks, initiative, checks the master asks for, any d20 from the dice panel) shows a d20 face from 4 to 20 that is the sum of four d5, so it is 12 most often (13.6%) and the ends are rare. Loot is still rolled on an even d20 (1 to 20, each as likely), since loot tables split it in ranges.
- A **critical** is 17 or more and a **fumble** 7 or less (5.6% each, as likely as a natural 20 or 1 were): they are highlighted and are not an automatic success or failure; they add a hidden +3 or −3 to the total. The master sees the real total; the player sees it without that hidden part. A loot roll has neither.
- The balance lab measured four dice on 2026-11-08 (d20, d10 + 5, 2d10 and 4d5, each with 5% criticals and 5% fumbles, 10 seeds of 10 runs per dungeon): the fewer the chance on each roll, the more the stronger side wins (the starting party in the Cova dels Ratpenats: 42%, 12%, 22% and 5%; a seasoned one in the Mina Vella: 61%, 70%, 74% and 83%), while the spread between runs is the sample's, the same for all.
- **Every roll shows how it adds up** (answer 457 A, Marc: «quan faig la tirada d'atac no veig modificadors… per a totes les tirades, no només atac, un desglossament, podem usar diminutius»): the die, each modifier by its short name and the total, and what it is against when there is one, as *d20 14 + Pr 2 = 16 contra CA 15*. The short names are Pr (Precisió), Ini (Iniciativa), Per (Percepció), Dny (Dany), RD (Reducció de dany), CA, Vi (Vida), Mov (Moviment) and Dif (dificultat). An attack's Precisió (the character's, the weapon's and its gems') is added to the die. That is the same as taking it from the target's CA, as before. Each target's line says *Nom (CA 15): tocat, Dny 5 − RD 2 = −3* or *fallat*. Initiative shows its Ini, a roll the master asks for its stat and difficulty, and a scene's roll its difficulty. Only the master also sees the hidden ±3, as *(ocult +3 → 24)*.
- **Online, the server rolls** (Marc: «Daus, llança el servidor»): free rolls, attacks, initiative, spotting at the end of a turn and merges, for the master too. The device sends what it wants to roll and shows the result the server sends back, so a changed device cannot choose its faces. Loot rolls when a fight ends stay with the master, who closes it. Playing alone on one device, the device rolls.

### 2.4 Roll log
- Every roll is written down, very lightly: who rolled, when, why (a short reason, optional) and the result.
- The master sees the whole log; a player only sees the last 10 rolls. The campaign keeps up to 1,000.

### 2.2 Master's discretion
- The master can always decide otherwise: ask for a roll or not, change the difficulty, or settle what happens without dice.

## 3. Characters

Moved to [GDD_Mechanics_Characters](GDD_Mechanics_Characters.md).

## 4. Gems

Moved to [GDD_Mechanics_Gems](GDD_Mechanics_Gems.md).

## 5. Combat

Moved to [GDD_Mechanics_Combat](GDD_Mechanics_Combat.md).

## 6. Maps

Moved to [GDD_Mechanics_Maps](GDD_Mechanics_Maps.md).
