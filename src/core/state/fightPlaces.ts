import {
  currentFighter,
  type Fight,
  type Fighter,
  freeTiles,
  isDown,
  isStunned,
} from '../fight/fight.ts';
import { type BattleMap, chebyshev, type MapExit, type Tile, tileKey } from '../map/battleMap.ts';
import { peopleAbout } from '../map/hours.ts';
import { distance, reachable } from '../map/pathing.ts';
import {
  chestLocked,
  EVERYONE,
  foundBy,
  isSprung,
  secretAt,
  withFound,
  withSprung,
} from '../map/secrets.ts';
import { armedTrapTiles } from '../map/traps.ts';
import { exitLocked } from '../world/exitLocks.ts';
import { withMapReached } from '../world/progress.ts';
import { VEIN_HOME, veinLeads, withAnchorsFound, withPartyOut } from '../world/vein.ts';
import { withBookRead, withChestOpened } from './chests.ts';
import { proposeLeaving } from './fightLeaving.ts';
import { start } from './fightOpening.ts';
import { knowerOf, withFight, withFighter } from './fightState.ts';
import type { GameState } from './gameState.ts';
import { mayRoam, roams, withRoamSpotting } from './roam.ts';
import { withTrapsSprung, workLinks } from './traps.ts';

export function usable(state: GameState, fight: Fight, map: BattleMap, user: Fighter, tile: Tile) {
  const secret = secretAt(map, tile);
  const near = chebyshev(user.tile, tile) <= 1;
  const opens =
    secret?.kind === 'lever' ||
    secret?.kind === 'book' ||
    (secret?.kind === 'chest' && !chestLocked(map, secret.id));
  return secret &&
    opens &&
    near &&
    (secret.kind === 'book' || !isSprung(map, secret.id)) &&
    foundBy(map, secret.id, knowerOf(user)) &&
    !user.acted &&
    !isStunned(fight, user) &&
    !isDown(state, user)
    ? secret
    : null;
}

export function useSecret(state: GameState, fight: Fight, id: string, tile: Tile): GameState {
  const user = fight.fighters.find((each) => each.id === id);
  const map = state.maps[fight.map];
  const roaming = roams(state, fight);
  const turnTaker = roaming ? mayRoam(state, fight, id) : currentFighter(fight)?.id === id;
  const lever = user && map && turnTaker ? usable(state, fight, map, user, tile) : null;
  if (!user || !map || !lever) {
    return state;
  }
  const spent = roaming ? user : { ...user, acted: true };
  if (lever.kind === 'chest') {
    return withFight(withChestOpened(state, map, lever), withFighter(fight, spent));
  }
  if (lever.kind === 'book') {
    return withFight(withBookRead(state, map, lever), withFighter(fight, spent));
  }
  const disarmed: GameState = {
    ...state,
    maps: { ...state.maps, [map.id]: withTrapsSprung(withSprung(map, lever.id), lever.links) },
  };
  const worked = workLinks(disarmed, withFighter(fight, spent), map.id, lever.links);
  return withFight(worked.state, worked.fight);
}

export function readMark(state: GameState, fight: Fight, id: string, tile: Tile): GameState {
  const reader = fight.fighters.find((each) => each.id === id);
  const map = state.maps[fight.map];
  const mark = map && secretAt(map, tile);
  if (!reader || !map || mark?.kind !== 'mark' || isSprung(map, mark.id)) {
    return state;
  }
  return foundBy(map, mark.id, knowerOf(reader))
    ? { ...state, maps: { ...state.maps, [map.id]: withSprung(map, mark.id) } }
    : state;
}

export function exitUsable(state: GameState, fight: Fight, user: Fighter, tile: Tile) {
  const map = state.maps[fight.map];
  const exit = map?.exits.find((each) => tileKey(each.tile) === tileKey(tile));
  const near = chebyshev(user.tile, tile) <= 1;
  const known =
    exit?.hidden === undefined || (map !== undefined && foundBy(map, exit.id, knowerOf(user)));
  const leads = exit?.vein
    ? veinLeads(state, fight.map)
    : exit?.to === null || (exit?.to !== undefined && exit.to in state.maps);
  return fight.exploring &&
    exit &&
    leads &&
    (state.profile === 'master' || !exitLocked(state, exit)) &&
    known &&
    user.side === 'party' &&
    near &&
    !isDown(state, user)
    ? exit
    : null;
}

type Unavailable = 'fight' | 'quest';

