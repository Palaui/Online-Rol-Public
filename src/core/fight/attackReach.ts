import { movesUser, type SkillEffect } from '../gems/gems.ts';
import {
  type BattleMap,
  canWalk,
  chebyshev,
  footprint,
  type Tile,
  terrainAt,
  tileKey,
} from '../map/battleMap.ts';
import { distance, inSight } from '../map/pathing.ts';
import type { GameState } from '../state/gameState.ts';
import { STORM_JUMPS, weatherOfFight } from '../world/weather.ts';
import type { Weaponry } from './attackChoices.ts';
import {
  FACINGS,
  type Facing,
  type Fight,
  type Fighter,
  facingStep,
  facingToward,
  fighterAt,
  fighterSize,
  fighterTiles,
  isDown,
  nearestTile,
  occupiedTiles,
} from './fight.ts';

export const MELEE_RANGE = 1;
const LINE_SAMPLES_PER_TILE = 4;
const REACH_TOLERANCE = 1e-9;

interface ChargeLane {
  readonly path: readonly Tile[];
  readonly struck: Fighter | null;
  readonly wall: boolean;
}

export function chargeLane(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  user: Fighter,
  length: number,
): ChargeLane {
  const step = facingStep(user.facing);
  const path: Tile[] = [];
  let here = user.tile;
  for (let count = 0; count < length; count += 1) {
    const next = { x: here.x + step.x, y: here.y + step.y };
    const struck = fighterAt(state, fight, next);
    if (struck) {
      return { path, struck, wall: false };
    }
    if (!canWalk(terrainAt(map, next))) {
      return { path, struck: null, wall: true };
    }
    path.push(next);
    here = next;
  }
  return { path, struck: null, wall: false };
}

export function chargeFacings(user: Fighter): readonly Facing[] {
  return user.source.kind === 'character' ? FACINGS : [user.facing];
}

function chargeTiles(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  user: Fighter,
  weaponry: Weaponry,
) {
  if (user.moved !== 0) {
    return [];
  }
  return chargeFacings(user).flatMap((facing) => {
    const lane = chargeLane(state, fight, map, { ...user, facing }, weaponry.skill.distance);
    return [...lane.path, ...(lane.struck ? [lane.struck.tile] : [])];
  });
}

export function aimedCharge(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  user: Fighter,
  target: Tile,
  weaponry: Weaponry,
): ChargeLane | null {
  if (user.moved !== 0) {
    return null;
  }
  const facing = facingToward(user.tile, target, user.facing);
  if (!chargeFacings(user).includes(facing)) {
    return null;
  }
  const lane = chargeLane(state, fight, map, { ...user, facing }, weaponry.skill.distance);
  const reached = [...lane.path, ...(lane.struck ? [lane.struck.tile] : [])].some(
    (tile) => tileKey(tile) === tileKey(target),
  );
  return reached ? lane : null;
}

export function inReach(from: Tile, to: Tile, range: number): boolean {
  if (range <= MELEE_RANGE) {
    return chebyshev(from, to) <= MELEE_RANGE;
  }
  return distance(from, to) <= range + REACH_TOLERANCE;
}

export function square(center: Tile, size: number, withCenter: boolean): Tile[] {
  const tiles: Tile[] = [];
  for (let dy = -size; dy <= size; dy += 1) {
    for (let dx = -size; dx <= size; dx += 1) {
      if (withCenter || dx !== 0 || dy !== 0) {
        tiles.push({ x: center.x + dx, y: center.y + dy });
      }
    }
  }
  return tiles;
}

const linesByMap = new WeakMap<BattleMap, Map<number, Map<number, readonly Tile[]>>>();

const LINE_OFFSET = 64;

const LINE_SPAN = 256;

function lineSpot(tile: Tile): number {
  return (tile.y + LINE_OFFSET) * LINE_SPAN + tile.x + LINE_OFFSET;
}

