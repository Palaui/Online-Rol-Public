import type { MapExit } from '../map/battleMap.ts';
import type { Quest } from '../quests/quests.ts';
import type { GameState } from '../state/gameState.ts';

export function lockingQuest(state: GameState, exit: MapExit): Quest | null {
  const quest = exit.needs === undefined ? undefined : state.quests[exit.needs];
  return quest && state.questLog[quest.id] === undefined ? quest : null;
}

export function exitLocked(state: GameState, exit: MapExit): boolean {
  return lockingQuest(state, exit) !== null;
}
