import { healthOf } from '../character/health.ts';
import { characterStats } from '../character/stats.ts';
import {
  type BattleMap,
  canWalk,
  chebyshev,
  type Facing,
  facingStep,
  footprint,
  type Tile,
  terrainAt,
  tileKey,
} from '../map/battleMap.ts';
import { peopleAbout } from '../map/hours.ts';
import { distance, inSight, walk } from '../map/pathing.ts';
import { sameRoom } from '../map/rooms.ts';

export { FACINGS, type Facing, facingStep, facingToward } from '../map/battleMap.ts';

import type { Leaving } from '../state/fightLeaving.ts';
import type { Character, GameState } from '../state/gameState.ts';
import { FOG_SIGHT, weatherOfFight } from '../world/weather.ts';
import type { Warning } from './warnings.ts';

type Side = 'party' | 'foes';

type FighterSource =
  | { readonly kind: 'character'; readonly id: string }
  | { readonly kind: 'monster'; readonly template: string };

interface FighterStep {
  readonly tile: Tile;
  readonly facing: Facing;
  readonly moved: number;
}

export interface Thrown {
  readonly weapon: number;
  readonly tile: Tile;
}

export interface Fighter {
  readonly id: string;
  readonly name: string;
  readonly side: Side;
  readonly source: FighterSource;
  readonly tile: Tile;
  readonly facing: Facing;
  readonly wounds: number;
  readonly initiative: number;
  readonly moved: number;
  readonly acted: boolean;
  readonly cooldowns: Readonly<Record<string, number>>;
  readonly stunnedRound: number;
  readonly hidden?: number;
  readonly size?: number;
  readonly resting?: boolean;
  readonly lastSeen?: Tile;
  readonly unseen?: number;
  readonly marked?: boolean;
  readonly prey?: boolean;
  readonly rootedRound?: number;
  readonly hookedBy?: string;
  readonly chilledRound?: number;
  readonly reloading?: { readonly weapon: number; readonly round: number };
  readonly taunt?: string;
  readonly origin?: string;
  readonly summoner?: string;
  readonly vulnerableUntil?: number;
  readonly groundedUntil?: number;
  readonly trail?: readonly FighterStep[];
  readonly turnsTaken?: number;
  readonly drankRound?: number;
  readonly fled?: number;
  readonly thrown?: Thrown;
}

export interface Fight {
  readonly map: string;
  readonly staged?: boolean;
  readonly round: number;
  readonly firstRound?: number;
  readonly fighters: readonly Fighter[];
  readonly order: readonly string[];
  readonly turn: number;
  readonly defeated: readonly string[];
  readonly exploring: boolean;
  readonly encounter?: boolean;
  readonly practice?: string;
  readonly surprise: readonly string[];
  readonly surpriseRound?: number;
  readonly used?: readonly string[];
  readonly warnings?: readonly Warning[];
  readonly leaving?: Leaving;
  readonly restRooms?: readonly string[];
  readonly announced?: Announcement;
}

export interface Announcement {
  readonly fighter: string;
  readonly skillName: string;
  readonly target: Tile;
}

export const WAITING_FOR_INITIATIVE = -1;

export function combatRound(fight: Fight): number {
  return fight.round - (fight.firstRound ?? 1) + 1;
}

export function beingOfFighter(state: GameState, fighter: Fighter): Character | undefined {
  return fighter.source.kind === 'character'
    ? state.characters[fighter.source.id]
    : state.monsters[fighter.source.template];
}

function fighterWounds(state: GameState, fighter: Fighter): number {
  return fighter.source.kind === 'character'
    ? (state.characters[fighter.source.id]?.wounds ?? 0)
    : fighter.wounds;
}

export function fighterHealth(
  state: GameState,
  fighter: Fighter,
): { readonly current: number; readonly most: number } {
  const character =
    fighter.source.kind === 'character' ? state.characters[fighter.source.id] : undefined;
  if (character) {
    return healthOf(state, character);
  }
  const being = beingOfFighter(state, fighter);
  const most = being ? Math.max(0, characterStats(state, being).health.value) : 0;
  return { current: Math.max(0, most - fighterWounds(state, fighter)), most };
}

