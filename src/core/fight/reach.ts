import type { BattleMap, Tile } from '../map/battleMap.ts';
import { chebyshev } from '../map/battleMap.ts';
import { mapAtHour } from '../map/hours.ts';
import type { Person } from '../map/people.ts';
import type { GameState } from '../state/gameState.ts';
import { isDown } from './fight.ts';

export function exploredMap(state: GameState): BattleMap | undefined {
  const map = state.fight?.exploring ? state.maps[state.fight.map] : undefined;
  return map ? mapAtHour(state, map) : undefined;
}

export const SERVICE_REACH = 1;

export function personWithin(
  state: GameState,
  character: string,
  person: string,
  serves: (found: Person) => boolean,
  reach = SERVICE_REACH,
): Person | null {
  const found = exploredMap(state)?.people.find((each) => each.id === person);
  return found && serves(found) && exploringBeside(state, character, found.tile, reach)
    ? found
    : null;
}

export function exploringBeside(
  state: GameState,
  character: string,
  tile: Tile,
  reach: number,
): boolean {
  const fight = state.fight;
  const fighter = fight?.fighters.find(
    (each) => each.source.kind === 'character' && each.source.id === character,
  );
  if (!fight?.exploring || !fighter || isDown(state, fighter)) {
    return false;
  }
  return chebyshev(fighter.tile, tile) <= reach;
}
