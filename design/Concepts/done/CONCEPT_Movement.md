# Concept: Movement

Status: `Accepted` · Started: 2026-11-01

## Idea
Marc, after playing: «el moviment actual no convenç, haurem de canviar a moviment estil joystick per mòbil i WASD / fletxetes per a PC, així, en combat s'avança d'un en un també, ja no podem creuar parets en exploració, si afegim zones amb trampes només de exploració té més sentit».

## Decisions (answers 493–500)
- **493 B**: in an exploration each player moves their own character; nobody follows anyone.
- **494 A**: exploring has no turns: everyone walks freely until a foe sees them, and then the combat begins with initiative.
- **495 A**: in a combat every press is one step and spends 1 of movement; *Desfer* takes steps back until the fighter acts. An attack or skill can never be undone, and it closes the steps before it: someone with 5 movement who walks 2 and uses a skill can never take those 2 back.
- **496 B**: four directions, no diagonals.
- **497 A**: touching a tile to walk there is gone.
- **498 A**: on phones a joystick appears wherever the thumb touches. Walking towards something to use (a plaque, a chest, stairs, a person) uses it.
- **499 A**: holding the joystick or a key keeps walking, a step every 0.15 s, except in a combat, which is step by step.
- **500 A**: once movement is done, simple exploration traps found with Perception. Marc adds: «estaria bé alguna mecànica graciosa de desactivació (diferents trampes, un fil que ocupa tot l'ample d'un passadís, una rajola que al trepitjar-la dispara un mecanisme (o obre una porta?) etc».

## Order of work
1. Exploring with no turns and no followers.
2. Undoing steps in a combat.
3. Joystick and keys, walking into things uses them, no more touching to walk.
4. Exploration traps and how to disarm them.
