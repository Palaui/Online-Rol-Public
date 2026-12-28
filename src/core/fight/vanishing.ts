import type { GameState } from '../state/gameState.ts';
import { type Fight, type Fighter, isDown } from './fight.ts';

function vanishesAfter(state: GameState, fighter: Fighter): number | undefined {
  return fighter.source.kind === 'monster'
    ? state.monsters[fighter.source.template]?.vanishes
    : undefined;
}

export function afterTurnOf(
  state: GameState,
  fight: Fight,
  id: string,
): { readonly fight: Fight; readonly gone: boolean } {
  const fighter = fight.fighters.find((each) => each.id === id);
  const limit = fighter && vanishesAfter(state, fighter);
  if (!fighter || limit === undefined || isDown(state, fighter)) {
    return { fight, gone: false };
  }
  const taken = (fighter.turnsTaken ?? 0) + 1;
  if (taken < limit) {
    return {
      fight: {
        ...fight,
        fighters: fight.fighters.map((each) =>
          each.id === id ? { ...each, turnsTaken: taken } : each,
        ),
      },
      gone: false,
    };
  }
  return {
    fight: {
      ...fight,
      fighters: fight.fighters.filter((each) => each.id !== id),
      order: fight.order.filter((each) => each !== id),
    },
    gone: true,
  };
}
