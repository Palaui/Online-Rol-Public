import type Phaser from 'phaser';
import { strideOf } from '../../core/character/stats.ts';
import { armedChoice, readyWeaponry, wantedChoice } from '../../core/fight/armed.ts';
import { aimTiles, areaTiles, reachArea } from '../../core/fight/attackReach.ts';
import {
  beingOfFighter,
  type Fight,
  type Fighter,
  fighterSize,
  isStunned,
  occupiedTiles,
} from '../../core/fight/fight.ts';
import { partySight } from '../../core/fight/partySight.ts';
import { movementLeft } from '../../core/fight/stride.ts';
import { movesUser, type SkillEffect } from '../../core/gems/gems.ts';
import {
  type BattleMap,
  canWalk,
  chebyshev,
  keyTile,
  type Tile,
  terrainAt,
  tileKey,
} from '../../core/map/battleMap.ts';
import type { BrushState } from '../../core/map/brush.ts';
import { isFoggy } from '../../core/map/fog.ts';
import { peopleAbout } from '../../core/map/hours.ts';
import { reachable } from '../../core/map/pathing.ts';
import { foundBy, isSprung, mapSeenBy } from '../../core/map/secrets.ts';
import { questsOffered } from '../../core/quests/quests.ts';
import { exitUsable, usable } from '../../core/state/fightPlaces.ts';
import { knowerOf } from '../../core/state/fightState.ts';
import type { GameState } from '../../core/state/gameState.ts';
import { droppable } from '../../core/state/hanging.ts';
import { actsFor } from '../../core/state/playMode.ts';
import { actingFighter, roams } from '../../core/state/roam.ts';
import { shootable } from '../../core/state/traps.ts';
import type { TileLayout } from './terrainPainter.ts';

type Graphics = Phaser.GameObjects.Graphics;

export const REACH_COLOR = 0xf6d77a;
export const REACH_ALPHA = 0.2;
const TARGET_COLOR = 0xff6b5b;
const TARGET_ALPHA = 0.3;
const HELP_COLOR = 0x4ade80;
const AREA_ALPHA = 0.15;
const REACH_AREA_ALPHA = 0.24;
const USE_COLOR = 0x5eead4;
const USE_ALPHA = 0.3;
const HALO_COLOR = 0x10121c;
const HALO_ALPHA = 0.55;
const HELPING_EFFECTS: readonly SkillEffect[] = ['heal', 'revive', 'dash', 'jump', 'teleport'];

interface FightLayers {
  readonly marks: Graphics;
  readonly top: Graphics;
}

export function fillTiles(
  graphics: Graphics,
  layout: TileLayout,
  tiles: Iterable<Tile>,
  color: number,
  alpha: number,
): void {
  graphics.fillStyle(color, alpha);
  for (const tile of tiles) {
    graphics.fillRect(
      layout.left + tile.x * layout.size,
      layout.top + tile.y * layout.size,
      layout.size,
      layout.size,
    );
  }
}

function markTiles(
  graphics: Graphics,
  layout: TileLayout,
  tiles: Iterable<Tile>,
  color: number,
  alpha: number,
): void {
  const { size } = layout;
  const inset = Math.max(2, size * 0.07);
  const line = Math.max(2, size * 0.05);
  for (const tile of tiles) {
    const x = layout.left + tile.x * size;
    const y = layout.top + tile.y * size;
    graphics.fillStyle(color, alpha);
    graphics.fillRect(x, y, size, size);
    graphics.lineStyle(line + 2, HALO_COLOR, HALO_ALPHA);
    graphics.strokeRect(x + inset, y + inset, size - inset * 2, size - inset * 2);
    graphics.lineStyle(line, color, 1);
    graphics.strokeRect(x + inset, y + inset, size - inset * 2, size - inset * 2);
  }
}

function ringTiles(graphics: Graphics, layout: TileLayout, tiles: Iterable<Tile>, color: number) {
  const { size } = layout;
  const line = Math.max(2, size * 0.05);
  for (const tile of tiles) {
    const x = layout.left + (tile.x + 0.5) * size;
    const y = layout.top + (tile.y + 0.5) * size;
    graphics.lineStyle(line + 2, HALO_COLOR, HALO_ALPHA);
    graphics.strokeCircle(x, y, size * 0.46);
    graphics.lineStyle(line, color, 0.85);
    graphics.strokeCircle(x, y, size * 0.46);
  }
}

