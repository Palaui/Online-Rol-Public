import type { GameState } from '../../../src/core/state/gameState.ts';

export function withoutStations(state: GameState): GameState {
  return {
    ...state,
    maps: Object.fromEntries(
      Object.entries(state.maps).map(([id, map]) => {
        const { stations: _, ...plain } = map;
        return [id, plain];
      }),
    ),
  };
}