export function unavailableAt(
  state: GameState,
  fight: Fight,
  user: Fighter,
  tile: Tile,
): Unavailable | null {
  const map = state.maps[fight.map];
  if (!map || !fight.exploring || user.side !== 'party') {
    return null;
  }
  const secret = secretAt(map, tile);
  if (
    secret?.kind === 'hanging' &&
    !isSprung(map, secret.id) &&
    foundBy(map, secret.id, knowerOf(user))
  ) {
    return 'fight';
  }
  const exit = map.exits.find((each) => tileKey(each.tile) === tileKey(tile));
  return exit && state.profile !== 'master' && exitLocked(state, exit) ? 'quest' : null;
}

function onOtherMap(from: BattleMap, to: BattleMap, tile: Tile): Tile {
  if (to.below?.map === from.id) {
    return { x: tile.x - to.below.x, y: tile.y - to.below.y };
  }
  if (from.below?.map === to.id) {
    return { x: tile.x + from.below.x, y: tile.y + from.below.y };
  }
  return tile;
}

export function matchingExit(from: BattleMap, to: BattleMap, tile: Tile): MapExit | undefined {
  const spot = onOtherMap(from, to, tile);
  return to.exits
    .filter((each) => each.to === from.id)
    .sort((a, b) => distance(a.tile, spot) - distance(b.tile, spot))[0];
}

export function takeExit(
  state: GameState,
  fight: Fight,
  id: string,
  tile: Tile,
  anchor?: string,
): GameState {
  const user = fight.fighters.find((each) => each.id === id);
  const turnTaker = roams(state, fight)
    ? mayRoam(state, fight, id)
    : currentFighter(fight)?.id === id;
  const exit = user && turnTaker ? exitUsable(state, fight, user, tile) : null;
  if (exit?.vein) {
    return fight.map === VEIN_HOME
      ? withPartyOut(state, anchor)
      : withAnchorsFound(state, fight.map);
  }
  if (exit && exit.to === null && user?.source.kind === 'character') {
    return proposeLeaving(state, fight, user.source.id);
  }
  if (!exit?.to) {
    return state;
  }
  const party = fight.fighters.flatMap((each) =>
    each.source.kind === 'character' ? [each.source.id] : [],
  );
  const from = state.maps[fight.map];
  const shown =
    from && exit.hidden !== undefined
      ? { ...state.maps, [from.id]: withFound(from, exit.id, EVERYONE) }
      : state.maps;
  const reached = withMapReached(
    start({ ...state, maps: shown, fight: null }, exit.to, party, [], true),
    fight.map,
    exit.to,
  );
  const arrived =
    reached.fight && fight.restRooms
      ? { ...reached, fight: { ...reached.fight, restRooms: fight.restRooms } }
      : reached;
  const there = arrived.maps[exit.to];
  const back = from && there ? matchingExit(from, there, exit.tile)?.tile : undefined;
  if (!arrived.fight || !there) {
    return state;
  }
  if (!back) {
    return withArrivalSpotting(arrived);
  }
  const blocked = new Set([
    ...arrived.fight.fighters
      .filter((each) => each.side !== 'party')
      .map((each) => tileKey(each.tile)),
    ...there.vendors.map((vendor) => tileKey(vendor.tile)),
    ...there.exits.map((each) => tileKey(each.tile)),
    ...peopleAbout(arrived, there.people).map((person) => tileKey(person.tile)),
    ...armedTrapTiles(there),
  ]);
  const steps = reachable(there, back, there.width * there.height);
  const walk = (spot: Tile) => steps.get(tileKey(spot)) ?? Number.POSITIVE_INFINITY;
  const spots = freeTiles(there, false)
    .filter((spot) => !blocked.has(tileKey(spot)) && steps.has(tileKey(spot)))
    .sort((a, b) => walk(a) - walk(b) || distance(a, back) - distance(b, back));
  let index = 0;
  const fighters = arrived.fight.fighters.map((each) => {
    if (each.side !== 'party') {
      return each;
    }
    const spot = spots[index] ?? each.tile;
    index += 1;
    return { ...each, tile: spot };
  });
  return withArrivalSpotting({ ...arrived, fight: { ...arrived.fight, fighters } });
}

export function withArrivalSpotting(state: GameState): GameState {
  const party = (state.fight?.fighters ?? []).filter((each) => each.side === 'party');
  return withRoamSpotting(
    state,
    party.map((each) => ({ fighter: each.id, from: each.tile })),
  );
}
