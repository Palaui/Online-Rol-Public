import { strideOf } from '../character/stats.ts';
import type { Stride } from '../gems/gems.ts';
import {
  type BattleMap,
  canStand,
  keyTile,
  LARGEST_SIDE,
  type Tile,
  tileKey,
} from '../map/battleMap.ts';
import { distance, inSight, reachable } from '../map/pathing.ts';
import type { GameState } from '../state/gameState.ts';
import { chargeFacings, chargeLane, inReach, square } from './attackReach.ts';
import { bossRulesOf, warnedAttacks } from './boss.ts';
import { expectedDamage } from './botScoring.ts';
import { type Danger, isBackline, readyChoices, SAFE, SIDES, type Walking } from './botShared.ts';
import {
  beingOfFighter,
  type Fight,
  type Fighter,
  facingToward,
  fighterHealth,
  fighterSize,
  isDown,
  isHidden,
  isStunned,
} from './fight.ts';
import { movementLeft } from './stride.ts';
import { warnedTiles } from './warnings.ts';

export function chargeDanger(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  fighter: Fighter,
): Danger {
  const chargers = fight.fighters.flatMap((other) => {
    const being =
      other.side !== fighter.side && !isDown(state, other) && beingOfFighter(state, other);
    const charge =
      being &&
      readyChoices(state, fight, other, being).find(
        ({ weaponry }) => weaponry.skill.effect === 'charge',
      );
    return being && charge ? [{ other, being, weaponry: charge.weaponry }] : [];
  });
  if (chargers.length === 0) {
    return SAFE;
  }
  return (tile) => {
    const placed = { ...fighter, tile };
    let moved: Fight | null = null;
    return chargers.reduce((sum, { other, being, weaponry }) => {
      if (other.tile.x !== tile.x && other.tile.y !== tile.y) {
        return sum;
      }
      const facing = facingToward(other.tile, tile, other.facing);
      if (!chargeFacings(other).includes(facing)) {
        return sum;
      }
      moved ??= {
        ...fight,
        fighters: fight.fighters.map((each) => (each.id === fighter.id ? placed : each)),
      };
      const lane = chargeLane(state, moved, map, { ...other, facing }, weaponry.skill.distance);
      return lane.struck?.id === fighter.id
        ? sum + expectedDamage(state, other, being, [placed], weaponry)
        : sum;
    }, 0);
  };
}

const WARNED_WEIGHT = 6;

const SAFETY_STEP = 0.5;

function stepsToSafety(
  map: BattleMap,
  warned: ReadonlyMap<string, number>,
  walking: Pick<Walking, 'size' | 'stride' | 'avoided'>,
): Map<string, number> {
  const { size, stride, avoided } = walking;
  const steps = new Map<string, number>();
  let edge: Tile[] = [];
  for (const key of warned.keys()) {
    const tile = keyTile(key);
    const safe = square(tile, 1, false).some(
      (next) =>
        !warned.has(tileKey(next)) &&
        !avoided.has(tileKey(next)) &&
        canStand(map, next, size, stride),
    );
    if (safe) {
      steps.set(key, 1);
      edge.push(tile);
    }
  }
  while (edge.length > 0) {
    const next: Tile[] = [];
    for (const tile of edge) {
      const count = (steps.get(tileKey(tile)) ?? 0) + 1;
      for (const near of square(tile, 1, false)) {
        const key = tileKey(near);
        if (warned.has(key) && !steps.has(key) && canStand(map, near, size, stride)) {
          steps.set(key, count);
          next.push(near);
        }
      }
    }
    edge = next;
  }
  return steps;
}

export function warnedDanger(
  map: BattleMap,
  fight: Fight,
  fighter: Fighter,
  walking: Pick<Walking, 'size' | 'stride' | 'avoided'>,
  charged: Danger,
): Danger {
  const warned = warnedTiles(fight, fighter.side);
  if (warned.size === 0) {
    return charged;
  }
  const steps = stepsToSafety(map, warned, walking);
  const far = map.width + map.height;
  return (tile) => {
    const key = tileKey(tile);
    const count = warned.get(key) ?? 0;
    const away = count > 0 ? (steps.get(key) ?? far) * SAFETY_STEP : 0;
    return charged(tile) + count * WARNED_WEIGHT + away;
  };
}

const FRAIL_BLOWS = 2;

const EXPOSED_WEIGHT = 2;

interface Threat {
  readonly blow: number;
  readonly cells: ReadonlySet<number>;
}