function line(map: BattleMap, from: Tile, toward: Tile, length: number): readonly Tile[] {
  let byLength = linesByMap.get(map);
  if (!byLength) {
    byLength = new Map<number, Map<number, readonly Tile[]>>();
    linesByMap.set(map, byLength);
  }
  let kept = byLength.get(length);
  if (!kept) {
    kept = new Map<number, readonly Tile[]>();
    byLength.set(length, kept);
  }
  const key = lineSpot(from) * LINE_SPAN * LINE_SPAN + lineSpot(toward);
  const known = kept.get(key);
  if (known) {
    return known;
  }
  const traced = tracedLine(map, from, toward, length);
  kept.set(key, traced);
  return traced;
}

function tracedLine(map: BattleMap, from: Tile, toward: Tile, length: number): Tile[] {
  const span = distance(from, toward);
  if (span === 0) {
    return [];
  }
  const tiles = new Map<string, Tile>();
  const steps = Math.ceil(length * LINE_SAMPLES_PER_TILE * 2);
  for (let step = 1; step <= steps; step += 1) {
    const share = step / LINE_SAMPLES_PER_TILE / span;
    const tile = {
      x: Math.round(from.x + (toward.x - from.x) * share),
      y: Math.round(from.y + (toward.y - from.y) * share),
    };
    if (terrainAt(map, tile) === 'wall' || terrainAt(map, tile) === null) {
      break;
    }
    if (!inReach(from, tile, length)) {
      break;
    }
    if (tileKey(tile) !== tileKey(from)) {
      tiles.set(tileKey(tile), tile);
    }
  }
  return [...tiles.values()];
}

function ray(map: BattleMap, from: Tile, toward: Tile, reach: number): Tile[] {
  const dx = toward.x - from.x;
  const dy = toward.y - from.y;
  const steps = Math.max(Math.abs(dx), Math.abs(dy));
  const tiles: Tile[] = [];
  for (let step = 1; steps > 0; step += 1) {
    const tile = {
      x: from.x + Math.round((dx * step) / steps),
      y: from.y + Math.round((dy * step) / steps),
    };
    const ground = terrainAt(map, tile);
    if (ground === null || ground === 'wall' || !inReach(from, tile, reach)) {
      return tiles;
    }
    tiles.push(tile);
  }
  return tiles;
}

export function areaTiles(
  map: BattleMap,
  from: Tile,
  target: Tile,
  weaponry: Weaponry,
): readonly Tile[] {
  const { area, size } = weaponry.skill;
  switch (area) {
    case 'single':
      return [target];
    case 'around':
      return square(from, size, false);
    case 'line':
      return line(map, from, target, size);
    case 'blast':
      return square(target, size, true);
    case 'ray':
      return ray(map, from, target, weaponry.range);
    case 'chain':
      return [target];
  }
}

function aroundFighter(user: Fighter, size: number): Tile[] {
  const own = new Set(fighterTiles(user).map(tileKey));
  const tiles = new Map<string, Tile>();
  for (const tile of fighterTiles(user)) {
    for (const near of square(tile, size, false)) {
      if (!own.has(tileKey(near))) {
        tiles.set(tileKey(near), near);
      }
    }
  }
  return [...tiles.values()];
}

export function landingFree(
  map: BattleMap,
  taken: ReadonlySet<string>,
  user: Fighter,
  target: Tile,
) {
  return footprint(target, fighterSize(user)).every(
    (tile) => canWalk(terrainAt(map, tile)) && !taken.has(tileKey(tile)),
  );
}

function reachesSelf(weaponry: Weaponry): boolean {
  const { affects, effect } = weaponry.skill;
  return affects !== 'foes' && (effect === 'heal' || effect === 'restore' || effect === 'cleanse');
}

const THROWN_EFFECTS: readonly SkillEffect[] = ['throw', 'recall', 'warp'];

export function isThrowing(weaponry: Weaponry): boolean {
  return THROWN_EFFECTS.includes(weaponry.skill.effect);
}

function sameSpot(one: Tile, other: Tile): boolean {
  return one.x === other.x && one.y === other.y;
}

