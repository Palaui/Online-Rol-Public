import { inVeinHome } from '../world/vein.ts';
import { mayActFor } from './beings.ts';
import { movedPiece } from './cart.ts';
import type { GameState } from './gameState.ts';

export const CHEST_SLOTS = 8;

export type ChestAction =
  | {
      readonly type: 'stowInChest';
      readonly character: string;
      readonly index: number;
      readonly slot?: number;
    }
  | {
      readonly type: 'takeFromChest';
      readonly character: string;
      readonly index: number;
      readonly into?: number;
    };

export function emptyChest(): null[] {
  return Array.from({ length: CHEST_SLOTS }, () => null);
}

export function chestReachable(state: GameState): boolean {
  return inVeinHome(state);
}

export function reduceChest(state: GameState, action: ChestAction): GameState {
  const being = state.characters[action.character];
  if (!being || !chestReachable(state) || !mayActFor(state, being.id)) {
    return state;
  }
  if (action.type === 'stowInChest') {
    const piece = being.bank[action.index];
    const done =
      piece?.kind === 'device'
        ? null
        : movedPiece(being.bank, action.index, state.chest, action.slot);
    return done
      ? {
          ...state,
          chest: done.to,
          characters: { ...state.characters, [being.id]: { ...being, bank: done.from } },
        }
      : state;
  }
  const done = movedPiece(state.chest, action.index, being.bank, action.into);
  return done
    ? {
        ...state,
        chest: done.from,
        characters: { ...state.characters, [being.id]: { ...being, bank: done.to } },
      }
    : state;
}
