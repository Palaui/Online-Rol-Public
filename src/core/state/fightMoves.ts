import { strideOf } from '../character/stats.ts';
import {
  beingOfFighter,
  currentFighter,
  FACINGS,
  type Facing,
  type Fight,
  type Fighter,
  facingToward,
  fighterSize,
  fighterTiles,
  isDown,
  isHidden,
  isRooted,
  isStunned,
  sees,
  shown,
  takenTiles,
} from '../fight/fight.ts';
import { exploringUnseen, foeInViewFrom, movementLeft } from '../fight/stride.ts';
import {
  type BattleMap,
  canStand,
  chebyshev,
  footprint,
  type Tile,
  tileKey,
} from '../map/battleMap.ts';
import { routeIn, walk } from '../map/pathing.ts';
import {
  EVERYONE,
  foundBy,
  isSprung,
  knownTraps,
  mapSeenBy,
  secretAt,
  withFound,
} from '../map/secrets.ts';
import { leversFollowed } from '../map/traps.ts';
import { knowerOf, withFight, withFighter } from './fightState.ts';
import { withoutTrail } from './fightSteps.ts';
import type { GameState } from './gameState.ts';
import { actsFor } from './playMode.ts';
import { mayRoam, ROAM_REACH, roams, withRoamSpotting } from './roam.ts';
import { springTrap } from './traps.ts';

type StepBlock = 'rooted' | 'stunned' | 'spent' | 'taken';

export function stepBlock(state: GameState, fight: Fight, id: string, to: Tile): StepBlock | null {
  const fighter = fight.fighters.find((each) => each.id === id);
  if (!fighter || fight.exploring) {
    return null;
  }
  if (isRooted(fight, fighter)) {
    return 'rooted';
  }
  if (isStunned(fight, fighter)) {
    return 'stunned';
  }
  if (takenTiles(state, fight, fighter.id).has(tileKey(to))) {
    return 'taken';
  }
  return movementLeft(state, fighter) <= 0 ? 'spent' : null;
}

export function move(
  state: GameState,
  fight: Fight,
  id: string,
  to: Tile,
  free: boolean,
): GameState {
  const fighter = fight.fighters.find((each) => each.id === id);
  const map = state.maps[fight.map];
  if (!fighter || !map || isDown(state, fighter)) {
    return state;
  }
  const taken = takenTiles(state, fight, fighter.id);
  const being = beingOfFighter(state, fighter);
  const size = fighterSize(fighter);
  if (free) {
    const fits =
      being !== undefined &&
      canStand(map, to, size, strideOf(state, being)) &&
      footprint(to, size).every((each) => !taken.has(tileKey(each)));
    return fits
      ? withFight(state, withFighter(fight, { ...withoutTrail(fighter), tile: to }))
      : state;
  }
  const roaming = roams(state, fight);
  const turnTaker = roaming ? mayRoam(state, fight, id) : currentFighter(fight)?.id === id;
  if (!turnTaker || !being || isStunned(fight, fighter) || isRooted(fight, fighter)) {
    return state;
  }
  const mate = roaming ? mateToSwap(state, fight, fighter, to) : undefined;
  if (mate) {
    const swapped = withNearbyShown(
      withNearbyShown(
        withFighter(
          withFighter(fight, {
            ...fighter,
            tile: to,
            facing: facingToward(fighter.tile, to, fighter.facing),
          }),
          { ...mate, tile: fighter.tile, facing: facingToward(to, fighter.tile, mate.facing) },
        ),
        to,
      ),
      fighter.tile,
    );
    return withRoamSpotting(
      withThreadsFollowed(withFight(state, swapped), map.id, knowerOf(fighter), to),
      [
        { fighter: fighter.id, from: to },
        { fighter: mate.id, from: fighter.tile },
      ],
    );
  }
  const budget = roaming ? ROAM_REACH : movementLeft(state, fighter);
  const who = knowerOf(fighter);
  const seen = mapSeenBy(map, who);
  const avoided = new Set([...taken, ...knownTraps(map, who)]);
  const stride = strideOf(state, being);
  const paths = walk(seen, fighter.tile, budget, avoided, stride, size);
  const walked = routeIn(paths, fighter.tile, to);
  const costs = paths.costs;
  if (!walked || walked.length === 0) {
    return state;
  }
  const trapIndex = walked.findIndex((tile) => {
    const secret = secretAt(map, tile);
    return secret?.kind === 'trap' && !secret.hold && !isSprung(map, secret.id);
  });
  const watchers = fight.exploring
    ? fight.fighters.filter(
        (other) => other.side !== fighter.side && !isHidden(other) && !isDown(state, other),
      )
    : [];
  const spotIndex = walked.findIndex((tile) =>
    watchers.some((watcher) => sees(state, map, watcher, { ...fighter, tile })),
  );
  const alertIndex =
    fighter.side === 'party' && exploringUnseen(state, fight)
      ? walked.findIndex((tile) => foeInViewFrom(state, fight, tile))
      : -1;
  const stops = [trapIndex, spotIndex, alertIndex].filter((index) => index >= 0);
  const tiles = stops.length === 0 ? walked : walked.slice(0, Math.min(...stops) + 1);
  const end = tiles[tiles.length - 1] ?? to;
  const cost = costs.get(tileKey(end));
  if (cost === undefined || cost === 0) {
    return state;
  }
  const opened = tiles
    .map((tile) => secretAt(map, tile))
    .filter((secret) => secret?.kind === 'door' && foundBy(map, secret.id, who));
  const shared = opened.reduce<BattleMap>(
    (current, secret) => (secret ? withFound(current, secret.id, EVERYONE) : current),
    map,
  );
  const trap = trapIndex >= 0 && trapIndex === tiles.length - 1 ? secretAt(map, end) : undefined;
  let nextFight = withFighter(fight, {
    ...fighter,
    tile: end,
    facing: facingToward(fighter.tile, end, fighter.facing),
    moved: fighter.moved + cost,
  });
  if (fighter.side === 'party') {
    nextFight = withNearbyShown(nextFight, end);
  }
  const hiddenBefore = fight.fighters.filter(isHidden).length;
  const quiet =
    !roaming &&
    !trap &&
    opened.length === 0 &&
    nextFight.fighters.filter(isHidden).length === hiddenBefore;
  const stepped = nextFight.fighters.find((each) => each.id === id);
  if (stepped) {
    nextFight = withFighter(
      nextFight,
      quiet
        ? {
            ...stepped,
            trail: [
              ...(fighter.trail ?? []),
              { tile: fighter.tile, facing: fighter.facing, moved: fighter.moved },
            ],
          }
        : withoutTrail(stepped),
    );
  }
  const moved = withFight(state, nextFight);
  const walkedIn = shared === map ? moved : { ...moved, maps: { ...moved.maps, [map.id]: shared } };
  const sprung = trap ? springTrap(walkedIn, nextFight, trap.id, fighter.id) : null;
  const landed = sprung ? withFight(sprung.state, sprung.fight) : walkedIn;
  const after = fighter.side === 'party' ? withThreadsFollowed(landed, map.id, who, end) : landed;
  if (!roaming) {
    return after;
  }
  return withRoamSpotting(
    after,
    tiles.map((from) => ({ fighter: id, from })),
  );
}