export function canAim(map: BattleMap, from: Tile, target: Tile, weaponry: Weaponry): boolean {
  const { skill } = weaponry;
  if (skill.effect === 'camp') {
    return false;
  }
  if (skill.effect === 'throw' || skill.effect === 'cloud') {
    const ground = terrainAt(map, target);
    return (
      !sameSpot(from, target) &&
      ground !== null &&
      ground !== 'wall' &&
      inReach(from, target, weaponry.range) &&
      inSight(map, from, target)
    );
  }
  if (skill.effect === 'dash') {
    return sameSpot(from, target);
  }
  if (movesUser(skill.effect)) {
    return (
      !sameSpot(from, target) &&
      canWalk(terrainAt(map, target)) &&
      distance(from, target) <= skill.distance + REACH_TOLERANCE &&
      (skill.effect === 'jump' || inSight(map, from, target))
    );
  }
  if (skill.area === 'around') {
    return true;
  }
  if (skill.area === 'line') {
    return !sameSpot(from, target);
  }
  if (sameSpot(from, target)) {
    return reachesSelf(weaponry);
  }
  return inReach(from, target, weaponry.range) && inSight(map, from, target);
}

export function affected(
  state: GameState,
  user: Fighter,
  other: Fighter,
  weaponry: Weaponry,
): boolean {
  const { effect, affects } = weaponry.skill;
  if (isDown(state, other) !== (effect === 'revive')) {
    return false;
  }
  if (other.id === user.id) {
    return reachesSelf(weaponry);
  }
  if (affects === 'everyone') {
    return true;
  }
  return (affects === 'allies') === (other.side === user.side);
}

function returnLane(map: BattleMap, user: Fighter, landed: Tile): Tile[] {
  return [landed, ...line(map, landed, user.tile, distance(landed, user.tile))].filter(
    (tile) => !fighterTiles(user).some((own) => tileKey(own) === tileKey(tile)),
  );
}

export function thrownTargets(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  user: Fighter,
  target: Tile,
  weaponry: Weaponry,
): Fighter[] {
  const landed = user.thrown?.tile;
  const lane =
    weaponry.skill.effect === 'throw'
      ? canAim(map, user.tile, target, weaponry)
        ? [target]
        : []
      : weaponry.skill.effect === 'recall' && landed && tileKey(landed) === tileKey(target)
        ? returnLane(map, user, landed)
        : [];
  const keys = new Set(lane.map(tileKey));
  return fight.fighters.filter(
    (fighter) =>
      fighter.id !== user.id &&
      fighterTiles(fighter).some((tile) => keys.has(tileKey(tile))) &&
      affected(state, user, fighter, weaponry),
  );
}

const CHAIN_JUMPS = 2;
const CHAIN_REACH = 3;

function chainTargets(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  user: Fighter,
  target: Tile,
  weaponry: Weaponry,
): Fighter[] {
  const from = nearestTile(user, target);
  if (!canAim(map, from, target, weaponry)) {
    return [];
  }
  const first = fight.fighters.find(
    (fighter) =>
      fighterTiles(fighter).some((tile) => tileKey(tile) === tileKey(target)) &&
      affected(state, user, fighter, weaponry),
  );
  if (!first) {
    return [];
  }
  const struck: Fighter[] = [first];
  const jumps = CHAIN_JUMPS + (weatherOfFight(state) === 'storm' ? STORM_JUMPS : 0);
  for (let jump = 0; jump < jumps; jump += 1) {
    const last = struck[struck.length - 1] ?? first;
    const next = fight.fighters
      .filter(
        (fighter) =>
          !struck.includes(fighter) &&
          fighter.id !== user.id &&
          affected(state, user, fighter, weaponry) &&
          distance(last.tile, fighter.tile) <= CHAIN_REACH + REACH_TOLERANCE &&
          inSight(map, last.tile, fighter.tile),
      )
      .sort((a, b) => distance(last.tile, a.tile) - distance(last.tile, b.tile))[0];
    if (!next) {
      break;
    }
    struck.push(next);
  }
  return struck;
}

export function struckTiles(
  map: BattleMap,
  user: Fighter,
  target: Tile,
  weaponry: Weaponry,
): readonly Tile[] {
  if (weaponry.skill.area === 'around' && fighterSize(user) > 1) {
    return aroundFighter(user, weaponry.skill.size);
  }
  return areaTiles(map, nearestTile(user, target), target, weaponry);
}