function paintInteractions(
  layers: FightLayers,
  state: GameState,
  map: BattleMap,
  fight: Fight,
  current: Fighter,
  layout: TileLayout,
) {
  const near = (tile: Tile) => chebyshev(current.tile, tile) <= 1;
  const viewer = knowerOf(current);
  const things: { readonly tile: Tile; readonly ready: boolean }[] = [
    ...map.vendors.map((vendor) => ({ tile: vendor.tile, ready: near(vendor.tile) })),
    ...(fight.exploring
      ? peopleAbout(state, map.people)
          .filter(
            (person) =>
              person.healPrice > 0 ||
              person.unfixes ||
              person.says !== undefined ||
              questsOffered(state, { map: map.id, person: person.id }).length > 0,
          )
          .map((person) => ({ tile: person.tile, ready: near(person.tile) }))
      : []),
    ...map.exits
      .filter((exit) => exit.to && fight.exploring && current.side === 'party')
      .map((exit) => ({
        tile: exit.tile,
        ready: exitUsable(state, fight, current, exit.tile) !== null,
      })),
    ...map.secrets
      .filter(
        (secret) =>
          (secret.kind === 'lever' || secret.kind === 'chest') &&
          !isSprung(map, secret.id) &&
          foundBy(map, secret.id, viewer),
      )
      .map((secret) => ({
        tile: secret.tile,
        ready: usable(state, fight, map, current, secret.tile) !== null,
      })),
  ];
  ringTiles(
    layers.top,
    layout,
    things.filter((thing) => !thing.ready).map((thing) => thing.tile),
    USE_COLOR,
  );
  markTiles(
    layers.marks,
    layout,
    things.filter((thing) => thing.ready).map((thing) => thing.tile),
    USE_COLOR,
    USE_ALPHA,
  );
}

export function paintFightMarks(
  layers: FightLayers,
  state: GameState,
  brush: BrushState,
  map: BattleMap,
  fight: Fight,
  layout: TileLayout,
): void {
  const roaming = roams(state, fight);
  const current = actingFighter(state, fight, brush.roamLeader);
  const being = current && beingOfFighter(state, current);
  if (!current || !being) {
    return;
  }
  if (
    !actsFor(state, fight, current) ||
    isStunned(fight, current) ||
    brush.fightMode === 'place' ||
    brush.fightMode === 'reveal'
  ) {
    return;
  }
  const wanted = wantedChoice(brush, current);
  if (!roaming) {
    const reach = reachable(
      mapSeenBy(map, knowerOf(current)),
      current.tile,
      movementLeft(state, current),
      occupiedTiles(state, fight, current.id),
      strideOf(state, being),
      fighterSize(current),
    );
    reach.delete(tileKey(current.tile));
    markTiles(layers.marks, layout, [...reach.keys()].map(keyTile), REACH_COLOR, REACH_ALPHA);
  }
  paintInteractions(layers, state, map, fight, current, layout);
  if (roaming && !wanted) {
    return;
  }
  const armed = armedChoice(state, fight, current, being, wanted);
  const weaponry = armed && readyWeaponry(state, fight, current, being, armed);
  if (!weaponry) {
    return;
  }
  const color = HELPING_EFFECTS.includes(weaponry.skill.effect) ? HELP_COLOR : TARGET_COLOR;
  if (weaponry.skill.area === 'around' && !movesUser(weaponry.skill.effect)) {
    fillTiles(
      layers.marks,
      layout,
      areaTiles(map, current.tile, current.tile, weaponry).filter((tile) =>
        canWalk(terrainAt(map, tile)),
      ),
      color,
      AREA_ALPHA,
    );
  }
  const seen = state.profile !== 'master' && isFoggy(map) ? partySight(state, fight) : null;
  fillTiles(
    layers.marks,
    layout,
    reachArea(map, current, weaponry).filter(
      (tile) => !seen || seen.has(tile.y * map.width + tile.x),
    ),
    color,
    REACH_AREA_ALPHA,
  );
  markTiles(
    layers.marks,
    layout,
    aimTiles(state, fight, map, current, weaponry).filter(
      (tile) => !seen || seen.has(tile.y * map.width + tile.x),
    ),
    color,
    TARGET_ALPHA,
  );
  markTiles(
    layers.marks,
    layout,
    map.secrets
      .filter(
        (secret) =>
          droppable(state, fight, map, current, secret.tile, weaponry.range) ||
          shootable(state, fight, map, current, secret.tile, weaponry.range),
      )
      .map((secret) => secret.tile),
    TARGET_COLOR,
    TARGET_ALPHA,
  );
}
