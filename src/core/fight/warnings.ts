import {
  type BattleMap,
  canWalk,
  chebyshev,
  FACINGS,
  type Facing,
  facingStep,
  type Tile,
  terrainAt,
  tileKey,
} from '../map/battleMap.ts';
import { distance, inSight } from '../map/pathing.ts';
import type { GameState } from '../state/gameState.ts';
import { chargeLane } from './attackReach.ts';
import { bossRulesOf, devicesLeft, type WarnedAttack, warnedAttacks } from './boss.ts';
import {
  type Fight,
  type Fighter,
  fighterHealth,
  fighterTiles,
  isDown,
  isStunned,
} from './fight.ts';

export interface Warning {
  readonly by: string;
  readonly attack?: WarnedAttack;
  readonly tiles: readonly Tile[];
  readonly facing?: Facing;
  readonly target?: Tile;
}

export const WARNED_COOLDOWN = 'warned';
export const WARNED_STRUCK = 'warnedStruck';

export function nextWarned(state: GameState, boss: Fighter): WarnedAttack | undefined {
  const attacks = warnedAttacks(bossRulesOf(state, boss));
  return attacks[(boss.cooldowns[WARNED_STRUCK] ?? 0) % Math.max(1, attacks.length)];
}

export function warningAttack(state: GameState, boss: Fighter, warning: Warning) {
  return warning.attack ?? nextWarned(state, boss);
}

export function warningsOf(fight: Fight): readonly Warning[] {
  return fight.warnings ?? [];
}

export function warnedTiles(fight: Fight, side: Fighter['side']): Map<string, number> {
  const tiles = new Map<string, number>();
  for (const warning of warningsOf(fight)) {
    const by = fight.fighters.find((each) => each.id === warning.by);
    if (!by || (by.side === side && warning.attack?.everyone !== true)) {
      continue;
    }
    for (const tile of warning.tiles) {
      tiles.set(tileKey(tile), (tiles.get(tileKey(tile)) ?? 0) + 1);
    }
  }
  return tiles;
}

function laneTiles(map: BattleMap, from: Tile, facing: Facing, reach: number): Tile[] {
  const step = facingStep(facing);
  const tiles: Tile[] = [];
  let here = from;
  for (let count = 0; count < reach; count += 1) {
    here = { x: here.x + step.x, y: here.y + step.y };
    if (!canWalk(terrainAt(map, here))) {
      break;
    }
    tiles.push(here);
  }
  return tiles;
}

function aroundTiles(map: BattleMap, centre: Tile, reach: number, sighted: boolean): Tile[] {
  const tiles: Tile[] = [];
  for (let dy = -reach; dy <= reach; dy += 1) {
    for (let dx = -reach; dx <= reach; dx += 1) {
      const tile = { x: centre.x + dx, y: centre.y + dy };
      if (
        (dx !== 0 || dy !== 0) &&
        canWalk(terrainAt(map, tile)) &&
        (!sighted || inSight(map, centre, tile))
      ) {
        tiles.push(tile);
      }
    }
  }
  return tiles;
}

function bodyAround(map: BattleMap, boss: Fighter, reach: number, sighted: boolean): Tile[] {
  const body = fighterTiles(boss);
  const own = new Set(body.map(tileKey));
  const tiles = new Map<string, Tile>();
  for (const part of body) {
    for (const tile of aroundTiles(map, part, reach, false)) {
      const seen = !sighted || body.some((each) => inSight(map, each, tile));
      if (!own.has(tileKey(tile)) && seen) {
        tiles.set(tileKey(tile), tile);
      }
    }
  }
  return [...tiles.values()];
}

function crossTiles(map: BattleMap, boss: Fighter, reach: number): Tile[] {
  const body = fighterTiles(boss);
  const own = new Set(body.map(tileKey));
  const tiles = new Map<string, Tile>();
  for (const facing of FACINGS) {
    for (const part of body) {
      for (const tile of laneTiles(map, part, facing, reach)) {
        if (!own.has(tileKey(tile))) {
          tiles.set(tileKey(tile), tile);
        }
      }
    }
  }
  return [...tiles.values()];
}

function partyStanding(state: GameState, fight: Fight): Fighter[] {
  return fight.fighters.filter((each) => each.side === 'party' && !isDown(state, each));
}