export function attackTargets(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  user: Fighter,
  target: Tile,
  weaponry: Weaponry,
): Fighter[] {
  if (isThrowing(weaponry)) {
    return thrownTargets(state, fight, map, user, target, weaponry);
  }
  if (weaponry.skill.area === 'chain') {
    return chainTargets(state, fight, map, user, target, weaponry);
  }
  if (weaponry.skill.effect === 'charge') {
    const struck = aimedCharge(state, fight, map, user, target, weaponry)?.struck;
    return struck && affected(state, user, struck, weaponry) ? [struck] : [];
  }
  const from = nearestTile(user, target);
  if (movesUser(weaponry.skill.effect) || !canAim(map, from, target, weaponry)) {
    return [];
  }
  const area =
    weaponry.skill.area === 'around' && fighterSize(user) > 1
      ? aroundFighter(user, weaponry.skill.size)
      : areaTiles(map, from, target, weaponry);
  const keys = new Set(area.map(tileKey));
  return fight.fighters.filter(
    (fighter) =>
      fighterTiles(fighter).some((tile) => keys.has(tileKey(tile))) &&
      affected(state, user, fighter, weaponry),
  );
}

export function reachArea(map: BattleMap, user: Fighter, weaponry: Weaponry): Tile[] {
  const { skill } = weaponry;
  const spread =
    skill.effect === 'charge' ||
    skill.effect === 'throw' ||
    skill.effect === 'cloud' ||
    movesUser(skill.effect) ||
    skill.area === 'around' ||
    skill.area === 'line';
  if (spread) {
    return [];
  }
  const tiles: Tile[] = [];
  const range = Math.ceil(weaponry.range);
  for (let y = user.tile.y - range; y <= user.tile.y + range; y += 1) {
    for (let x = user.tile.x - range; x <= user.tile.x + range; x += 1) {
      const tile = { x, y };
      const ground = terrainAt(map, tile);
      if (
        ground !== null &&
        ground !== 'wall' &&
        tileKey(tile) !== tileKey(user.tile) &&
        canAim(map, user.tile, tile, weaponry)
      ) {
        tiles.push(tile);
      }
    }
  }
  return tiles;
}

export function aimTiles(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  user: Fighter,
  weaponry: Weaponry,
): Tile[] {
  const { skill } = weaponry;
  if (skill.effect === 'charge') {
    return chargeTiles(state, fight, map, user, weaponry);
  }
  if (skill.effect === 'dash') {
    return [user.tile];
  }
  if (skill.effect === 'recall' || skill.effect === 'warp') {
    return user.thrown ? [user.thrown.tile] : [];
  }
  if (skill.effect === 'throw' || skill.effect === 'cloud') {
    const tiles: Tile[] = [];
    for (let y = 0; y < map.height; y += 1) {
      for (let x = 0; x < map.width; x += 1) {
        if (
          canAim(map, user.tile, { x, y }, weaponry) &&
          !mateOn(state, fight, user, { x, y }, weaponry)
        ) {
          tiles.push({ x, y });
        }
      }
    }
    return tiles;
  }
  if (movesUser(skill.effect)) {
    const taken = occupiedTiles(state, fight, user.id);
    const tiles: Tile[] = [];
    for (let y = 0; y < map.height; y += 1) {
      for (let x = 0; x < map.width; x += 1) {
        const tile = { x, y };
        if (landingFree(map, taken, user, tile) && canAim(map, user.tile, tile, weaponry)) {
          tiles.push(tile);
        }
      }
    }
    return tiles;
  }
  if (skill.area === 'around') {
    return attackTargets(state, fight, map, user, user.tile, weaponry).length > 0
      ? [user.tile]
      : [];
  }
  return aimedTargets(state, fight, map, user, weaponry).map((aimed) => aimed.tile);
}

interface Aimed {
  readonly tile: Tile;
  readonly targets: readonly Fighter[];
}