export function partyCharacters(fight: Fight): string[] {
  return fight.fighters.flatMap((fighter) =>
    fighter.source.kind === 'character' ? [fighter.source.id] : [],
  );
}

export function isDown(state: GameState, fighter: Fighter): boolean {
  return fighterHealth(state, fighter).current === 0;
}

export function fighterSize(fighter: Fighter): number {
  return fighter.size ?? 1;
}

const tilesOfFighter = new WeakMap<Fighter, readonly Tile[]>();

export function fighterTiles(fighter: Fighter): readonly Tile[] {
  const known = tilesOfFighter.get(fighter);
  if (known) {
    return known;
  }
  const tiles = footprint(fighter.tile, fighterSize(fighter));
  tilesOfFighter.set(fighter, tiles);
  return tiles;
}

function occupies(fighter: Fighter, tile: Tile): boolean {
  if (fighterSize(fighter) === 1) {
    return fighter.tile.x === tile.x && fighter.tile.y === tile.y;
  }
  return fighterTiles(fighter).some((each) => tileKey(each) === tileKey(tile));
}

export function nearestTile(fighter: Fighter, to: Tile): Tile {
  if (fighterSize(fighter) === 1) {
    return fighter.tile;
  }
  return fighterTiles(fighter).reduce((best, each) =>
    distance(each, to) < distance(best, to) ? each : best,
  );
}

export function fighterAt(state: GameState, fight: Fight, tile: Tile): Fighter | undefined {
  return fight.fighters.find((fighter) => occupies(fighter, tile) && !isDown(state, fighter));
}

const occupiedByState = new WeakMap<GameState, WeakMap<Fight, Map<string, ReadonlySet<string>>>>();

export function occupiedTiles(
  state: GameState,
  fight: Fight,
  except?: string,
): ReadonlySet<string> {
  let byFight = occupiedByState.get(state);
  if (!byFight) {
    byFight = new WeakMap<Fight, Map<string, ReadonlySet<string>>>();
    occupiedByState.set(state, byFight);
  }
  let kept = byFight.get(fight);
  if (!kept) {
    kept = new Map<string, ReadonlySet<string>>();
    byFight.set(fight, kept);
  }
  const key = except ?? '';
  const known = kept.get(key);
  if (known) {
    return known;
  }
  const fresh = freshTaken(state, fight, except);
  kept.set(key, fresh);
  return fresh;
}

export function takenTiles(state: GameState, fight: Fight, except?: string): Set<string> {
  return new Set(occupiedTiles(state, fight, except));
}

function freshTaken(state: GameState, fight: Fight, except?: string): Set<string> {
  return new Set([
    ...fight.fighters
      .filter((fighter) => fighter.id !== except && !isDown(state, fighter))
      .flatMap((fighter) => fighterTiles(fighter).map(tileKey)),
    ...(state.maps[fight.map]?.vendors ?? []).map((vendor) => tileKey(vendor.tile)),
    ...(state.maps[fight.map]?.devices ?? []).map((device) => tileKey(device.tile)),
    ...peopleAbout(state, state.maps[fight.map]?.people ?? []).map((person) =>
      tileKey(person.tile),
    ),
  ]);
}

export function currentFighter(fight: Fight): Fighter | undefined {
  const id = fight.order[fight.turn];
  return fight.fighters.find((fighter) => fighter.id === id);
}

export function freeTiles(map: BattleMap, fromRight: boolean): Tile[] {
  const columns = Array.from({ length: map.width }, (_, index) =>
    fromRight ? map.width - 1 - index : index,
  );
  return columns.flatMap((x) =>
    Array.from({ length: map.height }, (_, y) => ({ x, y })).filter(
      (tile) =>
        canWalk(terrainAt(map, tile)) &&
        !map.vendors.some((vendor) => tileKey(vendor.tile) === tileKey(tile)) &&
        !(map.devices ?? []).some((device) => tileKey(device.tile) === tileKey(tile)) &&
        !map.people.some((person) => tileKey(person.tile) === tileKey(tile)),
    ),
  );
}

export function isRooted(fight: Fight, fighter: Fighter): boolean {
  return fighter.rootedRound === fight.round;
}

