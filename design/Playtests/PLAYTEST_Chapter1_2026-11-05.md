# Playtest: Chapter 1, both modes (Thursday 2026-11-05)

Status: **Planned**. Runs on Thursday, when the token budget resets. Browser playtests cost a great deal (the four-player run of 2026-11-03 used 261 tool calls for 3 of 8 quests), so this plan spends them where only a browser run can answer.

## Goals

1. **Completable.** Chapter 1, with its extras, can be finished in the **videogame** and at the **table (role)**, with nobody needing the master's Book to force a step.
2. **Understandable.** At every moment a player knows what to do next, or can find out in the game.
3. **Worth playing.** The pacing holds, the fights and choices have weight, and nothing feels like waiting. An agent cannot feel fun, but it can report what fun is made of: dead time, repetition, surprises, choices that mattered or didn't.
4. **The S 23 additions work in real play**: mounts, food and hunger, the kitchen, the stable and the wild horse, passing pieces, the marching order, fleeing for two turns, the goats, rewards into empty slots, odd pieces and the night peddler, guild ranks E and E+, the report button and the backups.

## What is not tested here

- **Balance numbers.** The sims (`npm run balance`) answer them for free; run them first and only note in the browser where a fight *feels* off.
- **Rules already covered by Vitest.** The browser run checks that they show and make sense, not every case.

## Before Thursday (prep, cheap)

| Step | Who | Why |
|---|---|---|
| Merge the open stack (#804–#807) to `dev` | Marc's OK | The run plays what will be released |
| Fix the two known small bugs: the player's place panel goes stale, «Torneu a parlar…» while talking | Claude | They would be reported again |
| **Checkpoint saves**: a script that plays the walkthrough with a party of four and writes a `campaign.json` at the start of each segment below, in both modes | Claude | Each segment can start fresh and in parallel; a stall in one does not cost the rest |
| `npx vitest run tests/content/videogameWalkthrough.test.ts` and `npm run balance` | Claude | A stalled step or a broken fight is found for free |
| A pre-filled report template (below) in the scratchpad | Claude | Reports come back comparable |

## Runs

| Run | Mode | Tabs | Party | Scope | Time-box |
|---|---|---|---|---|---|
| **A** | Videogame | 1 player | 4 characters | Chapter 1 start to the end card, straight through | 120 min |
| **B1** | Role | master + 4 players | 4 characters | Creation → *Les cabres del prat* → *Els llops del Pont Vell* | 60 min |
| **B2** | Role | master + 4 players | from checkpoint | *Les cabres de la Font Negra* → *En Jaume no ha tornat* (Cova dels Ratpenats) | 60 min |
| **B3** | Role | master + 4 players | from checkpoint | *Una carta per a Fra Simó* → *Tancar la Mina Vella* → council → *La porta dels Teixidors* | 60 min |
| **C** | Role | master + 4 players | from checkpoint after B2 | Extras: stable and wild horse, the Racó (swap mounts, kitchen, garden), night peddler, one guild mission of each rank F/F+, the arena | 60 min |

- Run A is the cheapest way to see the whole chapter. If its tokens run short, B3 and C wait for another day.
- Logins: `?as=master`, `?as=palaui`, `?as=prova2`, `?as=prova3`, `?as=prova4`. Never nil, lluc, greta or berta.
- Each run works on its own worktree and port (5183 to 5187), with standalone `playwright-core` scripts or its own MCP browser, never a shared one.

## How the players play

Each of the four characters has a **persona**, so choices vary and the report says whose view it is:

| Character | Build | Persona |
|---|---|---|
| Tank | 2 Vitalitat, 2 Protecció, sword | Careful: reads every card, wants to know the plan |
| Healer | support skills, staff | Helper: looks after the others, shares pieces |
| Ranged | Precisió, bow | Explorer: wanders off, opens everything, tests limits |
| Damage | Força, spear or mace | Rusher: skips text, attacks first, travels at once |

- At the table, the players **propose where to go** from the place cards and vote on each other's proposals and at the stops; they only ask the master for what the master owns: scenes, rolls, starting a fight.
- The master accepts the recommendations, as a new master would, and uses the Book only when a run is blocked (and reports it).

## What to look for

**Blockers and bugs.** Anything that stops the chapter, or needs the master's Book.

**Clarity.** At every new screen or step, rate how clearly it shows what to do next:
- **3**: it's obvious;
- **2**: found out after looking around;
- **1**: guessed or needed help.

Note each **1** with the screen and what was expected.

**Pacing.**
- Real minutes and in-game time for each quest.
- Rounds for each fight.
- Waiting time, where one player had nothing to do.

**Fun proxies**, for each segment:

| Proxy | Question |
|---|---|
| Dead time | Where did a player wait or do nothing for long? |
| Repetition | What was done three or more times the same way? |
| Choices | Which choices had a visible effect later? Which felt the same whatever was picked? |
| Surprise | What was unexpected, in a good or bad way? |
| Tension | Which fights felt close? Which were trivial or hopeless? |
| Reward | Did the loot, coins, mounts and meals feel worth the effort? |
| Best and worst | The single best moment and the single worst one |

**S 23 checklist.** Check each item: works / confusing / broken.
- **Mounts:**
  - buy a tier 0 mount at the stable;
  - the wild horse;
  - a repeated mount and its two cards;
  - travel time on each ground;
  - a mount that cannot ride a path;
  - swap at the Racó, with its bags kept;
  - the badge on the world map.
- **Food:**
  - the hunger bar;
  - eating automatically, from the mount's bank first;
  - the −3 when hungry;
  - free meals at the inn and the Racó;
  - a ration costs 1 coin;
  - kitchen meals and their bonus;
  - the garden's ration.
- **Party tools:**
  - passing a piece to a mate;
  - the marching order at the Pont Vell bridge;
  - foes fleeing for two turns and coming back;
  - the goats acting last and hardly missing;
  - rewards filling empty slots.
- **Guild and odd pieces:**
  - the night peddler's odd pieces;
  - the guild board's next rank prize;
  - the report button;
  - a backup made while playing.

## Report template

```
## Run <id> · <mode> · <segment>
Reached: <last quest/step> · real time <min> · game time <days/hours> · tool calls <n>
### Blockers / bugs (severity · where · steps · expected)
### Clarity 1s (screen · what was unclear · what would help)
### Pacing (quest · real min · game time · fights: rounds, fallen)
### Fun proxies (dead time · repetition · choices · surprise · tension · reward · best · worst)
### S 23 checklist (item · works / confusing / broken · note)
### Persona notes (one line each: tank, healer, ranged, damage)
```

## Rules for the agents

- Send a one-line progress note every ~10 tool calls.
- If the same state repeats 3 times, or an action has no effect twice, note it as a blocker and move on, or stop.
- Screenshots only to prove a bug, under `.local/playtest/` with the run's prefix (`ptA-`, `ptB1-`…).
- At the end:
  - stop the dev server and close the browser;
  - unlink the `node_modules` junction before removing the worktree;
  - never touch the main checkout.

## After the runs

1. Merge the reports into one list, sorted by severity, with duplicates joined.
2. Fix the blockers and bugs in small PRs. Put open design questions to Marc as numbered questions.
3. Add a Progress entry (General) with the outcome. Release S 0.23.0 when chapter 1 can be finished in both modes without the Book.
