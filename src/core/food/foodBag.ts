import type { GameState, Piece } from '../state/gameState.ts';

export const FOOD_BAG_SLOTS = 2;

const STRICT_ACTIONS: readonly string[] = [
  'touchSlot',
  'moveSlot',
  'setSlot',
  'stashSlot',
  'claimReward',
  'buyFromVendor',
  'buyRation',
  'stowInCart',
  'takeFromCart',
  'stowInChest',
  'takeFromChest',
  'collectWork',
  'takeSpoil',
  'equipSpoil',
  'placeSpoil',
  'givePiece',
  'giveLoot',
];

type Spot =
  | { readonly where: 'bank'; readonly character: string; readonly slot: number }
  | { readonly where: 'cart' | 'chest'; readonly slot: number };

export function withInBag(state: GameState, piece: Piece): GameState | null {
  const free = state.foodBag.indexOf(null);
  return free < 0
    ? null
    : { ...state, foodBag: state.foodBag.map((each, at) => (at === free ? piece : each)) };
}

export function isFood(state: GameState, piece: Piece | null | undefined): boolean {
  return piece?.kind === 'gem' && state.gems[piece.gem]?.type === 'food';
}

function strayFood(state: GameState): { spot: Spot; piece: Piece }[] {
  const banks = Object.values(state.characters).flatMap((character) =>
    character.bank.flatMap((piece, slot) =>
      piece && isFood(state, piece)
        ? [{ spot: { where: 'bank' as const, character: character.id, slot }, piece }]
        : [],
    ),
  );
  const stores = (['cart', 'chest'] as const).flatMap((where) =>
    (state[where] ?? []).flatMap((piece, slot) =>
      piece && isFood(state, piece) ? [{ spot: { where, slot }, piece }] : [],
    ),
  );
  return [...banks, ...stores];
}

function withoutSpot(state: GameState, spot: Spot): GameState {
  if (spot.where === 'bank') {
    const being = state.characters[spot.character];
    return being
      ? {
          ...state,
          characters: {
            ...state.characters,
            [being.id]: {
              ...being,
              bank: being.bank.map((piece, slot) => (slot === spot.slot ? null : piece)),
            },
          },
        }
      : state;
  }
  const store = state[spot.where];
  return store
    ? { ...state, [spot.where]: store.map((piece, slot) => (slot === spot.slot ? null : piece)) }
    : state;
}

function bagFood(state: GameState): GameState {
  const strays = strayFood(state);
  if (strays.length === 0) {
    return state;
  }
  const bag = [...state.foodBag];
  let next = state;
  for (const { spot, piece } of strays) {
    const free = bag.indexOf(null);
    if (free < 0) {
      break;
    }
    bag[free] = piece;
    next = withoutSpot(next, spot);
  }
  return { ...next, foodBag: bag };
}

export function withFoodBagged(before: GameState, after: GameState, action: string): GameState {
  const strays = strayFood(after).length;
  if (strays === 0) {
    return after;
  }
  const room = after.foodBag.filter((piece) => piece === null).length;
  if (STRICT_ACTIONS.includes(action) && strays > room) {
    return before;
  }
  return bagFood(after);
}