function blastTiles(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  boss: Fighter,
  warned: WarnedAttack,
): Tile[] {
  const foes = fight.fighters.filter((each) => each.side !== boss.side && !isDown(state, each));
  const inBlast = (centre: Tile, tile: Tile) => chebyshev(centre, tile) <= warned.reach;
  const centres: Tile[] = [];
  for (let count = 0; count < (warned.count ?? 1); count += 1) {
    const left = foes.filter((foe) => !centres.some((centre) => inBlast(centre, foe.tile)));
    const best = [...left].sort(
      (a, b) =>
        left.filter((each) => inBlast(b.tile, each.tile)).length -
          left.filter((each) => inBlast(a.tile, each.tile)).length ||
        distance(boss.tile, b.tile) - distance(boss.tile, a.tile) ||
        a.id.localeCompare(b.id),
    )[0];
    if (!best) {
      break;
    }
    centres.push(best.tile);
  }
  const keys = new Set<string>();
  return centres
    .flatMap((centre) => [centre, ...aroundTiles(map, centre, warned.reach, false)])
    .filter((tile) => {
      const fresh = !keys.has(tileKey(tile));
      keys.add(tileKey(tile));
      return fresh;
    });
}

function laneFacing(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  boss: Fighter,
  reach: number,
): Facing {
  const struck = FACINGS.flatMap((facing) => {
    const lane = chargeLane(state, fight, map, { ...boss, facing }, reach);
    return lane.struck && lane.struck.side !== boss.side
      ? [{ facing, gap: distance(boss.tile, lane.struck.tile) }]
      : [];
  }).sort((a, b) => a.gap - b.gap)[0];
  return struck?.facing ?? boss.facing;
}

function plannedWarning(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  boss: Fighter,
  warned: WarnedAttack,
): Warning | null {
  switch (warned.kind) {
    case 'lane': {
      const facing = laneFacing(state, fight, map, boss, warned.reach);
      const tiles = laneTiles(map, boss.tile, facing, warned.reach);
      return tiles.length > 0 ? { by: boss.id, attack: warned, tiles, facing } : null;
    }
    case 'ring':
      return {
        by: boss.id,
        attack: warned,
        tiles: bodyAround(map, boss, warned.reach, false),
      };
    case 'toll':
      return {
        by: boss.id,
        attack: warned,
        tiles: bodyAround(map, boss, warned.reach, true),
      };
    case 'flood': {
      const beside = new Set(bodyAround(map, boss, 1, false).map(tileKey));
      const tiles = bodyAround(map, boss, warned.reach, false).filter(
        (tile) => !beside.has(tileKey(tile)),
      );
      return tiles.length > 0 ? { by: boss.id, attack: warned, tiles } : null;
    }
    case 'cross': {
      const tiles = crossTiles(map, boss, warned.reach);
      return tiles.length > 0 ? { by: boss.id, attack: warned, tiles } : null;
    }
    case 'blast': {
      const tiles = blastTiles(state, fight, map, boss, warned);
      return tiles.length > 0 ? { by: boss.id, attack: warned, tiles } : null;
    }
    case 'dive': {
      const party = partyStanding(state, fight);
      const target = [...party].sort(
        (a, b) =>
          fighterHealth(state, a).current - fighterHealth(state, b).current ||
          a.id.localeCompare(b.id),
      )[0];
      if (!target) {
        return null;
      }
      return {
        by: boss.id,
        attack: warned,
        tiles: [target.tile, ...aroundTiles(map, target.tile, warned.reach, false)],
        target: target.tile,
      };
    }
  }
}

function ready(fight: Fight, boss: Fighter): boolean {
  return fight.round >= (boss.cooldowns[WARNED_COOLDOWN] ?? 0);
}

export function warnsThisTurn(state: GameState, fight: Fight, boss: Fighter): boolean {
  const warned = nextWarned(state, boss);
  return (
    !fight.exploring &&
    warned !== undefined &&
    !(warned.untilDevices === true && devicesLeft(state, fight).length === 0) &&
    !isDown(state, boss) &&
    ready(fight, boss) &&
    !warningsOf(fight).some((each) => each.by === boss.id)
  );
}

export function withWarningPlaced(state: GameState, fight: Fight, bossId: string): Fight {
  const boss = fight.fighters.find((each) => each.id === bossId);
  const map = state.maps[fight.map];
  const warned = boss && nextWarned(state, boss);
  if (!boss || !map || !warned || !warnsThisTurn(state, fight, boss) || isStunned(fight, boss)) {
    return fight;
  }
  const warning = plannedWarning(state, fight, map, boss, warned);
  return warning ? { ...fight, warnings: [...warningsOf(fight), warning] } : fight;
}
