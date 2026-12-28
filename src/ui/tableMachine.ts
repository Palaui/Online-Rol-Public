import { fightResult, WAITING_FOR_INITIATIVE } from '../core/fight/fight.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { rollInitiative } from './fightActions.ts';
import { closingType, rollFightLoot } from './fightLoot.ts';

const TABLE_PAUSE_MILLISECONDS = 1200;

export type TableStepDue = 'initiative' | 'close';

export function tableStepDue(state: GameState): TableStepDue | null {
  const fight = state.fight;
  if (state.playMode === 'videogame' || state.profile !== 'master' || !fight || fight.exploring) {
    return null;
  }
  if (fightResult(state, fight) !== null) {
    return fight.practice === undefined ? 'close' : null;
  }
  return fight.turn === WAITING_FOR_INITIATIVE ? 'initiative' : null;
}

export function watchTableMachine(store: Store): void {
  let pending: number | undefined;
  const check = () => {
    const due = tableStepDue(store.getState());
    if (!due || pending !== undefined) {
      return;
    }
    pending = window.setTimeout(() => {
      pending = undefined;
      const now = store.getState();
      if (tableStepDue(now) !== due || !now.fight) {
        return;
      }
      if (due === 'initiative') {
        rollInitiative(store, now.fight);
        return;
      }
      const { drop, rolls } = rollFightLoot(now);
      store.dispatch({ type: closingType(now), pieces: drop, rolls });
    }, TABLE_PAUSE_MILLISECONDS);
  };
  store.subscribe(check);
  check();
}
