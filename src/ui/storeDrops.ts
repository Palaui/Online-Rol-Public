import type { SlotRef } from '../core/character/slots.ts';
import type { Action } from '../core/state/actions.ts';
import type { GameState } from '../core/state/gameState.ts';
import { reduce } from '../core/state/reduce.ts';

type PartyStore = 'cart' | 'chest';

interface StoreSpot {
  readonly store: PartyStore;
  readonly slot: number;
  readonly character: string;
}

export function storeSpotOf(target: HTMLElement): StoreSpot | null {
  const [store, slot, character] = (target.dataset.store ?? '').split('|');
  if ((store !== 'cart' && store !== 'chest') || slot === undefined || !character) {
    return null;
  }
  return { store, slot: Number(slot), character };
}

export function storeSpotKey(spot: StoreSpot): string {
  return `${spot.store}|${spot.slot}|${spot.character}`;
}

function worksOut(state: GameState, steps: readonly Action[]): boolean {
  let now = state;
  for (const step of steps) {
    const next = reduce(now, step);
    if (next === now) {
      return false;
    }
    now = next;
  }
  return true;
}

function freeBank(state: GameState, character: string): number {
  return state.characters[character]?.bank.indexOf(null) ?? -1;
}

export function stowSteps(state: GameState, from: SlotRef, to: StoreSpot): Action[] | null {
  const stow = to.store === 'cart' ? 'stowInCart' : 'stowInChest';
  const inBank = from.area === 'bank' && from.gemIndex === undefined;
  const free = inBank ? from.index : freeBank(state, from.character);
  if (free < 0) {
    return null;
  }
  const steps: Action[] = [
    ...(inBank
      ? []
      : [
          {
            type: 'moveSlot',
            from,
            to: { character: from.character, area: 'bank', index: free },
          } as const,
        ]),
    { type: stow, character: from.character, index: free, slot: to.slot },
  ];
  return worksOut(state, steps) ? steps : null;
}

export function takeSteps(state: GameState, from: StoreSpot, to: SlotRef): Action[] | null {
  const take = from.store === 'cart' ? 'takeFromCart' : 'takeFromChest';
  const inBank = to.area === 'bank' && to.gemIndex === undefined;
  const free = inBank ? to.index : freeBank(state, to.character);
  if (free < 0) {
    return null;
  }
  const steps: Action[] = [
    { type: take, character: to.character, index: from.slot, into: free },
    ...(inBank
      ? []
      : [
          {
            type: 'moveSlot',
            from: { character: to.character, area: 'bank', index: free },
            to,
          } as const,
        ]),
  ];
  return worksOut(state, steps) ? steps : null;
}