export function aimedTargets(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  user: Fighter,
  weaponry: Weaponry,
): Aimed[] {
  const { skill } = weaponry;
  if (skill.effect === 'throw') {
    return fight.fighters
      .filter((fighter) => affected(state, user, fighter, weaponry))
      .flatMap((fighter) => fighterTiles(fighter))
      .flatMap((tile) => {
        const targets = thrownTargets(state, fight, map, user, tile, weaponry);
        return targets.length > 0 && !mateOn(state, fight, user, tile, weaponry)
          ? [{ tile, targets }]
          : [];
      });
  }
  if (
    skill.effect === 'charge' ||
    movesUser(skill.effect) ||
    isThrowing(weaponry) ||
    skill.area === 'around'
  ) {
    return aimTiles(state, fight, map, user, weaponry).map((tile) => ({
      tile,
      targets: attackTargets(state, fight, map, user, tile, weaponry),
    }));
  }
  if (skill.area !== 'chain') {
    return areaTargets(state, fight, map, user, weaponry);
  }
  return fight.fighters
    .flatMap((fighter) => fighterTiles(fighter))
    .flatMap((tile) => {
      const targets = attackTargets(state, fight, map, user, tile, weaponry);
      return targets.length > 0 ? [{ tile, targets }] : [];
    });
}

interface TargetsLayout {
  readonly user: string;
  readonly side: Fighter['side'];
  readonly width: number;
  readonly touched: readonly Fighter[];
  readonly where: ReadonlyMap<number, readonly Fighter[]>;
  readonly spots: readonly Tile[];
}

const layouts = new WeakMap<GameState, WeakMap<Fight, WeakMap<Weaponry, TargetsLayout>>>();

export function targetsLayout(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  user: Fighter,
  weaponry: Weaponry,
): TargetsLayout {
  let byFight = layouts.get(state);
  if (!byFight) {
    byFight = new WeakMap<Fight, WeakMap<Weaponry, TargetsLayout>>();
    layouts.set(state, byFight);
  }
  let kept = byFight.get(fight);
  if (!kept) {
    kept = new WeakMap<Weaponry, TargetsLayout>();
    byFight.set(fight, kept);
  }
  const known = kept.get(weaponry);
  if (known && known.user === user.id && known.side === user.side && known.width === map.width) {
    return known;
  }
  const touched = fight.fighters.filter((fighter) => affected(state, user, fighter, weaponry));
  const where = new Map<number, Fighter[]>();
  for (const fighter of touched) {
    for (const tile of fighterTiles(fighter)) {
      const at = tile.y * map.width + tile.x;
      where.set(at, [...(where.get(at) ?? []), fighter]);
    }
  }
  const layout = {
    user: user.id,
    side: user.side,
    width: map.width,
    touched,
    where,
    spots: fight.fighters.flatMap((each) => fighterTiles(each)),
  };
  kept.set(weaponry, layout);
  return layout;
}

function areaTargets(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  user: Fighter,
  weaponry: Weaponry,
): Aimed[] {
  const { touched, where, spots } = targetsLayout(state, fight, map, user, weaponry);
  if (touched.length === 0) {
    return [];
  }
  const single = weaponry.skill.area === 'single';
  return spots.flatMap((tile) => {
    if (single && !where.has(tile.y * map.width + tile.x)) {
      return [];
    }
    const from = nearestTile(user, tile);
    if (!canAim(map, from, tile, weaponry)) {
      return [];
    }
    if (single) {
      return [{ tile, targets: where.get(tile.y * map.width + tile.x) ?? [] }];
    }
    const hit = new Set<Fighter>();
    for (const each of areaTiles(map, from, tile, weaponry)) {
      if (each.x < 0 || each.y < 0 || each.x >= map.width || each.y >= map.height) {
        continue;
      }
      for (const fighter of where.get(each.y * map.width + each.x) ?? []) {
        hit.add(fighter);
      }
    }
    const targets = touched.filter((fighter) => hit.has(fighter));
    return targets.length > 0 ? [{ tile, targets }] : [];
  });
}

export function mateOn(
  state: GameState,
  fight: Fight,
  user: Fighter,
  tile: Tile,
  weaponry: Weaponry,
): boolean {
  return fight.fighters.some(
    (fighter) =>
      fighterTiles(fighter).some((each) => tileKey(each) === tileKey(tile)) &&
      (fighter.id === user.id || !affected(state, user, fighter, weaponry)),
  );
}
