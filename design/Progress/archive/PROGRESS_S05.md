# Progress: S 5 · Several campaigns

Entries of season 5, by area, newest first in each. Each area's GDD is linked from [GDD_Index](../../GDD/GDD_Index.md).

## General

- **2026-10-27 · General · Completed** · #295
  - Completed: S 0.5.0, campaigns: the server keeps several campaigns sharing one world, the master picks them, assigns players and renames or deletes them; a finished character waits until the master lets it in; anyone can log out; the book knows the starting pieces and everything the party finds
  - Reason: answers 247 to 249; Marc wants a test campaign with the test player palaui

## Mechanics

- **2026-10-27 · Mechanics 1.3 · Added** · #293
  - Changes: every gem and weapon a character of the campaign gets, or that lies in the spoils, and every monster the party fights, goes into the campaign's book for all its players
  - Reason: Marc: whatever is found, wherever, is added to the codex of every player of that campaign

- **2026-10-27 · Mechanics 1.3 · Added** · #292
  - Changes: players know from the start the white gems, weapons and skills the character creator offers and the party's core gems, in the book and everywhere else
  - Reason: answer 248 A; a player waiting for the campaign to start can look at the book, which was empty

- **2026-10-27 · Mechanics 3.5 · Added** · #288
  - Changes: in *Rol*, a character its player finishes waits until the master lets it in, alone or with everyone waiting; while it waits its player can only look and change its look; getting ready and coming in are written in the log
  - Reason: answer 248 A; the master starts the campaign, and can let a test character in alone

- **2026-10-26 · Mechanics 3.5 · Added** · #284
  - Changes: the master can redo a character, emptying its passive and weapon slots (the bank stays) and sending it back to the creator, from a new *Eines del màster* part at the foot of the sheet
  - Reason: Marc did not know how to make a player build their character again

## Content

- **2026-10-26 · Content 2.0 · Changed** · #283
  - Changes: coins are named by their rarity's colour: Moneda blanca, verda, blava, lila, taronja, daurada and turquesa; campaigns saved before are renamed when loaded
  - Reason: Marc: coins are white, green, blue…, not copper or shards

## Screens

- **2026-10-27 · Screens 4.5 · Changed** · #294
  - Changes: *📖 Partides* opens a page per campaign: play it, rename it, its players with *Treure* and *Afegir un jugador*, and *Esborrar la partida*
  - Reason: Marc: the master assigns players to a campaign and renames it from there
  - Observations: checked with Playwright as `master`: `palaui` taken out of and added back to *Proves*, getting a new *Palaui* in the creator

- **2026-10-27 · Screens 4.5 · Added** · #291
  - Changes: *📖 Partides* in the master's *Configuració*: the campaigns with their characters, to move between them, rename the current one or open a new one; it opens by itself when there are several
  - Reason: answer 247 C
  - Observations: checked with Playwright: the master opens *Proves*, gives its character to `palaui`, and `palaui` comes into *Proves*, builds the character and waits

- **2026-10-27 · Screens 4.4 · Added** · #289
  - Changes: *Configuració* on the server says who is logged in and has *Tancar sessió*, which makes the browser ask for the login again
  - Reason: answer 249 A; Marc wants to switch between the master and a test player

- **2026-10-27 · Screens 3.0 · Added** · #288
  - Changes: *⏳ Preparat!* on the sheet of a player who waits, with how far each of the group is; *🚪 Deixar entrar* and *Deixar entrar tothom* on the master's sheet; the party list marks who is making their character and who waits
  - Reason: answer 248 A

- **2026-10-26 · Screens 3.0 · Fixed** · #285
  - Changes: the creator has *👑 Tornar a màster* when the master looks as a player at a character in it, and *Més tard* for the master in the single-player modes
  - Reason: Marc, as master, could not get back to the master's profile without finishing a character

## Platforms

- **2026-10-27 · Platforms 2.2 · Added** · #294
  - Changes: the master assigns logins to campaigns (one each), takes them out, and deletes campaigns other than the first (a copy stays on the server); a new campaign has no players, and its empty character goes to the first one added
  - Reason: Marc: the master assigns players to a campaign, renames it, and so on

- **2026-10-27 · Platforms 2.2 · Added** · #290
  - Changes: the server keeps several campaigns that share the world: each has its own party and progress, the master's world edits reach all of them at once, and each player plays where their login has a character. The master can open, join and rename campaigns (the screen comes next)
  - Reason: answer 247 C; Marc wants a test campaign with a test player that never touches the group's