function threatOf(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  foe: Fighter,
  fighter: Fighter,
): Threat | null {
  const theirs = beingOfFighter(state, foe);
  if (!theirs || isDown(state, foe) || isHidden(foe) || isStunned(fight, foe)) {
    return null;
  }
  const blows = readyChoices(state, fight, foe, theirs).filter(
    ({ weaponry }) => weaponry.skill.effect === 'damage',
  );
  if (blows.length === 0) {
    return null;
  }
  const blow = Math.max(
    ...blows.map(({ weaponry }) => expectedDamage(state, foe, theirs, [fighter], weaponry)),
  );
  const range = Math.max(...blows.map(({ weaponry }) => weaponry.range));
  const size = fighterSize(foe);
  const steps = movementLeft(state, { ...foe, moved: 0 });
  return { blow, cells: strikeCells(map, foe.tile, steps, range, size, strideOf(state, theirs)) };
}

const CELL_SPAN = LARGEST_SIDE * 3;

function cellKey(x: number, y: number): number {
  return (y + LARGEST_SIDE) * CELL_SPAN + x + LARGEST_SIDE;
}

const offsetsByRange = new Map<number, readonly (readonly [number, number])[]>();

function reachOffsets(range: number): readonly (readonly [number, number])[] {
  const known = offsetsByRange.get(range);
  if (known) {
    return known;
  }
  const origin = { x: 0, y: 0 };
  const offsets = square(origin, Math.ceil(range), true)
    .filter((near) => inReach(origin, near, range))
    .map((near) => [near.x, near.y] as const);
  offsetsByRange.set(range, offsets);
  return offsets;
}

const strikeCellsByMap = new WeakMap<BattleMap, Map<string, ReadonlySet<number>>>();

function strikeCells(
  map: BattleMap,
  from: Tile,
  steps: number,
  range: number,
  size: number,
  stride: Stride,
): ReadonlySet<number> {
  const known = strikeCellsByMap.get(map) ?? new Map<string, ReadonlySet<number>>();
  strikeCellsByMap.set(map, known);
  const key = `${tileKey(from)}|${steps}|${range}|${size}|${stride}`;
  const remembered = known.get(key);
  if (remembered) {
    return remembered;
  }
  const spots = reachable(map, from, steps, new Set(), stride, size);
  const offsets = reachOffsets(range);
  const cells = new Set<number>();
  for (const spot of spots.keys()) {
    const anchor = keyTile(spot);
    for (let dy = 0; dy < size; dy += 1) {
      for (let dx = 0; dx < size; dx += 1) {
        for (const [ox, oy] of offsets) {
          cells.add(cellKey(anchor.x + dx + ox, anchor.y + dy + oy));
        }
      }
    }
  }
  known.set(key, cells);
  return cells;
}

export function exposedDanger(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  fighter: Fighter,
  danger: Danger,
): Danger {
  if (fighter.side !== 'party') {
    return danger;
  }
  const threats = fight.fighters.flatMap((foe) => {
    const threat = foe.side !== fighter.side && threatOf(state, fight, map, foe, fighter);
    return threat ? [threat] : [];
  });
  if (threats.length === 0) {
    return danger;
  }
  const backline = isBackline(state, fighter);
  const health = fighterHealth(state, fighter).current;
  return (tile) => {
    const harm = threats
      .filter((threat) => threat.cells.has(cellKey(tile.x, tile.y)))
      .reduce((sum, threat) => sum + threat.blow, 0);
    const frail = backline || health <= harm * FRAIL_BLOWS;
    return danger(tile) + (frail ? harm * EXPOSED_WEIGHT : 0);
  };
}

function inLane(from: Tile, tile: Tile, reach: number): boolean {
  return (from.x === tile.x || from.y === tile.y) && distance(from, tile) <= reach;
}

export function laneTrap(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  fighter: Fighter,
  danger: Danger,
): Danger {
  const lanes = fight.fighters.flatMap((other) =>
    other.side !== fighter.side && !isDown(state, other)
      ? warnedAttacks(bossRulesOf(state, other))
          .filter((attack) => attack.kind === 'lane')
          .map((attack) => ({ from: other.tile, reach: attack.reach, damage: attack.damage }))
      : [],
  );
  const being = beingOfFighter(state, fighter);
  if (fighter.side !== 'party' || lanes.length === 0 || !being) {
    return danger;
  }
  const size = fighterSize(fighter);
  const stride = strideOf(state, being);
  const lined = (tile: Tile) =>
    lanes.filter((lane) => inLane(lane.from, tile, lane.reach) && inSight(map, lane.from, tile));
  return (tile) => {
    const threats = lined(tile);
    if (threats.length === 0) {
      return danger(tile);
    }
    const escapes = SIDES.some(([dx, dy]) => {
      const next = { x: tile.x + dx, y: tile.y + dy };
      return canStand(map, next, size, stride) && lined(next).length === 0;
    });
    return escapes
      ? danger(tile)
      : danger(tile) + threats.reduce((sum, lane) => sum + lane.damage, 0);
  };
}
