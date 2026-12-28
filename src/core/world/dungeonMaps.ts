import type { GameState } from '../state/gameState.ts';

function linkedMaps(state: GameState, start: string): ReadonlySet<string> {
  const seen = new Set([start]);
  const queue = [start];
  for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
    for (const exit of state.maps[next]?.exits ?? []) {
      if (exit.to && !seen.has(exit.to)) {
        seen.add(exit.to);
        queue.push(exit.to);
      }
    }
  }
  return seen;
}

export function inDungeonMaps(state: GameState, map: string): boolean {
  return [...linkedMaps(state, map)].some((id) => state.maps[id]?.rest !== undefined);
}
