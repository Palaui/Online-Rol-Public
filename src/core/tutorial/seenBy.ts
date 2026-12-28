import type { GameState } from '../state/gameState.ts';
import { directs } from '../state/playMode.ts';

export const EVERYONE = '*';
export const MASTER_SEEN = '#master';

export function closerOf(state: GameState): string | null {
  if (!directs(state)) {
    return null;
  }
  return state.playMode === 'videogame' ? EVERYONE : MASTER_SEEN;
}