export function isStunned(fight: Fight, fighter: Fighter): boolean {
  return fighter.stunnedRound === fight.round;
}

export function takesTurns(fight: Fight, fighter: Fighter): boolean {
  return (
    (!fight.exploring || fighter.side === 'party') && !isHidden(fighter) && !isResting(fighter)
  );
}

export function isResting(fighter: Fighter): boolean {
  return fighter.resting === true;
}

export function awake(fighter: Fighter): Fighter {
  const { hidden: _, resting: __, ...visible } = fighter;
  return visible;
}

const ENCOUNTER_REACH = 6;

function within(map: BattleMap, one: Fighter, other: Fighter): boolean {
  const from = nearestTile(one, other.tile);
  const to = nearestTile(other, from);
  if (chebyshev(from, to) > ENCOUNTER_REACH || !sameRoom(map, from, to)) {
    return false;
  }
  const steps = walk(map, from, ENCOUNTER_REACH).costs.get(tileKey(to));
  return steps !== undefined && steps <= ENCOUNTER_REACH;
}

function lastSeenAmong(map: BattleMap, foe: Fighter, others: readonly Fighter[]): Tile | undefined {
  const seen = others
    .filter((other) => inSight(map, nearestTile(foe, other.tile), nearestTile(other, foe.tile)))
    .sort((a, b) => distance(foe.tile, a.tile) - distance(foe.tile, b.tile));
  return seen[0]?.tile;
}

export function seesAnyOf(map: BattleMap, foe: Fighter, others: readonly Fighter[]): boolean {
  return lastSeenAmong(map, foe, others) !== undefined;
}

export function withLooked(state: GameState, fight: Fight): Fight {
  const map = state.maps[fight.map];
  if (!map || fight.exploring || !fight.encounter) {
    return fight;
  }
  const party = fight.fighters.filter(
    (fighter) => fighter.side === 'party' && !isDown(state, fighter),
  );
  let changed = false;
  const fighters = fight.fighters.map((fighter) => {
    if (
      fighter.side !== 'foes' ||
      isResting(fighter) ||
      isHidden(fighter) ||
      isDown(state, fighter)
    ) {
      return fighter;
    }
    const seen = lastSeenAmong(map, fighter, party);
    if (seen) {
      if (fighter.lastSeen?.x === seen.x && fighter.lastSeen.y === seen.y) {
        return fighter;
      }
      changed = true;
      return { ...fighter, lastSeen: seen };
    }
    if (fighter.lastSeen && distance(fighter.tile, fighter.lastSeen) < 2) {
      changed = true;
      const { lastSeen: _, ...lost } = fighter;
      return lost;
    }
    return fighter;
  });
  return changed ? { ...fight, fighters } : fight;
}

export function withEncounter(state: GameState, fight: Fight): readonly Fighter[] {
  const map = state.maps[fight.map];
  const standing = fight.fighters.filter((fighter) => !isDown(state, fighter));
  const joined = standing.filter((fighter) => fighter.side === 'party');
  const waiting = standing.filter((fighter) => fighter.side === 'foes' && !isHidden(fighter));
  const join = (foe: Fighter) => {
    joined.push(foe);
    waiting.splice(waiting.indexOf(foe), 1);
  };
  const grow = () => {
    let grew = map !== undefined;
    while (grew && map) {
      const near = waiting.filter((foe) => joined.some((other) => within(map, foe, other)));
      grew = near.length > 0;
      near.forEach(join);
    }
  };
  const party = joined.filter((fighter) => fighter.side === 'party');
  if (map) {
    waiting.filter((foe) => party.some((member) => sees(state, map, foe, member))).forEach(join);
  }
  grow();
  const away = (foe: Fighter) =>
    Math.min(...party.map((member) => distance(member.tile, foe.tile)));
  const nearest = [...waiting]
    .filter((foe) => map && party.some((member) => sameRoom(map, member.tile, foe.tile)))
    .sort((a, b) => away(a) - away(b))[0];
  if (nearest && joined.every((fighter) => fighter.side === 'party')) {
    join(nearest);
    grow();
  }
  const resting = new Set(waiting.map((foe) => foe.id));
  return fight.fighters.map((fighter) => {
    if (resting.has(fighter.id)) {
      return { ...fighter, resting: true };
    }
    if (fighter.side !== 'foes' || !joined.includes(fighter)) {
      return fighter;
    }
    const closest = [...party].sort(
      (a, b) => distance(a.tile, fighter.tile) - distance(b.tile, fighter.tile),
    )[0];
    return closest ? { ...fighter, lastSeen: closest.tile } : fighter;
  });
}

