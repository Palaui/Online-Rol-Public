import { characterStats } from '../character/stats.ts';
import type { GameState } from './gameState.ts';

export type MarchingAction = {
  readonly type: 'moveInMarch';
  readonly character: string;
  readonly by: -1 | 1;
};

export function marchingOrder(state: GameState, ids: readonly string[]): string[] {
  const saved = (state.marching ?? []).filter((id) => ids.includes(id));
  const armour = (id: string) => {
    const being = state.characters[id];
    return being ? characterStats(state, being).armourClass.value : 0;
  };
  const rest = ids
    .filter((id) => !saved.includes(id))
    .sort((a, b) => armour(b) - armour(a) || a.localeCompare(b));
  return [...saved, ...rest];
}

export function reduceMarching(state: GameState, action: MarchingAction): GameState {
  const ids = Object.keys(state.characters);
  const order = marchingOrder(state, ids);
  const at = order.indexOf(action.character);
  const to = at + action.by;
  if (at < 0 || to < 0 || to >= order.length) {
    return state;
  }
  const moved = [...order];
  moved[at] = order[to] ?? action.character;
  moved[to] = action.character;
  return { ...state, marching: moved };
}
