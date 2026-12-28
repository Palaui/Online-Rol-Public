import { inReach } from '../fight/attackReach.ts';
import {
  currentFighter,
  type Fight,
  type Fighter,
  fighterAt,
  fighterTiles,
  isDown,
  isStunned,
} from '../fight/fight.ts';
import { type BattleMap, chebyshev, type Secret, type Tile, tileKey } from '../map/battleMap.ts';
import { inSight } from '../map/pathing.ts';
import {
  EVERYONE,
  foundBy,
  isSprung,
  secretAt,
  secretById,
  withFound,
  withSprung,
} from '../map/secrets.ts';
import { trapGroup, withGatesHeld } from '../map/traps.ts';
import { knowerOf, withFight, withFighter, withHealthChange } from './fightState.ts';
import type { GameState } from './gameState.ts';
import { drop } from './hanging.ts';
import { mayRoam, roams } from './roam.ts';

const SHOT_RANGE = 2;

interface Worked {
  readonly state: GameState;
  readonly fight: Fight;
}

export function withTrapsSprung(map: BattleMap, ids: readonly string[]): BattleMap {
  let next = map;
  for (const id of ids) {
    const trap = secretById(next, id);
    if (trap?.kind === 'trap') {
      for (const each of trapGroup(next, trap)) {
        next = withSprung(next, each.id);
      }
    }
  }
  return next;
}

export function workLinks(
  state: GameState,
  fight: Fight,
  mapId: string,
  links: readonly string[],
): Worked {
  let next = state;
  let nextFight = fight;
  for (const link of links) {
    const current = next.maps[mapId];
    const target = current && secretById(current, link);
    if (!current || !target || target.kind === 'trap') {
      continue;
    }
    if (target.kind === 'hanging' && !isSprung(current, target.id)) {
      const fallen = drop(next, nextFight, current, target);
      next = fallen.state;
      nextFight = fallen.fight;
      continue;
    }
    const opened =
      target.kind === 'door' || target.kind === 'chest'
        ? withFound(current, target.id, EVERYONE)
        : withSprung(current, target.id);
    next = { ...next, maps: { ...next.maps, [mapId]: opened } };
  }
  return { state: next, fight: nextFight };
}

export function springTrap(
  state: GameState,
  fight: Fight,
  trapId: string,
  victim: string | null,
): Worked {
  const map = state.maps[fight.map];
  const trap = map && secretById(map, trapId);
  if (!map || !trap || trap.kind !== 'trap' || isSprung(map, trap.id)) {
    return { state, fight };
  }
  const group = trapGroup(map, trap);
  const sprung = group.reduce((current, each) => withSprung(current, each.id), map);
  let next: GameState = { ...state, maps: { ...state.maps, [map.id]: sprung } };
  let nextFight = fight;
  if (victim !== null && trap.damage > 0) {
    const hurt = withHealthChange(next, nextFight, victim, trap.damage);
    next = hurt.state;
    nextFight = hurt.fight;
  }
  return workLinks(
    next,
    nextFight,
    map.id,
    group.flatMap((each) => each.links),
  );
}

export function disarmable(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  user: Fighter,
  tile: Tile,
): Secret | null {
  const trap = secretAt(map, tile);
  const near = chebyshev(user.tile, tile) <= 1;
  return trap?.kind === 'trap' &&
    !trap.hold &&
    (trap.disarm ?? 'near') === 'near' &&
    !isSprung(map, trap.id) &&
    foundBy(map, trap.id, knowerOf(user)) &&
    near &&
    !user.acted &&
    !isStunned(fight, user) &&
    !isDown(state, user)
    ? trap
    : null;
}

export function shootable(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  user: Fighter,
  target: Tile,
  range: number,
): Secret | null {
  const trap = secretAt(map, target);
  return trap?.kind === 'trap' &&
    !trap.hold &&
    trap.disarm === 'shot' &&
    !isSprung(map, trap.id) &&
    foundBy(map, trap.id, knowerOf(user)) &&
    range >= SHOT_RANGE &&
    !fighterAt(state, fight, target) &&
    inReach(user.tile, target, range) &&
    inSight(map, user.tile, target)
    ? trap
    : null;
}

export function disarmTrap(state: GameState, fight: Fight, id: string, tile: Tile): GameState {
  const user = fight.fighters.find((each) => each.id === id);
  const map = state.maps[fight.map];
  const roaming = roams(state, fight);
  const turnTaker = roaming ? mayRoam(state, fight, id) : currentFighter(fight)?.id === id;
  const trap = user && map && turnTaker ? disarmable(state, fight, map, user, tile) : null;
  if (!user || !trap) {
    return state;
  }
  const worked = springTrap(state, fight, trap.id, null);
  const spent = worked.fight.fighters.find((each) => each.id === id);
  return withFight(
    worked.state,
    spent && !roaming ? withFighter(worked.fight, { ...spent, acted: true }) : worked.fight,
  );
}

export function withHeldGates(state: GameState): GameState {
  const fight = state.fight;
  const map = fight && state.maps[fight.map];
  if (!fight || !map?.secrets.some((secret) => secret.hold)) {
    return state;
  }
  const pressed = new Set(
    fight.fighters
      .filter((fighter) => !isDown(state, fighter))
      .flatMap(fighterTiles)
      .map(tileKey),
  );
  const occupied = new Set(fight.fighters.flatMap(fighterTiles).map(tileKey));
  const held = withGatesHeld(map, pressed, occupied);
  return held === map ? state : { ...state, maps: { ...state.maps, [map.id]: held } };
}
