# Architecture

How the code is organized and why. Design lives in [design/](design/DESIGN_GUIDELINES.md); code conventions in [CODE_GUIDELINES.md](CODE_GUIDELINES.md).

Goal: **easy to extend and change.** Game logic doesn't depend on [Phaser](https://phaser.io) or the browser, so it can be tested in Node in milliseconds, and new systems are new modules instead of edits to existing ones.

## Layers

```
content/   Game data and translated text                          no engine code
   ↓ read by
core/      Pure logic: state, actions, rules, save                pure TS, no engine,
                                                                  tested with Node
   ↓ state          ↑ actions
game/      Phaser: scenes, sprites, camera, input                 only renders state
ui/        HTML/CSS overlay: menus, HUD, dialogs                  and dispatches actions
   ↓
platform/  Storage, audio, network, lifecycle, SDKs               one adapter per platform
```

| Layer | May import | Must not import |
|---|---|---|
| `core` | `core` | `phaser`, `game`, `ui`, `platform`, `app`, browser APIs |
| `content` | `core` (types and helpers) | `phaser`, `game`, `ui` |
| `game` | `core`, `content`, `platform`, `phaser` | `ui` |
| `ui` | `core`, `content`, `platform` | `phaser`, `game` |
| `platform` | `core` (types only: `tests/docs/importCycles.test.ts` checks it; the app passes in what platform needs, like the campaign path) | `game`, `ui` |
| `app` | everything except `debug` | — (wires the layers together) |
| `debug` | everything | — (dev builds only) |
| `server` | `core`, `content` (the first campaign and new content for old saves) | `phaser`, `game`, `ui`, `platform`, `app`, browser APIs |

Every layer's rules are enforced by lint (`biome.json`).

Layers are created when the first code needs them; today every layer but `debug` exists.

## State and actions

- **No circles.** Modules never import each other in a circle, even through others, so none is read before it is ready; `tests/docs/importCycles.test.ts` checks it. A reducer that needs the whole `reduce` gets it as an argument (`reduceSpoils`, `reduceRoads`), and small shared pieces live in leaf modules (`core/random.ts`, `core/talk/topics.ts`, `core/map/roadEncounter.ts`).
- **One immutable state.** The game state is a plain, serializable object.
- **Every change is an action.** A pure function `reduce(state, action)` returns the new state plus the events to show.
- **Derived data is computed, never stored.** Anything that can be calculated from the state and the content is a pure function, not a field.
- **Observer.** A store notifies subscribers after each action. `game` and `ui` subscribe, redraw what changed, and send actions back. They never change the state directly.

Consequences:
- Saving is serializing the state; loading is replacing it.
- A test scenario is a state written by hand, or a list of actions replayed from the start.
- Any bug can be reproduced as "this state plus this action".

## Systems

Code is organized by **systems** (movement, inventory, combat…), each in its own folder or file inside its layer. A system owns its state slice, its actions and its tests. A new system is a new module; existing ones only change when their own behaviour changes.

The game log follows the same split: `core/log/gameLog.ts` only joins the lines each system writes for an action (`fightLog.ts`, `tableLog.ts` for rolls, notes, scenes and decisions, `worldLog.ts`, `itemsLog.ts`, `questsLog.ts`); a new action adds its lines in its own system's file.

**Systems listen to events, not to each other.** When one system needs to know what another did, it reads the events of the action in `reduce` instead of being called by it, so either can change or go without touching the other.

## Server

