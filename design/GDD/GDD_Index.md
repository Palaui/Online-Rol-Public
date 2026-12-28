# GDD Index

Game Design Document for **Online-Rol**. How to write and reference these documents: [DESIGN_GUIDELINES.md](../DESIGN_GUIDELINES.md).

## 1. Overview

### 1.1 One-line pitch
A cooperative role-playing game for 2 to 6 friends, played online and in turns, with rules of our own ([Vision 1.1](GDD_Vision.md#11-one-line-pitch)). It comes from the [Coop Role](../Concepts/CONCEPT_CoopRole.md) concept.

### 1.2 Current state
Chapter 1, the *Vall de Bruma*, is playable from start to end in both modes, on our own server; the work goes on in seasons (season 25 in 2026-11). What each season brought: [VERSIONS.md](../../VERSIONS.md). Where to start reading: [START_HERE.md](../../START_HERE.md).

## 2. Documents

| Document | Covers | Progress |
|---|---|---|
| [Vision](GDD_Vision.md) | Pitch, setting, pillars, audience, platforms, scope | [PROGRESS_Vision](../Progress/PROGRESS_Vision.md) |
| [Mechanics](GDD_Mechanics.md) | Core loop, controls, rules, systems | [PROGRESS_Mechanics](../Progress/PROGRESS_Mechanics.md) |
| ↳ [Mechanics › Characters](GDD_Mechanics_Characters.md) | Mechanics 3: slots, stats, new characters, rests | |
| ↳ [Mechanics › Gems](GDD_Mechanics_Gems.md) | Mechanics 4: gems, merging, money, shops, consumables, quests, reputation, decisions | |
| ↳ [Mechanics › Combat](GDD_Mechanics_Combat.md) | Mechanics 5: fights, skills, the bot, exploring, the arena, bosses | |
| ↳ [Mechanics › Maps](GDD_Mechanics_Maps.md) | Mechanics 6: battle maps, sight, the world map, hidden things, the Racó | |
| [Content](GDD_Content.md) | Characters, levels, items, progression, difficulty | [PROGRESS_Content](../Progress/PROGRESS_Content.md) |
| ↳ [Content › Items](GDD_Content_Items.md) | Content 2: the sample campaign and chapter 1, weapons and weapon families | |
| ↳ [Content › Families](GDD_Content_Families.md) | Content 3: families, the sample families, tiers | |
| [Screens](GDD_Screens.md) | Screen flow, menus, HUD, UI/UX | [PROGRESS_Screens](../Progress/PROGRESS_Screens.md) |
| ↳ [Screens › General](GDD_Screens_General.md) | Screens 1: language, phone first, panels, navigation, the master screen, hints | |
| ↳ [Screens › Character sheet](GDD_Screens_Sheet.md) | Screens 2: the sheet, moving pieces, hand, creator, merging, look | |
| ↳ [Screens › Fights](GDD_Screens_Fights.md) | Screens 7: the fight screen and its actions | |
| [ArtAndAudio](GDD_ArtAndAudio.md) | Visual style, animation, music, sound effects | [PROGRESS_ArtAndAudio](../Progress/PROGRESS_ArtAndAudio.md) |
| [Platforms](GDD_Platforms.md) | Web, mobile, desktop stores, web portals, saving | [PROGRESS_Platforms](../Progress/PROGRESS_Platforms.md) |

Cross-cutting decisions and milestones: [PROGRESS_General](../Progress/PROGRESS_General.md).

Ideas not decided yet: [CONCEPTS_Index](../Concepts/CONCEPTS_Index.md).

When a document is split, its parts are listed right below it, e.g. `↳ [Content › Characters](GDD_Content_Characters.md)`. See [Splitting documents](../DESIGN_GUIDELINES.md#splitting-documents).

## 3. Glossary

Internal terms used in the design documents, the code and the game data.

| Term | Meaning |
|---|---|
| Bank | Slots that store gems and weapons not in use; anything fits in them |
| Core gem | The soul of a character, creature or living being: it carries its base stats |
| Hand | Where a picked-up piece waits until it is put down in a slot |
| Gem | What gives characters, weapons and monsters their powers; also the game's money |
| Weapon gem | A weapon passive or a skill: the gems a weapon's slots take |
| Battle map | The grid of tiles where a fight happens |
| Loot table | What a monster drops for each range of a d20 roll |
| Master | The player who runs the session: story, world and everyone the players meet |
| Roll log | The list of every roll: who, when, why and the result |
| Rarity | How rare a gem, weapon or monster is, from 0 (white) to 6 (teal) |
| Spoils | The loot of a won fight, waiting for the players to take it into their banks |
| Slot | A place in a character, weapon or monster where a gem (or a weapon) goes |
