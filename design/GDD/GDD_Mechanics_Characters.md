# GDD: Mechanics › Characters

Part of [GDD_Mechanics](GDD_Mechanics.md), keeping its numbers (Mechanics 3.x). Index: [GDD_Index](GDD_Index.md). Progress: [PROGRESS_Mechanics](../Progress/PROGRESS_Mechanics.md).

## 3. Characters

### 3.1 Character system
- A character is built from **gems** set in **slots** ([Mechanics 4](GDD_Mechanics_Gems.md#4-gems)). This is the heart of the game.
- It comes from the 2022 prototype, *Fantasy Journal* ([Concept Coop Role](../Concepts/CONCEPT_CoopRole.md#previous-version)).

### 3.2 Slots
- A character has slots of several kinds, and each kind only accepts certain types of gems ([Mechanics 4.2](GDD_Mechanics_Gems.md#42-gem-types)):

| Slot | Takes |
|---|---|
| Core | One core gem: the character's soul |
| Passive | Player passive gems |
| Weapon | Weapons, which have gem slots of their own that take weapon gems ([Content 2.1](GDD_Content_Items.md#21-weapons)) |
| Bank | Anything: gems of any type and weapons not in use |

- Every character has exactly one core slot. The master decides how many slots of each other kind it has, and can add or remove them.

### 3.3 Stats
| Stat | 2022 base |
|---|---|
| Health | 5 |
| Movement | 2 |
| Armour class | 10 |
| Damage | 0 |
| Damage reduction | 0 |
| Precision | 0 |
| Initiative | 0 (3 on the players' cores) |
| Perception | 0 (2 on the players' cores) |

- The base stats come from the character's core gem. The 2022 prototype's base, above, is the reference for a common core.
- A stat is its base plus what every gem in the character's slots adds, plus what the weapon passives in the character's equipped weapons add. Skills only add when they are used.
- Each stat shows in the colour of the rarest gem that raises it.
- **Perception** is how alert a character is to what is hidden: secret doors, levers, traps. It is apart from initiative, and gems raise it like any other stat.

### 3.4 Moving gems
- A player moves their own character's gems and weapons between slots, only into slots that accept them.
- Touching a full slot picks its piece into the **hand**; touching a slot that takes it puts it down. If that slot was full, its piece goes to the hand: the two swap.
- A weapon moves with the gems set in it.
- A weapon gem that cannot leave its weapon stays there once set ([Mechanics 4.7](GDD_Mechanics_Gems.md#47-fixed-gems)).
- The master can put any gem or weapon in any character's slots, or take it out.
- The core gem never leaves its slot: nobody can take it out, and only the master can swap it, by putting another core on it. Some places may allow changing it later.

### 3.5 New characters
- The master creates a character with a name and the number of passive, weapon and bank slots it starts with (6, 2 and 4 unless changed: a character's soul gives it six passive slots).
- It starts with a copy of the basic core already in its core slot: the commonest core gem of the campaign.
- **Character creation**: a new campaign starts with every character empty (passive slots, weapons and bank) and **in the creator**. The campaign lists the white gems and the starting weapons on offer; the gems are endless, so a character may fill every passive slot with the same one. Each character fills every passive slot and picks one weapon, which comes with its white skill set in its slot (*Espasa vella* with *Escombrada*, and so on, [Content 2.1](GDD_Content_Items.md#21-weapons)). Each character leaves the creator on its own once it is complete and its player says it is done; the gems it did not take are gone. It leaves with one green coin (*Moneda* verda) as the only piece in its bank, and the party's food bag starts with one *Ració de viatge* (answer 741 B). A player builds only their own character (the master any), and a character in the creator cannot touch or merge its slots, so the endless gems cannot be stored away.
- **Waiting to come in** (answer 248 A): in *Rol*, a character whose player finishes it does not go into the game at once: it **waits** until the master lets it in, so a campaign starts when the master says, and one character can be let in alone (to try things out) without opening the game to the rest. While waiting, its player can look at its sheet, the book and the world map and change its look, but nothing else. The master lets in one character or everyone waiting at once; both are written in the log, as is a character getting ready. A character the master finishes, or one built in the single-player modes, never waits.
- The master can **send a character back** to the creator at any time (answer 232 B). Its gems and weapon stay until its player changes them; whatever it changes is lost.
- The master can also **redo** a character: its passive and weapon slots are emptied (the bank stays, and its health is full) and it goes back to the creator, so its player builds it again next time they come in.
- The sample campaign offers *Vitalitat* blanca (+3 health), *Rapidesa* blanca (+1 movement), *Protecció* blanca (+1 armour class), *Precisió* (+1 precision), *Força* (+1 melee damage), *Tensió* (+1 ranged damage, answer 785 A) and *Arcana* (+1 magic damage, answer 841 A), and the five white weapons. The archer's starting build takes *Tensió* and the healer's *Arcana* where the others take *Força*.

### 3.6 Rests
- The master makes the party rest where it is, outside a fight (the clock of the journey moves on):
  - **Rest rooms in dungeons** (Marc, after the videogame playtest: «les masmorres tenen sales habilitades per descans, només es poden usar una vegada per run»): while exploring a dungeon not yet won (every map joined by exits to a map with a rest room, so its lower levels too; road scenes, towns and other maps keep the usual rules), the party can only take the short rest with everyone standing in a **rest room**, a room of the map marked by a campfire, two bedrolls and a warm glow, and never a long rest there. A dungeon can have several rest rooms, one per map at most; **each one can be used once per run** (answer 757 A, Marc: «una masmorra pot tenir més d'una sala de descans, cada sala es pot usar un sol cop per run»): going down to another map of the dungeon and back does not give the used room again, and a map with no room has no rest at all. A run lasts until the party leaves the dungeon to the world; coming back later starts a new run. The first time the party stands in one, a first-time hint (*🔥 Una sala per descansar*) explains it; *Descans curt* and *Descans llarg* are in the exploration's ⋯, each greyed with its reason when it cannot be taken. Anywhere else (towns, won dungeons, the world map) the rules below hold.
  - **Marked on the map** (answer 750, Marc: «posar alguna cosa especial més que marqui la sala de descans, encara que sigui una icona damunt el propi mapa»): the rest room is drawn with a warm frame around its tiles, a small campfire in its middle and the label *🔥 Sala de descans* at its bottom (clear of the top bar), for everyone, so camps and bedrolls elsewhere are not mistaken for it.
  - **Short rest**: an hour. Every character gets back half their most health, rounded up, without going over it, and the skills whose uses come back with a short rest ([5.8](GDD_Mechanics_Combat.md#58-skills)). It can be taken once in each place until the next long rest, so once per dungeon.
  - **Long rest**: 13 hours from the time it starts. Every character gets back all their health and every use of every skill, and short rests can be taken again everywhere. It is taken in a safe place (city, village, temple or camp); anywhere else the master can force it (*Forçar descans llarg*). In the *Videojoc* mode, with no master, it cannot be forced: the long rest stays greyed with *Aquí no és segur fer el descans llarg: descanseu en un poble, un temple o un campament* (answer 755 A).

  - **Waiting at the tavern** (answer 415, Marc: «a la taverna poden esperar parlant amb el taverner, per ara és gratuït»): beside an innkeeper (a new trade, *Taverner*; Quim, at the bar of Estanyol' tavern), a character can let the time pass until 6:00, 12:00, 18:00 or 0:00, the next one to come (a whole day when it is that hour now). It is free and heals nothing; it is how the party reaches the night, or the morning, from a safe place. The log says who waited and until when.
  - **Sleeping at the tavern** (answer 451 A, Marc: «a la taverna hauríem de poder dormir (descans llarg)»): beside the innkeeper, *🛏 Dormir fins a les 06:00 (descans llarg) · N 🪙* costs 1 coin for each character of the party, paid by whoever asks, with change. The party takes a long rest (every wound healed and every skill use back, the short rests counted afresh) and wakes at 6:00, the next night's if fewer than six hours are left. Without the coins the option says so and is greyed. The log says who paid and until when the party slept.
  - **What a rest did** (answer 459 A, Marc: «necessitem feedback al dormir, passar temps, descansos curts i llargs»): after a short or long rest, sleeping at the tavern or waiting there, everyone gets a card to close, titled *Descans curt*, *Descans llarg*, *Heu dormit a la taverna* or *Heu esperat a la taverna*. It shows:
    - the time it began and ended and how long it took;
    - except after waiting, each character with the health they got back (*+5 ❤*, or *ja estava sencer*) and how many skill uses came back;
    - who used up a camp kit;
    - who paid the inn and how much;
    - after a short rest, that no other short rest can be taken there until the next long one.

    The log line keeps the times and the health: *🛏 Descans llarg, de 04:00 a 17:00. Vida: Nil +5, Greta +3.*
