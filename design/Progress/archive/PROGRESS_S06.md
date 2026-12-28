# Progress: S 6 · The Veins and the three groups

Entries of season 6, by area, newest first in each. Each area's GDD is linked from [GDD_Index](../../GDD/GDD_Index.md).

## General

- **2026-10-27 · General · Completed** · #306
  - Completed: S 0.6.0, the main story begins: the Veins, the Drinkers and the Weavers; reputation with the Ordre de la Vena, the Equilibri, the Rupturistes and the Vena; decisions the party votes; the groups' people and quests in the valley; the Vena Blava as a Weavers' machine; three endings at the Engolidor; and the master's 🏰 Partides tab and a clearer Configuració
  - Reason: answers 255 and 257 to 271; Marc's story and screen requests

- **2026-10-27 · General · Decided** · #305
  - Decision: the main story is accepted: the Veins and the Drinkers, the Weavers, three ideological groups and the Vein with reputation, decisions taken together by vote, chapters by region, and three endings for the valley; it goes into Vision 1.5, Mechanics 4.11 and 4.12, and Content 2.0
  - Reason: answers 255 and 257 to 271, from Marc's own ideas

## Mechanics

- **2026-10-27 · Mechanics 4.12 · Added** · #301
  - Changes: group decisions: the master opens a question with two to four options, each character in the game votes from its player's device, the master confirms one, and its reputation is given; drafts with reputation per option; the three decisions of the valley's end ship as drafts
  - Reason: answer 261 A; the party always decides together, with the same system for every decision

- **2026-10-27 · Mechanics 4.11 · Added** · #300
  - Changes: reputation with the four groups (Ordre de la Vena, Equilibri, Rupturistes, Vena), from −100 to +100 with seven words, per campaign; a group shows once its reputation first changes; quests can carry it; the master moves or hides it; every change goes to the log
  - Reason: answers 262 A, 265 and 267 A; the main story needs the groups to remember the party

## Content

- **2026-10-27 · Content 2.0 · Added** · #304
  - Changes: the valley's three endings: the decisions say when, and for the Rupturistes' ending a new map, *El llac de sota (l'Ordre)*, where the Order's captain, a soldier and a crossbowman are the boss instead of the *Engolidor*, with the same chest; the mine's notes explain all three
  - Reason: answer 260 A
  - Observations: the whole mine for three, 40 runs: 0 / 15 / 98 % (start / seasoned / veteran) ending at the Order's lake, against 0 / 23 / 98 % at the *Engolidor*; a captain with more armour and damage reduction, or a second soldier, made it far harder

- **2026-10-27 · Content 2.0 · Added** · #303
  - Changes: Oriol, the Order's agent in Riudarenes, with *La riquesa de la Mina*; Ferran's *El llibre del capatàs* for the Rupturistes; Fra Simó's quests give Equilibri reputation; the master's main quest *La porta dels Teixidors*; Fra Simó, Ferran and the mayor's notes tell where each stands
  - Reason: answer 259 A; the party meets the three groups in the valley without joining any

- **2026-10-27 · Content 2.0 · Changed** · #302
  - Changes: the Vena Blava's foes are the Weavers' machines: *Llançadores* (were the crystal beetles), *Fusos* (were the quartz guardians), *Espurnes* and the *Cor de la Vena*; the *porta dels vells* is the *porta dels Teixidors*, and a sealed Weavers' door in the entrance hall leads to chapter 2; old campaigns are renamed unless the master changed the names
  - Reason: answers 264 A, 269 A and 270 A

## Screens

- **2026-10-27 · Screens 8.10 · Added** · #301
  - Changes: the *🗳 Decisió del grup* card on the sheet with a button per option and the votes, the news dot while a vote waits, the *🗳 Decisions* chapter, and the master's decision editor
  - Reason: answer 261 A
  - Observations: checked with Playwright in *Proves*: the master lets Palaui in and opens the Cor's decision, `palaui` votes *Aturar-la*, and the master's confirmation leaves L'Equilibri at Amic 30 and La Vena at 40

- **2026-10-27 · Screens 8.9 · Added** · #300
  - Changes: a *⚖ Grups* chapter in the book with each known group's word, points and bar, the master's ±5/±10 and *Amagar*, and *Reputació* in the quest editor and on quest pages; the book's ribbons scroll sideways instead of widening the page on a phone
  - Reason: answer 262 A
  - Observations: checked with Playwright: the master gives La Vena +15 in *Proves*, and `palaui` sees only La Vena, *Amistós · 15 punts*

- **2026-10-27 · Screens 4.6 · Changed** · #298
  - Changes: *Configuració* redone: full screen on a phone and a centred window on a computer, with cards with icons, the login as a card with *Tancar sessió*, the world looks with a swatch, the sound as three buttons, the modes with what each is, and the new campaign in a red card
  - Reason: Marc: the settings looked poor and were hard to understand; it must look good on phone and computer
  - Observations: checked with Playwright at 400 and 1280 wide, on the server as `palaui` and without it

- **2026-10-27 · Screens 1.4, 4.5 · Changed** · #297
  - Changes: the campaigns move from a panel in *Configuració* to a **🏰 Partides** tab of the master's bottom bar, a whole page: the list, a page per campaign, and new campaigns; it no longer opens by itself
  - Reason: Marc did not like how the campaigns screen was reached nor a menu rising from below
  - Observations: checked with Playwright as `master`: the tab lists *La Vall* and *Proves*, a campaign's page opens at the top, and playing *Proves* marks it as the one being played
