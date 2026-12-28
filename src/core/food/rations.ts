import { pay, type Trade } from '../shops/shops.ts';
import { mayActFor } from '../state/beings.ts';
import type { GameState } from '../state/gameState.ts';
import { innkeeperWithin } from '../world/tavernWait.ts';
import { withInBag } from './foodBag.ts';
import { withFoodEaten } from './hunger.ts';

export const RATION = 'gem_food_ration';
const RATION_PRICE = 1;

export type FoodAction =
  | {
      readonly type: 'eatFood';
      readonly character: string;
      readonly slot: number;
    }
  | { readonly type: 'buyRation'; readonly character: string; readonly person: string };

export function rationTrade(state: GameState, character: string, person: string): Trade | null {
  const being = state.characters[character];
  if (!being || !state.gems[RATION] || !innkeeperWithin(state, character, person)) {
    return null;
  }
  return state.foodBag.includes(null)
    ? pay(state, being.bank, RATION_PRICE)
    : { problem: 'food_bag_full' };
}

export function reduceFood(state: GameState, action: FoodAction): GameState {
  if (!(action.character in state.characters) || !mayActFor(state, action.character)) {
    return state;
  }
  if (action.type === 'eatFood') {
    return withFoodEaten(state, action.slot);
  }
  const trade = rationTrade(state, action.character, action.person);
  const being = state.characters[action.character];
  const paid =
    trade && 'bank' in trade && being
      ? {
          ...state,
          characters: { ...state.characters, [being.id]: { ...being, bank: trade.bank } },
        }
      : null;
  return (paid && withInBag(paid, { kind: 'gem', gem: RATION })) ?? state;
}