export function withWoken(state: GameState, fight: Fight): Fight {
  const map = state.maps[fight.map];
  const party = fight.fighters.filter(
    (fighter) => fighter.side === 'party' && !isDown(state, fighter),
  );
  const woken = (fighter: Fighter) =>
    map !== undefined &&
    isResting(fighter) &&
    !isDown(state, fighter) &&
    party.some((member) => sees(state, map, fighter, member));
  return fight.fighters.some(woken)
    ? { ...fight, fighters: fight.fighters.map((each) => (woken(each) ? awake(each) : each)) }
    : fight;
}

export function foesLeft(state: GameState, fight: Fight): boolean {
  return fight.fighters.some((fighter) => fighter.side === 'foes' && !isDown(state, fighter));
}

export function isHidden(fighter: Fighter): boolean {
  return fighter.hidden !== undefined;
}

export function shown(fighter: Fighter): Fighter {
  const { hidden: _, ...visible } = fighter;
  return visible;
}

export function withShown(fight: Fight, ids: ReadonlySet<string>): Fight {
  return {
    ...fight,
    fighters: fight.fighters.map((each) => (ids.has(each.id) ? shown(each) : each)),
  };
}

export function fightResult(state: GameState, fight: Fight): 'won' | 'lost' | null {
  if (fight.exploring) {
    return null;
  }
  const standing = (side: Side) =>
    fight.fighters.some(
      (fighter) =>
        fighter.side === side &&
        !isDown(state, fighter) &&
        !isResting(fighter) &&
        !(fight.encounter && isHidden(fighter)),
    );
  if (!standing('party')) {
    return 'lost';
  }
  return standing('foes') ? null : 'won';
}

const SIGHT_BASE = 3;
const HALF_CONE_DEGREES = 45;
const DEGREES = 180 / Math.PI;

function sightRange(state: GameState, fighter: Fighter): number {
  const being = beingOfFighter(state, fighter);
  const fogged = weatherOfFight(state) === 'fog' ? FOG_SIGHT : 0;
  return Math.max(
    1,
    SIGHT_BASE + (being ? characterStats(state, being).perception.value : 0) - fogged,
  );
}

function inCone(fighter: Fighter, to: Tile): boolean {
  const step = facingStep(fighter.facing);
  const dx = to.x - fighter.tile.x;
  const dy = to.y - fighter.tile.y;
  if (dx === 0 && dy === 0) {
    return true;
  }
  const cosine = (dx * step.x + dy * step.y) / Math.hypot(dx, dy);
  return Math.acos(Math.max(-1, Math.min(1, cosine))) * DEGREES <= HALF_CONE_DEGREES + 1e-9;
}

export function sees(state: GameState, map: BattleMap, watcher: Fighter, target: Fighter): boolean {
  const from = nearestTile(watcher, target.tile);
  const to = nearestTile(target, from);
  const beside = chebyshev(from, to) <= 1;
  if (beside) {
    return true;
  }
  return (
    distance(from, to) <= sightRange(state, watcher) &&
    inCone({ ...watcher, tile: from }, to) &&
    inSight(map, from, to)
  );
}

export function foesSeeParty(state: GameState, fight: Fight): boolean {
  const map = state.maps[fight.map];
  if (!map || !fight.exploring) {
    return false;
  }
  const standing = fight.fighters.filter((fighter) => !isDown(state, fighter));
  const party = standing.filter((fighter) => fighter.side === 'party');
  return standing
    .filter((fighter) => fighter.side === 'foes' && !isHidden(fighter))
    .some((foe) => party.some((member) => sees(state, map, foe, member)));
}

export function fighterInitials(name: string): string {
  const number = /\d+$/.exec(name)?.[0];
  return number ? `${name.charAt(0)}${number}` : name.slice(0, 2);
}
