import { characterStats } from '../character/stats.ts';
import type { Tile } from '../map/battleMap.ts';
import { lights } from '../map/fog.ts';
import { mapSeenBy, PARTY } from '../map/secrets.ts';
import type { GameState } from '../state/gameState.ts';
import {
  beingOfFighter,
  type Fight,
  type Fighter,
  fighterTiles,
  isDown,
  isHidden,
} from './fight.ts';
import { partySight } from './partySight.ts';

const CHILL_MOVEMENT = 2;

function foesAround(state: GameState, fight: Fight): readonly Fighter[] {
  return fight.fighters.filter(
    (fighter) => fighter.side === 'foes' && !isHidden(fighter) && !isDown(state, fighter),
  );
}

export function foeInView(state: GameState, fight: Fight): boolean {
  const map = state.maps[fight.map];
  if (!map) {
    return false;
  }
  const seen = partySight(state, fight);
  return foesAround(state, fight).some((foe) =>
    fighterTiles(foe).some((tile) => seen.has(tile.y * map.width + tile.x)),
  );
}

export function foeInViewFrom(state: GameState, fight: Fight, eye: Tile): boolean {
  const map = state.maps[fight.map];
  if (!map) {
    return false;
  }
  const seen = mapSeenBy(map, PARTY);
  return foesAround(state, fight).some((foe) =>
    fighterTiles(foe).some((tile) => lights(seen, eye, tile)),
  );
}

export function exploringUnseen(state: GameState, fight: Fight): boolean {
  return fight.exploring && !foeInView(state, fight);
}

export function movementLeft(state: GameState, fighter: Fighter): number {
  const being = beingOfFighter(state, fighter);
  if (!being) {
    return 0;
  }
  const round = state.fight?.round;
  if (round !== undefined && fighter.rootedRound === round) {
    return 0;
  }
  const chill = round !== undefined && fighter.chilledRound === round ? CHILL_MOVEMENT : 0;
  return Math.max(0, characterStats(state, being).movement.value - fighter.moved - chill);
}
