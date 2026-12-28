import type { RestKind } from '../gems/gems.ts';
import type { GameState } from '../state/gameState.ts';
import type { Weaponry } from './attackChoices.ts';
import type { Fighter } from './fight.ts';

export function usesKey(fighter: Fighter): string {
  return fighter.source.kind === 'character' ? fighter.source.id : fighter.id;
}

export function usesLeft(state: GameState, fighter: Fighter, weaponry: Weaponry): number | null {
  if (weaponry.gem === null || weaponry.skill.uses === 0) {
    return null;
  }
  const spent = state.spentUses[usesKey(fighter)]?.[weaponry.gem] ?? 0;
  return Math.max(0, weaponry.skill.uses - spent);
}

export function withUseSpent(state: GameState, fighter: Fighter, weaponry: Weaponry): GameState {
  if (usesLeft(state, fighter, weaponry) === null || weaponry.gem === null) {
    return state;
  }
  const key = usesKey(fighter);
  const mine = state.spentUses[key] ?? {};
  return {
    ...state,
    spentUses: {
      ...state.spentUses,
      [key]: { ...mine, [weaponry.gem]: (mine[weaponry.gem] ?? 0) + 1 },
    },
  };
}

export function withoutFightUses(state: GameState): GameState {
  return {
    ...state,
    spentUses: Object.fromEntries(
      Object.entries(state.spentUses).filter(([key]) => key in state.characters),
    ),
  };
}

export function withUsesRestored(state: GameState, rest: RestKind): GameState {
  const restored = (gem: string) =>
    rest === 'long' || state.gems[gem]?.skill.restoredBy === 'short';
  return {
    ...state,
    spentUses: Object.fromEntries(
      Object.entries(state.spentUses).map(([key, spent]) => [
        key,
        Object.fromEntries(Object.entries(spent).filter(([gem]) => !restored(gem))),
      ]),
    ),
  };
}