Online play goes through a small campaign server (`server/`), Node with [ws](https://github.com/websockets/ws). It keeps the group's campaigns, which share one world, and is the only one that changes them. The rules of the table live in `core` (`core/online/`) and are pure: `playAt(table, seat, action)` checks who asks (`seats.ts`: the master or a player, from the login), runs the game's own `reduce` on that person's view of the campaign (`personal.ts`: their hand, profile, chosen character and screens are theirs, the rest is shared) and returns the new table and the changes, entry by entry (`changes.ts`). Which fields are the shared world and which are each campaign's own (its party and progress: what it explored, found and discovered, and the stock left in its shops) is in `sharedWorld.ts`; `lobby.ts` names the campaigns and finds a player's. The server only moves messages in and out (`server/campaignServer.ts`), passes world changes on to the other campaigns, and writes each campaign to disk (`server/campaignShelf.ts`, one `server/campaignFile.ts` each). The campaign's play mode is shared; in *Videojoc* the server does the master's work itself: `core/online/machine.ts` says what the master would do next (admit characters, start the fight, roll the initiative, play the foes with the bot, close the fight with its loot) and the server plays it as a seat of its own a moment after each change. `masterDue` in the same file is that decision alone; the game played alone without a server (`ui/director.ts`) asks it too and only adds its own messages and pauses, so both decide the same way. A player's view of the campaign always plays in *Rol*, so they move only their own character.

- **Who:** on the VPS the web server asks for the login and passes it on in the `X-Remote-User` header; the server only listens on `127.0.0.1`, so nobody else can set it. In dev, `?as=<login>` on the page's address stands in for it.
- **Dev:** `npm run dev` attaches the campaign server to Vite's own server at `/ws` (`scripts/campaignServerPlugin.ts`), saving in `.local/campaign/`, so one command runs both.
- **VPS:** `npm run build` bundles the server with its dependencies into `dist-server/main.js`, which only needs Node; it listens on `127.0.0.1`, saves in systemd's state folder (`/var/lib/online-rol`), and the web server passes `/ws` on to it.

## Game and UI

The game is drawn by Phaser on a canvas that fills the window (`Scale.RESIZE`): a backdrop scene and the map scene (`game/MapScene.ts`), which draws the battle map the master is viewing and turns touches into actions. What the map tools are set to (brush, measure, fight mode, chosen attack) is a small shared object made in `core/map/brush.ts` and passed to both the scene and the UI by `main.ts`. In a fight, the scene hands every touched tile to `ui/fightActions.ts` (`fightTileHandler`), which rolls the dice and dispatches the action, so the scene stays a drawing (online the server rolls them again, `core/online/serverDice.ts`). An attack is worked out in three steps in `core/fight/`: what each being can attack with (`attackChoices.ts`), where it reaches and whom it hits (`attackReach.ts`), and the rolls and their outcome (`attack.ts`). Fights are reduced in `core/state/fights.ts`, which hands each action to its part: `fightOpening.ts` (starting and initiative), `fightMoves.ts` (moving, following, turning, the order), `fightAttacks.ts`, `fightPlaces.ts` (secrets and exits) and `fightTurns.ts` (spotting at the end of a turn), sharing the small helpers in `fightState.ts`. Outside fights, the scene hands every touched tile to `ui/mapEditActions.ts` (`mapEditHandler`), which does what the master's chosen tool means, one small function per tool. The scene only decides what to draw and hands each part to `game/map/`: its layers, made, cleared and drawn for standing things and the fog in `mapLayers.ts`, the camera (`mapCamera.ts`: following, focus, zoom, pan and the fitted layout), the joystick (`Joystick.ts`), the baked terrain (`BakedTerrain.ts`), the floors below (`FloorsBelow.ts`), lazy art loading (`ArtLoader.ts`), the secrets with their threads and glows (`secretsLayer.ts`), the editor's marks (`editorMarks.ts`), and painters such as `fightMarks.ts` for reach, targets and things to use, `fogPainter.ts`, and the grid in `terrainPainter.ts`. Styles with painted art (`game/map/artKit.ts`) bake the map from pictures in `public/art/2mt/` (`artPainter.ts`, made from the downloaded packs by `scripts/artKit.ts`) instead of the drawn terrain, and a light map at a quarter of the size (`lightPainter.ts`) is multiplied into that picture; both are baked only when the map changes. A map's free decor (`core/map/decor.ts`) is drawn into the same picture by `game/map/decorArt.ts` in three layers; its pieces come from the catalogue `content/decor.json` and are loaded only when a map uses them, and the map editor places them with `ui/decorTools.ts`, with ready sets and scatter brushes from `content/decorSets.ts`. Floor zones (`core/map/floors.ts`) are painted under the decor by `game/map/floorZones.ts`, The painted world map splits in two: `core/world/worldRelief.ts` works out the relief, the water and the clouds as plain pixels (pure, so the server runs it; `server/reliefMaker.ts` makes it in slices, keeps it per world digest and sends it as PNG through the campaign socket), and `game/world/PaintedWorld.ts` lays the floor textures, places and trees between those layers. A map with a floor below gets that floor baked once, small and darkened, under its own picture (`game/map/FloorsBelow.ts`), and `content/mapChecks.ts` checks that the world's maps place everyone where they can stand and block the squares under big furniture. The same module plays monster turns with the bot from `core/fight/bot.ts`, and `core/fight/difficulty.ts` plays whole fights with that bot on a copy of the campaign to rate them before they start. A third scene, the world scene (`game/WorldScene.ts`), draws the campaign's world map with a camera that zooms and pans, its places and paths and the party's flag; it hands every tap to `ui/worldActions.ts` (`worldTapHandler`), which decides from the world mode what the tap means. The world's rules live in `core/world/` (terrain, places and paths, the journey) and battle maps for places are generated by `core/map/generator.ts` from a seed. The world's terrain is a canvas texture painted from a soft field of the cells (`game/world/terrainImage.ts`) in one of two looks (`game/world/worldLook.ts`), chosen on each device and kept by `app/preferences.ts`. Menus, counters and lists are HTML/CSS on top of it (`#ui`), which gives crisp text, any font, scrolling and accessibility for free. `main.ts` starts both.

## Content

- Data that people edit by hand or with tools is JSON or YAML, checked when loading and in the tests with clear error paths.
- **Identifiers** are unique, internal and language-independent: `snake_case`, optionally with a type prefix (`item_sword_short`).
- **Text** lives in files per language; data only references text keys. A test checks that every language has the same keys.

## Testing and debugging

- **Vitest** runs tests on `core` and `content` in Node.
- **Regression suite:** `npm test` runs every test in `tests/`, to check nothing broke.
- **Ad hoc tests** are welcome: when a bug is found or a scenario is written, a test reproduces it. Keep it in the suite if it guards something worth keeping.
- **Presenters** turn state into the exact strings shown on screen. The UI and the debug API both use them, so tests can check what the player reads.
- **Debug API:** in dev builds, a `window.__onlineRol` object drives the running game (load a scenario, dispatch actions, read the state). Claude uses it from Playwright.
- **Screenshots** only for UI and art.

## Folders

```
src/
  core/        pure logic, one folder or file per system
  content/     game data and texts: world.json holds the whole world (gems, weapons, monsters, looks, quests, maps, places, the world map), read by world.ts; the sample campaign adds the party and the start
  game/        Phaser: createGame.ts and one scene per file
  ui/          HTML/CSS: menus, HUD, dialogs
  platform/    storage, audio, network, lifecycle (web first)
  app/         wiring: session, version
  debug/       window API
  main.ts
server/        campaign server: main.ts (standalone), campaignServer.ts (WebSockets), campaignShelf.ts (the campaigns), campaignFile.ts (disk), seed.ts (first and new campaigns), vite.config.ts (bundle)
tests/         Vitest, mirroring src/ (see tests/README.md)
```
