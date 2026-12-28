import { mayActFor } from './beings.ts';
import type { GameState, Piece } from './gameState.ts';
import { fightsOn } from './roam.ts';

export type CartAction =
  | {
      readonly type: 'stowInCart';
      readonly character: string;
      readonly index: number;
      readonly slot?: number;
    }
  | {
      readonly type: 'takeFromCart';
      readonly character: string;
      readonly index: number;
      readonly into?: number;
    };

export function cartReachable(state: GameState): boolean {
  const fight = state.fight;
  if (!fight) {
    return true;
  }
  return fight.exploring && state.maps[fight.map] !== undefined && !fightsOn(state, fight.map);
}

export function withCart(state: GameState, slots: number): GameState {
  const now = state.cart ?? [];
  if (now.length >= slots) {
    return state;
  }
  return { ...state, cart: [...now, ...Array.from({ length: slots - now.length }, () => null)] };
}

function mayUse(state: GameState, character: string): boolean {
  return (
    state.cart !== null &&
    cartReachable(state) &&
    character in state.characters &&
    mayActFor(state, character)
  );
}

export function movedPiece(
  from: readonly (Piece | null)[],
  index: number,
  to: readonly (Piece | null)[],
  target?: number,
): { from: (Piece | null)[]; to: (Piece | null)[] } | null {
  const piece = from[index];
  const free = target ?? to.indexOf(null);
  if (!piece || free < 0 || to[free] !== null) {
    return null;
  }
  return {
    from: from.map((each, at) => (at === index ? null : each)),
    to: to.map((each, at) => (at === free ? piece : each)),
  };
}

export function reduceCart(state: GameState, action: CartAction): GameState {
  const being = state.characters[action.character];
  const cart = state.cart;
  if (!being || !cart || !mayUse(state, action.character)) {
    return state;
  }
  if (action.type === 'stowInCart') {
    const piece = being.bank[action.index];
    const done =
      piece?.kind === 'device' ? null : movedPiece(being.bank, action.index, cart, action.slot);
    return done
      ? {
          ...state,
          cart: done.to,
          characters: { ...state.characters, [being.id]: { ...being, bank: done.from } },
        }
      : state;
  }
  const done = movedPiece(cart, action.index, being.bank, action.into);
  return done
    ? {
        ...state,
        cart: done.from,
        characters: { ...state.characters, [being.id]: { ...being, bank: done.to } },
      }
    : state;
}

export function stowable(bank: readonly (Piece | null)[]): number[] {
  return bank.flatMap((piece, index) => (piece && piece.kind !== 'device' ? [index] : []));
}
