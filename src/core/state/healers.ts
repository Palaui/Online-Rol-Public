import { personWithin } from '../fight/reach.ts';
import type { Person } from '../map/people.ts';
import { pay, type Trade } from '../shops/shops.ts';
import type { GameState } from './gameState.ts';

export type HealAction = {
  readonly type: 'healAtPerson';
  readonly character: string;
  readonly person: string;
};

export function healerWithin(state: GameState, character: string, person: string): Person | null {
  return personWithin(state, character, person, (found) => found.healPrice > 0);
}

export function healingFor(state: GameState, action: HealAction): Trade | null {
  const healer = healerWithin(state, action.character, action.person);
  const being = state.characters[action.character];
  if (!healer || !being) {
    return null;
  }
  return being.wounds > 0 ? pay(state, being.bank, healer.healPrice) : { problem: 'not_hurt' };
}

export function reduceHealers(state: GameState, action: HealAction): GameState {
  const healing = healingFor(state, action);
  const being = state.characters[action.character];
  if (!healing || !('bank' in healing) || !being) {
    return state;
  }
  return {
    ...state,
    characters: {
      ...state.characters,
      [being.id]: { ...being, bank: healing.bank, wounds: 0 },
    },
  };
}
