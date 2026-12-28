# Progress: S 27 · Ready for chapter 2

Entries of season 27, by area, newest first in each. Each area's GDD is linked from [GDD_Index](../../GDD/GDD_Index.md).

## General

- **2026-11-10 · General · Changed** · #1028
  - Changes: `npm run balance` takes 1 min 53 s instead of 9 min 32 s, with the same 77 results. First the simulator: bots remember within a turn what does not change (hit chances, attack worth, tile dangers, targets, occupied tiles), sight and ground are shared between copies of a map, footprint gaps are worked out directly, foe strike areas use numbers, and simulations skip the game log and the master's prompts (the arena 3.5 times faster, dungeons 2.3). Then every cell of every check runs as its own job in one pool of at most five worker threads
  - Reason: answers 881 A and 882, Marc: «m'agradaria que una sessió de balanç trigués màxim 2 minuts»; «primer fer una mesura de una cosa petita… després començar per optimització de codi… després paral·lelitzar, màxim 5 nuclis»

## Content

- **2026-11-10 · Content 3 · Changed** · #1029
  - Changes: places renamed where the name no longer fit: *Riudarenes* is now *Estanyol* (with its arena, *Arena d’Estanyol*, and every text that names it), the *Masmorra de la Font Negra* the *Cova de la Font Negra*, the *Mina Vella de l’Engolidor* just the *Mina Vella*, and the *Pas del Sud-est* the *Coll de la Boira*; place names are capitalised as proper names (*Prat de les Cabres*, *Camps del Molí*, *Bassa de les Bessones*). Only names change: ids stay, so saves keep working
  - Reason: answers 884 A to 888 A, Marc: «Reanomenar llocs, riudarenes ja no té sentit, abans era un desert i ara ja no»

- **2026-11-10 · Content 3.2 · Changed** · #1027
  - Changes: the *Esperit de la campana* (the guild boss of *La Cripta de les Campanes*) deals 1 more damage
  - Reason: the miner skeletons lost 1 health for the Mina Vella (#1004), and two of them guard the crypt, so a seasoned party cleared it 90% of the times (≤85%); with the extra damage it is back at 82%
