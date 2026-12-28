# GDD: Platforms

Covers: Web, mobile, desktop stores, web portals, saving. Index: [GDD_Index](GDD_Index.md). Progress: [PROGRESS_Platforms](../Progress/PROGRESS_Platforms.md).

## 1. Web

### 1.1 Browser first
- The game runs in the browser, on computers and phones.

## 2. Server

### 2.1 Our own server
- Online play goes through our own small server on our VPS, written in TypeScript and sharing the game's rules code.
- The server keeps the group's campaigns and is the only one that changes them: each action goes to it, it plays it with the same rules as the game, as whoever sent it, and sends everyone what changed (only the entries that changed, not the whole campaign). Someone who comes in gets the whole campaign.
- What each person has in hand, the profile, the character on their sheet and the screens they look at are theirs; the rest is shared, the campaign's play mode too.
- It saves the campaign on its disk a second after each change and keeps a copy every hour for three days, so a restart or a bad change loses nothing.
- The first time, it starts the sample campaign, whose characters already belong to the players' logins.
- The game plays on the server whenever it is opened from the site (not from `localhost`): it says *Connectant amb la partida…* until the campaign arrives, then shows it. Each action goes to the server and the screen changes when the server answers; looking around (another sheet for the master, a map, the book) stays on the device. If the connection drops it says *S'ha perdut la connexió. Tornant a connectar…* and comes back on its own with the whole campaign. A connection that has not opened after 3 s is dropped and tried afresh at once (waiting twice as long each time it hangs again, up to 12 s), since some networks lose a share of new connections and the system would wait about 20 s on each. What the server refuses says *Això no ho pots fer.*, or *El màster encara no t'ha donat cap personatge.* to a player with none.
- On the server a player has no *Jugador / Màster* switch and nobody has the new campaign in *Opcions* (*Reiniciar la partida* is on the campaign's page instead). The master keeps the switch, in *Opcions*, to look as a player, in any mode and at any moment.
- **2.1b Play modes on the server** (answer 304 A): each campaign has its own mode, which only the master changes, at any moment, in *Opcions* (*Mode d'aquesta partida*); it starts as *Rol*. Choosing it moves the master to the profile the mode plays as (*Jugador* in *Videojoc*, *Màster* otherwise), and the switch takes them back whenever they want.
  - *Rol*: as before.
  - *Videojoc*: the server itself does the master's work, whether the master is connected or not: it admits the characters that finish the creator, starts the fight when the foes see the party, rolls the initiative, plays the foes' turns and closes a won or lost fight with the loot it rolled, a moment after each change. A foe that moves stops for a moment before attacking or ending its turn, so the table sees where it goes. Marc wants it to come in as the master and play a character (answer 304 A): the master, as *Jugador*, moves any of the party, and each player moves only their own character. Party characters nobody plays wait for the master on their turn.

### 2.2 Players and their characters
- On the server there can be **several campaigns** (answer 247 C): they all share the **world** (gems, weapons, monsters, looks, quests, the starting choices, the world map, the maps and the places), and each has its own **party** and **progress** (its characters, log, journey, fights, what it explored, found and discovered on the maps and the world, what the book shows its players, its quests' progress and rewards, its devices and the stock left in its shops). Whatever the master changes in the world, in any campaign, reaches the others at once. The first campaign, *La Vall*, is the group's; others, like a test one, can have other players.
- A new campaign starts with the world as it is then and the sample campaign's start (the places known at the start, an empty log) and no players: its one empty character, *Personatge*, in the creator, goes to the first player the master adds; the master never gets the creator for it, on the server only players build their own characters.
- The master **assigns players to campaigns** (Marc's request): a login plays one campaign at a time. Adding a login to a campaign takes it out of the one it had and, if it has no character there, gives it a new empty one in the creator, named after the login; giving a login a character in *Aparença* does the same. *Treure* leaves the login without a character in that campaign, and it goes back to a campaign where it still has one, or to *La Vall*. Whoever is moved goes there at once. Deleting a campaign (never the first) keeps a copy on the server and sends its players back the same way. The master chooses which campaign to play (*🏰 Partides*, [Screens 4.5](GDD_Screens.md#4-settings)) and is shown it again the next time they come in, while the server runs. Whoever opens the game there plays it in the campaign's mode ([2.1b](#21-our-own-server)); without the server the modes are chosen for the browser's own game (answer 234 A).
- Each person is who they log in to the site as (answer 230): **master** runs the game and is the only master (answer 231 A); every other login is a player.
- Each character can belong to one player's login, which the master sets in the character's *Aparença* panel (*Usuari del jugador*); a login belongs to one character at most. In the party list the master sees each character's login.
- A login with no character in its campaign sees only *👤 Encara no tens personatge* on the sheet, with its login on top, and never another character's sheet or creator.
- Anyone can log out from *Opcions* ([Screens 4.4](GDD_Screens.md#4-settings)) and come in again as someone else.
- A player plays the character their login belongs to and nobody else's. The master can send a character back to the character creator, and a player whose character is there goes through it the next time they come in (answer 232 B).

### 2.3 One world
- There is **one world** (answers 272 A to 274 A): the world the master edits in the game on the server (maps, places, gems, monsters, looks, quests…) is the world. The code keeps an exact copy in one data file, `src/content/world.json`, which the game uses without the server.
- **Pulling** (`npm run world:pull`, run by Claude when Marc asks to keep the server's changes, and always before changing content in the code): it reads the server's world and writes it into the file, keeping each place's and path's starting discovery and each shop's starting stock, and opens a PR. `--diff` only lists what differs; `--base-only` keeps the code's world and records the server's as seen, so the next deploy gives the code's world to the server.
- **Deploying**: the file remembers the server's world at the last pull. When the server starts, if its world is still that one, it takes the code's world, keeping every campaign's progress; if the master edited it after the last pull, it keeps its own and warns, so nothing the master edited is ever lost. Since only Marc edits, this almost never happens.

### 2.4 Problem reports
- On the server, *⚙ Opcions* has *🐞 Informar d'un problema* for everyone (answer 649 A): a box to write what happened and *Enviar*. The server keeps the words with who sent them, the campaign, the game's version, the real time and the whole campaign as it was at that moment, so the problem can be looked at later; the card says *Enviat. Gràcies!*, or that it could not be sent.
- **Pulling the reports** (`npm run reports:pull`, as the master, like the world): it brings the reports not yet pulled into `.local/reports`, one file each, and prints who wrote what; `--all` brings them all again. Claude reads them and turns them into fixes.

### 2.5 Fight simulations

The master can play any fight of the world apart from the campaigns (Season 25, answers 790–793 and 812–814), from a scenario ([Content 8](GDD_Content.md#8-fight-scenarios)) and one of four gear choices around the expected one.

- The server opens a game of its own for it, *Simulació · <fight>*, with the reference party at that gear and the fight started, and moves the master there. It is never saved to disk nor listed with the campaigns, its world edits stay in it, and the real campaign is never touched (answer 813 A).
- The master plays the four characters by initiative; the server rolls the initiative and plays the foes, as in *Videojoc* (answers 792 and 814 A).
- When one side is down, the server keeps the result (who won, rounds, share of health lost, characters down, gear) in `simulations.jsonl`, takes the master back to the campaign they came from and tells them the result. Leaving a simulation keeps nothing (answer 793 A).
- A master who reconnects during a simulation comes back to it; one who starts another leaves the first. A server restart drops it.
- `npm run simulations:pull` (with `ROL_PASSWORD`) writes the results to `.local/simulations/` as a table, to compare with the lab's `scenarios.md`.

## 3. Deploy

### 3.1 Releases go live
- Every release on `main` is published to our own server, game and server together.
- While the game is in development, the site asks for a password.
- The game reaches the room server at `/ws` on the same address.

## 4. Saving

### 4.1 Saved in the browser without the server
- Played without the server (single player, on `localhost`), changes are saved in the browser of the device at most every second and a half (a burst of changes is saved once), and at once when the page is hidden or closed.
- Opening the game again continues where it was, hand included. A save from before the looks gets them when it is loaded: the campaign's looks, each monster's look, and the looks the markets sell (with the hermitage's candle-maker); a save that already has looks is left as it is. A save that is broken or from an older version is not loaded, and the sample campaign starts instead.
- On the site, the campaign is saved on our server instead, so the group shares it ([Platforms 2.1](#21-our-own-server)).

### 4.2 Backups on the server
- While a campaign is played, the server keeps a copy of it every 15 minutes (answer 650 A); when nobody plays, no copies are made. It keeps every copy of the last two days with play, and the last copy of each of the 30 days with play before them. Restarting a campaign keeps a copy of how it was too.
- On a campaign's page in *🏰 Partides*, the master has *Còpies de seguretat*: *Veure les còpies* lists them, newest first, by day and hour, and *Tornar aquí* (touched twice) brings the campaign back to that copy for everyone at the table. The world stays as it is now, since it is shared, and a copy of what was replaced is kept first, so going back can be undone.
