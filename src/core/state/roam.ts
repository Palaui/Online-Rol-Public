import {
  currentFighter,
  type Fight,
  type Fighter,
  isDown,
  isHidden,
  WAITING_FOR_INITIATIVE,
} from '../fight/fight.ts';
import { LARGEST_SIDE, type Tile } from '../map/battleMap.ts';
import { spotFrom } from './fightTurns.ts';
import type { GameState } from './gameState.ts';
import { actsFor } from './playMode.ts';

const ROAM_FACE = 10;
export const ROAM_REACH = LARGEST_SIDE * LARGEST_SIDE * 3;

export function roams(state: GameState, fight: Fight): boolean {
  return fight.exploring && state.maps[fight.map] !== undefined;
}

export function fightsOn(state: GameState, map: string): boolean {
  return state.maps[map]?.roam !== true && !state.progress.wonMaps.includes(map);
}

export function peaceful(state: GameState, fight: Fight): boolean {
  return !fightsOn(state, fight.map);
}

export function roamers(state: GameState, fight: Fight): Fighter[] {
  return fight.fighters.filter(
    (fighter) =>
      fighter.side === 'party' && !isDown(state, fighter) && actsFor(state, fight, fighter),
  );
}

export function roamer(state: GameState, fight: Fight, wanted: string | null): Fighter | undefined {
  const mine = roamers(state, fight);
  return (
    mine.find((fighter) => fighter.id === wanted) ??
    mine.find(
      (fighter) => fighter.source.kind === 'character' && fighter.source.id === state.selected,
    ) ??
    mine[0]
  );
}

export function mayRoam(state: GameState, fight: Fight, id: string): boolean {
  const fighter = fight.fighters.find((each) => each.id === id);
  return (
    roams(state, fight) &&
    fighter !== undefined &&
    fighter.side === 'party' &&
    !isDown(state, fighter)
  );
}

function roamSpots(state: GameState, fight: Fight): Record<string, number> {
  const map = state.maps[fight.map];
  return Object.fromEntries(
    [
      ...(map?.secrets ?? []),
      ...(map?.exits ?? []).filter((exit) => exit.hidden !== undefined),
      ...fight.fighters.filter(isHidden),
    ].map((each) => [each.id, ROAM_FACE]),
  );
}

export function withRoamSpotting(
  state: GameState,
  looks: readonly { readonly fighter: string; readonly from: Tile }[],
): GameState {
  const fight = state.fight;
  if (!fight || !roams(state, fight) || looks.length === 0) {
    return state;
  }
  const spots = roamSpots(state, fight);
  return looks.reduce((current, look) => {
    const now = current.fight ?? fight;
    const fighter = now.fighters.find((each) => each.id === look.fighter);
    return fighter ? spotFrom(current, now, fighter, look.from, spots) : current;
  }, state);
}

export function actingFighter(
  state: GameState,
  fight: Fight,
  leader: string | null,
): Fighter | undefined {
  if (roams(state, fight)) {
    return roamer(state, fight, leader);
  }
  return fight.turn === WAITING_FOR_INITIATIVE ? undefined : currentFighter(fight);
}
