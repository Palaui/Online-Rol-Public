# Progress: S 19 · Weather and the thirty days

Entries of season 19, by area, newest first in each. Each area's GDD is linked from [GDD_Index](../../GDD/GDD_Index.md).

## General

- **2026-11-02 · General · Completed** · #679
  - Completed: S 0.19.0, the S 19 release: the weather (a 30-day cycle of clear, cloudy, rain, fog, storm and snow, snow on high ground, sheltered indoor maps, the master's change for today, tomorrow's forecast in the bar), drawn as a separate layer over the maps (rain, storms, snow, a soft drifting mist, cloud shadows), with four small effects (slower travel in storm and snow, shorter sight in fog, no fire on wet ground, one more lightning jump in a storm); game dates that count the cycle («22 del cicle 14»); and S 18 polish: painted fire, ice and rubble marks, visible fighter states, family and road balance runs on demand, night over the whole battle map
  - Reason: Marc: «Fem que la 19 sigui petita»; «Ok!!» to merge and release

## Mechanics

- **2026-11-01 · Mechanics 6.5 · Added** · #678
  - Added: the cycles are counted, so a game date is a day and its cycle («22 del cicle 14»), on the world map clock and every log line
  - Reason: Marc: «Afegim un comptador de cicles … així és més fàcil seguir el jornal o fer missions amb limits de temps futures»

- **2026-11-01 · Mechanics 6.5 · Added** · #677
  - Added: the world map bar shows tomorrow's weather beside today's, so the party can choose between travelling and waiting
  - Reason: answer 539 A

- **2026-11-01 · Mechanics 6.5 · Added** · #674
  - Added: the weather matters: storms make travel a quarter longer and snow half longer; fog outdoors shortens everyone's sight by 2 tiles (the foes' too); rain, storms and snow keep fire from catching on the ground; and storms let the chain lightning jump to one foe more
  - Reason: Marc, S 19, answer 537 A: the weather should play, not only show

- **2026-11-01 · Mechanics 6.5 · Added** · #672
  - Added: the weather: every day of the 30-day cycle has its weather (fair, cloudy, rain, fog, storm or snow), rain and storms fall as snow on high ground, the toolbar shows it beside the clock, and the master can change today's weather from the master's screen; caves, mines, dungeons and maps marked as indoors never get any
  - Reason: Marc, S 19, answer 537 A

- **2026-11-01 · Mechanics 6.5 · Added** · #671
  - Added: a calendar of game days: the days run in a cycle of 30, shown *Dia 12/30, 08:00*, starting over after day 30 however many cycles are played
  - Reason: Marc, S 19: «fem calendari de dies de joc i no només hores… un cicle de 30 dies»

## Content

- **2026-11-01 · Content 2.2 · Added** · #670
  - Added: the balance simulations (run only with `npm run balance`, never on each push) now cover the weapon families and the road meetings: with one blue family weapon each, a seasoned party clears the Cova dels Ratpenats 100% of the times instead of 88%, the Mina as before, and the Vena Blava 28% instead of 0%; the road meetings stay as they were tuned
  - Reason: Marc: «està bé tenir-los, però que no ho faci a cada push a main, només quan ho necessiten»

## Screens

- **2026-11-01 · Screens 7.2 · Added** · #669
  - Added: the states a fighter is under are in sight: icons above its token (stunned, rooted, chilled, prey, marked, hooked, taunted, reloading, weapon thrown), named on the line of whoever plays, and explained when its tile is touched
  - Reason: Marc, 533 A as a general improvement: many new states were invisible on the map

## ArtAndAudio

- **2026-11-01 · ArtAndAudio · Fixed** · #676
  - Fixed: at night the darkness also covers the painted border around a battle map, which used to stay in daylight
  - Reason: answer 538 A

- **2026-11-01 · ArtAndAudio · Fixed** · #675
  - Fixed: the fog is a soft mist drifting in two layers instead of rings of ovals, and cloudy days use the same mist darkened
  - Reason: Marc: «la boira queda bastant malament, òvals concèntrics amb diferents alpha... No funciona en absolut»

- **2026-11-01 · ArtAndAudio · Added** · #673
  - Added: the weather is seen on the maps, as a separate layer over them so the maps stay as they are: rain, storms with a flash now and then, snow, banks of fog and cloud shadows, over the battle maps and the world map's land; indoor maps show none, and with reduced motion it stands still
  - Reason: Marc, S 19: «Potser podem afegir un efecte per damunt en una capa separada de boira, neu, pluja...»

- **2026-11-01 · ArtAndAudio · Fixed** · #668
  - Fixed: the fire, ice and rubble left on the ground did not fit the painted maps at all; they are now painted with the same 2-Minute Tabletop pieces as the maps (burning ground, cracked ice, small rubble), each tile with its own variant and turn
  - Reason: Marc: «vull millorar les caselles de foc i gel, no encaixen gens artísticament… una millora simple»