function withThreadsFollowed(
  state: GameState,
  mapId: string,
  who: string | null,
  at: Tile,
): GameState {
  const map = state.maps[mapId];
  if (!map || who === null) {
    return state;
  }
  const found = leversFollowed(map, who, at).reduce(
    (current, lever) => withFound(current, lever, who),
    map,
  );
  return found === map ? state : { ...state, maps: { ...state.maps, [mapId]: found } };
}

function mateToSwap(
  state: GameState,
  fight: Fight,
  fighter: Fighter,
  to: Tile,
): Fighter | undefined {
  const step = Math.abs(fighter.tile.x - to.x) + Math.abs(fighter.tile.y - to.y);
  if (step !== 1 || fighterSize(fighter) !== 1) {
    return undefined;
  }
  const map = state.maps[fight.map];
  const being = beingOfFighter(state, fighter);
  const mate = fight.fighters.find(
    (other) =>
      other.id !== fighter.id &&
      other.side === fighter.side &&
      fighterSize(other) === 1 &&
      !isDown(state, other) &&
      tileKey(other.tile) === tileKey(to),
  );
  const mateBeing = mate && beingOfFighter(state, mate);
  return map &&
    being &&
    mate &&
    mateBeing &&
    actsFor(state, fight, mate) &&
    canStand(map, to, 1, strideOf(state, being)) &&
    canStand(map, fighter.tile, 1, strideOf(state, mateBeing))
    ? mate
    : undefined;
}

function withNearbyShown(fight: Fight, tile: Tile): Fight {
  const near = (other: Fighter) => fighterTiles(other).some((each) => chebyshev(each, tile) <= 1);
  return {
    ...fight,
    fighters: fight.fighters.map((each) => (isHidden(each) && near(each) ? shown(each) : each)),
  };
}

export function turn(state: GameState, fight: Fight, id: string, facing: Facing): GameState {
  const fighter = fight.fighters.find((each) => each.id === id);
  if (
    !fighter ||
    !FACINGS.includes(facing) ||
    isDown(state, fighter) ||
    isStunned(fight, fighter)
  ) {
    return state;
  }
  return withFight(state, withFighter(fight, { ...fighter, facing }));
}
