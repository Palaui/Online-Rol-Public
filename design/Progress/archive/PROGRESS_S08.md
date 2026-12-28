# Progress: S 8 · Centred windows

Entries of season 8, by area, newest first in each. Each area's GDD is linked from [GDD_Index](../../GDD/GDD_Index.md).

## General

- **2026-10-27 · General · Completed** · #316
  - Completed: S 0.8.0, easier master tools: any slot is edited directly from its panel (put, change from a searchable list, store, delete), the book gives pieces straight to a character's bank and devices to the party, and every panel is a centred window with a round ✕
  - Reason: Marc: giving and taking things as master, and the book, should be easy and friendly

## Screens

- **2026-10-27 · Screens 1.2b, 2.2 · Changed** · #315
  - Changes: every panel is a centred window on phone and computer with a round ✕, instead of a sheet rising from below; editors get the ✕ too; panels sit over the log's notices; the connection notice is centred again; the bank shows the party's merging devices
  - Reason: Marc: the master's panels rising from below were awkward, and devices were only visible in a tooltip
  - Observations: checked with Playwright at 420 and 1280 wide: the party list, the gem editor, the slot panel and the creation screen; reviewed `palaui` live: sheet, piece card, world, book and logging out (the site asks for the login again)

- **2026-10-27 · Screens 2.2 · Changed** · #314
  - Changes: the book gives a gem or weapon straight to a character's bank (*🎁 Nil*); merging devices are added to or taken from the party from the book instead of being picked up; the hand and the piece card close with a round ✕
  - Reason: Marc: selecting a device in the book left it in the hand with no ✕, and giving things to the party was awkward
  - Observations: checked with Playwright as `master`: *Espasa vella* given to Palaui lands in their bank, the device of 2 is added and shows *Desbloquejat per al grup*, and the hand's ✕ empties it

- **2026-10-27 · Screens 2.2 · Added** · #313
  - Changes: as master, touching any slot opens its panel to put, change (from a searchable list of what fits), store in the bank, take or delete its piece, without holding anything
  - Reason: Marc: giving gems as master was awkward; he wants to touch a slot and choose whether its piece goes, changes or a new one comes
  - Observations: checked with Playwright as `master`: an empty bank slot of *Proves* gets *Cor ferm* found by searching «cor ferm», and the full slot then offers *Canviar per…*, *Agafar* and *Eliminar*
