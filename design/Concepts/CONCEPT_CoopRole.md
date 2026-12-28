# Concept: Coop Role

Status: `Exploring` · Started: 2026-10-22

## Idea
A role-playing game for a small group of friends, 2 to 6, played online and in turns, like a tabletop role-playing session but on screen. The rules are entirely our own, not borrowed from an existing system.

## Inspirations
| Work | What we take |
|---|---|
| Tabletop role-playing games | A group telling a story together, turns, characters that grow |
| Play-by-post forums | Written messages as the main way to play, no voice needed |

## Core loop
To be designed: what a turn is and what players do in it.

## Why it fits us
- Turn-based and written: the multiplayer only needs to store what happens and send short text messages, which keeps the server small.
- Tools we already know (Phaser, TypeScript, Vite) and our own VPS ([Platforms 2](../GDD/GDD_Platforms.md#2-server)).

## Risks
- Our own rules take time to balance; play sessions among ourselves are the test.
- Online play needs a server that stays up; it is kept small and separate from the game logic.

## Previous version

In 2022 the game started in Unity with Firebase as *Fantasy Journal*. It never got past the campaign tools: sign-in, choosing a campaign, and lists of monsters, characters, weapons and skills that the master edited and the players saw in real time.

What we keep from it: skills become **gems**; characters, weapons and monsters with gem slots; the bank and the hand to move gems; base stats of 5 health, 2 movement and 10 armour class; 7 rarities with their colours; merging copies; the master unlocking what players can see; trading between players, which was started. Its data lived in Firestore and is not carried over.

## Open questions
Numbered as asked to the team.

1. What kind of game? **B**: a cooperative turn-based role-playing game for 2 to 6 friends, with rules entirely our own.
2. Which server? Our own VPS (with **4 A**); Firebase was the fallback if the VPS could not be set up.
3. Which languages? Catalan only for now; the design documents stay in English.
4. Where is it published? **A**: our VPS, deployed from `main`, on a subdomain of our own.
5. Visual style? Not decided; for now **B**, the simplest clean vector look.
6. Setting? **A**: high fantasy is the general idea, maybe with some modern zones.
7. Who is the game master? **A**: one of the players, Marc, with tools the game gives the master.
8. How are actions resolved? **A**: a d20 plus a modifier against a difficulty, and the master can always decide otherwise.
9. How are characters made? An extremely specific system of our own; Marc will explain it before it is designed.
10. Sessions? **A**: one big campaign, saved and continued from session to session.
11. Subdomain? **A**: one just for the game.
12. Access while in development? **A**: a password.
13. Use the old slot system as the base of characters? **A**: yes, and it matters a lot. The world moves with gems: character slots take certain types of gem (1 bank, a number of passive…), weapons have slots too, and gems are also the money, worth more the rarer they are.
14. Rarity? **A**: the same 7 levels and colours.
15. Merging? **A**: copies of a gem merge to improve it; some needed 2, some 3. To keep thinking about.
16. The master reveals content? **A**: players only see what the master has unlocked.
17. Trading? **A**, later: players can pass things from bank to bank.
18. The old Firestore data? **B**: start from zero.
19. Gem types? Player passives, weapon passives, weapon skills, the core (it defines a character, creature or living being and carries its base stats: the character's soul) and money; maybe others.
20. What do weapon slots take? Weapon gems.
21. What does merging give? **A**: the same gem one rarity higher.
22. Gem values? **A**: money gems go ×2 per rarity; others with a different step can be made.
23. How is content created? **A**: inside the game, with the master profile, as in *Fantasy Journal*.
31. What first? **A**: the master's creator for gems and weapons.
32. How is a gem created? **A**: a form in a bottom panel, with the icon drawn as it is edited.
33. Editing a gem that characters already have? **A**: every copy changes.
34. How is merging done? With a merging device the party finds or unlocks: one merges 2 copies, a rarer one merges 3.
35. Several characters? **A**: the master has a party list; each player only sees their own.
36. Restarting the campaign? **A**: in a settings menu, only for the master, with a confirmation.
37. What next? **A**: creating characters and the party list.
38. Creating a character? **A**: the master names it and picks its starting slots; it starts with the basic core in place and a bank of 4.
39. Who is the player while single player? **A**: picked from a list; it will change with the server.
40. Merging devices? **A**: a piece in the bank; the player picks identical copies from their own bank and presses *Merge*.
41. Where do merged copies come from? The bank only.
42. Monsters? **A**: created like characters, without a bank; templates for fights.
43. Deleting content? **A**: only when no copy is left anywhere.
44. Revealing content? **A**, but players have no catalogue: they only see what they carry and, later, what the master shares, such as the map.
45. What does merging give? **A**, set in advance: each gem has its evolution, almost always the next rarity, chosen by the master in the gem's creator together with the cost (2, 3 or 4 identical copies, 4 at most for now). No evolution, no merging.
46. Are devices used up? **A**: no, they last.
47. What are devices? **A**: fixed devices the master gives; with costs up to 4 there is one of 2, one of 3 and one of 4.
48. Modifiers on rolls? None for now; they will come from a stat, such as a weapon skill's hit.
49. Difficulty? A tests system comes later with the map: a bonus from a stat or not, and a difficulty the player may or may not see.
50. Natural 20 and 1? Not always success or failure: highlighted, with a hidden +3 or −3.
51. Roll log? **A**: the master sees all of it, players only the last ones, and many more are kept; each entry is who, when, why and the number, very light.
52. Which dice? **A**, and really any, even an invented d7.
53. Where is the button? **A**, and on the map screens too, where fights will probably happen.
54. Where are fights? **B**: on a map with tiles, closely tied to the normal game map.
55. Initiative? **A**, rolled every round: initiative plus a d20.
56. Attacking? **A**: d20 against armour class minus armour class reduction; other stats may come in.
57. Damage? **A**: base attack plus damage minus damage reduction; a weapon skill applies what it says.
58. Health? **A**: current and maximum; 0 is out of the fight; characters keep their health after it.
59. Monsters in a fight? **A**, with the loot of all of them rolled together at the end.
60. Tiles? **A**, square, with diagonal steps costing √2 instead of 1.
61. Game map and battle map? **B**: a world map, and a battle map per fight made from the zone.
62. Making maps? **A**: painted tile by tile; most will be made by an AI.
63. Reach? **A**, with diagonals measured like movement.
64. Walls and sight? **A**.
65. Initiative? **A**: a new stat, with a base of 3 on the players' cores.
66. Weapon skills? Gems set in a weapon that say which tiles they affect and anything special, and can give extra against armour class or damage.
67. Weapon skill bonuses? **A**: they only count when the skill is used; weapon passives count all the time.
